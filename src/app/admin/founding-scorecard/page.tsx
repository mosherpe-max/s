'use client';

import { useMemo, useState } from 'react';
import { collection, doc, query, where, Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { Loader2, Target } from 'lucide-react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { Order, Seller, SolutionConfig } from '@/lib/types';
import { isDemoVenue } from '@/lib/koop-sales-report';
import { lastDays } from '@/lib/pilot-scorecard';
import { FoundingScorecardTable } from '@/components/founding-scorecard-table';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const RANGES = [
  { id: 7, label: 'Last 7 days' },
  { id: 28, label: 'Last 4 weeks' },
  { id: 84, label: 'Last 12 weeks' },
] as const;
const MODES = ['All', 'Clubhouse', 'Beverage Cart', 'Lane Delivery'] as const;

// Koop admin > Founding Scorecard: every course's pilot numbers side by side (see components/founding-scorecard-table).
export default function FoundingScorecardPage() {
  const firestore = useFirestore();
  const [days, setDays] = useState<number>(28);
  const [mode, setMode] = useState<string>('All');
  const [includeDemo, setIncludeDemo] = useState(false);

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const { from, to } = lastDays(todayKey, days);

  // Only the orders from the start of the longest range are loaded, then shared by every row.
  const loadFrom = lastDays(todayKey, 84).from;
  const ordersQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'orders'), where('createdAt', '>=', Timestamp.fromDate(new Date(`${loadFrom}T00:00:00`)))) : null),
    [firestore, loadFrom]
  );
  const { data: orders, isLoading: ordersLoading } = useCollection<Order>(ordersQuery);

  const sellersQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers') : null), [firestore]);
  const { data: sellers, isLoading: sellersLoading } = useCollection<Seller>(sellersQuery);
  const configRef = useMemoFirebase(() => (firestore ? doc(firestore, 'solution', 'config') : null), [firestore]);
  const { data: solutionConfig } = useDoc<SolutionConfig>(configRef);

  const courses = useMemo(
    () => (sellers || [])
      .filter(s => (includeDemo || !isDemoVenue(s.id)) && s.type === 'Golf Course')
      .sort((a, b) => (a.courseName || a.id).localeCompare(b.courseName || b.id)),
    [sellers, includeDemo]
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg"><Target className="h-6 w-6 text-primary" /></div>
        <div>
          <h1 className="text-xl font-black uppercase text-[#213147]">Founding Scorecard</h1>
          <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Every founding course side by side: reach, orders, lost demand, service and value</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
          {RANGES.map(r => (
            <Button key={r.id} type="button" size="sm" variant={days === r.id ? 'default' : 'ghost'} onClick={() => setDays(r.id)}
              className={cn('h-8 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg', days === r.id ? 'bg-[#213147] text-white' : 'text-slate-500')}>{r.label}</Button>
          ))}
        </div>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl flex-wrap">
          {MODES.map(m => (
            <Button key={m} type="button" size="sm" variant={mode === m ? 'default' : 'ghost'} onClick={() => setMode(m)}
              className={cn('h-8 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg', mode === m ? 'bg-[#213147] text-white' : 'text-slate-500')}>{m === 'All' ? 'All services' : m}</Button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground cursor-pointer">
          <Switch checked={includeDemo} onCheckedChange={setIncludeDemo} /> Include demo courses
        </label>
        <p className="text-[10px] font-bold text-muted-foreground">{from} to {to}</p>
      </div>

      {(ordersLoading || sellersLoading) ? (
        <div className="py-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary opacity-30" /></div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <FoundingScorecardTable sellers={courses} orders={orders || []} solutionConfig={solutionConfig} mode={mode} from={from} to={to} />
          </div>
          <p className="text-[10px] font-bold text-muted-foreground leading-relaxed max-w-3xl">
            Rates per 100 rounds use the rounds each course has entered (days without rounds are left out). A light shows only where a pass mark has been set on that course
            (open the course, then Scorecard, then Set pass marks). Open a course to see its full scorecard and week-by-week chart.
          </p>
        </>
      )}
    </div>
  );
}
