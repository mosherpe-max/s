// Demand counters: how many people reached a venue's ordering page (by QR code), how many saw a menu they could order
// from, and how many were turned away because the service was busy, closed or had no staff. One document per venue per
// day (sellers/{id}/demandDays/{yyyy-MM-dd}) holds running counts per service mode, so a pilot can see exposure,
// conversion and lost demand without storing anything about any one person.
// The counting lives on the server (recordDemandEvent in index.ts) so the numbers cannot be written from a browser.
// The lists below are copied in src/lib/demand-events.ts (the patron screens send the events). Keep the two in step.

export const DEMAND_EVENT_TYPES = ['scan', 'menu_view', 'turned_away'] as const;
export type DemandEventType = (typeof DEMAND_EVENT_TYPES)[number];
export const DEMAND_MODES = ['Beverage Cart', 'Clubhouse', 'Lane Delivery'] as const;
export const TURNED_AWAY_REASONS = ['busy', 'closed', 'no_staff'] as const;
export type TurnedAwayReason = (typeof TURNED_AWAY_REASONS)[number];
// Where the patron met the "no": on the menu page, or when trying to pay.
export const TURNED_AWAY_STAGES = ['menu', 'checkout'] as const;
export type TurnedAwayStage = (typeof TURNED_AWAY_STAGES)[number];

export interface DemandEvent {
  sellerId: string;
  type: DemandEventType;
  mode: string;
  reason?: TurnedAwayReason;
  stage?: TurnedAwayStage;
}

const SELLER_ID = /^[A-Za-z0-9_-]{1,100}$/;
const has = (list: readonly string[], v: unknown): v is string => typeof v === 'string' && list.includes(v);

export function validateDemandEvent(raw: unknown): { ok: true; event: DemandEvent } | { ok: false; message: string } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (typeof r.sellerId !== 'string' || !SELLER_ID.test(r.sellerId)) return { ok: false, message: 'Missing or invalid sellerId.' };
  if (!has(DEMAND_EVENT_TYPES, r.type)) return { ok: false, message: 'Unknown event type.' };
  // A QR scan is for the venue as a whole (one code serves every service mode), so it needs no mode.
  if (r.type === 'scan') return { ok: true, event: { sellerId: r.sellerId, type: 'scan', mode: '' } };
  if (!has(DEMAND_MODES, r.mode)) return { ok: false, message: 'Unknown service mode.' };
  const base = { sellerId: r.sellerId, type: r.type as DemandEventType, mode: r.mode };
  if (r.type !== 'turned_away') return { ok: true, event: base };
  if (!has(TURNED_AWAY_REASONS, r.reason)) return { ok: false, message: 'A turned-away event needs a reason.' };
  const stage = r.stage === undefined ? 'menu' : r.stage;
  if (!has(TURNED_AWAY_STAGES, stage)) return { ok: false, message: 'Unknown stage.' };
  return { ok: true, event: { ...base, reason: r.reason as TurnedAwayReason, stage: stage as TurnedAwayStage } };
}

// The counters one event adds to, inside its service mode's map (a scan is counted on the day itself, not per mode). A turned-away event adds to its stage (menu or checkout)
// and to its reason, so busy / closed / no-staff can be read separately from where it happened.
export function demandCounters(event: DemandEvent): string[] {
  if (event.type === 'scan') return [];
  if (event.type === 'menu_view') return ['menuViews'];
  return [event.stage === 'checkout' ? 'turnedAwayCheckout' : 'turnedAwayMenu', `turnedAway_${event.reason}`];
}

// The write for one event, as a merge into the day's document. `increment` is Firestore's FieldValue.increment (passed in
// so this stays easy to test). Nested maps merge, so the first event of the day creates the document.
export function demandDayUpdate(event: DemandEvent, date: string, increment: (n: number) => unknown): Record<string, unknown> {
  if (event.type === 'scan') return { sellerId: event.sellerId, date, scans: increment(1) };
  const counters: Record<string, unknown> = {};
  demandCounters(event).forEach(c => { counters[c] = increment(1); });
  return { sellerId: event.sellerId, date, byMode: { [event.mode]: counters } };
}

// The day an event belongs to: the calendar day at the venue (the same clock the rest of Koop reports on).
export function demandDayKey(now: Date, timeZone = 'America/New_York'): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (t: string) => parts.find(p => p.type === t)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
