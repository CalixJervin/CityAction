import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  ClipboardList,
  Map as MapIcon,
  Menu,
  Plus,
  Radio,
} from "lucide-react";
import { AnalyticsTab } from "@/admin/components/AnalyticsTab";
import { LiveOperationsTab } from "@/admin/components/LiveOperationsTab";
import { ProxyReportDialog } from "@/admin/components/ProxyReportDialog";
import { QueueSlaTab } from "@/admin/components/QueueSlaTab";
import { TicketActionSheet } from "@/admin/components/TicketActionSheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { ticketService } from "@/services/ticketService";
import type { Ticket } from "@/types/civic";

type AdminSectionId = "live" | "queue" | "analytics";

interface SidebarNavContentProps {
  activeSection: AdminSectionId;
  disputedCount: number;
  onSelectSection: (section: AdminSectionId) => void;
  onOpenProxyModal: () => void;
}

function SidebarNavContent({
  activeSection,
  disputedCount,
  onSelectSection,
  onOpenProxyModal,
}: SidebarNavContentProps) {
  const navItems: Array<{
    id: AdminSectionId;
    label: string;
    subtitle: string;
    icon: typeof MapIcon;
    badgeCount?: number;
  }> = [
    {
      id: "live",
      label: "Live Operations",
      subtitle: "Active map & dispatch drawer",
      icon: MapIcon,
    },
    {
      id: "queue",
      label: "Ticket Queue",
      subtitle: "Deadlines, search & export",
      icon: ClipboardList,
      badgeCount: disputedCount,
    },
    {
      id: "analytics",
      label: "Reports & Hotspots",
      subtitle: "Repair hotspots & office stats",
      icon: BarChart3,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between bg-white p-4 text-slate-900">
      <div className="space-y-6">
        {/* Municipal Brand Header */}
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0f2942] text-sm font-bold tracking-tight text-white shadow-2xs">
            TC
          </div>
          <div className="min-w-0">
            <p className="truncate font-['Plus_Jakarta_Sans'] text-[15px] font-bold tracking-tight text-slate-900">
              City Action Center
            </p>
            <p className="truncate text-xs font-medium text-slate-500">
              Tuguegarao City
            </p>
          </div>
        </div>

        {/* Persistent Walk-In / SMS Proxy Trigger */}
        <Button
          type="button"
          onClick={onOpenProxyModal}
          className="h-10 w-full gap-2 rounded-lg bg-[#0f5c4d] text-[13px] font-semibold text-white shadow-2xs hover:bg-[#0c4a3e]"
        >
          <Plus className="h-4 w-4" />
          Log Walk-In / SMS Report
        </Button>

        {/* Three Persistent Workspaces */}
        <nav aria-label="Action Center Workspaces" className="space-y-1.5">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-slate-400">
            Workspaces
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectSection(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                  isActive
                    ? "bg-[#0f2942] text-white shadow-2xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    isActive ? "text-slate-200" : "text-slate-500"
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold leading-tight">
                    {item.label}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 truncate text-[11.5px] font-normal",
                      isActive ? "text-slate-300" : "text-slate-500"
                    )}
                  >
                    {item.subtitle}
                  </p>
                </div>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <Badge
                    className={cn(
                      "h-5 px-1.5 text-[11px] font-semibold",
                      isActive
                        ? "bg-[#c2410c] text-white"
                        : "bg-orange-100 text-orange-800"
                    )}
                  >
                    {item.badgeCount}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Dispatcher Status Footer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800">Dispatcher #02</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Online
          </span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] leading-snug text-slate-500">
          <Radio className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          49 Barangays • Radio &amp; SMS Updates Active
        </p>
      </div>
    </div>
  );
}

export function AdminApp() {
  const [activeSection, setActiveSection] = useState<AdminSectionId>("live");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [ticketsVersion, setTicketsVersion] = useState(0);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [queueBarangayFilter, setQueueBarangayFilter] = useState<string | null>(
    null
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [proxyOpen, setProxyOpen] = useState(false);

  const refreshTickets = useCallback(() => {
    setTicketsVersion((v) => v + 1);
  }, []);

  // Refresh when database polling or another demo tab updates reports.
  useEffect(() => {
    const onStorage = () => refreshTickets();
    window.addEventListener("storage", onStorage);
    window.addEventListener("tickets-updated", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tickets-updated", onStorage);
    };
  }, [refreshTickets]);

  const allTickets = useMemo(() => {
    void ticketsVersion;
    return ticketService.listAllTickets("admin-portal");
  }, [ticketsVersion]);

  const selectedTicket = useMemo<Ticket | null>(() => {
    if (!selectedTicketId) return null;
    return allTickets.find((t) => t.ticket_id === selectedTicketId) ?? null;
  }, [allTickets, selectedTicketId]);

  const disputedCount = useMemo(
    () => allTickets.filter((t) => t.status === "Reopened / Disputed").length,
    [allTickets]
  );

  const handleOpenTicket = useCallback((ticket: Ticket) => {
    setSelectedTicketId(ticket.ticket_id);
    setSheetOpen(true);
  }, []);

  const handleSheetOpenChange = useCallback((open: boolean) => {
    setSheetOpen(open);
    if (!open) setSelectedTicketId(null);
  }, []);

  const sectionHeaderMeta: Record<
    AdminSectionId,
    { title: string; subtitle: string }
  > = {
    live: {
      title: "Live Operations",
      subtitle: "Click any map pin to review, assign, or update a report",
    },
    queue: {
      title: "Ticket Queue",
      subtitle:
        "Track response deadlines, follow up reopened reports, and export lists",
    },
    analytics: {
      title: "Reports & Hotspots",
      subtitle:
        "Resolved and archived tickets only — open and pending reports never appear here",
    },
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900">
      {/* Persistent Left-Hand Sidebar Navbar */}
      <aside className="hidden w-[272px] shrink-0 border-r border-slate-200 md:block">
        <SidebarNavContent
          activeSection={activeSection}
          disputedCount={disputedCount}
          onSelectSection={setActiveSection}
          onOpenProxyModal={() => setProxyOpen(true)}
        />
      </aside>

      {/* Mobile Sidebar Sheet (< md) */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Action Center Navigation</SheetTitle>
          </SheetHeader>
          <SidebarNavContent
            activeSection={activeSection}
            disputedCount={disputedCount}
            onSelectSection={(sec) => {
              setActiveSection(sec);
              setMobileNavOpen(false);
            }}
            onOpenProxyModal={() => {
              setMobileNavOpen(false);
              setProxyOpen(true);
            }}
          />
        </SheetContent>
      </Sheet>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Open sidebar navigation"
              onClick={() => setMobileNavOpen(true)}
              className="h-9 w-9 shrink-0 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate font-['Plus_Jakarta_Sans'] text-lg font-bold tracking-tight text-slate-900">
                {sectionHeaderMeta[activeSection].title}
              </h1>
              <p className="truncate text-[13px] text-slate-500">
                {sectionHeaderMeta[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setProxyOpen(true)}
              className="h-9 gap-1.5 bg-[#0f5c4d] text-xs font-semibold text-white hover:bg-[#0c4a3e] md:hidden"
            >
              <Plus className="h-3.5 w-3.5" />
              Walk-In / SMS
            </Button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-hidden">
          {activeSection === "live" && (
            <LiveOperationsTab
              tickets={allTickets}
              selectedTicketId={selectedTicket?.ticket_id ?? null}
              onSelectTicket={handleOpenTicket}
            />
          )}
          {activeSection === "queue" && (
            <QueueSlaTab
              tickets={allTickets}
              barangayFilter={queueBarangayFilter}
              onClearBarangayFilter={() => setQueueBarangayFilter(null)}
              onOpenTicket={handleOpenTicket}
            />
          )}
          {activeSection === "analytics" && (
            <AnalyticsTab
              tickets={allTickets}
              onViewBarangayInQueue={(barangayName) => {
                setQueueBarangayFilter(barangayName);
                setActiveSection("queue");
              }}
            />
          )}
        </main>
      </div>

      {/* Right Slide-Over Action Sheet */}
      <TicketActionSheet
        ticket={selectedTicket}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        onTicketUpdated={refreshTickets}
      />

      {/* Walk-In / SMS Proxy Modal */}
      <ProxyReportDialog
        open={proxyOpen}
        onOpenChange={setProxyOpen}
        onCreated={(created) => {
          refreshTickets();
          setSelectedTicketId(created.ticket_id);
          setSheetOpen(true);
        }}
      />

      <Toaster position="top-right" richColors />
    </div>
  );
}

export default AdminApp;
