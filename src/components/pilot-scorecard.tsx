'use client';

import { useMemo, useState } from 'react';
import { collection } from 'firebase/firestore';
import { format } from 'date-fns';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Settings2, Target } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Order, Seller } from '@/lib/types';
import type { SeasonRecord } from '@/lib/season-data';
import { cn } from '@/lib/utils';
import {
  PASS_MARK_METRICS, SCORECARD_RANGES, buildScorecard, cleanPassMarks, lightFor, rangeDays, weeklyTrend,
  type DemandDay, type Light, type MetricKey, type ScorecardRange,
} from '@/lib/pilot-scorecard';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CLOSE_ON_DARK, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');
const num = (v: number | null, digits = 0) => (v === null ? '-' : v.toLocaleString('en-US', { maximumFractionDigits: digits }));
const usd = (v: number | null) => (v === null ? '-' : `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

const LIGHT_STYLE: Record<NonNullable<Light>, string> = { green: 'bg-green-500', amber: 'bg-amber-400', red: 'bg-red-500' };
const LIGHT_WORD: Record<NonNullable<Light>, string> = { green: 'Meets the pass mark', amber: 'Close to the pass mark', red: 'Below the pass mark' };

// Venue admin > Scorecard: the Founding Member pilot in one place. How many people reach the menu, how many order, how many are
// turned away, how well the service did and what it is worth, week by week. Each measure can carry a pass mark (set by the
// Koop admin) and shows a green / amber / red light against it, so the decision to move on is a read of this page.
export interface PilotScorecardProps {
  seller: Seller | null | undefined;
  orders: Order[];
  seasonRecords: SeasonRecord[];
  ackLimitSeconds: (mode: string) => number;
  passMarks: unknown;
  canSetPassMarks: boolean;
  onSavePassMarks: (marks: Partial<Record<MetricKey, number>>) => void;
  onOpenRounds: () => void;
}

// Reads the venue's demand counters, then shows the scorecard.
export function PilotScorecard({ sellerId, ...rest }: PilotScorecardProps & { sellerId: string }) {
  const firestore = useFirestore();
  const demandQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', sellerId, 'demandDays') : null), [firestore, sellerId]);
  const { data: demandData } = useCollection<DemandDay>(demandQuery);
  const demandDays = useMemo<DemandDay[]>(() => (demandData || []).map(d => ({ date: d.date || d.id, scans: d.scans, byMode: d.byMode })), [demandData]);
  return <PilotScorecardView {...rest} demandDays={demandDays} />;
}

export function PilotScorecardView({ seller, orders, demandDays, seasonRecords, ackLimitSeconds, passMarks, canSetPassMarks, onSavePassMarks, onOpenRounds }: PilotScorecardProps & { demandDays: DemandDay[] }) {
  const [range, setRange] = useState<ScorecardRange>('28d');
  const [mode, setMode] = useState<string>('All');
  const [marksOpen, setMarksOpen] = useState(false);
  const marks = useMemo(() => cleanPassMarks(passMarks), [passMarks]);
  const modes = useMemo(() => (seller?.menuTypes || []), [seller]);

  const todayKey = dayKey(new Date());
  const dateOf = (o: Order) => dayKey(o.createdAt.toDate());
  const earliest = useMemo(() => {
    const keys = [
      ...orders.filter(o => o.createdAt && !(o as Order & { isDemoSeed?: boolean }).isDemoSeed).map(o => dayKey(o.createdAt.toDate())),
      ...demandDays.map(d => d.date),
    ].sort();
    return keys[0] || null;
  }, [orders, demandDays]);
  const { from, to } = rangeDays(range, todayKey, earliest);

  const base = { orders, demandDays, seasonRecords, mode, dateOf, ackLimitSeconds };
  const card = useMemo(() => buildScorecard({ ...base, from, to }), [orders, demandDays, seasonRecords, mode, from, to]);
  const weeks = useMemo(() => weeklyTrend({ ...base, todayKey, weeks: 8 }), [orders, demandDays, seasonRecords, mode, todayKey]);

  const light = (key: MetricKey, value: number | null): Light => {
    const m = PASS_MARK_METRICS.find(x => x.key === key)!;
    return lightFor(value, marks[key], m.higherIsBetter);
  };
  const markNote = (key: MetricKey) => {
    const m = PASS_MARK_METRICS.find(x => x.key === key)!;
    if (marks[key] === undefined) return null;
    return `Pass mark ${m.unit === '$' ? '$' : ''}${marks[key]}${m.unit === '%' ? '%' : m.unit === 'min' ? ' min' : ''}`;
  };

  const noRounds = card.rounds.rounds === null;
  const hasAnything = card.orders > 0 || card.scans > 0 || card.menuViews > 0 || card.turnedAway > 0;

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg"><Target className="h-6 w-6 text-primary" /></div>
          <div>
            <h2 className="text-xl font-black uppercase text-[#213147]">Scorecard</h2>
            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Founding Member pilot: reach, orders, lost demand, service and value</p>
          </div>
        </div>
        {canSetPassMarks && (
          <Button type="button" variant="outline" onClick={() => setMarksOpen(true)} className="h-9 border-2 text-[9px] font-black uppercase tracking-widest gap-1.5">
            <Settings2 className="h-3.5 w-3.5" /> Set pass marks
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
          {SCORECARD_RANGES.map(r => (
            <Button key={r.id} type="button" size="sm" variant={range === r.id ? 'default' : 'ghost'} onClick={() => setRange(r.id)}
              className={cn('h-8 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg', range === r.id ? 'bg-[#213147] text-white' : 'text-slate-500')}>{r.label}</Button>
          ))}
        </div>
        {modes.length > 1 && (
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
            {['All', ...modes].map(m => (
              <Button key={m} type="button" size="sm" variant={mode === m ? 'default' : 'ghost'} onClick={() => setMode(m)}
                className={cn('h-8 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg', mode === m ? 'bg-[#213147] text-white' : 'text-slate-500')}>{m === 'All' ? 'All services' : m}</Button>
            ))}
          </div>
        )}
        <p className="text-[10px] font-bold text-muted-foreground">{from === to ? from : `${from} to ${to}`}</p>
      </div>

      <Card className={cn('border-2 bg-white px-5 py-3 flex flex-wrap items-center justify-between gap-3', noRounds && 'border-amber-300')}>
        {noRounds ? (
          <>
            <p className="text-[11px] font-bold text-amber-800">Add the rounds played to see these numbers per 100 rounds. Without them, only the counts are shown.</p>
            <Button type="button" variant="ghost" size="sm" onClick={onOpenRounds} className="h-7 text-[9px] font-black uppercase tracking-widest gap-1 text-primary">Add rounds <ArrowRight className="h-3 w-3" /></Button>
          </>
        ) : (
          <>
            <p className="text-[11px] font-bold text-[#213147]">
              {num(card.rounds.rounds)} rounds in this period
              {card.rounds.approximate && <span className="text-muted-foreground font-medium"> (estimated from weekly or monthly totals)</span>}
              {card.rounds.missingDays > 0 && <span className="text-amber-700 font-medium"> · {card.rounds.missingDays} of {card.rounds.totalDays} days have no rounds entered</span>}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={onOpenRounds} className="h-7 text-[9px] font-black uppercase tracking-widest gap-1 text-primary">Edit rounds <ArrowRight className="h-3 w-3" /></Button>
          </>
        )}
      </Card>

      {!hasAnything && (
        <p className="text-[10px] font-black uppercase text-muted-foreground opacity-60 text-center py-4">Nothing recorded for this period yet</p>
      )}

      <Section title="Awareness: do golfers know?">
        <Tile label="QR scans" value={num(card.scans)} sub={card.scans > 0 ? 'People who arrived by the QR code (whole venue)' : 'Counted from the day the counters went live'} />
        <Tile label="Scans per 100 rounds" value={num(card.scansPer100Rounds, 1)} sub={noRounds ? 'Needs rounds' : undefined} light={light('scansPer100Rounds', card.scansPer100Rounds)} note={markNote('scansPer100Rounds')} />
        <Tile label="Menus viewed" value={num(card.menuViews)} sub="A menu they could order from was shown" />
      </Section>

      <Section title="Orders: do they order?">
        <Tile label="Orders" value={num(card.orders)} sub="Not counting cancelled orders" />
        <Tile label="Orders per 100 rounds" value={num(card.ordersPer100Rounds, 1)} sub={noRounds ? 'Needs rounds' : undefined} light={light('ordersPer100Rounds', card.ordersPer100Rounds)} note={markNote('ordersPer100Rounds')} />
        <Tile label="Orders per 100 menu views" value={num(card.ordersPer100MenuViews, 1)} light={light('ordersPer100MenuViews', card.ordersPer100MenuViews)} note={markNote('ordersPer100MenuViews')} />
      </Section>

      <Section title="Capacity: who did we turn away?">
        <Tile label="Turned away" value={num(card.turnedAway)} sub={`Busy ${card.turnedAwayBy.busy} · Closed ${card.turnedAwayBy.closed} · No staff ${card.turnedAwayBy.no_staff}`} />
        <Tile label="Visitors turned away" value={card.turnedAwayPct === null ? '-' : `${num(card.turnedAwayPct, 1)}%`} sub="Of everyone who reached a menu" light={light('turnedAwayPct', card.turnedAwayPct)} note={markNote('turnedAwayPct')} />
      </Section>

      <Section title="Service: how did we do?">
        <Tile label="Median delivery time" value={card.medianDeliveryMinutes === null ? '-' : `${num(card.medianDeliveryMinutes, 1)} min`} sub="Placed to delivered" light={light('medianDeliveryMinutes', card.medianDeliveryMinutes)} note={markNote('medianDeliveryMinutes')} />
        <Tile label="Acknowledged in time" value={card.ackWithinPct === null ? '-' : `${num(card.ackWithinPct, 1)}%`} sub="Within the acknowledgement limit" light={light('ackWithinPct', card.ackWithinPct)} note={markNote('ackWithinPct')} />
        <Tile label="Positive ratings" value={card.positivePct === null ? '-' : `${num(card.positivePct)}%`} sub={`${card.ratingsCount} rating${card.ratingsCount === 1 ? '' : 's'}`} light={light('positivePct', card.positivePct)} note={markNote('positivePct')} />
        <Tile label="Orders refunded" value={card.refundRatePct === null ? '-' : `${num(card.refundRatePct, 1)}%`} />
      </Section>

      <Section title="Value: what is it worth?">
        <Tile label="Sales" value={usd(card.orders > 0 ? card.sales : null)} sub="Items, after refunds" />
        <Tile label="Average order" value={usd(card.averageOrder)} />
        <Tile label="Dollars per round" value={usd(card.dollarsPerRound)} sub={noRounds ? 'Needs rounds' : undefined} light={light('dollarsPerRound', card.dollarsPerRound)} note={markNote('dollarsPerRound')} />
        <Tile label="Repeat patrons" value={card.repeatPct === null ? '-' : `${num(card.repeatPct)}%`} sub={`${card.patrons} patron${card.patrons === 1 ? '' : 's'} ordered`} light={light('repeatPct', card.repeatPct)} note={markNote('repeatPct')} />
      </Section>

      <Card className="border-2 bg-white p-5">
        <h3 className="text-xs font-black uppercase tracking-widest text-[#213147] mb-1">Week by week</h3>
        <p className="text-[10px] font-bold text-muted-foreground mb-3">Scans, orders and patrons turned away, with orders per 100 rounds. Last 8 weeks.</p>
        <div className="h-72 w-full" role="img" aria-label="Scans, orders and patrons turned away by week">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={weeks} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} width={36} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} width={36} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
              <Bar yAxisId="left" name="QR scans" dataKey="scans" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="left" name="Orders" dataKey="orders" fill="#213147" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="left" name="Turned away" dataKey="turnedAway" fill="#E50000" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" name="Orders per 100 rounds" type="monotone" dataKey="ordersPer100Rounds" stroke="#16a34a" strokeWidth={3} dot={{ r: 4 }} connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {canSetPassMarks && <PassMarksDialog open={marksOpen} onOpenChange={setMarksOpen} marks={marks} onSave={(m) => { onSavePassMarks(m); setMarksOpen(false); }} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[10px] font-black uppercase tracking-widest text-primary">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{children}</div>
    </section>
  );
}

function Tile({ label, value, sub, light, note }: { label: string; value: string; sub?: string; light?: Light; note?: string | null }) {
  return (
    <Card className="border-2 bg-white p-4 space-y-0.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">{label}</p>
        {light && <span className={cn('h-3 w-3 rounded-full shrink-0', LIGHT_STYLE[light])} role="img" aria-label={LIGHT_WORD[light]} title={LIGHT_WORD[light]} />}
      </div>
      <p className="text-2xl font-black text-[#213147] leading-tight">{value}</p>
      {sub && <p className="text-[10px] font-bold text-muted-foreground leading-snug">{sub}</p>}
      {note && <p className="text-[9px] font-black uppercase tracking-wide text-slate-400">{note}</p>}
    </Card>
  );
}

function PassMarksDialog({ open, onOpenChange, marks, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; marks: Partial<Record<MetricKey, number>>; onSave: (m: Partial<Record<MetricKey, number>>) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const start = () => setDraft(Object.fromEntries(PASS_MARK_METRICS.map(m => [m.key, marks[m.key] !== undefined ? String(marks[m.key]) : ''])));
  const save = () => {
    const out: Record<string, number> = {};
    PASS_MARK_METRICS.forEach(m => { const v = Number(draft[m.key]); if (draft[m.key]?.trim() && Number.isFinite(v) && v > 0) out[m.key] = v; });
    onSave(cleanPassMarks(out));
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) start(); onOpenChange(o); }}>
      <DialogContent closeClassName={CLOSE_ON_DARK} className="sm:max-w-[520px] max-h-[90dvh] flex flex-col gap-0 rounded-[2rem] p-0 overflow-hidden border-2 text-left" onOpenAutoFocus={start}>
        <DialogHeader className="shrink-0 p-6 bg-[#213147] text-white space-y-1">
          <DialogTitle className="font-headline font-black uppercase text-lg">Pass marks</DialogTitle>
          <DialogDescription className="text-[11px] font-medium text-white/70">What each number has to reach. A light shows green at the mark, amber within a fifth of it, red beyond. Leave a box empty for no light.</DialogDescription>
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-3">
          {PASS_MARK_METRICS.map(m => (
            <div key={m.key} className="grid grid-cols-[1fr_7rem] items-center gap-3">
              <Label htmlFor={`pm-${m.key}`} className="text-[10px] font-black uppercase leading-snug">
                {m.label} <span className="text-muted-foreground normal-case font-bold">({m.higherIsBetter ? 'at least' : 'at most'}{m.unit ? ` ${m.unit === '$' ? 'dollars' : m.unit === 'min' ? 'minutes' : 'percent'}` : ''})</span>
              </Label>
              <Input id={`pm-${m.key}`} inputMode="decimal" value={draft[m.key] ?? ''} onChange={(e) => setDraft(d => ({ ...d, [m.key]: e.target.value }))} className="h-10 border-2 font-bold text-right" />
            </div>
          ))}
        </div>
        <div className="shrink-0 p-4 border-t bg-white flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="h-10 border-2 font-black uppercase text-[10px] tracking-widest">Cancel</Button>
          <Button type="button" onClick={save} className="h-10 font-black uppercase text-[10px] tracking-widest">Save pass marks</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
