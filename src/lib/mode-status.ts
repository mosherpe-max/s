import type { Seller } from '@/lib/types';

const PAUSED_BY_STAFF = {
  'Beverage Cart': 'bevcartPausedByStaff',
  'Clubhouse': 'clubhousePausedByStaff',
  'Lane Delivery': 'lanedeliveryPausedByStaff',
} as const;

const ACTIVE_FLAG = {
  'Beverage Cart': 'bevcartActive',
  'Clubhouse': 'clubhouseActive',
  'Lane Delivery': 'lanedeliveryActive',
} as const;

const AUTO_THROTTLED = {
  'Beverage Cart': 'bevcartAutoThrottled',
  'Clubhouse': 'clubhouseAutoThrottled',
  'Lane Delivery': 'lanedeliveryAutoThrottled',
} as const;

// Whether new orders are currently stopped for a service mode: paused by staff or the
// venue admin, or auto-paused because the queue is full. A pause someone chose is honored
// everywhere, demo venues included. The automatic queue-full pause is not applied to
// demo venues: it is cleared by a staff screen watching the queue, and a demo usually
// has none open, so it could otherwise get stuck on.
export function isModePaused(seller: Seller | null | undefined, mode: string | null | undefined, sellerId: string): boolean {
  if (!seller || !mode) return false;
  const pausedField = PAUSED_BY_STAFF[mode as keyof typeof PAUSED_BY_STAFF];
  if (!pausedField) return false;
  if (seller[pausedField]) return true;
  if (sellerId.startsWith('demo-')) return false;
  return !!seller[AUTO_THROTTLED[mode as keyof typeof AUTO_THROTTLED]];
}

export type UnavailableReason = 'busy' | 'closed' | 'no_staff';

// Why a service mode can't take an order right now, for counting patrons turned away: busy (paused, or the queue is full),
// closed (not offered, or switched off), or no staff on it. null when it can take orders. Judged the same way the
// ordering page decides whether to show the menu.
export function modeUnavailableReason(
  seller: Seller | null | undefined,
  mode: string,
  sellerId: string,
  options: { enabledModes?: string[] | null; staff?: { activeMode?: string | null; isActive?: boolean }[] | null } = {},
): UnavailableReason | null {
  if (!seller) return null;
  if (isModePaused(seller, mode, sellerId)) return 'busy';
  if (sellerId.startsWith('demo-')) return null;
  if (options.enabledModes && !options.enabledModes.includes(mode)) return 'closed';
  if (!(seller.menuTypes || []).includes(mode)) return 'closed';
  const flag = ACTIVE_FLAG[mode as keyof typeof ACTIVE_FLAG];
  if (flag && !seller[flag]) return 'closed';
  const staffOn = (options.staff || []).some(s => s.activeMode === mode && s.isActive !== false);
  return staffOn ? null : 'no_staff';
}
