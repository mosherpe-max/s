'use client';

import { useMemo } from 'react';
import { collection } from 'firebase/firestore';
import Link from 'next/link';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Order, Seller, SolutionConfig } from '@/lib/types';
import type { SeasonRecord } from '@/lib/season-data';
import { cn } from '@/lib/utils';
import {
  PASS_MARK_METRICS, buildScorecard, cleanPassMarks, lightFor,
  type DemandDay, type Light, type MetricKey, type Scorecard,
} from '@/lib/pilot-scorecard';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const LIGHT_STYLE: Record<NonNullable<Light>, string> = { green: 'bg-green-500', amber: 'bg-amber-400', red: 'bg-red-500' };
const LIGHT_WORD: Record<NonNullable<Light>, string> = { green: 'Meets the pass mark', amber: 'Close to the pass mark', red: 'Below the pass mark' };

// The measures shown side by side, in reading order: exposure, orders, lost demand, service, value.
export const COMPARE_COLUMNS: { key: MetricKey; label: string; format: (v: number) => string }[] = [
  { key: 'scansPer100Rounds', label: 'Scans / 100 rounds', format: v => v.toFixed(1) },
  { key: 'ordersPer100Rounds', label: 'Orders / 100 rounds', format: v => v.toFixed(1) },
  { key: 'turnedAwayPct', label: 'Turned away', format: v => `${v.toFixed(1)}%` },
  { key: 'medianDeliveryMinutes', label: 'Median delivery', format: v => `${v.toFixed(1)} min` },
  { key: 'ackWithinPct', label: 'Acknowledged in time', format: v => `${v.toFixed(1)}%` },
  { key: 'positivePct', label: 'Positive ratings', format: v => `${Math.round(v)}%` },
  { key: 'dollarsPerRound', label: '$ / round', format: v => `$${v.toFixed(2)}` },
  { key: 'repeatPct', label: 'Repeat patrons', format: v => `${Math.round(v)}%` },
];

// Koop admin > Founding Scorecard: every founding course in one table, so the weeks of a pilot can be compared across courses
// and the June decision is a read of one screen. Each row is that course's own scorecard (same numbers as its Scorecard page),
// with a light against the pass marks set on that course.
export function FoundingScorecardHeader() {
  return (
    <TableHeader className="bg-slate-50">
      <TableRow>
        <TableHead className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Course</TableHead>
        <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Rounds</TableHead>
        <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Orders</TableHead>
        {COMPARE_COLUMNS.map(c => (
          <TableHead key={c.key} className="text-[10px] font-black uppercase tracking-widest text-right whitespace-normal leading-tight min-w-[5.5rem]">{c.label}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

export function FoundingScorecardTable({ sellers, orders, solutionConfig, mode, from, to }: {
  sellers: Seller[];
  orders: Order[];
  solutionConfig: SolutionConfig | null | undefined;
  mode: string;
  from: string;
  to: string;
}) {
  const ordersBySeller = useMemo(() => {
    const map = new Map<string, Order[]>();
    orders.forEach(o => { const list = map.get(o.sellerId); if (list) list.push(o); else map.set(o.sellerId, [o]); });
    return map;
  }, [orders]);

  return (
    <Card className="border-2 bg-white overflow-hidden">
      <Table>
        <FoundingScorecardHeader />
        <TableBody>
          {sellers.length === 0 ? (
            <TableRow><TableCell colSpan={3 + COMPARE_COLUMNS.length} className="py-16 text-center text-[10px] font-black uppercase text-muted-foreground">No courses to show</TableCell></TableRow>
          ) : sellers.map(seller => (
            <CourseRow key={seller.id} seller={seller} orders={ordersBySeller.get(seller.id) || []} solutionConfig={solutionConfig} mode={mode} from={from} to={to} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function CourseRow({ seller, orders, solutionConfig, mode, from, to }: {
  seller: Seller; orders: Order[]; solutionConfig: SolutionConfig | null | undefined; mode: string; from: string; to: string;
}) {
  const firestore = useFirestore();
  const demandQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', seller.id, 'demandDays') : null), [firestore, seller.id]);
  const { data: demandData } = useCollection<DemandDay>(demandQuery);
  const seasonQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', seller.id, 'seasonData') : null), [firestore, seller.id]);
  const { data: seasonData } = useCollection<SeasonRecord>(seasonQuery);

  const card = useMemo<Scorecard>(() => buildScorecard({
    orders,
    demandDays: (demandData || []).map(d => ({ date: d.date || d.id, scans: d.scans, byMode: d.byMode })),
    seasonRecords: seasonData || [],
    mode, from, to,
    dateOf: (o) => localDay(o.createdAt.toDate()),
    ackLimitSeconds: (m) => seller.orderThresholds?.[m]?.maxOrderAcknowledgeSeconds ?? solutionConfig?.orderThresholds?.[m]?.maxOrderAcknowledgeSeconds ?? 120,
  }), [orders, demandData, seasonData, mode, from, to, seller, solutionConfig]);

  return <CourseRowView seller={seller} card={card} mode={mode} />;
}

export function CourseRowView({ seller, card, mode }: { seller: Seller; card: Scorecard; mode: string }) {
  const marks = useMemo(() => cleanPassMarks(seller.pilotTargets), [seller.pilotTargets]);
  const offered = mode === 'All' || (seller.menuTypes || []).includes(mode);

  return (
    <TableRow className="hover:bg-slate-50/50">
      <TableCell className="px-5 py-3 min-w-[11rem]">
        <Link href={`/sellers/${seller.id}`} className="text-sm font-black uppercase text-[#213147] hover:underline">{seller.courseName || seller.id}</Link>
        <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{seller.city ? `${seller.city}${seller.state ? `, ${seller.state}` : ''}` : seller.type}</p>
      </TableCell>
      {!offered ? (
        <TableCell colSpan={2 + COMPARE_COLUMNS.length} className="text-center text-[10px] font-black uppercase text-muted-foreground opacity-60">Does not offer {mode}</TableCell>
      ) : (
        <>
          <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">{card.rounds.rounds === null ? <span title="No rounds entered">-</span> : card.rounds.rounds.toLocaleString('en-US')}</TableCell>
          <TableCell className="text-right font-mono font-black text-sm text-[#213147]">{card.orders.toLocaleString('en-US')}</TableCell>
          {COMPARE_COLUMNS.map(col => {
            const value = card[col.key] as number | null;
            const meta = PASS_MARK_METRICS.find(m => m.key === col.key)!;
            const light = lightFor(value, marks[col.key], meta.higherIsBetter);
            return (
              <TableCell key={col.key} className="text-right">
                <span className="inline-flex items-center justify-end gap-1.5 font-mono font-bold text-sm text-[#213147] whitespace-nowrap">
                  {light && <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', LIGHT_STYLE[light])} role="img" aria-label={LIGHT_WORD[light]} title={LIGHT_WORD[light]} />}
                  {value === null ? <span className="text-muted-foreground font-medium">-</span> : col.format(value)}
                </span>
              </TableCell>
            );
          })}
        </>
      )}
    </TableRow>
  );
}

// An order's day as the browser's local calendar day, the same way the venue's own Scorecard page does it.
function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
