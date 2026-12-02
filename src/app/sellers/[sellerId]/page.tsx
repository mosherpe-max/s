
'use client';

import React, { useState, useMemo, useEffect, useRef, use } from 'react';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  query,
  where,
  updateDoc,
  serverTimestamp,
  deleteDoc,
  deleteField,
  writeBatch,
  arrayUnion
} from 'firebase/firestore';
import { useFirestore, useDoc, useCollection, useMemoFirebase, useUser, useAuth, useFirebaseApp } from '@/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  LayoutDashboard,
  UtensilsCrossed,
  Zap,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  Plus,
  Edit,
  Loader2,
  LogOut,
  Clock,
  DollarSign,
  Save,
  PanelLeft,
  ChevronRightSquare,
  Search,
  Trash2,
  Activity,
  Star,
  Smartphone,
  X,
  Building,
  ChevronLeft,
  GripVertical,
  ClipboardCheck,
  Menu,
  Image as LucideImage,
  AlertTriangle,
  RefreshCcw,
  MapPin,
  Mail,
  Timer,
  Lock,
  Info,
  Truck,
  Download,
  QrCode,
  Copy,
  Megaphone,
  Share2,
  FileText,
  Palette,
  CreditCard,
  CheckCircle2,
  Sparkles,
  Ban,
  SlidersHorizontal,
  Library,
  Receipt,
  FileSpreadsheet,
  Coins,
  TrendingUp,
  ThumbsUp,
  Target,
  ThumbsDown
} from 'lucide-react';
import Image from 'next/image';
import { CLOSE_ON_DARK, Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Label } from '@/components/ui/label';
import { cn, SUPER_ADMIN_ID, getNumericOrderId, AUTHORIZED_SERVICE_MODES, getDisplayNameFromEmail } from '@/lib/utils';
import { 
  isToday, 
  format, 
  subDays, 
  startOfDay, 
  differenceInMinutes, 
  differenceInSeconds,
  startOfMonth,
  startOfYear,
  addDays,
  addMonths
} from 'date-fns';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { StylizedKoopLogo } from '@/components/header';
import { PrintMarketingKit } from '@/components/print-marketing-kit';
import { ModifierManagement } from '@/components/modifier-management';
import { StarterItemPicker } from '@/components/starter-item-picker';
import { MenuCsvImport } from '@/components/menu-csv-import';
import { TipsReport } from '@/components/tips-report';
import { SeasonDataPanel } from '@/components/season-data-panel';
import { RatingsPanel } from '@/components/ratings-panel';
import { DashboardAttention, SatisfactionCard } from '@/components/dashboard-attention';
import { PilotScorecard } from '@/components/pilot-scorecard';
import type { MetricKey } from '@/lib/pilot-scorecard';
import { needsAttention } from '@/lib/ratings';
import { koopMonthlySales, missingRoundsMonth, type SeasonRecord } from '@/lib/season-data';
import { RefundOrder } from '@/components/refund-order-dialog';
import { ActiveOrdersPanel } from '@/components/active-orders-panel';
import { ModeStatusSwitches } from '@/components/mode-status-switches';
import { ImageUploadDropzone } from '@/components/image-upload-dropzone';
import { ScrollArea } from '@/components/ui/scroll-area';
import { categories } from '@/lib/types';
import type { MenuItem, Seller, Order, StaffMember, SolutionConfig, Venue, ModifierGroup, DailySalesLock } from '@/lib/types';
import {
  buildOrderDetailCsv, buildSalesReportCsv, filterSalesOrderRows, filterSalesRows, orderMoney, paymentLabel, summarizeDay, totalSalesOrderRows, totalSalesRows,
  type SalesReportRow,
  type SalesOrderRow, type SalesPaymentFilter,
} from '@/lib/sales-report';
import { REPORT_PRESETS, reportRange, type ReportPreset } from '@/lib/report-ranges';
import { percentWithin, resolveThresholds } from '@/lib/ops-stats';
import { LiveOperationsOverview, type ModeOverviewRow } from '@/components/live-operations-overview';
import { LOG_RANGES, logRangeStart, type LogRange } from '@/lib/log-range';
import { getTaxRate } from '@/lib/tax';
import { PatronList } from '@/components/patron-list';
import { isStaffUid } from '@/lib/staff-session';
import { stripeAttention } from '@/lib/stripe-readiness';
import { useRefreshStripeStatus } from '@/lib/use-refresh-stripe-status';
import { nextCategoryList } from '@/lib/category-visibility';
import { signOut } from 'firebase/auth';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  ComposedChart,
  Line,
  ReferenceLine
} from 'recharts';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

const staffSchema = z.object({
  name: z.string().min(2, 'Name required'),
  role: z.enum(['Staff', 'Manager']),
  pin: z.string().length(4, 'PIN must be 4 digits').regex(/^\d+$/, 'Numbers only'),
  isActive: z.boolean().default(true),
});

type StaffFormData = z.infer<typeof staffSchema>;

const itemSchema = z.object({
  name: z.string().min(2, 'Name required'),
  description: z.string().default(''),
  price: z.coerce.number().min(0),
  category: z.string().min(1, 'Category required'),
  isAvailable: z.boolean().default(true),
  imageUrl: z.string().default(''),
  availableOn: z.array(z.string()).default([]),
  featuredOn: z.array(z.string()).default([]),
  modifierGroupIds: z.array(z.string()).default([]),
});

type ItemFormData = z.infer<typeof itemSchema>;

function NavButton({ id, label, icon: Icon, active, onClick, sidebarOpen, badge, badgeLabel }: { 
  id: string, label: string, icon: any, active: boolean, onClick: (id: string) => void, sidebarOpen: boolean, badge?: number, badgeLabel?: string
}) {
  return (
    <button
      onClick={() => onClick(id)}
      className={cn(
        "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 group relative text-left",
        active ? "bg-primary/10 text-primary" : "text-slate-400 hover:bg-white/5 hover:text-white"
      )}
    >
      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-primary" : "group-hover:text-white")} />
      {sidebarOpen && <span className={cn("text-[10px] font-black uppercase tracking-widest leading-none", active ? "text-primary" : "")}>{label}</span>}
      {!!badge && badge > 0 && (
        <span
          aria-label={badgeLabel || `${badge} item${badge === 1 ? '' : 's'} waiting`}
          className={cn("bg-amber-500 text-white text-[9px] font-black rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center", sidebarOpen ? "ml-auto" : "absolute top-1 right-1")}
        >{badge}</span>
      )}
      {active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full" />}
    </button>
  );
}

const getModeColor = (mode: string) => {
  switch (mode) {
    case 'Beverage Cart': return '#E50000';
    case 'Clubhouse': return '#213147';
    case 'Lane Delivery': return '#4f46e5';
    default: return '#94a3b8';
  }
};

const MODE_KEY_BY_LABEL: Record<string, 'beverageCart' | 'clubhouse' | 'laneService'> = {
  'Beverage Cart': 'beverageCart',
  'Clubhouse': 'clubhouse',
  'Lane Delivery': 'laneService',
};

function SortableItem({ id, item, isFeatured, onToggleFeature, isUpsell, onToggleUpsell, onRemove }: {
  id: string,
  item: MenuItem,
  isFeatured: boolean,
  onToggleFeature: (id: string) => void,
  isUpsell: boolean,
  onToggleUpsell: (id: string) => void,
  onRemove: (id: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className="flex items-center justify-between p-3 bg-white border-2 rounded-xl group hover:border-primary/30 transition-all"
    >
      <div className="flex items-center gap-3">
        <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-primary transition-colors">
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-muted border shrink-0">
          {item.imageUrl && <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />}
        </div>
        <div className="text-left">
          <p className="text-[11px] font-black uppercase text-[#213147] leading-none mb-1">{item.name}</p>
          <p className="text-[9px] font-bold text-muted-foreground uppercase">${item.price.toFixed(2)}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={() => onToggleFeature(item.id)} className={cn("h-8 w-8 rounded-full", isFeatured ? "text-amber-500 hover:text-amber-600" : "text-slate-200 hover:text-amber-500")}>
          <Star className={cn("h-4 w-4", isFeatured && "fill-current")} />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onToggleUpsell(item.id)} className={cn("h-8 w-8 rounded-full", isUpsell ? "text-indigo-500 hover:text-indigo-600" : "text-slate-200 hover:text-indigo-500")}>
          <Sparkles className={cn("h-4 w-4", isUpsell && "fill-current")} />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onRemove(item.id)} className="h-8 w-8 rounded-full text-slate-200 hover:text-destructive">
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function VenueAdminPage({ params }: { params: Promise<{ sellerId: string }> }) {
  const { sellerId } = use(params);
  const firestore = useFirestore();
  const auth = useAuth();
  const firebaseApp = useFirebaseApp();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  // This is the signed-in venue admin dashboard. A signed-out visitor (e.g. an old
  // session that expired, or a phone that reopened here) gets the login screen
  // instead of an empty dashboard they can't use. A patron's anonymous session
  // counts as signed out here: it exists, but can't read any of this.
  useEffect(() => {
    if (!isUserLoading && (!user || user.isAnonymous || isStaffUid(user.uid))) router.replace('/login');
  }, [isUserLoading, user, router]);

  const [activeNav, setActiveNav] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pauseConfirmMode, setPauseConfirmMode] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null);
  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [logRange, setLogRange] = useState<LogRange>('today');
  const [pendingRefundsOnly, setPendingRefundsOnly] = useState(false);
  const [activeModeTab, setActiveModeTab] = useState('');
  const [isStaffFormOpen, setIsStaffFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isProcessingItemSave, setIsProcessingItemSave] = useState(false);
  const [isProcessingSave, setIsProcessingSave] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  // Sales Report filters: one service mode (or all) and a date range, defaulting to this month.
  const [salesMode, setSalesMode] = useState<string>('All');
  const [salesView, setSalesView] = useState<'summary' | 'orders'>('summary');
  const [salesPayment, setSalesPayment] = useState<SalesPaymentFilter>('All');
  const [salesFrom, setSalesFrom] = useState<string>(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [salesTo, setSalesTo] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [isConnectingStripe, setIsConnectingStripe] = useState(false);
  const { refresh: refreshStripeStatus, isRefreshing: isRefreshingStripe } = useRefreshStripeStatus();

  // Analytics State
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState<'7d' | 'month' | 'year'>('7d');
  const [analyticsMode, setAnalyticsMode] = useState<string>('All');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const sellerRef = useMemoFirebase(() => (firestore ? doc(firestore, 'sellers', sellerId) : null), [firestore, sellerId]);
  const { data: seller, isLoading: isSellerLoading } = useDoc<Seller>(sellerRef);

  const venueRef = useMemoFirebase(() => (firestore ? doc(firestore, 'venues', sellerId) : null), [firestore, sellerId]);
  const { data: venue, isLoading: isVenueLoading } = useDoc<Venue>(venueRef);

  const configRef = useMemoFirebase(() => (firestore ? doc(firestore, 'solution', 'config') : null), [firestore]);
  const { data: solutionConfig } = useDoc<SolutionConfig>(configRef);

  const ordersQuery = useMemoFirebase(() => (firestore ? query(collection(firestore, 'orders'), where('sellerId', '==', sellerId)) : null), [firestore, sellerId]);
  const { data: orders } = useCollection<Order>(ordersQuery);

  // Rounds and sales entered for the dollars-per-round chart; here only to show the "add last month's rounds" reminder.
  const seasonRecordsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', sellerId, 'seasonData') : null), [firestore, sellerId]);
  const { data: seasonRecords } = useCollection<SeasonRecord>(seasonRecordsQuery);

  const staffListQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', sellerId, 'staff') : null), [firestore, sellerId]);
  const { data: staffList } = useCollection<StaffMember>(staffListQuery);
  // Login PINs are kept apart from the staff records (patrons can read those); only the
  // venue admin can read this.
  const staffSecretsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', sellerId, 'staffSecrets') : null), [firestore, sellerId]);
  const { data: staffSecrets } = useCollection<{ id: string; pin: string }>(staffSecretsQuery);
  const staffPins = useMemo(() => {
    const pins: Record<string, string> = {};
    (staffList || []).forEach(s => { if (s.pin) pins[s.id] = s.pin; });
    (staffSecrets || []).forEach(s => { pins[s.id] = s.pin; });
    return pins;
  }, [staffList, staffSecrets]);

  const menuItemsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'sellers', sellerId, 'menuItems') : null), [firestore, sellerId]);
  const { data: menuItems } = useCollection<MenuItem>(menuItemsQuery);

  const modifierGroupsQuery = useMemoFirebase(() => (
    firestore ? query(collection(firestore, 'modifier_groups'), where('sellerId', '==', sellerId)) : null
  ), [firestore, sellerId]);
  const { data: modifierGroups } = useCollection<ModifierGroup>(modifierGroupsQuery);

  // Items staff have 86'd (temporarily out of stock), across any mode.
  const outOfStockItems = useMemo(() => {
    return (menuItems || []).filter(i => i.outOfStockModes && i.outOfStockModes.length > 0);
  }, [menuItems]);

  const handleRestock = (item: MenuItem, mode: string) => {
    if (!firestore) return;
    const itemRef = doc(firestore, 'sellers', sellerId, 'menuItems', item.id);
    updateDoc(itemRef, { outOfStockModes: (item.outOfStockModes || []).filter(m => m !== mode) }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: itemRef.path,
        operation: 'update',
        requestResourceData: { outOfStockModes: mode },
      } satisfies SecurityRuleContext));
    });
  };

  // Toast the moment a NEW item goes out of stock while this dashboard is
  // open - the persistent card below covers "shows up on their dashboard"
  // even when they're not looking at it live.
  const prevOutOfStockIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const currentIds = new Set(outOfStockItems.map(i => i.id));
    if (prevOutOfStockIdsRef.current) {
      for (const item of outOfStockItems) {
        if (!prevOutOfStockIdsRef.current.has(item.id)) {
          toast({ variant: 'destructive', title: '86\'d by Staff', description: `${item.name} was just marked out of stock.` });
        }
      }
    }
    prevOutOfStockIdsRef.current = currentIds;
  }, [outOfStockItems, toast]);

  const analyticsData = useMemo(() => {
    if (!orders || !seller) return { dailyRevenue: [], modes: [], realTimeOperations: {} };
    
    const modes = (seller.menuTypes || []).filter(m => AUTHORIZED_SERVICE_MODES.includes(m));
    const now = new Date();
    
    const dailyRevenue = Array.from({ length: 7 }, (_, i) => {
      const date = subDays(startOfDay(now), 6 - i);
      const dayLabel = format(date, 'MMM d');
      const dayData: any = { name: dayLabel };
      modes.forEach(mode => {
        const modeOrders = orders.filter(o => o.menuType === mode && o.status === 'Delivered' && o.createdAt && format(o.createdAt.toDate(), 'MMM d') === dayLabel);
        dayData[mode] = modeOrders.reduce((sum, o) => sum + (o.total - (o.serviceFee || 0)), 0);
      });
      return dayData;
    });

    const realTimeOperations: Record<string, any> = {};
    modes.forEach(mode => {
      const modeOrdersToday = orders.filter(o => o.menuType === mode && o.createdAt && isToday(o.createdAt.toDate()));
      const deliveredToday = modeOrdersToday.filter(o => o.status === 'Delivered');
      
      // Each limit falls back on its own, so a venue that only overrode one of them still
      // gets Koop's default for the others.
      const thresholds = resolveThresholds(seller.orderThresholds?.[mode], solutionConfig?.orderThresholds?.[mode]);
      
      const acknowledged = modeOrdersToday.filter(o => o.acknowledgedAt);
      const ackSeconds = acknowledged.map(o => differenceInSeconds(o.acknowledgedAt!.toDate(), o.createdAt.toDate()));
      const avgAck = ackSeconds.length > 0 ? ackSeconds.reduce((sum, v) => sum + v, 0) / ackSeconds.length : 0;
      const exceedMaxAckCount = ackSeconds.filter(v => v > thresholds.maxOrderAcknowledgeSeconds).length;

      const fulfilled = deliveredToday.filter(o => o.deliveredAt);
      const durMinutes = fulfilled.map(o => differenceInMinutes(o.deliveredAt!.toDate(), o.createdAt.toDate()));
      const avgDuration = durMinutes.length > 0 ? durMinutes.reduce((sum, v) => sum + v, 0) / durMinutes.length : 0;
      const exceedWarnCount = durMinutes.filter(v => v > thresholds.warningOrderProcessingMinutes).length;
      const exceedMaxCount = durMinutes.filter(v => v > thresholds.maxOrderProcessingMinutes).length;

      realTimeOperations[mode] = {
        avgAck: Math.round(avgAck),
        exceedMaxAckCount,
        // Share of today's orders inside the max setting, and that setting, for the card
        ackWithinPct: percentWithin(ackSeconds, thresholds.maxOrderAcknowledgeSeconds),
        ackMaxSeconds: thresholds.maxOrderAcknowledgeSeconds,
        durWithinPct: percentWithin(durMinutes, thresholds.maxOrderProcessingMinutes),
        durMaxMinutes: thresholds.maxOrderProcessingMinutes,
        // Counts behind the percentages, so the all-modes figure is weighted by orders
        ackTotal: ackSeconds.length,
        ackWithinCount: ackSeconds.length - exceedMaxAckCount,
        durTotal: durMinutes.length,
        durWithinCount: durMinutes.length - exceedMaxCount,
        avgDuration: parseFloat(avgDuration.toFixed(1)),
        exceedWarnCount,
        exceedMaxCount,
        orderCount: modeOrdersToday.length,
        totalNetRevenue: modeOrdersToday.reduce((sum, o) => sum + (o.total - (o.serviceFee || 0)), 0),
        activeStaff: staffList?.filter(s => s.activeMode === mode).map(s => s.name) || []
      };
    });

    return { dailyRevenue, modes, realTimeOperations };
  }, [orders, seller, staffList, solutionConfig]);

  const ackTargetPercent = solutionConfig?.ackTargetPercent ?? 90;

  const analyticsTimeframeData = useMemo(() => {
    if (!orders || !seller) return { revenue: [], acknowledgement: [], ackSummary: null as null | { pct: number; avgSeconds: number; count: number }, duration: [], modes: [] };
    
    const now = new Date();
    let interval: { start: Date, end: Date };
    let formatStr: string;
    let step: 'day' | 'month';

    if (analyticsTimeframe === '7d') {
      interval = { start: subDays(startOfDay(now), 6), end: now };
      formatStr = 'MMM d';
      step = 'day';
    } else if (analyticsTimeframe === 'month') {
      interval = { start: startOfMonth(now), end: now };
      formatStr = 'MMM d';
      step = 'day';
    } else {
      interval = { start: startOfYear(now), end: now };
      formatStr = 'MMM';
      step = 'month';
    }

    const labels: { label: string, date: Date }[] = [];
    let curr = new Date(interval.start);
    if (step === 'day') {
      while (curr <= interval.end) {
        labels.push({ label: format(curr, formatStr), date: new Date(curr) });
        curr = addDays(curr, 1);
      }
    } else {
      while (curr <= interval.end) {
        labels.push({ label: format(curr, formatStr), date: new Date(curr) });
        curr = addMonths(curr, 1);
      }
    }

    const modes = (seller.menuTypes || []).filter(m => AUTHORIZED_SERVICE_MODES.includes(m));

    const revenueData = labels.map(({ label, date }) => {
      const data: any = { name: label };
      const dayStart = startOfDay(date);
      const dayEnd = step === 'day' ? addDays(dayStart, 1) : addMonths(dayStart, 1);
      
      const filteredOrders = orders.filter(o => 
        o.status === 'Delivered' && 
        o.createdAt && 
        o.createdAt.toDate() >= dayStart && 
        o.createdAt.toDate() < dayEnd
      );
      
      if (analyticsMode === 'All') {
        modes.forEach(mode => {
          const modeOrders = filteredOrders.filter(o => o.menuType === mode);
          data[mode] = modeOrders.reduce((sum, o) => sum + (o.total - (o.serviceFee || 0)), 0);
        });
      } else {
        const modeOrders = filteredOrders.filter(o => o.menuType === analyticsMode);
        data[analyticsMode] = modeOrders.reduce((sum, o) => sum + (o.total - (o.serviceFee || 0)), 0);
      }
      return data;
    });

    // Share of acknowledged orders answered within the venue's max acknowledge time, per
    // period and overall. Based on acknowledged orders, the same basis as the average.
    let ackTotal = 0;
    let ackWithinTotal = 0;
    let ackSecondsTotal = 0;
    const ackData = labels.map(({ label, date }) => {
      const data: any = { name: label };
      const dayStart = startOfDay(date);
      const dayEnd = step === 'day' ? addDays(dayStart, 1) : addMonths(dayStart, 1);
      
      const targetModes = analyticsMode === 'All' ? modes : [analyticsMode];
      
      const filteredOrders = orders.filter(o => 
        targetModes.includes(o.menuType) && 
        o.createdAt && 
        o.createdAt.toDate() >= dayStart && 
        o.createdAt.toDate() < dayEnd
      );
      
      const ackOrders = filteredOrders.filter(o => o.acknowledgedAt);
      const ackSeconds = ackOrders.map(o => differenceInSeconds(o.acknowledgedAt!.toDate(), o.createdAt.toDate()));
      const secondsSum = ackSeconds.reduce((sum, v) => sum + v, 0);
      
      const thresholds = seller.orderThresholds || {};
      const withinCount = ackOrders.filter((o, i) => {
        const modeT = thresholds[o.menuType]?.maxOrderAcknowledgeSeconds ?? solutionConfig?.orderThresholds?.[o.menuType]?.maxOrderAcknowledgeSeconds ?? 120;
        return ackSeconds[i] <= modeT;
      }).length;

      ackTotal += ackOrders.length;
      ackWithinTotal += withinCount;
      ackSecondsTotal += secondsSum;

      data.avgSeconds = ackOrders.length > 0 ? Math.round(secondsSum / ackOrders.length) : 0;
      // null (not 0) when nothing was acknowledged, so the line leaves a gap instead of dropping to 0%
      data.withinPct = ackOrders.length > 0 ? Math.round((withinCount / ackOrders.length) * 1000) / 10 : null;
      data.ackCount = ackOrders.length;
      return data;
    });
    const ackSummary = ackTotal > 0
      ? { pct: Math.round((ackWithinTotal / ackTotal) * 1000) / 10, avgSeconds: Math.round(ackSecondsTotal / ackTotal), count: ackTotal }
      : null;

    const durData = labels.map(({ label, date }) => {
      const data: any = { name: label };
      const dayStart = startOfDay(date);
      const dayEnd = step === 'day' ? addDays(dayStart, 1) : addMonths(dayStart, 1);
      
      const targetModes = analyticsMode === 'All' ? modes : [analyticsMode];
      
      const filteredOrders = orders.filter(o => 
        targetModes.includes(o.menuType) && 
        o.status === 'Delivered' &&
        o.deliveredAt &&
        o.createdAt && 
        o.createdAt.toDate() >= dayStart && 
        o.createdAt.toDate() < dayEnd
      );
      
      const avgDur = filteredOrders.length > 0 ? filteredOrders.reduce((sum, o) => sum + differenceInMinutes(o.deliveredAt!.toDate(), o.createdAt.toDate()), 0) / filteredOrders.length : 0;
      
      const thresholds = seller.orderThresholds || {};
      const exceedWarn = filteredOrders.filter(o => {
        const modeT = thresholds[o.menuType]?.warningOrderProcessingMinutes ?? solutionConfig?.orderThresholds?.[o.menuType]?.warningOrderProcessingMinutes ?? 15;
        return differenceInMinutes(o.deliveredAt!.toDate(), o.createdAt.toDate()) > modeT;
      }).length;
      
      const exceedMax = filteredOrders.filter(o => {
        const modeT = thresholds[o.menuType]?.maxOrderProcessingMinutes || 25;
        return differenceInMinutes(o.deliveredAt!.toDate(), o.createdAt.toDate()) > modeT;
      }).length;

      data.avgMinutes = parseFloat(avgDur.toFixed(1));
      data.exceedWarn = exceedWarn;
      data.exceedMax = exceedMax;
      return data;
    });

    return { revenue: revenueData, acknowledgement: ackData, ackSummary, duration: durData, modes };
  }, [orders, seller, analyticsTimeframe, analyticsMode, solutionConfig]);

  const dailySalesLocksQuery = useMemoFirebase(() => (
    firestore ? collection(firestore, 'sellers', sellerId, 'dailySalesLocks') : null
  ), [firestore, sellerId]);
  const { data: dailySalesLocks } = useCollection<DailySalesLock>(dailySalesLocksQuery);

  // What an order is worth to the venue (see orderMoney in lib/sales-report.ts): Koop's cut and, for card orders,
  // Stripe's processing fee are both taken out. The fee Stripe actually charged is on the order once the payment
  // has completed; an order without it uses Koop's estimate of Stripe's rate.
  const cardFeeEstimate = {
    percent: solutionConfig?.stripeFeePercent ?? 2.9,
    fixedCents: solutionConfig?.stripeFeeFixed ?? 30,
  };
  const moneyFor = (order: Order) => orderMoney(order, (venue?.solutionFeeFixed || 0) / 100, cardFeeEstimate);

  // One row per (day, service mode) for the venue's own bookkeeping - net
  // payout (Koop's cut excluded), tax, and tip broken out separately.
  // Today is always computed live so the report updates as orders come in;
  // any earlier day already present in dailySalesLocks uses those frozen
  // numbers instead of recomputing them, so a later change to
  // solutionFeeFixed (or an order edited after the fact) can never
  // silently rewrite a day the venue already logged in their own books.
  const dailySalesReport = useMemo(() => {
    if (!orders || !seller) return { rows: [] as SalesReportRow[], pendingLocks: [] as Omit<DailySalesLock, 'lockedAt'>[] };
    const modes = (seller.menuTypes || []).filter(m => AUTHORIZED_SERVICE_MODES.includes(m));
    const delivered = orders.filter(o => o.status === 'Delivered' && o.createdAt);
    const todayKey = format(new Date(), 'yyyy-MM-dd');

    const byDayMode = new Map<string, Order[]>();
    delivered.forEach(o => {
      const dateKey = format(o.createdAt.toDate(), 'yyyy-MM-dd');
      const key = `${dateKey}__${o.menuType}`;
      if (!byDayMode.has(key)) byDayMode.set(key, []);
      byDayMode.get(key)!.push(o);
    });

    // Always show today for every active mode, even with zero orders yet,
    // so the report visibly reflects the running day.
    modes.forEach(mode => {
      const key = `${todayKey}__${mode}`;
      if (!byDayMode.has(key)) byDayMode.set(key, []);
    });

    const lockByKey = new Map((dailySalesLocks || []).map(l => [`${l.date}__${l.menuType}`, l]));
    const pendingLocks: Omit<DailySalesLock, 'lockedAt'>[] = [];

    const rows: SalesReportRow[] = Array.from(byDayMode.entries()).map(([key, dayOrders]) => {
      const [dateKey, menuType] = key.split('__');
      const isCurrentDay = dateKey === todayKey;
      const lock = lockByKey.get(key);
      // Refunds are counted live, even on a locked day: one can come after the day was frozen.
      const refunds = dayOrders.reduce((sum, o) => sum + moneyFor(o).refunded, 0);
      const day = summarizeDay(dayOrders, moneyFor);
      const round2 = (n: number) => Math.round(n * 100) / 100;

      if (lock) {
        // A day locked before the summary had these columns is worked out from its orders instead.
        const full = lock.sales !== undefined && lock.totalCollected !== undefined && lock.fees !== undefined && lock.depositGross !== undefined;
        const src = full ? { sales: lock.sales!, totalCollected: lock.totalCollected!, fees: lock.fees!, depositGross: lock.depositGross!, nonCardOrders: lock.nonCardOrders ?? 0 } : day;
        return {
          date: dateKey, menuType, orderCount: lock.orderCount, sales: src.sales, refunds, tax: lock.tax, tip: lock.tip,
          totalCollected: src.totalCollected, fees: src.fees, deposit: round2(src.depositGross - refunds),
          feesEstimated: !!lock.cardFeesEstimated, nonCardOrders: src.nonCardOrders, isLocked: true, isToday: false,
        };
      }

      // A past day with real order data and no lock yet gets queued to be
      // frozen in Firestore - never today, which is still accruing orders.
      if (!isCurrentDay && dayOrders.length > 0) {
        pendingLocks.push({
          sellerId, date: dateKey, menuType, netPayout: day.netPayout, cardFees: day.cardFees, cardFeesEstimated: day.feesEstimated, tax: day.tax, tip: day.tip, orderCount: day.orderCount,
          sales: day.sales, totalCollected: day.totalCollected, fees: day.fees, depositGross: day.depositGross, nonCardOrders: day.nonCardOrders,
        });
      }
      return {
        date: dateKey, menuType, orderCount: day.orderCount, sales: day.sales, refunds, tax: day.tax, tip: day.tip,
        totalCollected: day.totalCollected, fees: day.fees, deposit: round2(day.depositGross - refunds),
        feesEstimated: day.feesEstimated, nonCardOrders: day.nonCardOrders, isLocked: false, isToday: isCurrentDay,
      };
    });

    rows.sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : AUTHORIZED_SERVICE_MODES.indexOf(a.menuType) - AUTHORIZED_SERVICE_MODES.indexOf(b.menuType)));

    return { rows, pendingLocks };
  }, [orders, seller, venue, solutionConfig, dailySalesLocks, sellerId]);

  // Writes each newly-computed past day's lock exactly once - only days
  // missing from dailySalesLocks are ever queued above. If two sessions
  // somehow race to lock the same day, the loser's create request is
  // quietly rejected by the immutability rule in firestore.rules (the
  // winner already wrote identical numbers), so it's safe to ignore here.
  useEffect(() => {
    if (!firestore || dailySalesReport.pendingLocks.length === 0) return;
    dailySalesReport.pendingLocks.forEach(lock => {
      const lockId = `${lock.date}__${lock.menuType.replace(/\s+/g, '_')}`;
      const lockRef = doc(firestore, 'sellers', sellerId, 'dailySalesLocks', lockId);
      setDoc(lockRef, { ...lock, lockedAt: serverTimestamp() }).catch(() => {});
    });
  }, [firestore, sellerId, dailySalesReport.pendingLocks]);

  // NOTE: hooks must stay above the loading early return further down this component.
  // Fulfillment Log rows: the chosen date range, then the search, newest first.
  // Orders a staff member has asked to have refunded that the venue admin hasn't answered yet, whatever the date range.
  // Thumbs-down ratings nobody has followed up on yet (the count on the Ratings menu item).
  const ratingsToFollowUp = useMemo(() => needsAttention(orders || []).length, [orders]);

  const pendingRefundRequests = useMemo(
    () => (orders || []).filter(o => o.refundRequest?.status === 'Requested'),
    [orders]
  );

  const roundsReminder = useMemo(() => {
    const koop = koopMonthlySales((orders || []).filter(o => o.createdAt).map(o => ({
      date: format(o.createdAt.toDate(), 'yyyy-MM-dd'), menuType: o.menuType, status: o.status, subtotal: o.subtotal || 0,
      total: o.total || 0, refundedAmount: o.refundedAmount, isDemoSeed: (o as Order & { isDemoSeed?: boolean }).isDemoSeed,
    })));
    return missingRoundsMonth(seasonRecords || [], koop) ? 1 : 0;
  }, [orders, seasonRecords]);

  const fulfillmentLogOrders = useMemo(() => {
    const start = logRangeStart(logRange).getTime();
    const term = orderSearchTerm.toLowerCase();
    return (orders || [])
      .filter(o => o.createdAt && (pendingRefundsOnly && pendingRefundRequests.length > 0 ? o.refundRequest?.status === 'Requested' : o.createdAt.toMillis() >= start))
      .filter(o => o.customerName.toLowerCase().includes(term) || getNumericOrderId(o.id).includes(orderSearchTerm))
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  }, [orders, logRange, orderSearchTerm, pendingRefundsOnly, pendingRefundRequests]);

  // The report as the venue has filtered it: chosen service mode and date range, with a
  // total for each dollar column. Dates are 'yyyy-MM-dd', so plain string comparison
  // orders them correctly.
  const salesReportView = useMemo(() => {
    const rows = filterSalesRows(dailySalesReport.rows, salesMode, salesFrom, salesTo);
    return { rows, totals: totalSalesRows(rows) };
  }, [dailySalesReport.rows, salesMode, salesFrom, salesTo]);

  // One line per delivered order, for matching card deposits and for audit. Net payout is
  // worked out the same way as the daily rows (from the venue's current fee setting).
  const salesOrderRows = useMemo<SalesOrderRow[]>(() => {
    return (orders || [])
      .filter(o => o.status === 'Delivered' && o.createdAt)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
      .map(o => {
        const placed = o.createdAt.toDate();
        const money = moneyFor(o);
        return {
          orderNumber: getNumericOrderId(o.id),
          orderId: o.id,
          date: format(placed, 'yyyy-MM-dd'),
          time: format(placed, 'h:mm a'),
          menuType: o.menuType,
          paymentMethod: o.paymentMethod || '',
          stripePaymentIntentId: o.stripePaymentIntentId || '',
          subtotal: o.subtotal || 0,
          tax: money.afterRefund.tax,
          tip: money.afterRefund.tip,
          convenienceFee: o.serviceFee || 0,
          netPayout: money.afterRefund.netPayout,
          cardFee: money.cardFee,
          cardFeeEstimated: money.cardFeeEstimated,
          deposit: money.afterRefund.deposit,
          refunded: money.refunded,
          totalCollected: o.total || 0,
        };
      });
  }, [orders, venue, solutionConfig]);

  const salesOrderView = useMemo(() => {
    const rows = filterSalesOrderRows(salesOrderRows, salesMode, salesFrom, salesTo, salesPayment);
    return { rows, totals: totalSalesOrderRows(rows) };
  }, [salesOrderRows, salesMode, salesFrom, salesTo, salesPayment]);

  const setSalesPreset = (preset: ReportPreset) => {
    const { from, to } = reportRange(preset);
    setSalesFrom(from);
    setSalesTo(to);
  };

  const handleDownloadSalesReport = () => {
    const isOrders = salesView === 'orders';
    const csv = isOrders
      ? buildOrderDetailCsv(salesOrderView.rows, salesOrderView.totals, salesMode)
      : buildSalesReportCsv(salesReportView.rows, salesReportView.totals, salesMode);
    const count = isOrders ? salesOrderView.rows.length : salesReportView.rows.length;
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    const venueName = (seller?.courseName || 'Venue').replace(/[^a-z0-9]+/gi, '_');
    const modePart = salesMode === 'All' ? 'All_Modes' : salesMode.replace(/\s+/g, '_');
    const paymentPart = isOrders && salesPayment !== 'All' ? `_${salesPayment.replace(/\s+/g, '_')}` : '';
    link.href = url;
    link.download = `${venueName}_${isOrders ? 'Order_Detail' : 'Sales_Report'}_${modePart}${paymentPart}_${salesFrom || 'start'}_to_${salesTo || 'today'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    toast({
      title: isOrders ? 'Order Detail Downloaded' : 'Sales Report Downloaded',
      description: isOrders ? `${count} order${count === 1 ? '' : 's'} included.` : `${count} day${count === 1 ? '' : 's'} included.`,
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), 
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (seller && !activeModeTab) {
      const modes = (seller.menuTypes || []).filter(m => AUTHORIZED_SERVICE_MODES.includes(m));
      if (modes.length > 0) setActiveModeTab(modes[0]);
    }
  }, [seller, activeModeTab]);

  const onSaveStaff = async (data: StaffFormData) => {
    if (!firestore || !sellerId) return;
    const id = editingStaff?.id || Math.random().toString(36).substr(2, 9);
    // Two people with the same PIN couldn't be told apart at login.
    const pinTaken = Object.entries(staffPins).some(([staffId, pin]) => staffId !== id && pin === data.pin);
    if (pinTaken) {
      staffForm.setError('pin', { message: 'Another staff member already uses this PIN' });
      toast({ variant: 'destructive', title: 'PIN Already In Use', description: 'Pick a different 4-digit PIN.' });
      return;
    }
    setIsProcessingSave(true);
    const docRef = doc(firestore, 'sellers', sellerId, 'staff', id);
    const secretRef = doc(firestore, 'sellers', sellerId, 'staffSecrets', id);
    const { pin, ...staffFields } = data;
    // The PIN goes to the private staffSecrets record; any PIN still on the staff record is cleared.
    const payload = { ...staffFields, id, createdAt: editingStaff?.createdAt || serverTimestamp(), pin: deleteField() };

    const batch = writeBatch(firestore);
    batch.set(docRef, payload, { merge: true });
    batch.set(secretRef, { pin, updatedAt: serverTimestamp() }, { merge: true });
    batch.commit()
      .then(() => { 
        setIsStaffFormOpen(false); 
        setIsProcessingSave(false); 
        toast({ title: editingStaff ? "Staff Updated" : "Staff Added" }); 
      })
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: editingStaff ? 'update' : 'create',
          requestResourceData: staffFields,
        } satisfies SecurityRuleContext));
        setIsProcessingSave(false);
      });
  };

  const onSaveItem = async (data: ItemFormData) => {
    if (!firestore || !sellerId) return;
    setIsProcessingItemSave(true);
    const menuItemsCol = collection(firestore, 'sellers', sellerId, 'menuItems');

    if (editingItem) {
      const docRef = doc(menuItemsCol, editingItem.id);
      const payload = {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        isAvailable: data.isAvailable,
        imageUrl: data.imageUrl,
        modifierGroupIds: data.modifierGroupIds,
        updatedAt: serverTimestamp(),
      };
      updateDoc(docRef, payload)
        .then(() => {
          setIsItemFormOpen(false);
          setIsProcessingItemSave(false);
          toast({ title: "Product Updated" });
        })
        .catch(() => {
          toast({ variant: 'destructive', title: 'Update Failed', description: 'Sign in as the venue owner or admin to change menu items.' });
          setIsProcessingItemSave(false);
        });
    } else {
      const payload = {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category,
        isAvailable: data.isAvailable,
        imageUrl: data.imageUrl,
        rank: menuItems?.length ?? 0,
        availableOn: [],
        featuredOn: [],
        upsellEligible: [],
        modifierGroupIds: data.modifierGroupIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      addDoc(menuItemsCol, payload)
        .then(() => {
          setIsItemFormOpen(false);
          setIsProcessingItemSave(false);
          toast({ title: "Product Added", description: "Assign it to a service mode from the Service Modes tab to make it orderable." });
        })
        .catch(() => {
          toast({ variant: 'destructive', title: 'Create Failed', description: 'Sign in as the venue owner or admin to add menu items.' });
          setIsProcessingItemSave(false);
        });
    }
  };

  // The Koop admin's pass marks for the Founding Member scorecard (see lib/pilot-scorecard).
  const handleSavePassMarks = (marks: Partial<Record<MetricKey, number>>) => {
    if (!firestore || !sellerId) return;
    updateDoc(doc(firestore, 'sellers', sellerId), { pilotTargets: marks, updatedAt: serverTimestamp() })
      .then(() => toast({ title: 'Pass marks saved' }))
      .catch(() => toast({ variant: 'destructive', title: 'Could not save', description: 'The pass marks were not saved. Please try again.' }));
  };

  const handleUpdateField = (field: string, value: any) => {
    if (!firestore || !sellerId) return;
    const docRef = doc(firestore, 'sellers', sellerId);
    updateDoc(docRef, { [field]: value, updatedAt: serverTimestamp() }).catch(async (error) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: { [field]: value },
      } satisfies SecurityRuleContext));
    });
  };

  // Saves one service mode's sales tax rate. A blank entry puts the mode back on the
  // venue-wide default; anything else must be a percentage from 0 to 100 (0 = no tax).
  const handleUpdateTaxRate = (mode: string, raw: string, input: HTMLInputElement) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      handleUpdateField(`taxRates.${mode}`, deleteField());
      return;
    }
    const value = Number(trimmed);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      toast({ variant: 'destructive', title: 'Check the Tax Rate', description: 'Enter a percentage from 0 to 100 (0 means no tax).' });
      input.value = String(getTaxRate(seller, mode));
      return;
    }
    handleUpdateField(`taxRates.${mode}`, Math.round(value * 100) / 100);
  };

  const getPausedFieldForMode = (mode: string) => (
    mode === 'Beverage Cart' ? 'bevcartPausedByStaff' : mode === 'Clubhouse' ? 'clubhousePausedByStaff' : 'lanedeliveryPausedByStaff'
  );

  // Mirrors the staff terminals' own pause control (same confirm-to-pause,
  // no-confirm-to-resume pattern) so the venue admin can proactively stop
  // new orders for a mode from their own dashboard, not just clear a pause
  // staff or auto-throttle already started.
  const confirmPauseMode = () => {
    if (pauseConfirmMode) {
      handleUpdateField(getPausedFieldForMode(pauseConfirmMode), true);
    }
    setPauseConfirmMode(null);
  };

  // Deleting a menu item always goes through the confirmation popup first.
  const confirmDeleteItem = () => {
    const item = itemToDelete;
    setItemToDelete(null);
    if (!item || !firestore) return;
    const docRef = doc(firestore, 'sellers', sellerId, 'menuItems', item.id);
    deleteDoc(docRef)
      .then(() => toast({ title: 'Menu Item Deleted', description: `${item.name} was removed from your menu.` }))
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' } satisfies SecurityRuleContext));
      });
  };

  // Turns a menu category on or off for one service mode, for patrons. Items stay in the
  // catalog; the category (and its items, including under Featured and the upsell) just
  // isn't shown on that mode while it is off.
  const handleToggleCategoryOnMode = (mode: string, category: string, visible: boolean) => {
    const allCategories = categories.filter(c => c !== 'Featured');
    const next = nextCategoryList(seller?.categoryVisibility?.[mode], allCategories, category, visible);
    if (next === null) return;
    handleUpdateField(`categoryVisibility.${mode}`, next === 'reset' ? deleteField() : next);
  };

  const handleConnectStripe = async () => {
    if (!firebaseApp || !sellerId) return;
    setIsConnectingStripe(true);
    try {
      const functions = getFunctions(firebaseApp, 'us-central1');
      const initOnboarding = httpsCallable(functions, 'initializeVenueStripeOnboarding');
      const result = await initOnboarding({ venueId: sellerId });
      const data = result.data as { url: string };
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No onboarding URL returned.');
      }
    } catch (e: any) {
      console.error('Stripe Onboarding Error:', e);
      toast({ variant: 'destructive', title: 'Connection Failed', description: e.message || 'Unable to start Stripe onboarding.' });
      setIsConnectingStripe(false);
    }
  };

  const handleLogout = async () => { if (!auth) return; try { await signOut(auth); } finally { router.replace('/login'); } };

  const handleShareStaffLink = async () => {
    const url = `${baseUrl}/sellers/${sellerId}/staff-login`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${seller?.courseName || 'Koop'} Staff Login`, url });
      } catch (e) {
        // User cancelled the share sheet - not an error worth surfacing.
      }
    } else {
      navigator.clipboard.writeText(url);
      toast({ title: "Link Copied", description: "Sharing isn't available on this device, so the link was copied instead." });
    }
  };

  const handleDownloadPatronQr = async () => {
    if (!seller?.qrSecret) {
      toast({ variant: "destructive", title: "Access Key Missing" });
      return;
    }
    const url = `${baseUrl}/sellers/${sellerId}/order?key=${seller.qrSecret}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=2000x2000&data=${encodeURIComponent(url)}&ecc=H`;
    setIsDownloading(true);
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${seller?.courseName?.replace(/\s+/g, '_')}_Patron_Menu_QR.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      toast({ title: "Menu QR Downloaded" });
    } catch (e) {
      toast({ variant: "destructive", title: "Download Failed" });
    } finally {
      setIsDownloading(false);
    }
  };

  const staffForm = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: { name: '', role: 'Staff', pin: '', isActive: true }
  });

  const itemForm = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: { name: '', description: '', price: 0, category: '', isAvailable: true, availableOn: [], featuredOn: [], modifierGroupIds: [] }
  });

  const handleToggleItemInMode = (itemId: string, mode: string, action: 'add' | 'remove') => {
    if (!firestore || !sellerId) return;
    const item = menuItems?.find(i => i.id === itemId);
    if (!item) return;
    const availableOn = item.availableOn || [];
    const newAvailableOn = action === 'add' ? Array.from(new Set([...availableOn, mode])) : availableOn.filter(m => m !== mode);
    
    const updateData = { availableOn: newAvailableOn };
    const docRef = doc(firestore, 'sellers', sellerId, 'menuItems', itemId);

    updateDoc(docRef, updateData).catch(() => {
      toast({ variant: 'destructive', title: 'Update Failed', description: 'Sign in as the venue owner or admin to change menu items.' });
    });

    // If this mode keeps an explicit list of visible categories, make sure the
    // item's category is on it - otherwise the item would be added but hidden.
    const visibleCategories = seller?.categoryVisibility?.[mode];
    if (action === 'add' && visibleCategories && !visibleCategories.includes(item.category)) {
      updateDoc(doc(firestore, 'sellers', sellerId), { [`categoryVisibility.${mode}`]: arrayUnion(item.category) }).catch(() => {});
    }
  };

  const handleToggleFeatureInMode = (itemId: string, mode: string) => {
    if (!firestore || !sellerId) return;
    const item = menuItems?.find(i => i.id === itemId);
    if (!item) return;
    const featuredOn = item.featuredOn || [];
    const isAdding = !featuredOn.includes(mode);
    const newFeaturedOn = isAdding ? [...featuredOn, mode] : featuredOn.filter(m => m !== mode);

    // Featured is fully patron-visible up front, all at once - unlike
    // upsell-eligible, an unbounded list here just stops being "featured"
    // and starts being "most of the menu." Soft nudge only, never blocks.
    if (isAdding) {
      const totalFeaturedAfter = (menuItems || []).filter(i =>
        i.id === itemId ? true : i.featuredOn?.includes(mode)
      ).length;
      if (totalFeaturedAfter >= 6) {
        toast({ title: 'Featured Is Growing', description: `${totalFeaturedAfter} items are now Featured for ${mode}. Consider trimming for a tighter highlight strip.` });
      }
    }

    const updateData = { featuredOn: newFeaturedOn };
    const docRef = doc(firestore, 'sellers', sellerId, 'menuItems', itemId);

    updateDoc(docRef, updateData).catch(() => {
      toast({ variant: 'destructive', title: 'Update Failed', description: 'Sign in as the venue owner or admin to change menu items.' });
    });
  };

  const handleToggleUpsellInMode = (itemId: string, mode: string) => {
    if (!firestore || !sellerId) return;
    const item = menuItems?.find(i => i.id === itemId);
    if (!item) return;
    const upsellEligible = item.upsellEligible || [];
    const newUpsellEligible = upsellEligible.includes(mode) ? upsellEligible.filter(m => m !== mode) : [...upsellEligible, mode];

    const docRef = doc(firestore, 'sellers', sellerId, 'menuItems', itemId);
    updateDoc(docRef, { upsellEligible: newUpsellEligible }).catch(() => {
      toast({ variant: 'destructive', title: 'Update Failed', description: 'Sign in as the venue owner or admin to change menu items.' });
    });
  };

  const handleDragEnd = (event: any, category: string, mode: string) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      const itemsInCat = (menuItems || []).filter(i => i.category === category && i.availableOn?.includes(mode)).sort((a, b) => (a.menuRanks?.[mode] || 999) - (b.menuRanks?.[mode] || 999));
      const oldIndex = itemsInCat.findIndex(i => i.id === active.id);
      const newIndex = itemsInCat.findIndex(i => i.id === over.id);
      const newArray = arrayMove(itemsInCat, oldIndex, newIndex);
      const batch = writeBatch(firestore!);
      newArray.forEach((item, index) => batch.update(doc(firestore!, 'sellers', sellerId, 'menuItems', item.id), { [`menuRanks.${mode}`]: index + 1 }));
      
      batch.commit().catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `sellers/${sellerId}/menuItems`,
          operation: 'update',
          requestResourceData: { category, mode, newRanks: true }
        } satisfies SecurityRuleContext));
      });
    }
  };

  if (isUserLoading || isSellerLoading || isVenueLoading) return <div className="flex flex-col items-center justify-center h-screen bg-[#213147] text-white"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;

  const NAV_ITEMS = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "orders", label: "Fulfillment Log", icon: ClipboardCheck },
    { id: "scorecard", label: "Scorecard", icon: Target },
    { id: "ratings", label: "Ratings", icon: ThumbsUp },
    { id: "modes", label: "Service Modes", icon: Zap },
    { id: "menu", label: "Menu Items", icon: UtensilsCrossed },
    { id: "modifiers", label: "Modifiers", icon: SlidersHorizontal },
    { id: "staff", label: "Staff", icon: Users },
    { id: "sales-report", label: "Sales Report", icon: Receipt },
    { id: "tips-report", label: "Tips Report", icon: Coins },
    { id: "dollars-per-round", label: "Dollars per Round", icon: TrendingUp },
    { id: "patrons", label: "Patrons", icon: Users },
    { id: "marketing", label: "Marketing", icon: Megaphone },
    { id: "settings", label: "Settings", icon: SettingsIcon }
  ];

  const NavContent = () => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => (
        <NavButton 
          key={item.id} 
          id={item.id} 
          label={item.label} 
          icon={item.icon} 
          active={activeNav === item.id} 
          onClick={setActiveNav} 
          sidebarOpen={sidebarOpen} 
          badge={item.id === 'orders' ? pendingRefundRequests.length : item.id === 'ratings' ? ratingsToFollowUp : item.id === 'dollars-per-round' ? roundsReminder : undefined}
          badgeLabel={item.id === 'orders' ? `${pendingRefundRequests.length} refund request${pendingRefundRequests.length === 1 ? '' : 's'} waiting` : item.id === 'ratings' ? `${ratingsToFollowUp} rating${ratingsToFollowUp === 1 ? '' : 's'} to follow up` : item.id === 'dollars-per-round' ? "Last month's rounds are missing" : undefined}
        />
      ))}
    </nav>
  );

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'Beverage Cart': return Truck;
      case 'Clubhouse': return Building;
      case 'Lane Delivery': return MapPin;
      default: return Zap;
    }
  };

  const patronMenuUrl = seller?.qrSecret ? `${baseUrl}/sellers/${sellerId}/order?key=${seller.qrSecret}` : '';

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#F8FAFC] text-left">
      <header className="h-16 bg-[#213147] border-b-2 border-[#E50000] flex items-center justify-between px-8 shrink-0 z-30 shadow-sm relative text-left">
        <div className="flex items-center gap-4">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-6 w-6 text-white" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" closeClassName={CLOSE_ON_DARK} className="w-72 bg-[#213147] border-0 p-0 text-white">
              <SheetHeader className="p-6 border-b border-white/5 text-left">
                <StylizedKoopLogo size="md" />
                <SheetTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mt-2">Venue Control</SheetTitle>
              </SheetHeader>
              <div className="p-4 text-left"><NavContent /></div>
            </SheetContent>
          </Sheet>
          <StylizedKoopLogo size="sm" />
          <div className="flex flex-col text-left">
            <h1 className="text-sm font-black text-white uppercase tracking-tight leading-none mb-1 truncate max-w-[200px]">{seller?.courseName}</h1>
            <p className="text-[9px] font-bold text-white/50 uppercase tracking-widest leading-none">Venue Admin</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-white/10 rounded-full pl-1 pr-3 py-1">
             <div className="h-8 w-8 rounded-full bg-[#E50000] flex items-center justify-center shrink-0">
                <span className="text-white text-xs font-black uppercase">{getDisplayNameFromEmail(user?.email).charAt(0)}</span>
             </div>
             <div className="hidden sm:flex flex-col items-start leading-none">
                <span className="text-[9px] font-black uppercase text-white truncate max-w-[140px]">{getDisplayNameFromEmail(user?.email)}</span>
                <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest">Venue Admin</span>
             </div>
          </div>
          <button onClick={handleLogout} aria-label="Log Out" className="p-2 text-white/50 hover:text-red-400 transition-colors flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Log Out</span>
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className={cn("bg-[#213147] hidden md:flex flex-col transition-all duration-300 relative border-r-4 border-primary/20 shrink-0", sidebarOpen ? "w-64" : "w-20")}>
          <div className="p-4 border-b border-white/5 flex items-center justify-between">
            {sidebarOpen && <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Navigation</p>}
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="text-white/20 hover:text-white mx-auto">
              {sidebarOpen ? <PanelLeft className="h-4 w-4" /> : <ChevronRightSquare className="h-4 w-4" />}
            </Button>
          </div>
          <ScrollArea className="flex-1 p-3"><NavContent /></ScrollArea>
        </aside>

        <main className="flex-1 overflow-auto relative">
          <div className="p-8">
            <div className="max-w-6xl mx-auto space-y-8 pb-24 text-left min-w-0">
              {activeNav === 'dashboard' && (
                <div className="space-y-12 animate-in fade-in duration-500">
                  {outOfStockItems.length > 0 && (
                    <Card className="border-2 border-destructive/30 bg-destructive/5 shadow-sm overflow-hidden">
                      <CardHeader className="py-4 border-b border-destructive/20">
                        <CardTitle className="text-[10px] font-black uppercase tracking-widest text-destructive flex items-center gap-2">
                          <Ban className="h-3.5 w-3.5" /> {outOfStockItems.length} Item{outOfStockItems.length > 1 ? 's' : ''} 86'd by Staff
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2">
                        {outOfStockItems.map(item => (
                          <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-xl border-2 border-destructive/10">
                            <p className="text-[10px] font-black uppercase text-[#213147] truncate">{item.name}</p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {(item.outOfStockModes || []).map(mode => (
                                <Button key={mode} variant="outline" size="sm" onClick={() => handleRestock(item, mode)} className="h-7 rounded-lg text-[8px] font-black uppercase tracking-widest border-destructive/30 text-destructive hover:bg-destructive/10">
                                  Restock {mode}
                                </Button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                  <div className="space-y-6">
                     <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg"><Activity className="h-6 w-6 text-primary" /></div>
                        <div className="text-left">
                           <h2 className="text-xl font-black uppercase text-[#213147]">Live Operations</h2>
                           <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Real-Time Mode Performance & Control</p>
                        </div>
                     </div>
                     <LiveOperationsOverview
                        goal={ackTargetPercent}
                        rows={analyticsData.modes.map((mode): ModeOverviewRow => {
                           const field = mode === 'Beverage Cart' ? 'bevcartActive' : mode === 'Clubhouse' ? 'clubhouseActive' : 'lanedeliveryActive';
                           const pausedField = mode === 'Beverage Cart' ? 'bevcartPausedByStaff' : mode === 'Clubhouse' ? 'clubhousePausedByStaff' : 'lanedeliveryPausedByStaff';
                           const throttledField = mode === 'Beverage Cart' ? 'bevcartAutoThrottled' : mode === 'Clubhouse' ? 'clubhouseAutoThrottled' : 'lanedeliveryAutoThrottled';
                           return {
                              mode,
                              Icon: getModeIcon(mode),
                              isActive: !!seller?.[field as keyof Seller],
                              isPausedByStaff: !!seller?.[pausedField as keyof Seller],
                              isAutoThrottled: !!seller?.[throttledField as keyof Seller],
                              stats: analyticsData.realTimeOperations[mode],
                              onActiveChange: (val) => handleUpdateField(field, val),
                              onPausedChange: (paused) => {
                                 if (paused) {
                                    setPauseConfirmMode(mode);
                                 } else {
                                    handleUpdateField(pausedField, false);
                                    handleUpdateField(throttledField, false);
                                 }
                              },
                           };
                        })}
                     />
                     <ActiveOrdersPanel orders={orders || []} seller={seller} solutionConfig={solutionConfig} />
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <DashboardAttention
                      orders={orders || []}
                      onOpenRefunds={() => { setPendingRefundsOnly(true); setActiveNav('orders'); }}
                      onOpenRatings={() => setActiveNav('ratings')}
                    />
                    <SatisfactionCard orders={orders || []} onOpen={() => setActiveNav('ratings')} />
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-center gap-3"><div className="p-2 bg-[#213147]/5 rounded-lg text-[#213147]"><BarChart3 className="h-6 w-6" /></div><div className="text-left"><h2 className="text-xl font-black uppercase text-[#213147]">Revenue Overview</h2><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">7-Day Stacked Performance</p></div></div>
                    <Card className="border-2 shadow-sm"><CardContent className="pt-8 h-[400px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={analyticsData.dailyRevenue}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900 }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900 }} tickFormatter={(v) => `$${v}`} /><Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`]} /><Legend iconType="circle" />{analyticsData.modes.map((mode) => (<Bar key={mode} dataKey={mode} stackId="a" fill={getModeColor(mode)} radius={[0, 0, 0, 0]} barSize={40} />))}</BarChart></ResponsiveContainer></CardContent></Card>
                  </div>
                </div>
              )}

              {activeNav === 'analytics' && (
                <div className="space-y-12 animate-in fade-in duration-500">
                   <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                      <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 rounded-lg"><Activity className="h-6 w-6 text-primary" /></div><div className="text-left"><h2 className="text-xl font-black uppercase text-[#213147]">Business Intelligence</h2><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Deep Performance Analysis</p></div></div>
                      <div className="flex items-center gap-3 bg-white border-2 p-1.5 rounded-2xl shadow-sm">
                         <div className="flex gap-1 border-r pr-3 mr-1">{['7d', 'month', 'year'].map(t => (<Button key={t} variant={analyticsTimeframe === t ? 'default' : 'ghost'} size="sm" onClick={() => setAnalyticsTimeframe(t as any)} className={cn("h-8 text-[9px] font-black uppercase tracking-widest rounded-lg", analyticsTimeframe === t ? "bg-[#213147]" : "text-slate-400")}>{t === '7d' ? '7 Days' : t === 'month' ? 'Month' : 'Year'}</Button>))}</div>
                         <Select value={analyticsMode} onValueChange={setAnalyticsMode}>
                           <SelectTrigger className="h-8 w-40 border-0 shadow-none font-black uppercase text-[9px] tracking-widest bg-slate-50">
                             <SelectValue placeholder="All Modes" />
                           </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="All" className="text-[10px] font-black uppercase">All Channels</SelectItem>
                             {analyticsTimeframeData.modes.map(m => (<SelectItem key={m} value={m} className="text-[10px] font-black uppercase">{m}</SelectItem>))}
                           </SelectContent>
                         </Select>
                      </div>
                   </div>
                   <div className="grid grid-cols-1 gap-12">
                      <Card className="border-2 shadow-sm overflow-hidden">
                         <CardHeader className="bg-slate-50 border-b py-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><DollarSign className="h-3.5 w-3.5 text-primary" /><CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147]">Revenue Distribution</CardTitle></div><Badge variant="outline" className="text-[8px] font-black uppercase bg-white">{analyticsMode === 'All' ? 'Stacked' : analyticsMode}</Badge></div></CardHeader>
                         <CardContent className="pt-10 h-[350px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={analyticsTimeframeData.revenue}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900 }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900 }} tickFormatter={(v) => `$${v}`} /><Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`]} /><Legend iconType="circle" />{analyticsMode === 'All' ? (analyticsTimeframeData.modes.map(mode => (<Bar key={mode} dataKey={mode} stackId="a" fill={getModeColor(mode)} radius={[0, 0, 0, 0]} barSize={20} />))) : (<Bar dataKey={analyticsMode} fill={getModeColor(analyticsMode)} radius={[4, 4, 0, 0]} barSize={20} />)}</BarChart></ResponsiveContainer></CardContent>
                      </Card>
                      <Card className="border-2 shadow-sm overflow-hidden">
                         <CardHeader className="bg-slate-50 border-b py-4"><div className="flex items-center justify-between gap-3 flex-wrap"><div className="flex items-center gap-2"><Timer className="h-3.5 w-3.5 text-[#213147]" /><CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147]">Acknowledgement Responsiveness</CardTitle></div>{analyticsTimeframeData.ackSummary ? (<Badge className={cn("text-[8px] font-black uppercase border-0 text-white", analyticsTimeframeData.ackSummary.pct >= ackTargetPercent ? "bg-green-600" : "bg-red-600")}>{analyticsTimeframeData.ackSummary.pct}% within limit - goal {ackTargetPercent}%</Badge>) : (<Badge variant="outline" className="text-[8px] font-black uppercase bg-white">Goal {ackTargetPercent}%</Badge>)}</div></CardHeader>
                         <CardContent className="pt-10 h-[350px]"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={analyticsTimeframeData.acknowledgement}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900 }} /><YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900 }} tickFormatter={(v) => `${v}s`} /><YAxis yAxisId="right" orientation="right" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900 }} tickFormatter={(v) => `${v}%`} /><Tooltip formatter={(value: any, name: any) => name === '% Within Limit' ? [`${value}%`, name] : [`${value}s`, name]} /><Legend /><Bar yAxisId="left" name="Avg Ack Time" dataKey="avgSeconds" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={20} /><ReferenceLine yAxisId="right" y={ackTargetPercent} stroke="#16a34a" strokeDasharray="6 4" strokeWidth={2} label={{ value: `Goal ${ackTargetPercent}%`, position: 'insideBottomLeft', fill: '#16a34a', fontSize: 10, fontWeight: 900 }} /><Line yAxisId="right" name="% Within Limit" type="linear" dataKey="withinPct" stroke="#213147" strokeWidth={3} dot={{ r: 4, fill: '#213147' }} connectNulls={false} /></ComposedChart></ResponsiveContainer></CardContent>
                      </Card>
                   </div>
                </div>
              )}

              {activeNav === 'marketing' && (
                <div className="space-y-12 animate-in fade-in duration-500">
                  <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 rounded-lg"><Megaphone className="h-6 w-6 text-primary" /></div><div className="text-left"><h2 className="text-xl font-black uppercase text-[#213147]">Marketing Assets</h2><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Promote your mobile ordering solution</p></div></div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card className="border-2 shadow-sm overflow-hidden bg-slate-50/50">
                      <CardHeader className="bg-white border-b py-6 px-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/5 rounded-lg"><QrCode className="h-5 w-5 text-primary" /></div>
                            <div className="text-left">
                              <CardTitle className="text-xs font-black uppercase tracking-widest text-[#213147]">Patron Menu Access</CardTitle>
                              <CardDescription className="text-[8px] font-bold uppercase tracking-widest">Cart Placards & Table Tents</CardDescription>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" disabled={isDownloading || !patronMenuUrl} onClick={handleDownloadPatronQr} className="h-9 text-[9px] font-black uppercase tracking-widest border-2 gap-2 bg-white hover:bg-slate-50 rounded-lg">
                            {isDownloading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />} Download PNG
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="p-8">
                        <div className="flex flex-col md:flex-row items-center gap-10">
                          <div className="bg-white p-4 rounded-[2rem] shadow-xl border-4 border-white shrink-0">
                            {patronMenuUrl ? (
                              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(patronMenuUrl)}&ecc=H`} alt="Patron Menu QR" className="w-40 h-40 rounded-2xl" />
                            ) : (
                              <div className="w-40 h-40 flex flex-col items-center justify-center text-center p-4 bg-muted rounded-2xl">
                                <AlertTriangle className="h-8 w-8 text-amber-500 mb-2" />
                                <p className="text-[8px] font-black uppercase leading-tight">Key Inactive</p>
                              </div>
                            )}
                          </div>
                          <div className="space-y-6 flex-1 text-center md:text-left">
                            <div className="space-y-2">
                              <h3 className="font-headline font-black text-sm uppercase tracking-tight text-[#213147]">High-Res Printing Assets</h3>
                              <p className="text-[11px] text-muted-foreground font-medium leading-relaxed uppercase">This QR code contains your unique secure access key. Use the high-resolution download for cart stickers, bar coasters, and fairway yardage markers.</p>
                            </div>
                            <div className="bg-white px-4 py-3 rounded-xl border-2 border-slate-100 flex items-center justify-between">
                              <div className="flex items-center gap-2 overflow-hidden">
                                <Share2 className="h-4 w-4 text-primary shrink-0" />
                                <span className="font-mono text-[9px] font-black text-muted-foreground truncate">{patronMenuUrl || 'Key Pending...'}</span>
                              </div>
                              {patronMenuUrl && (
                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => { navigator.clipboard.writeText(patronMenuUrl); toast({ title: "Menu Link Copied" }); }}>
                                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 gap-6">
                      <Card className="border-2 shadow-sm flex items-center justify-between p-6 group hover:border-primary/20 transition-all cursor-pointer"><div className="flex items-center gap-4"><div className="p-3 bg-[#213147]/5 rounded-xl text-[#213147]"><Palette className="h-6 w-6" /></div><div className="text-left"><p className="font-black text-sm uppercase text-[#213147]">Social Media Asset Kit</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Coming Soon: IG Stories & FB Post Templates</p></div></div><Button variant="ghost" size="icon" className="opacity-20 group-hover:opacity-100 transition-opacity"><ChevronLeft className="rotate-180 h-4 w-4" /></Button></Card>
                      <Card className="border-2 shadow-sm flex items-center justify-between p-6 group hover:border-primary/20 transition-all cursor-pointer"><div className="flex items-center gap-4"><div className="p-3 bg-green-50 rounded-xl text-green-600"><FileText className="h-6 w-6" /></div><div className="text-left"><p className="font-black text-sm uppercase text-[#213147]">Email Blast Templates</p><p className="text-[9px] font-bold text-muted-foreground uppercase">Launch announcement HTML for members</p></div></div><Button variant="ghost" size="icon" className="opacity-20 group-hover:opacity-100 transition-opacity"><ChevronLeft className="rotate-180 h-4 w-4" /></Button></Card>
                    </div>
                  </div>
                  <PrintMarketingKit courseName={seller?.courseName || ''} patronMenuUrl={patronMenuUrl} />
                </div>
              )}

              {activeNav === 'orders' && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div className="text-left"><h2 className="text-xl font-black uppercase text-[#213147]">Fulfillment Log</h2><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{fulfillmentLogOrders.length} order{fulfillmentLogOrders.length === 1 ? '' : 's'}</p></div><div className="flex flex-wrap items-center gap-3">{pendingRefundRequests.length > 0 && (<Button type="button" variant={pendingRefundsOnly ? 'default' : 'outline'} size="sm" onClick={() => setPendingRefundsOnly(v => !v)} className={cn("h-10 px-3 text-[9px] font-black uppercase tracking-widest rounded-xl border-2", pendingRefundsOnly ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500" : "border-amber-300 text-amber-700")}>{pendingRefundsOnly ? 'Show all orders' : `Refund requests (${pendingRefundRequests.length})`}</Button>)}<div className="flex gap-1 bg-slate-100 p-1 rounded-xl">{LOG_RANGES.map(r => (<Button key={r.id} type="button" variant={logRange === r.id ? 'default' : 'ghost'} size="sm" onClick={() => setLogRange(r.id)} className={cn("h-8 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg", logRange === r.id ? "bg-[#213147] text-white" : "text-slate-500")}>{r.label}</Button>))}</div><div className="relative w-64"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search ticket or name..." value={orderSearchTerm} onChange={(e) => setOrderSearchTerm(e.target.value)} className="pl-10 h-10 border-2 rounded-xl" /></div></div></div>
                  <Card className="border-2 rounded-[2rem] overflow-hidden shadow-sm bg-white"><Table><TableHeader className="bg-slate-50"><TableRow><TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest">Ticket</TableHead><TableHead className="text-[10px] font-black uppercase tracking-widest">Customer</TableHead><TableHead className="text-[10px] font-black uppercase tracking-widest">Mode</TableHead><TableHead className="text-[10px] font-black uppercase tracking-widest">Status</TableHead><TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Net Total</TableHead><TableHead className="text-[10px] font-black uppercase tracking-widest text-right px-8">Refund</TableHead></TableRow></TableHeader><TableBody>{fulfillmentLogOrders.length === 0 ? (<TableRow><TableCell colSpan={6} className="py-16 text-center text-[10px] font-black uppercase text-muted-foreground">No orders for this selection</TableCell></TableRow>) : fulfillmentLogOrders.map(o => (<TableRow key={o.id} className="group hover:bg-slate-50/50 transition-colors"><TableCell className="px-8 font-mono font-black text-primary text-xs">#{getNumericOrderId(o.id)}</TableCell><TableCell><div className="flex flex-col text-left"><span className="font-bold text-sm uppercase">{o.customerName}</span><span className="text-[9px] uppercase text-muted-foreground">{o.createdAt ? format(o.createdAt.toDate(), 'MMM d, h:mm a') : ''}</span></div></TableCell><TableCell><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-100 border-slate-200">{o.menuType}</Badge></TableCell><TableCell><Badge className={cn("text-[8px] font-black uppercase border-0", o.status === 'Delivered' ? "bg-green-500" : o.status === 'Cancelled' ? "bg-red-500" : "bg-primary animate-pulse")}>{o.status}</Badge>{o.rating?.score && (<span title={o.rating.score === 'up' ? 'Rated thumbs up' : `Thumbs down: ${o.rating.reason || ''}${o.rating.comment ? ` - ${o.rating.comment}` : ''}`} className={cn("ml-2 inline-flex align-middle", o.rating.score === 'up' ? "text-green-600" : "text-red-600")}>{o.rating.score === 'up' ? <ThumbsUp className="h-3.5 w-3.5" aria-label="Rated thumbs up" /> : <ThumbsDown className="h-3.5 w-3.5" aria-label="Rated thumbs down" />}</span>)}</TableCell><TableCell className="text-right font-mono font-black text-sm">${(o.total - (o.serviceFee || 0)).toFixed(2)}</TableCell><TableCell className="text-right px-8"><RefundOrder order={o} /></TableCell></TableRow>))}</TableBody></Table></Card>
                </div>
              )}

              {activeNav === 'patrons' && <PatronList orders={orders} courseName={seller?.courseName} />}

              {activeNav === 'scorecard' && (
                <PilotScorecard
                  sellerId={sellerId}
                  seller={seller}
                  orders={orders || []}
                  seasonRecords={seasonRecords || []}
                  ackLimitSeconds={(mode) => seller?.orderThresholds?.[mode]?.maxOrderAcknowledgeSeconds ?? solutionConfig?.orderThresholds?.[mode]?.maxOrderAcknowledgeSeconds ?? 120}
                  passMarks={seller?.pilotTargets}
                  canSetPassMarks={user?.uid === SUPER_ADMIN_ID}
                  onSavePassMarks={handleSavePassMarks}
                  onOpenRounds={() => setActiveNav('dollars-per-round')}
                />
              )}
              {activeNav === 'ratings' && <RatingsPanel orders={orders || []} />}
              {activeNav === 'dollars-per-round' && <SeasonDataPanel sellerId={sellerId} orders={orders || []} />}
              {activeNav === 'tips-report' && <TipsReport orders={orders} menuTypes={seller?.menuTypes || []} courseName={seller?.courseName} />}

              {activeNav === 'sales-report' && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex items-center gap-3"><div className="p-2 bg-primary/10 rounded-lg"><Receipt className="h-6 w-6 text-primary" /></div><div className="text-left"><h2 className="text-xl font-black uppercase text-[#213147]">Sales Report</h2><p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">One line per day per service mode &mdash; what you sold, what patrons paid, and what reaches your bank</p></div></div>
                  <Card className="border-2 shadow-sm bg-white p-4">
                    <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit mb-4">
                      {([['summary', 'Daily Summary'], ['orders', 'Order Detail']] as const).map(([id, label]) => (
                        <Button key={id} type="button" variant={salesView === id ? 'default' : 'ghost'} size="sm" onClick={() => setSalesView(id)} className={cn("h-8 px-4 text-[9px] font-black uppercase tracking-widest rounded-lg", salesView === id ? "bg-[#213147] text-white" : "text-slate-500")}>{label}</Button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-end gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Service Mode</Label>
                        <Select value={salesMode} onValueChange={setSalesMode}>
                          <SelectTrigger className="h-10 w-48 border-2 font-black uppercase text-[10px] tracking-widest bg-white"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All" className="text-[10px] font-black uppercase">All Service Modes</SelectItem>
                            {(seller?.menuTypes || []).filter(m => AUTHORIZED_SERVICE_MODES.includes(m)).map(m => (
                              <SelectItem key={m} value={m} className="text-[10px] font-black uppercase">{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="sales-from" className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">From</Label>
                        <Input id="sales-from" type="date" value={salesFrom} max={salesTo || undefined} onChange={(e) => setSalesFrom(e.target.value)} className="h-10 w-40 border-2 font-bold" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="sales-to" className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">To</Label>
                        <Input id="sales-to" type="date" value={salesTo} min={salesFrom || undefined} onChange={(e) => setSalesTo(e.target.value)} className="h-10 w-40 border-2 font-bold" />
                      </div>
                      {salesView === 'orders' && (
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Payment</Label>
                          <Select value={salesPayment} onValueChange={(v) => setSalesPayment(v as SalesPaymentFilter)}>
                            <SelectTrigger className="h-10 w-44 border-2 font-black uppercase text-[10px] tracking-widest bg-white"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(['All', 'Card', 'Pay at Delivery', 'Member Account'] as const).map(p => (
                                <SelectItem key={p} value={p} className="text-[10px] font-black uppercase">{p === 'All' ? 'All Payments' : p}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <Button onClick={handleDownloadSalesReport} disabled={(salesView === 'orders' ? salesOrderView.rows.length : salesReportView.rows.length) === 0} className="h-10 ml-auto font-black uppercase text-[10px] tracking-widest gap-2">
                        <Download className="h-4 w-4" /> Download CSV
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {REPORT_PRESETS.map(({ id, label }) => (
                        <Button key={id} type="button" variant="outline" size="sm" onClick={() => setSalesPreset(id)} className="h-7 rounded-full border-2 text-[9px] font-black uppercase tracking-widest">{label}</Button>
                      ))}
                    </div>
                  </Card>
                  {salesView === 'summary' ? (
                  <Card className="border-2 rounded-[2rem] overflow-hidden shadow-sm bg-white">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="px-6 py-5 text-[10px] font-black uppercase tracking-widest">Date</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Service Mode</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Orders</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Sales</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Refunds</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Tax</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Tips</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Total Collected</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Fees <span className="normal-case tracking-normal font-bold text-muted-foreground">(card + service)</span></TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Deposit</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right px-6">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {salesReportView.rows.length === 0 ? (
                          <TableRow><TableCell colSpan={11} className="py-16 text-center text-[10px] font-black uppercase text-muted-foreground">No completed orders for this selection</TableCell></TableRow>
                        ) : salesReportView.rows.map(row => (
                          <TableRow key={`${row.date}__${row.menuType}`} className="group hover:bg-slate-50/50 transition-colors">
                            <TableCell className="px-6 font-bold text-sm whitespace-nowrap">{format(new Date(`${row.date}T00:00:00`), 'MMM d, yyyy')}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-100 border-slate-200 whitespace-nowrap">{row.menuType}</Badge></TableCell>
                            <TableCell className="text-right font-bold text-sm text-muted-foreground">{row.orderCount}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm">${row.sales.toFixed(2)}</TableCell>
                            <TableCell className={cn("text-right font-mono font-bold text-sm", row.refunds > 0 ? "text-red-600" : "text-muted-foreground")}>{row.refunds > 0 ? `-$${row.refunds.toFixed(2)}` : '-'}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">${row.tax.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">${row.tip.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm">${row.totalCollected.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">{row.feesEstimated ? '~' : ''}${row.fees.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${row.deposit.toFixed(2)}</TableCell>
                            <TableCell className="text-right px-6">
                              {row.isToday ? (
                                <Badge className="text-[8px] font-black uppercase border-0 bg-primary animate-pulse">Today</Badge>
                              ) : (
                                <Badge variant="outline" className="text-[8px] font-black uppercase gap-1 border-slate-200 text-muted-foreground"><Lock className="h-2.5 w-2.5" /> Locked</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      {salesReportView.rows.length > 0 && (
                        <TableFooter className="bg-slate-50">
                          <TableRow>
                            <TableCell className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-[#213147]">Total</TableCell>
                            <TableCell className="text-[9px] font-black uppercase text-muted-foreground">{salesMode === 'All' ? 'All modes' : salesMode}</TableCell>
                            <TableCell className="text-right font-black text-sm text-[#213147]">{salesReportView.totals.orderCount}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesReportView.totals.sales.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">{salesReportView.totals.refunds > 0 ? `-$${salesReportView.totals.refunds.toFixed(2)}` : '-'}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesReportView.totals.tax.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesReportView.totals.tip.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesReportView.totals.totalCollected.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">{salesReportView.totals.feesEstimated ? '~' : ''}${salesReportView.totals.fees.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesReportView.totals.deposit.toFixed(2)}</TableCell>
                            <TableCell className="px-6" />
                          </TableRow>
                        </TableFooter>
                      )}
                    </Table>
                  </Card>
                  ) : (
                  <Card className="border-2 rounded-[2rem] overflow-hidden shadow-sm bg-white">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="px-6 py-5 text-[10px] font-black uppercase tracking-widest">Order #</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Placed</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Service Mode</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Payment</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Net Payout</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Card Fee</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Tax</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Tips</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right">Deposit</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest text-right px-6">Total Collected</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {salesOrderView.rows.length === 0 ? (
                          <TableRow><TableCell colSpan={10} className="py-16 text-center text-[10px] font-black uppercase text-muted-foreground">No completed orders for this selection</TableCell></TableRow>
                        ) : salesOrderView.rows.map(row => (
                          <TableRow key={row.orderId} className="group hover:bg-slate-50/50 transition-colors">
                            <TableCell className="px-6 font-mono font-black text-primary text-xs">#{row.orderNumber}</TableCell>
                            <TableCell className="text-sm font-bold whitespace-nowrap">{format(new Date(`${row.date}T00:00:00`), 'MMM d, yyyy')} <span className="text-[10px] text-muted-foreground">{row.time}</span></TableCell>
                            <TableCell><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-100 border-slate-200">{row.menuType}</Badge></TableCell>
                            <TableCell className="text-[10px] font-black uppercase text-muted-foreground whitespace-nowrap">{paymentLabel(row.paymentMethod)}{row.refunded > 0 && <span className="block text-[9px] text-red-600">Refunded ${row.refunded.toFixed(2)}</span>}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm">${row.netPayout.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">{row.deposit === null ? '-' : `${row.cardFeeEstimated ? '~' : ''}$${row.cardFee.toFixed(2)}`}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">${row.tax.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-bold text-sm text-muted-foreground">${row.tip.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm">{row.deposit === null ? '-' : `$${row.deposit.toFixed(2)}`}</TableCell>
                            <TableCell className="text-right px-6 font-mono font-black text-sm">${row.totalCollected.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      {salesOrderView.rows.length > 0 && (
                        <TableFooter className="bg-slate-50">
                          <TableRow>
                            <TableCell className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-[#213147]">Total</TableCell>
                            <TableCell className="text-[9px] font-black uppercase text-muted-foreground">{salesOrderView.totals.orderCount} orders</TableCell>
                            <TableCell className="text-[9px] font-black uppercase text-muted-foreground">{salesMode === 'All' ? 'All modes' : salesMode}</TableCell>
                            <TableCell className="text-[9px] font-black uppercase text-muted-foreground">{salesPayment === 'All' ? 'All payments' : salesPayment}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesOrderView.totals.netPayout.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">{salesOrderView.totals.cardFeeEstimated ? '~' : ''}${salesOrderView.totals.cardFee.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesOrderView.totals.tax.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesOrderView.totals.tip.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono font-black text-sm text-[#213147]">${salesOrderView.totals.deposit.toFixed(2)}</TableCell>
                            <TableCell className="text-right px-6 font-mono font-black text-sm text-[#213147]">${salesOrderView.totals.totalCollected.toFixed(2)}</TableCell>
                          </TableRow>
                        </TableFooter>
                      )}
                    </Table>
                  </Card>
                  )}
                  {(salesView === 'summary' ? salesReportView.totals.feesEstimated : salesOrderView.totals.cardFeeEstimated) && (
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide text-left leading-relaxed">
                      ~ Estimated card fee: Stripe&apos;s actual fee has not been recorded for some of these orders yet, so Koop estimates it from Stripe&apos;s standard rate. Orders paid from now on use Stripe&apos;s actual fee.
                    </p>
                  )}
                  {salesView === 'summary' && (
                    <p className="text-[10px] font-bold text-muted-foreground tracking-wide text-left leading-relaxed">
                      Total Collected is what patrons paid. Total Collected, less Refunds and Fees, is the Deposit that reaches your bank.
                      {salesReportView.totals.nonCardOrders > 0 && ` ${salesReportView.totals.nonCardOrders} order${salesReportView.totals.nonCardOrders === 1 ? ' was' : 's were'} not paid by card: ${salesReportView.totals.nonCardOrders === 1 ? 'it is' : 'they are'} in Total Collected but not in the Deposit.`}
                    </p>
                  )}
                </div>
              )}

              {activeNav === 'modes' && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black uppercase text-[#213147]">Service Modes</h2>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-2 bg-[#213147] p-1 rounded-xl">
                        {seller?.menuTypes?.filter(m => AUTHORIZED_SERVICE_MODES.includes(m)).map(mode => (
                          <Button key={mode} variant={activeModeTab === mode ? 'default' : 'ghost'} size="sm" onClick={() => setActiveModeTab(mode)} className={cn("text-[9px] font-black uppercase tracking-widest h-9 px-4 rounded-lg", activeModeTab === mode ? "bg-primary text-white shadow-lg" : "text-white/40 hover:text-white hover:bg-white/5")}>
                            {mode}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                      <Card className="border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-[#213147] text-white py-4 border-b">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest">Active Channels</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                          {['Beverage Cart', 'Clubhouse', 'Lane Delivery'].filter(m => seller?.menuTypes?.includes(m)).map(mode => {
                            const field = mode === 'Beverage Cart' ? 'bevcartActive' : mode === 'Clubhouse' ? 'clubhouseActive' : 'lanedeliveryActive';
                            const pausedField = mode === 'Beverage Cart' ? 'bevcartPausedByStaff' : mode === 'Clubhouse' ? 'clubhousePausedByStaff' : 'lanedeliveryPausedByStaff';
                            const throttledField = mode === 'Beverage Cart' ? 'bevcartAutoThrottled' : mode === 'Clubhouse' ? 'clubhouseAutoThrottled' : 'lanedeliveryAutoThrottled';
                            const isPausedByStaff = !!seller?.[pausedField as keyof Seller];
                            const isAutoThrottled = !!seller?.[throttledField as keyof Seller];
                            return (
                              <div key={mode} className="flex items-center justify-between p-3 rounded-xl border-2 bg-slate-50 border-slate-100">
                                <div className="text-left">
                                  <p className="text-[10px] font-black uppercase text-[#213147]">{mode}</p>
                                  <p className="text-[8px] font-bold text-muted-foreground uppercase">{seller?.[field as keyof Seller] ? 'OPEN' : 'CLOSED'}</p>
                                  {isPausedByStaff || isAutoThrottled ? (
                                    <button onClick={() => { handleUpdateField(pausedField, false); handleUpdateField(throttledField, false); }} className="text-[8px] font-black uppercase text-amber-600 underline underline-offset-2 mt-0.5">
                                      {isPausedByStaff ? 'Paused by Staff' : 'Auto-Paused'} - Resume
                                    </button>
                                  ) : (
                                    <button onClick={() => setPauseConfirmMode(mode)} className="text-[8px] font-black uppercase text-muted-foreground underline underline-offset-2 mt-0.5 hover:text-destructive">
                                      Pause New Orders
                                    </button>
                                  )}
                                </div>
                                <Switch checked={!!seller?.[field as keyof Seller]} onCheckedChange={(val) => handleUpdateField(field, val)} className="data-[state=checked]:bg-green-500" />
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>

                      <Card className="border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-[#213147] text-white py-4 border-b">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                            <Star className="h-3.5 w-3.5" /> Featured
                          </CardTitle>
                          <CardDescription className="text-[8px] font-bold text-white/50 uppercase tracking-wider">
                            Shown first on the {activeModeTab} menu
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-2">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase leading-relaxed">
                            Tap the <Star className="h-3 w-3 inline-block text-amber-500 fill-current mx-0.5" /> star on any item below to feature it. Featured items appear in a highlighted Featured section at the very top of the {activeModeTab} menu, and stay in their normal category too. Tap the star again to remove it.
                          </p>
                          <p className="text-[9px] font-bold text-muted-foreground uppercase leading-relaxed">
                            A solid star means the item is featured. Each service mode has its own featured list. A few well-chosen items (about 3 to 6) stand out best.
                          </p>
                        </CardContent>
                      </Card>

                      <Card className="border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-[#213147] text-white py-4 border-b">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                            <Sparkles className="h-3.5 w-3.5" /> Upsell
                          </CardTitle>
                          <CardDescription className="text-[8px] font-bold text-white/50 uppercase tracking-wider">
                            Offered on the Review screen for {activeModeTab}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase leading-relaxed">
                            Tap the <Sparkles className="h-3 w-3 inline-block text-indigo-500 mx-0.5" /> icon on any item below to make it upsell-eligible. Koop automatically offers a complementary pick on the Review screen &mdash; a drink if the cart is food-only, food if it's drinks-only. A solid <Sparkles className="h-3 w-3 inline-block text-indigo-500 fill-current mx-0.5" /> means the item is upsell-eligible.
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                    <div className="lg:col-span-3 space-y-10">
                      <Card className="border-2 shadow-sm">
                        <CardHeader className="bg-slate-50 border-b py-4">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147]">Categories on {activeModeTab}</CardTitle>
                          <CardDescription className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">
                            Turn a category off to hide it from patrons on this service mode. Its items stay in your catalog, and you can turn it back on any time.
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-5">
                          <div className="flex flex-wrap gap-2">
                            {categories.filter(c => c !== 'Featured' && (menuItems || []).some(i => i.category === c)).map(category => {
                              const isVisible = seller?.categoryVisibility?.[activeModeTab]?.includes(category) ?? true;
                              const itemCount = (menuItems || []).filter(i => i.category === category && i.availableOn?.includes(activeModeTab)).length;
                              return (
                                <label key={category} htmlFor={`cat-${activeModeTab}-${category}`} className={cn("flex items-center gap-2 rounded-full border-2 pl-3 pr-2 py-1 cursor-pointer transition-colors", isVisible ? "bg-white border-slate-200" : "bg-slate-50 border-dashed border-slate-200 opacity-70")}>
                                  <span className="text-[10px] font-black uppercase tracking-wide text-[#213147]">{category}</span>
                                  <span className="text-[8px] font-bold uppercase text-muted-foreground">{isVisible ? `${itemCount} on menu` : 'Hidden'}</span>
                                  <Switch
                                    id={`cat-${activeModeTab}-${category}`}
                                    checked={isVisible}
                                    onCheckedChange={(checked) => handleToggleCategoryOnMode(activeModeTab, category, checked)}
                                    aria-label={`${category} visible on ${activeModeTab}`}
                                    className="data-[state=checked]:bg-green-500 scale-75"
                                  />
                                </label>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                      {categories.filter(c => c !== 'Featured').map(category => { 
                        const isVisible = seller?.categoryVisibility?.[activeModeTab]?.includes(category) ?? true; 
                        if (!isVisible) return null; 
                        const itemsInMode = (menuItems || []).filter(i => i.category === category && i.availableOn?.includes(activeModeTab)).sort((a, b) => (a.menuRanks?.[activeModeTab] || 999) - (b.menuRanks?.[activeModeTab] || 999)); 
                        const itemsInCatalog = (menuItems || []).filter(i => i.category === category && !i.availableOn?.includes(activeModeTab)); 
                        return (
                          <div key={category} className="space-y-4">
                            <div className="flex items-center gap-3 border-b-2 border-slate-100 pb-2">
                              <h3 className="font-headline font-black text-xs uppercase tracking-widest text-primary">{category}</h3>
                              <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50">{itemsInMode.length} Active</Badge>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="space-y-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-[#213147] flex items-center gap-2"><GripVertical className="h-3 w-3" /> Active Priority</p>
                                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, category, activeModeTab)}>
                                  <SortableContext items={itemsInMode.map(i => i.id)} strategy={verticalListSortingStrategy}>
                                    <div className="grid gap-2">
                                      {itemsInMode.map(item => (
                                        <SortableItem key={item.id} id={item.id} item={item} isFeatured={item.featuredOn?.includes(activeModeTab) ?? false} onToggleFeature={() => handleToggleFeatureInMode(item.id, activeModeTab)} isUpsell={item.upsellEligible?.includes(activeModeTab) ?? false} onToggleUpsell={() => handleToggleUpsellInMode(item.id, activeModeTab)} onRemove={() => handleToggleItemInMode(item.id, activeModeTab, 'remove')} />
                                      ))}
                                    </div>
                                  </SortableContext>
                                </DndContext>
                              </div>
                              <div className="space-y-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Plus className="h-3 w-3" /> Pick from Catalog</p>
                                <div className="grid gap-2">
                                  {itemsInCatalog.map(item => (
                                    <button key={item.id} onClick={() => handleToggleItemInMode(item.id, activeModeTab, 'add')} className="flex items-center gap-3 p-3 bg-white border-2 rounded-xl text-left hover:border-primary/30 transition-all group">
                                      <div className="h-8 w-8 rounded-lg overflow-hidden bg-muted shrink-0 relative">{item.imageUrl && <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />}</div>
                                      <span className="text-[10px] font-black uppercase text-[#213147] flex-1">{item.name}</span>
                                      <Plus className="h-3.5 w-3.5 text-slate-200 group-hover:text-primary" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ); 
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeNav === 'menu' && (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black uppercase text-[#213147]">Master Catalog</h2>
                    <div className="flex items-center gap-3">
                    <StarterItemPicker
                      sellerId={sellerId}
                      venueType={seller?.type === 'Golf Course' ? 'golf' : 'bowling'}
                      trigger={
                        <Button variant="outline" className="font-black uppercase text-xs tracking-widest border-2 gap-2">
                          <Library className="h-4 w-4" /> Import From Library
                        </Button>
                      }
                    />
                    <MenuCsvImport
                      sellerId={sellerId}
                      trigger={
                        <Button variant="outline" className="font-black uppercase text-xs tracking-widest border-2 gap-2">
                          <FileSpreadsheet className="h-4 w-4" /> Import Spreadsheet
                        </Button>
                      }
                    />
                    <Button onClick={() => { setEditingItem(null); itemForm.reset({ name: '', description: '', price: 0, category: '', isAvailable: true, imageUrl: '', availableOn: [], featuredOn: [], modifierGroupIds: [] }); setIsItemFormOpen(true); }} className="bg-primary font-black uppercase text-xs tracking-widest">
                      <Plus className="h-4 w-4 mr-2" /> New Product
                    </Button>
                    </div>
                  </div>
                  <Card className="border-2 rounded-[2rem] overflow-hidden shadow-sm bg-white">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest">Item</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Category</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Price</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Stock</TableHead>
                          <TableHead className="text-right px-8 text-[10px] font-black uppercase tracking-widest">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(menuItems || []).sort((a, b) => a.category.localeCompare(b.category)).map(item => (
                          <TableRow key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                            <TableCell className="px-8">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg overflow-hidden border relative shrink-0">
                                  {item.imageUrl ? <Image src={item.imageUrl} alt={item.name} fill className="object-cover" /> : <LucideImage className="h-full w-full p-2 text-muted-foreground/20" />}
                                </div>
                                <span className="font-bold text-sm text-[#213147] uppercase">{item.name}</span>
                              </div>
                            </TableCell>
                            <TableCell><Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-100 border-slate-200">{item.category}</Badge></TableCell>
                            <TableCell className="font-mono font-bold text-sm">${item.price.toFixed(2)}</TableCell>
                            <TableCell><Switch checked={item.isAvailable !== false} onCheckedChange={(val) => { const docRef = doc(firestore!, 'sellers', sellerId, 'menuItems', item.id); updateDoc(docRef, { isAvailable: val }).catch(async (e) => { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'update', requestResourceData: { isAvailable: val } } satisfies SecurityRuleContext)); }); }} className="scale-75 data-[state=checked]:bg-green-500" /></TableCell>
                            <TableCell className="text-right px-8">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary" onClick={() => { setEditingItem(item); itemForm.reset({ name: item.name, description: item.description || '', price: item.price, category: item.category, isAvailable: item.isAvailable !== false, imageUrl: item.imageUrl || '', availableOn: item.availableOn || [], featuredOn: item.featuredOn || [], modifierGroupIds: item.modifierGroupIds || [] }); setIsItemFormOpen(true); }}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={() => setItemToDelete(item)} aria-label={`Delete ${item.name}`}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                </div>
              )}

              {activeNav === 'staff' && (
                <div className="space-y-12 animate-in fade-in duration-500">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg"><Users className="h-6 w-6 text-primary" /></div>
                      <div className="text-left">
                        <h2 className="text-xl font-black uppercase text-[#213147]">Venue Personnel</h2>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Terminal Access & Staff Management</p>
                      </div>
                    </div>
                    <Button onClick={() => { setEditingStaff(null); staffForm.reset(); setIsStaffFormOpen(true); }} className="bg-[#213147] font-black uppercase text-xs tracking-widest shadow-lg rounded-xl h-11 px-6">
                      <Plus className="h-4 w-4 mr-2" /> Add Fulfillment Staff
                    </Button>
                  </div>
                  <Card className="border-2 shadow-sm overflow-hidden bg-slate-50/50">
                    <CardHeader className="bg-white border-b py-6 px-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-[#213147]/5 rounded-lg"><Smartphone className="h-5 w-5 text-[#213147]" /></div>
                          <div className="text-left">
                            <CardTitle className="text-xs font-black uppercase tracking-widest text-[#213147]">Staff Access Point</CardTitle>
                            <CardDescription className="text-[8px] font-bold uppercase tracking-widest">Secure Dashboard Entrance</CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" disabled={!baseUrl} onClick={handleShareStaffLink} className="h-9 text-[9px] font-black uppercase tracking-widest border-2 gap-2 bg-white hover:bg-slate-50 transition-all rounded-lg">
                            <Share2 className="h-3 w-3" /> Send to Staff Device
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-8 text-center md:text-left">
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <h3 className="font-headline font-black text-sm uppercase tracking-tight text-[#213147]">Login Procedure for Staff</h3>
                          <p className="text-[11px] text-muted-foreground font-medium leading-relaxed uppercase">Send this link to staff devices. They open it, enter their 4-digit PIN, and select their shift role.</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="bg-white px-4 py-3 rounded-xl border-2 border-slate-100 flex-1 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Smartphone className="h-4 w-4 text-primary" />
                              <span className="font-mono text-[9px] font-black text-muted-foreground truncate max-w-[150px]">{baseUrl}/sellers/{sellerId}/staff-login</span>
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => { navigator.clipboard.writeText(`${baseUrl}/sellers/${sellerId}/staff-login`); toast({ title: "Link Copied" }); }}>
                              <Copy className="h-3.5 w-3.5 text-slate-400" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-2 rounded-[2rem] overflow-hidden shadow-sm bg-white">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest">Name</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Role</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Access PIN</TableHead>
                          <TableHead className="text-[10px] font-black uppercase tracking-widest">Status</TableHead>
                          <TableHead className="text-right px-8 text-[10px] font-black uppercase tracking-widest">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(staffList || []).map(staff => (
                          <TableRow key={staff.id} className="group hover:bg-slate-50/50 transition-colors">
                            <TableCell className="px-8 font-bold text-sm uppercase">{staff.name}</TableCell>
                            <TableCell><Badge variant="outline" className={cn("text-[8px] font-black uppercase border-0", staff.role === 'Manager' ? "bg-[#213147] text-white" : "bg-slate-100 text-slate-600")}>{staff.role}</Badge></TableCell>
                            <TableCell><code className="bg-slate-100 px-2 py-1 rounded text-xs font-black tracking-widest">{staffPins[staff.id] || '----'}</code></TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {staff.activeMode ? (<Badge className="bg-green-500 border-0 h-2 w-2 rounded-full p-0 animate-pulse" />) : (<Badge className="bg-slate-300 border-0 h-2 w-2 rounded-full p-0" />)}
                                <span className="text-[10px] font-black uppercase">{staff.activeMode || 'Offline'}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right px-8">
                              <div className="flex justify-end gap-1">
                                {staff.activeMode && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 hover:text-amber-600"
                                    title="Force sign out - clears their active shift so a fresh PIN login on any device won't be blocked as 'signed in elsewhere'"
                                    onClick={() => {
                                      const docRef = doc(firestore!, 'sellers', sellerId, 'staff', staff.id);
                                      updateDoc(docRef, {
                                        activeMode: null,
                                        activeSessionId: null,
                                        currentDeviceId: null,
                                        latitude: null,
                                        longitude: null,
                                      }).then(() => {
                                        toast({ title: "Signed Out", description: `${staff.name} has been signed out of their active shift.` });
                                      }).catch(async () => {
                                        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'update' } satisfies SecurityRuleContext));
                                      });
                                    }}
                                  >
                                    <LogOut className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon" onClick={() => { setEditingStaff(staff); staffForm.reset({ ...staff, pin: staffPins[staff.id] || '' }); setIsStaffFormOpen(true); }} className="h-8 w-8 hover:text-primary">
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={() => { const docRef = doc(firestore!, 'sellers', sellerId, 'staff', staff.id); deleteDoc(doc(firestore!, 'sellers', sellerId, 'staffSecrets', staff.id)).catch(() => {}); deleteDoc(docRef).catch(async (e) => { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' } satisfies SecurityRuleContext)); }); }}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                </div>
              )}

              {activeNav === 'modifiers' && (
                <ModifierManagement sellerId={sellerId} venueType={seller?.type === 'Golf Course' ? 'golf' : 'bowling'} />
              )}

              {activeNav === 'settings' && (
                <div className="max-w-4xl space-y-10 animate-in fade-in duration-500">
                  <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="p-2 bg-primary/10 rounded-lg"><SettingsIcon className="h-6 w-6 text-primary" /></div><h2 className="text-2xl font-black uppercase text-[#213147]">Venue Operations</h2></div></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="border-2 shadow-sm">
                      <CardHeader className="bg-slate-50 border-b py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147] flex items-center gap-2"><Building className="h-3 w-3" /> Core Identity</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Venue Name</Label><Input defaultValue={seller?.courseName} onBlur={(e) => handleUpdateField('courseName', e.target.value)} className="h-10 border-2 font-bold" /></div>
                        <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Street Address</Label><Input defaultValue={seller?.streetAddress} onBlur={(e) => handleUpdateField('streetAddress', e.target.value)} className="h-10 border-2 font-bold" /></div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">City</Label><Input defaultValue={seller?.city} onBlur={(e) => handleUpdateField('city', e.target.value)} className="h-10 border-2 font-bold" /></div>
                          <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">State</Label><Input defaultValue={seller?.state} onBlur={(e) => handleUpdateField('state', e.target.value)} className="h-10 border-2 font-bold" /></div>
                          <div className="space-y-1.5"><Label className="text-[9px] font-black uppercase">Zip</Label><Input defaultValue={seller?.zip} onBlur={(e) => handleUpdateField('zip', e.target.value)} className="h-10 border-2 font-bold" /></div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-2 shadow-sm border-primary/20 bg-primary/5">
                      <CardHeader className="bg-primary/10 border-b py-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2"><DollarSign className="h-3 w-3" /> Billing & Solution Fees</CardTitle>
                          <Lock className="h-3 w-3 text-primary/40" />
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase text-primary/60">Koop Patron Convenience Fee</Label>
                          <div className="h-10 px-3 flex items-center bg-white border-2 rounded-md font-mono font-black text-sm text-[#213147]">${((venue?.patronConvenienceFee || 0) / 100).toFixed(2)}</div>
                          <p className="text-[8px] font-bold text-muted-foreground uppercase leading-tight">Paid by patrons at checkout to support the solution.</p>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase text-primary/60">Monthly Subscription</Label>
                          <div className="h-10 px-3 flex items-center bg-white border-2 rounded-md font-mono font-black text-sm text-[#213147]">${(venue?.monthlySolutionFee || 0).toFixed(2)}</div>
                          <p className="text-[8px] font-bold text-muted-foreground uppercase leading-tight">Fixed monthly fee for venue operational access.</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-2 shadow-sm">
                      <CardHeader className="bg-slate-50 border-b py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147] flex items-center gap-2"><CreditCard className="h-3 w-3" /> Payment Processing</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        {venue?.payoutsEnabled ? (
                          <>
                            <div className="flex items-center gap-3 p-4 bg-green-50 border-2 border-green-100 rounded-xl">
                              <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                              <div>
                                <p className="text-xs font-black uppercase text-green-800">Stripe Connected</p>
                                <p className="text-[8px] font-bold text-green-700 uppercase tracking-widest">Payouts enabled — funds route directly to your account.</p>
                              </div>
                            </div>
                            {stripeAttention(venue) && (
                              <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl space-y-2">
                                <p className="text-xs font-black uppercase text-amber-800 flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> {stripeAttention(venue)!.label}</p>
                                <p className="text-[9px] font-bold text-amber-800 uppercase leading-tight">{stripeAttention(venue)!.detail} Finish this in Stripe so payouts are not interrupted.</p>
                                <Button
                                  onClick={handleConnectStripe}
                                  disabled={isConnectingStripe}
                                  className="w-full h-11 bg-[#635bff] hover:bg-[#5851e0] font-black uppercase tracking-widest text-[10px] gap-2"
                                >
                                  {isConnectingStripe ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                                  Open Stripe To Finish
                                </Button>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <p className="text-[9px] font-bold text-muted-foreground uppercase leading-tight">
                              {venue?.stripeAccountId
                                ? 'Onboarding started but not yet complete — finish setup to enable digital payments.'
                                : 'Connect a Stripe account to accept digital payments and receive payouts directly.'}
                            </p>
                            {venue?.stripeAccountId && stripeAttention(venue) && (
                              <p className="text-[9px] font-black text-amber-700 uppercase leading-tight">{stripeAttention(venue)!.detail}</p>
                            )}
                            <Button
                              onClick={handleConnectStripe}
                              disabled={isConnectingStripe}
                              className="w-full h-12 bg-[#635bff] hover:bg-[#5851e0] font-black uppercase tracking-widest text-[10px] gap-2"
                            >
                              {isConnectingStripe ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                              {venue?.stripeAccountId ? 'Continue Stripe Setup' : 'Connect With Stripe'}
                            </Button>
                            {venue?.stripeAccountId && (
                              <Button
                                variant="outline"
                                onClick={() => refreshStripeStatus(sellerId)}
                                disabled={isRefreshingStripe}
                                className="w-full h-10 border-2 font-black uppercase tracking-widest text-[9px] gap-2"
                              >
                                {isRefreshingStripe ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCcw className="h-3 w-3" />}
                                I Finished — Check Stripe Status
                              </Button>
                            )}
                          </>
                        )}
                      </CardContent>
                    </Card>
                    <Card className="border-2 shadow-sm md:col-span-2">
                      <CardHeader className="bg-slate-50 border-b py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147] flex items-center gap-2"><Receipt className="h-3 w-3" /> Sales Tax</CardTitle>
                        <CardDescription className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Set the tax rate patrons are charged for each service mode. Enter 0 if you don't charge tax on a mode. Applies to new orders; orders already placed keep the tax they were charged.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {seller?.menuTypes?.filter(m => AUTHORIZED_SERVICE_MODES.includes(m)).map(mode => (
                            <div key={`${mode}-${getTaxRate(seller, mode)}`} className="space-y-1.5 p-4 rounded-xl border-2 bg-slate-50 border-slate-100">
                              <Label htmlFor={`tax-${mode}`} className="text-[10px] font-black uppercase text-[#213147]">{mode}</Label>
                              <div className="relative">
                                <Input
                                  id={`tax-${mode}`}
                                  type="number"
                                  inputMode="decimal"
                                  min={0}
                                  max={100}
                                  step="0.01"
                                  defaultValue={getTaxRate(seller, mode)}
                                  onBlur={(e) => handleUpdateTaxRate(mode, e.target.value, e.target)}
                                  className="h-10 border-2 font-bold bg-white pr-8"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">%</span>
                              </div>
                              <p className="text-[8px] font-bold text-muted-foreground uppercase leading-tight">{getTaxRate(seller, mode) === 0 ? 'No tax charged' : 'Sales tax on the food and drink subtotal'}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-2 shadow-sm md:col-span-2">
                      <CardHeader className="bg-slate-50 border-b py-4">
                        <CardTitle className="text-[10px] font-black uppercase tracking-widest text-[#213147] flex items-center gap-2"><Timer className="h-3 w-3" /> Fulfillment Thresholds</CardTitle>
                        <CardDescription className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Defaults to Koop's settings for each mode. Override here to match your location, or leave blank to inherit the default.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        {seller?.menuTypes?.filter(m => AUTHORIZED_SERVICE_MODES.includes(m)).map(mode => {
                          const koopDefault = solutionConfig?.orderThresholds?.[mode] || { maxOrderAcknowledgeSeconds: 120, warningOrderProcessingMinutes: 15, maxOrderProcessingMinutes: 25 };
                          const venueOverride = seller?.orderThresholds?.[mode];
                          return (
                            <div key={mode} className="space-y-3 p-4 rounded-xl border-2 bg-slate-50 border-slate-100">
                              <p className="text-[10px] font-black uppercase text-[#213147]">{mode}</p>
                              <div className="grid grid-cols-3 gap-3">
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-muted-foreground">Ack Seconds</Label>
                                  <Input
                                    type="number"
                                    defaultValue={venueOverride?.maxOrderAcknowledgeSeconds ?? ''}
                                    placeholder={String(koopDefault.maxOrderAcknowledgeSeconds)}
                                    onBlur={(e) => {
                                      const val = e.target.value;
                                      handleUpdateField(`orderThresholds.${mode}.maxOrderAcknowledgeSeconds`, val === '' ? deleteField() : parseInt(val));
                                    }}
                                    className="h-10 border-2 font-bold bg-white"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-muted-foreground">Warning Min</Label>
                                  <Input
                                    type="number"
                                    defaultValue={venueOverride?.warningOrderProcessingMinutes ?? ''}
                                    placeholder={String(koopDefault.warningOrderProcessingMinutes)}
                                    onBlur={(e) => {
                                      const val = e.target.value;
                                      handleUpdateField(`orderThresholds.${mode}.warningOrderProcessingMinutes`, val === '' ? deleteField() : parseInt(val));
                                    }}
                                    className="h-10 border-2 font-bold bg-white"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[8px] font-black uppercase text-muted-foreground">Max Min</Label>
                                  <Input
                                    type="number"
                                    defaultValue={venueOverride?.maxOrderProcessingMinutes ?? ''}
                                    placeholder={String(koopDefault.maxOrderProcessingMinutes)}
                                    onBlur={(e) => {
                                      const val = e.target.value;
                                      handleUpdateField(`orderThresholds.${mode}.maxOrderProcessingMinutes`, val === '' ? deleteField() : parseInt(val));
                                    }}
                                    className="h-10 border-2 font-bold bg-white"
                                  />
                                </div>
                              </div>
                              <div className="pt-3 border-t border-slate-200 space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="text-left">
                                    <p className="text-[9px] font-black uppercase text-[#213147]">Auto-Pause Order Queue</p>
                                    <p className="text-[8px] font-bold text-muted-foreground uppercase">Stop new orders once the queue backs up, resume once it clears</p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between p-3 rounded-lg bg-white border-2 border-slate-100">
                                  <div className="text-left">
                                    <p className="text-[9px] font-black uppercase text-[#213147]">Scale With Active Staff</p>
                                    <p className="text-[8px] font-bold text-muted-foreground uppercase">On: numbers below are per active staff. Off: a flat count (e.g. kitchen capacity).</p>
                                  </div>
                                  <Switch
                                    checked={!!venueOverride?.queueScalesWithStaff}
                                    onCheckedChange={(val) => handleUpdateField(`orderThresholds.${mode}.queueScalesWithStaff`, val)}
                                    className="data-[state=checked]:bg-primary shrink-0"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-[8px] font-black uppercase text-muted-foreground">{venueOverride?.queueScalesWithStaff ? 'Max Orders / Staff' : 'Max Orders in Queue'}</Label>
                                    <Input
                                      type="number"
                                      defaultValue={venueOverride?.maxQueueSize ?? ''}
                                      placeholder="Off"
                                      onBlur={(e) => {
                                        const val = e.target.value;
                                        handleUpdateField(`orderThresholds.${mode}.maxQueueSize`, val === '' ? deleteField() : parseInt(val));
                                      }}
                                      className="h-10 border-2 font-bold bg-white"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-[8px] font-black uppercase text-muted-foreground">Resume At</Label>
                                    <Input
                                      type="number"
                                      defaultValue={venueOverride?.resumeQueueSize ?? ''}
                                      placeholder="Off"
                                      onBlur={(e) => {
                                        const val = e.target.value;
                                        if (val === '') {
                                          handleUpdateField(`orderThresholds.${mode}.resumeQueueSize`, deleteField());
                                          return;
                                        }
                                        const parsed = parseInt(val);
                                        const currentMax = venueOverride?.maxQueueSize;
                                        if (currentMax && parsed >= currentMax) {
                                          toast({ variant: 'destructive', title: 'Invalid Resume Threshold', description: 'Resume At must be lower than the max queue size.' });
                                          e.target.value = String(venueOverride?.resumeQueueSize ?? '');
                                          return;
                                        }
                                        handleUpdateField(`orderThresholds.${mode}.resumeQueueSize`, parsed);
                                      }}
                                      className="h-10 border-2 font-bold bg-white"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <Dialog open={isItemFormOpen} onOpenChange={setIsItemFormOpen}>
        <DialogContent closeClassName={CLOSE_ON_DARK} className="sm:max-w-[450px] rounded-[2rem] p-0 overflow-hidden border-2 shadow-2xl text-left max-h-[90vh] flex flex-col">
          <DialogHeader className="p-8 bg-[#213147] text-white shrink-0">
            <DialogTitle className="font-headline font-black uppercase tracking-tight text-white text-xl">
              {editingItem ? 'Edit Product' : 'New Product'}
            </DialogTitle>
          </DialogHeader>
          <Form {...itemForm}>
            <form onSubmit={itemForm.handleSubmit(onSaveItem)} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="p-8 space-y-6">
                <FormField
                  control={itemForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[10px] font-black uppercase">Product Name</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12 border-2 font-bold" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[10px] font-black uppercase">Description</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12 border-2 font-bold" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={itemForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase">Price ($)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} className="h-12 border-2 font-bold" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={itemForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase">Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 border-2 font-bold">
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.filter(c => c !== 'Featured').map(c => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={itemForm.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[10px] font-black uppercase">Photo</FormLabel>
                      <FormControl>
                        <ImageUploadDropzone
                          value={field.value}
                          onChange={field.onChange}
                          storagePath={`menuItemImages/${sellerId}`}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="isAvailable"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border-2 border-slate-100">
                      <FormLabel className="text-[10px] font-black uppercase text-[#213147]">In Stock</FormLabel>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-green-500" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {(modifierGroups || []).length > 0 && (
                  <FormField
                    control={itemForm.control}
                    name="modifierGroupIds"
                    render={() => (
                      <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase">Modifiers</FormLabel>
                        <div className="space-y-2">
                          {(modifierGroups || []).map(group => (
                            <FormField
                              key={group.id}
                              control={itemForm.control}
                              name="modifierGroupIds"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 p-3 rounded-xl border-2 bg-slate-50 border-slate-100">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(group.id)}
                                      onCheckedChange={(checked) => checked
                                        ? field.onChange([...(field.value || []), group.id])
                                        : field.onChange((field.value || []).filter((id: string) => id !== group.id))}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-[10px] font-black uppercase cursor-pointer">{group.name}</FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                      </FormItem>
                    )}
                  />
                )}
                {!editingItem && (
                  <p className="text-[9px] text-muted-foreground uppercase font-medium leading-relaxed">
                    New products start unassigned to any service mode. Use the Service Modes tab to make it orderable.
                  </p>
                )}
                </div>
              </div>
              <div className="p-8 pt-0 shrink-0">
                <Button type="submit" disabled={isProcessingItemSave} className="w-full h-14 bg-[#213147] font-black uppercase tracking-widest text-[11px] gap-2 shadow-xl">
                  {isProcessingItemSave ? <Loader2 className="animate-spin" /> : <Save className="h-4 w-4" />} {editingItem ? 'Save Changes' : 'Add Product'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isStaffFormOpen} onOpenChange={setIsStaffFormOpen}>
        <DialogContent closeClassName={CLOSE_ON_DARK} className="sm:max-w-[450px] rounded-[2rem] p-0 overflow-hidden border-2 shadow-2xl text-left">
          <DialogHeader className="p-8 bg-[#213147] text-white">
            <DialogTitle className="font-headline font-black uppercase tracking-tight text-white text-xl">
              {editingStaff ? 'Edit Personnel' : 'Add Fulfillment Staff'}
            </DialogTitle>
          </DialogHeader>
          <div className="p-8">
            <Form {...staffForm}>
              <form onSubmit={staffForm.handleSubmit(onSaveStaff)} className="space-y-6">
                <FormField 
                  control={staffForm.control} 
                  name="name" 
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[10px] font-black uppercase">Legal Full Name</FormLabel>
                      <FormControl>
                        <Input {...field} className="h-12 border-2 font-bold" />
                      </FormControl>
                    </FormItem>
                  )} 
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField 
                    control={staffForm.control} 
                    name="role" 
                    render={({ field }) => (
                      <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase">Role</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 border-2 font-bold">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Staff">Staff</SelectItem>
                            <SelectItem value="Manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} 
                  />
                  <FormField 
                    control={staffForm.control} 
                    name="pin" 
                    render={({ field }) => (
                      <FormItem className="text-left">
                        <FormLabel className="text-[10px] font-black uppercase">Login PIN</FormLabel>
                        <FormControl>
                          <Input {...field} maxLength={4} className="h-12 border-2 font-bold text-center tracking-[0.5em]" />
                        </FormControl>
                      </FormItem>
                    )} 
                  />
                </div>
                <Button type="submit" disabled={isProcessingSave} className="w-full h-14 bg-[#213147] font-black uppercase tracking-widest text-[11px] gap-2 shadow-xl">
                  {isProcessingSave ? <Loader2 className="animate-spin" /> : <Save className="h-4 w-4" />} Synchronize Staff Record
                </Button>
              </form>
            </Form>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent className="rounded-[2rem] border-2 shadow-2xl p-8">
          <AlertDialogHeader className="text-left space-y-4">
            <div className="bg-destructive/10 p-3 rounded-2xl w-fit"><Trash2 className="h-8 w-8 text-destructive" /></div>
            <div className="space-y-1">
              <AlertDialogTitle className="font-headline font-black uppercase text-xl">Delete Menu Item?</AlertDialogTitle>
              <AlertDialogDescription className="text-sm font-medium leading-relaxed">
                <strong className="text-foreground">{itemToDelete?.name}</strong> will be removed from your menu and from every service mode. Orders already placed are not affected. This can&apos;t be undone.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8 gap-3">
            <AlertDialogCancel className="rounded-xl font-black uppercase text-[10px] tracking-widest border-2 h-12">Keep Item</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteItem} className="bg-destructive hover:bg-destructive/90 rounded-xl font-black uppercase text-[10px] tracking-widest h-12 px-8">
              Delete Item
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!pauseConfirmMode} onOpenChange={(open) => !open && setPauseConfirmMode(null)}>
        <AlertDialogContent className="rounded-[2rem] border-2 shadow-2xl p-8">
          <AlertDialogHeader className="text-left space-y-4">
            <div className="bg-destructive/10 p-3 rounded-2xl w-fit"><Ban className="h-8 w-8 text-destructive" /></div>
            <div className="space-y-1">
              <AlertDialogTitle className="font-headline font-black uppercase text-xl">Pause New Orders?</AlertDialogTitle>
              <AlertDialogDescription className="text-sm font-medium leading-relaxed">
                This stops new orders for {pauseConfirmMode} venue-wide until someone turns it back on. Orders already placed are not affected.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8 gap-3">
            <AlertDialogCancel className="rounded-xl font-black uppercase text-[10px] tracking-widest border-2 h-12">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPauseMode} className="bg-destructive hover:bg-destructive/90 rounded-xl font-black uppercase text-[10px] tracking-widest h-12 px-8">
              Pause Orders
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
