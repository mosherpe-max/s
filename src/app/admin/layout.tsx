'use client';

import { CLOSE_ON_DARK } from '@/components/ui/dialog';
import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Target, 
  Store, 
  Settings2, 
  LogOut, 
  PanelLeft, 
  ChevronRightSquare,
  Menu,
  ShieldCheck,
  Library,
  Receipt,
  BarChart3,
  UsersRound,
  Gauge
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, getDisplayNameFromEmail } from '@/lib/utils';
import { useKoopRole } from '@/lib/use-koop-role';
import { StylizedKoopLogo } from '@/components/header';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger 
} from '@/components/ui/sheet';
import Link from 'next/link';

const NAV_ITEMS: { id: string; label: string; icon: React.ElementType; href: string; superAdminOnly?: boolean }[] = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard, href: "/admin/dashboard" },
  { id: "sales", label: "Sales CRM", icon: Target, href: "/admin/sales" },
  { id: "venues", label: "Venue Registry", icon: Store, href: "/admin/venues" },
  { id: "sales-report", label: "Sales Report", icon: Receipt, href: "/admin/sales-report" },
  { id: "analytics", label: "Analytics", icon: BarChart3, href: "/admin/analytics" },
  { id: "founding-scorecard", label: "Founding Scorecard", icon: Gauge, href: "/admin/founding-scorecard" },
  { id: "patrons", label: "Patrons", icon: UsersRound, href: "/admin/patrons" },
  { id: "libraries", label: "Global Libraries", icon: Library, href: "/admin/libraries" },
  { id: "system", label: "System Config", icon: Settings2, href: "/admin/system", superAdminOnly: true }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { user, isLoading, isSuperAdmin, isKoopAdmin } = useKoopRole();

  // The Koop team gets everything except System Config (team access, resets, global settings).
  const navItems = NAV_ITEMS.filter((item) => isSuperAdmin || !item.superAdminOnly);

  useEffect(() => {
    if (!isLoading && (!user || !isKoopAdmin)) {
      router.push('/login');
    } else if (!isLoading && !isSuperAdmin && NAV_ITEMS.some((item) => item.superAdminOnly && pathname.startsWith(item.href))) {
      router.replace('/admin/dashboard');
    }
  }, [user, isLoading, isKoopAdmin, isSuperAdmin, pathname, router]);

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
    } finally {
      router.replace('/login');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#213147]">
        <ShieldCheck className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !isKoopAdmin) {
    return null;
  }

  const NavButton = ({ item, isSidebar }: { item: typeof NAV_ITEMS[0], isSidebar?: boolean }) => {
    const active = pathname === item.href;
    return (
      <Link
        href={item.href}
        onClick={() => !isSidebar && setIsMobileMenuOpen(false)}
        className={cn(
          "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 group relative text-left",
          active ? "bg-primary/10 text-primary" : "text-slate-400 hover:bg-white/5 hover:text-white"
        )}
      >
        <item.icon className={cn("h-5 w-5 shrink-0", active ? "text-primary" : "group-hover:text-white")} />
        {(isSidebar ? sidebarOpen : true) && (
          <span className={cn("text-[10px] font-black uppercase tracking-widest leading-none", active ? "text-primary" : "")}>
            {item.label}
          </span>
        )}
        {active && isSidebar && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full" />}
      </Link>
    );
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-left">
      {/* DESKTOP SIDEBAR */}
      <aside className={cn(
        "bg-[#213147] hidden md:flex flex-col transition-all duration-300 relative border-r-4 border-primary/20 shrink-0 z-40",
        sidebarOpen ? "w-64" : "w-20"
      )}>
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          {sidebarOpen && <StylizedKoopLogo size="md" />}
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="text-white/20 hover:text-white mx-auto">
            {sidebarOpen ? <PanelLeft className="h-4 w-4" /> : <ChevronRightSquare className="h-4 w-4" />}
          </Button>
        </div>
        <ScrollArea className="flex-1 p-3">
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavButton key={item.id} item={item} isSidebar />
            ))}
          </nav>
        </ScrollArea>
        <div className="p-4 border-t border-white/5">
          <Button variant="ghost" className="w-full justify-start text-white/40 hover:text-white gap-3 px-4 h-12" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            {sidebarOpen && <span className="text-[10px] font-black uppercase tracking-widest">Log Out</span>}
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* GLOBAL ADMIN HEADER - navy + red accent, matching the sidebar and
            the patron-facing AppHeader, instead of a plain white bar that
            broke the brand chrome up into two mismatched halves. */}
        <header className="h-16 bg-[#213147] border-b-2 border-[#E50000] flex items-center justify-between px-6 shrink-0 z-30 shadow-sm">
          <div className="flex items-center gap-4">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden"><Menu className="h-6 w-6 text-white" /></Button>
              </SheetTrigger>
              <SheetContent side="left" closeClassName={CLOSE_ON_DARK} className="w-72 bg-[#213147] border-0 p-0 text-white">
                <SheetHeader className="p-6 border-b border-white/5 text-left">
                  <StylizedKoopLogo size="md" />
                  <SheetTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mt-2">Solution Control</SheetTitle>
                </SheetHeader>
                <div className="p-4">
                  {navItems.map((item) => (
                    <NavButton key={item.id} item={item} />
                  ))}
                </div>
              </SheetContent>
            </Sheet>
            <div className="hidden md:flex items-center gap-3">
              <StylizedKoopLogo size="sm" />
              <div className="flex flex-col">
                <h1 className="text-sm font-black text-white uppercase tracking-tight leading-none mb-1">Solution Control</h1>
                <p className="text-[9px] font-bold text-white/50 uppercase tracking-widest leading-none">Global Administrator Instance</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex flex-col items-end text-right mr-1 hidden sm:flex">
                <span className="text-[10px] font-black uppercase text-white leading-none mb-1">{isSuperAdmin ? 'Status: God Mode' : 'Status: Koop Team'}</span>
                <span className="text-[8px] font-bold text-green-400 uppercase tracking-widest flex items-center gap-1">
                  <div className="h-1 w-1 rounded-full bg-green-400 animate-pulse" /> Security Feed Active
                </span>
             </div>
             <div className="flex items-center gap-2.5 bg-white/10 rounded-full pl-1 pr-3 py-1">
                <div className="h-8 w-8 rounded-full bg-[#E50000] flex items-center justify-center shrink-0">
                   <span className="text-white text-xs font-black uppercase">{getDisplayNameFromEmail(user?.email).charAt(0)}</span>
                </div>
                <div className="hidden sm:flex flex-col items-start leading-none">
                   <span className="text-[9px] font-black uppercase text-white truncate max-w-[140px]">{getDisplayNameFromEmail(user?.email)}</span>
                   <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest">{isSuperAdmin ? 'Koop Admin' : 'Koop Team'}</span>
                </div>
             </div>
             <button onClick={handleLogout} aria-label="Log Out" className="p-2 text-white/50 hover:text-red-400 transition-colors flex items-center gap-2">
               <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Log Out</span>
               <LogOut className="h-5 w-5" />
             </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-[#F8FAFC]">
          {children}
        </main>
      </div>
    </div>
  );
}
