// Demand counters, patron side: the ordering page tells the server when someone arrives by QR code, sees a menu they can
// order from, or is turned away (see functions/src/demand-events.ts, which does the counting). Nothing about the person is
// sent, each kind is sent once per visit (browser session), and signed-in staff and admins send nothing.
// The lists are copied in functions/src/demand-events.ts. Keep the two in step (a test compares them).

import { getFunctions, httpsCallable } from 'firebase/functions';
import type { FirebaseApp } from 'firebase/app';

export const DEMAND_EVENT_TYPES = ['scan', 'menu_view', 'turned_away'] as const;
export type DemandEventType = (typeof DEMAND_EVENT_TYPES)[number];
export const DEMAND_MODES = ['Beverage Cart', 'Clubhouse', 'Lane Delivery'] as const;
export const TURNED_AWAY_REASONS = ['busy', 'closed', 'no_staff'] as const;
export type TurnedAwayReason = (typeof TURNED_AWAY_REASONS)[number];

export interface DemandEventInput {
  sellerId: string;
  type: DemandEventType;
  mode: string;
  reason?: TurnedAwayReason;
}

// Only patrons are counted: a signed-in (non-anonymous) person is a staff member or an admin trying the menu out, and demo
// venues are never counted, so a sales demo cannot look like real demand.
export function shouldCountDemand(sellerId: string, user: { isAnonymous?: boolean } | null | undefined): boolean {
  if (sellerId.startsWith('demo-')) return false;
  return !user || user.isAnonymous !== false;
}

// The key that makes an event once-per-visit: same venue, kind, mode and reason.
export function demandEventKey(e: DemandEventInput): string {
  return ['koop_demand', e.sellerId, e.type, e.mode, e.reason || ''].join('|');
}

interface SessionStore { getItem(k: string): string | null; setItem(k: string, v: string): void }

// True the first time an event is seen in this visit, and remembers it. If storage is unavailable (a private window, say)
// it still counts, because a missing count is worse than the odd double count.
export function firstTimeThisVisit(e: DemandEventInput, store?: SessionStore | null): boolean {
  let s: SessionStore | null | undefined = store;
  if (s === undefined) {
    try { s = typeof window !== 'undefined' ? window.sessionStorage : null; } catch { s = null; }
  }
  if (!s) return true;
  const key = demandEventKey(e);
  try {
    if (s.getItem(key)) return false;
    s.setItem(key, '1');
  } catch {
    return true;
  }
  return true;
}

// Fire and forget: counting must never slow the page down or show an error to a patron.
export function trackDemand(app: FirebaseApp | null | undefined, user: { isAnonymous?: boolean } | null | undefined, e: DemandEventInput): void {
  if (!app || !shouldCountDemand(e.sellerId, user) || !firstTimeThisVisit(e)) return;
  try {
    httpsCallable(getFunctions(app, 'us-central1'), 'recordDemandEvent')(e).catch(() => {});
  } catch {
    // ignore
  }
}
