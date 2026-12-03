// The Founding Member scorecard: the pilot's key numbers in one place, worked out from what Koop already records (orders,
// ratings, the demand counters) plus the rounds the course gives us. Pure functions: the screen hands in the data.
//
// Why per 100 rounds: April and May are quiet, so raw order counts say little. Orders, scans and sales per 100 rounds can be
// compared across weeks, courses and seasons.

import type { Order } from '@/lib/types';
import { summarizeRatings } from '@/lib/ratings';
import { isIsoDate, type SeasonRecord } from '@/lib/season-data';

const DAY_MS = 86_400_000;
const toUtc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const daysInMonth = (iso: string) => { const [y, m] = iso.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

export interface DemandDay {
  date: string; // 'yyyy-MM-dd'
  scans?: number;
  byMode?: Record<string, {
    menuViews?: number; turnedAwayMenu?: number; turnedAwayCheckout?: number;
    turnedAway_busy?: number; turnedAway_closed?: number; turnedAway_no_staff?: number;
  }>;
}

export type ScorecardRange = '7d' | '28d' | 'all';
export const SCORECARD_RANGES: { id: ScorecardRange; label: string }[] = [
  { id: '7d', label: 'Last 7 days' },
  { id: '28d', label: 'Last 4 weeks' },
  { id: 'all', label: 'Since launch' },
];

// The first and last day (inclusive, 'yyyy-MM-dd') a range covers, ending today. "Since launch" starts on the earliest day we
// have anything for.
export function rangeDays(range: ScorecardRange, todayKey: string, earliestKey?: string | null): { from: string; to: string } {
  if (range === 'all') return { from: earliestKey && earliestKey <= todayKey ? earliestKey : todayKey, to: todayKey };
  const n = range === '7d' ? 7 : 28;
  return { from: isoOf(toUtc(todayKey) - (n - 1) * DAY_MS), to: todayKey };
}

// The last n days ending on todayKey, inclusive (n = 7 gives today and the six days before).
export function lastDays(todayKey: string, n: number): { from: string; to: string } {
  return { from: isoOf(toUtc(todayKey) - (Math.max(1, Math.round(n)) - 1) * DAY_MS), to: todayKey };
}

export interface RoundsInRange { rounds: number | null; approximate: boolean; missingDays: number; totalDays: number; coveredDays: string[] }

// Rounds played between two days, from whatever the course gave us. Each day uses the most exact figure there is: that day's
// own entry, else its week's entry shared over seven days, else its month's entry shared over the month. null when nothing
// covers any day in the range. coveredDays lists the days that have rounds, so a rate per 100 rounds can count only those
// days' orders and scans (a week with rounds for two days must not be divided into seven days of orders).
export function roundsInRange(records: SeasonRecord[], from: string, to: string): RoundsInRange {
  const days = Math.max(0, Math.round((toUtc(to) - toUtc(from)) / DAY_MS) + 1);
  const dayRounds = new Map<string, number>();
  const weeks: { start: number; rounds: number }[] = [];
  const months = new Map<string, number>();
  for (const r of records) {
    if (typeof r.rounds !== 'number' || !Number.isFinite(r.rounds) || !isIsoDate(r.start)) continue;
    if (r.kind === 'day') dayRounds.set(r.start, (dayRounds.get(r.start) || 0) + r.rounds);
    else if (r.kind === 'week') weeks.push({ start: toUtc(r.start), rounds: r.rounds });
    else months.set(r.start.slice(0, 7), (months.get(r.start.slice(0, 7)) || 0) + r.rounds);
  }
  let total = 0, covered = 0;
  let approximate = false;
  const coveredDays: string[] = [];
  for (let i = 0; i < days; i++) {
    const ms = toUtc(from) + i * DAY_MS;
    const key = isoOf(ms);
    if (dayRounds.has(key)) { total += dayRounds.get(key)!; covered++; coveredDays.push(key); continue; }
    const week = weeks.find(w => ms >= w.start && ms < w.start + 7 * DAY_MS);
    if (week) { total += week.rounds / 7; covered++; coveredDays.push(key); approximate = true; continue; }
    const month = months.get(key.slice(0, 7));
    if (month !== undefined) { total += month / daysInMonth(key); covered++; coveredDays.push(key); approximate = true; }
  }
  return { rounds: covered > 0 ? Math.round(total) : null, approximate, missingDays: days - covered, totalDays: days, coveredDays };
}

export interface ScorecardInput {
  orders: Order[];
  demandDays: DemandDay[];
  seasonRecords: SeasonRecord[];
  mode: string; // 'All' or one service mode
  from: string;
  to: string;
  dateOf: (o: Order) => string; // the day an order was placed, 'yyyy-MM-dd'
  ackLimitSeconds: (mode: string) => number;
}

export interface Scorecard {
  rounds: RoundsInRange;
  // awareness
  scans: number;
  menuViews: number;
  // orders
  orders: number;
  ordersPer100Rounds: number | null;
  scansPer100Rounds: number | null;
  ordersPer100MenuViews: number | null;
  // capacity
  turnedAway: number;
  turnedAwayBy: { busy: number; closed: number; no_staff: number };
  turnedAwayPct: number | null;
  // service
  medianDeliveryMinutes: number | null;
  ackWithinPct: number | null;
  positivePct: number | null;
  ratingsCount: number;
  refundRatePct: number | null;
  // value
  sales: number;
  averageOrder: number | null;
  dollarsPerRound: number | null;
  repeatPct: number | null;
  patrons: number;
}

type OrderLike = Order & { isDemoSeed?: boolean };

const median = (xs: number[]) => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const pct = (n: number, d: number) => (d > 0 ? r1((n / d) * 100) : null);
const per100 = (n: number, rounds: number | null) => (rounds && rounds > 0 ? r1((n / rounds) * 100) : null);

// Real orders in the range for the chosen mode: no demo data, nothing cancelled.
export function scorecardOrders(input: Pick<ScorecardInput, 'orders' | 'mode' | 'from' | 'to' | 'dateOf'>): Order[] {
  return input.orders.filter(o => {
    if ((o as OrderLike).isDemoSeed || o.status === 'Cancelled' || !o.createdAt) return false;
    if (input.mode !== 'All' && o.menuType !== input.mode) return false;
    const d = input.dateOf(o);
    return d >= input.from && d <= input.to;
  });
}

export function sumDemand(days: DemandDay[], mode: string, from: string, to: string) {
  const t = { scans: 0, menuViews: 0, turnedAwayMenu: 0, turnedAwayCheckout: 0, busy: 0, closed: 0, no_staff: 0 };
  for (const d of days) {
    if (d.date < from || d.date > to) continue;
    t.scans += d.scans || 0;
    for (const [m, c] of Object.entries(d.byMode || {})) {
      if (mode !== 'All' && m !== mode) continue;
      t.menuViews += c.menuViews || 0;
      t.turnedAwayMenu += c.turnedAwayMenu || 0;
      t.turnedAwayCheckout += c.turnedAwayCheckout || 0;
      t.busy += c.turnedAway_busy || 0;
      t.closed += c.turnedAway_closed || 0;
      t.no_staff += c.turnedAway_no_staff || 0;
    }
  }
  return t;
}

export function buildScorecard(input: ScorecardInput): Scorecard {
  const orders = scorecardOrders(input);
  const rounds = roundsInRange(input.seasonRecords, input.from, input.to);
  const demand = sumDemand(input.demandDays, input.mode, input.from, input.to);
  const turnedAway = demand.turnedAwayMenu + demand.turnedAwayCheckout;
  // Visits are the menus shown plus the "no" screens met on the menu; a refusal at checkout came after a menu was shown.
  const visits = demand.menuViews + demand.turnedAwayMenu;

  const deliveryMinutes = orders
    .filter(o => o.status === 'Delivered' && o.deliveredAt && o.createdAt)
    .map(o => (o.deliveredAt!.toMillis() - o.createdAt.toMillis()) / 60000)
    .filter(m => m >= 0);
  const acked = orders.filter(o => o.acknowledgedAt && o.createdAt);
  const ackWithin = acked.filter(o => (o.acknowledgedAt!.toMillis() - o.createdAt.toMillis()) / 1000 <= input.ackLimitSeconds(o.menuType)).length;
  const ratings = summarizeRatings(orders, 0);
  // Per-100-rounds figures only count the days that have rounds entered.
  const covered = new Set(rounds.coveredDays);
  const coveredOrders = rounds.missingDays === 0 ? orders : orders.filter(o => covered.has(input.dateOf(o)));
  const coveredScans = rounds.missingDays === 0 ? demand.scans : input.demandDays.filter(d => covered.has(d.date) && d.date >= input.from && d.date <= input.to).reduce((n, d) => n + (d.scans || 0), 0);

  const salesOf = (list: Order[]) => list.reduce((sum, o) => {
    const kept = (o.total || 0) > 0 ? 1 - Math.min(1, (o.refundedAmount || 0) / o.total) : 1;
    return sum + Math.round((o.subtotal || 0) * 100 * kept);
  }, 0) / 100;
  const sales = salesOf(orders);

  const byPatron = new Map<string, number>();
  orders.forEach(o => { if (o.buyerProfileId) byPatron.set(o.buyerProfileId, (byPatron.get(o.buyerProfileId) || 0) + 1); });
  const patrons = byPatron.size;
  const repeaters = Array.from(byPatron.values()).filter(n => n >= 2).length;

  return {
    rounds,
    scans: demand.scans,
    menuViews: demand.menuViews,
    orders: orders.length,
    ordersPer100Rounds: per100(coveredOrders.length, rounds.rounds),
    scansPer100Rounds: per100(coveredScans, rounds.rounds),
    ordersPer100MenuViews: visits > 0 && demand.menuViews > 0 ? r1((orders.length / demand.menuViews) * 100) : null,
    turnedAway,
    turnedAwayBy: { busy: demand.busy, closed: demand.closed, no_staff: demand.no_staff },
    turnedAwayPct: pct(turnedAway, visits),
    medianDeliveryMinutes: median(deliveryMinutes) === null ? null : r1(median(deliveryMinutes)!),
    ackWithinPct: pct(ackWithin, acked.length),
    positivePct: ratings.percentPositive,
    ratingsCount: ratings.rated,
    refundRatePct: pct(orders.filter(o => (o.refundedAmount || 0) > 0).length, orders.length),
    sales: r2(sales),
    averageOrder: orders.length > 0 ? r2(sales / orders.length) : null,
    dollarsPerRound: rounds.rounds && rounds.rounds > 0 ? r2(salesOf(coveredOrders) / rounds.rounds) : null,
    repeatPct: pct(repeaters, patrons),
    patrons,
  };
}

// ---- weekly trend: the exposure -> orders -> lost-demand story, one bar group per week

export interface WeekPoint { weekStart: string; label: string; scans: number; orders: number; turnedAway: number; rounds: number | null; ordersPer100Rounds: number | null }

// The Monday on or before a day.
export const mondayOf = (iso: string): string => {
  const ms = toUtc(iso);
  const dow = new Date(ms).getUTCDay(); // 0 = Sunday
  return isoOf(ms - ((dow + 6) % 7) * DAY_MS);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// A weekly rate per 100 rounds needs rounds for at least this many of its days, or one quiet day would swing the line.
const MIN_DAYS_FOR_WEEKLY_RATE = 3;

export function weeklyTrend(input: Omit<ScorecardInput, 'from' | 'to'> & { todayKey: string; weeks: number }): WeekPoint[] {
  const thisMonday = mondayOf(input.todayKey);
  const out: WeekPoint[] = [];
  for (let i = input.weeks - 1; i >= 0; i--) {
    const start = isoOf(toUtc(thisMonday) - i * 7 * DAY_MS);
    const end = isoOf(Math.min(toUtc(start) + 6 * DAY_MS, toUtc(input.todayKey)));
    const orders = scorecardOrders({ orders: input.orders, mode: input.mode, from: start, to: end, dateOf: input.dateOf }).length;
    const demand = sumDemand(input.demandDays, input.mode, start, end);
    const rounds = roundsInRange(input.seasonRecords, start, end);
    const covered = new Set(rounds.coveredDays);
    const coveredOrders = scorecardOrders({ orders: input.orders, mode: input.mode, from: start, to: end, dateOf: input.dateOf }).filter(o => covered.has(input.dateOf(o))).length;
    const [, m, d] = start.split('-').map(Number);
    out.push({
      weekStart: start, label: `${MONTHS[m - 1]} ${d}`, scans: demand.scans, orders,
      turnedAway: demand.turnedAwayMenu + demand.turnedAwayCheckout,
      rounds: rounds.rounds, ordersPer100Rounds: rounds.coveredDays.length >= MIN_DAYS_FOR_WEEKLY_RATE ? per100(coveredOrders, rounds.rounds) : null,
    });
  }
  return out;
}

// ---- pass marks: the numbers a pilot must reach to move on, and a green / amber / red light against each

export type MetricKey = 'ordersPer100Rounds' | 'scansPer100Rounds' | 'ordersPer100MenuViews' | 'turnedAwayPct' | 'medianDeliveryMinutes' | 'ackWithinPct' | 'positivePct' | 'repeatPct' | 'dollarsPerRound';

export const PASS_MARK_METRICS: { key: MetricKey; label: string; unit: string; higherIsBetter: boolean }[] = [
  { key: 'scansPer100Rounds', label: 'QR scans per 100 rounds', unit: '', higherIsBetter: true },
  { key: 'ordersPer100Rounds', label: 'Orders per 100 rounds', unit: '', higherIsBetter: true },
  { key: 'ordersPer100MenuViews', label: 'Orders per 100 menu views', unit: '', higherIsBetter: true },
  { key: 'turnedAwayPct', label: 'Visitors turned away', unit: '%', higherIsBetter: false },
  { key: 'medianDeliveryMinutes', label: 'Median delivery time', unit: 'min', higherIsBetter: false },
  { key: 'ackWithinPct', label: 'Acknowledged within the limit', unit: '%', higherIsBetter: true },
  { key: 'positivePct', label: 'Positive ratings', unit: '%', higherIsBetter: true },
  { key: 'repeatPct', label: 'Repeat patrons', unit: '%', higherIsBetter: true },
  { key: 'dollarsPerRound', label: 'Dollars per round', unit: '$', higherIsBetter: true },
];

export type Light = 'green' | 'amber' | 'red' | null;

// Green when the number meets the pass mark, amber when it is within a fifth of it on the wrong side, red beyond that.
// null (no light) when there is no pass mark yet or no number yet.
export function lightFor(value: number | null | undefined, target: number | null | undefined, higherIsBetter: boolean): Light {
  if (value === null || value === undefined || target === null || target === undefined || !Number.isFinite(target) || target <= 0) return null;
  if (higherIsBetter ? value >= target : value <= target) return 'green';
  const gap = higherIsBetter ? (target - value) / target : (value - target) / target;
  return gap <= 0.2 ? 'amber' : 'red';
}

// Pass marks as saved on the venue: only positive numbers for known measures are kept.
export function cleanPassMarks(raw: unknown): Partial<Record<MetricKey, number>> {
  const out: Partial<Record<MetricKey, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const m of PASS_MARK_METRICS) {
    const v = (raw as Record<string, unknown>)[m.key];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1_000_000) out[m.key] = v;
  }
  return out;
}
