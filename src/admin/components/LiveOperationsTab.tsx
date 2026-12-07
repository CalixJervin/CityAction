import { useMemo, useState } from "react";
import { Filter, Layers, RotateCcw } from "lucide-react";
import { AdminLiveMap } from "@/admin/components/AdminLiveMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_CONFIG } from "@/constants/civic";
import { getAllBarangays } from "@/services/barangayGeoService";
import type { Ticket, TicketStatus } from "@/types/civic";

interface LiveOperationsTabProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticket: Ticket) => void;
}

const FILTER_STATUSES: TicketStatus[] = [
  "Submitted / Pending",
  "Verified",
  "Dispatched to [Office]",
  "In Progress",
  "Work Completed",
  "Pending Verification",
  "Reopened / Disputed",
  "Resolved",
  "Rejected",
];

export function LiveOperationsTab({
  tickets,
  selectedTicketId,
  onSelectTicket,
}: LiveOperationsTabProps) {
  const barangays = useMemo(() => getAllBarangays(), []);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");
  const [minUpvotes, setMinUpvotes] = useState<string>("1");

  const hasActiveFilters =
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    barangayFilter !== "all" ||
    minUpvotes !== "1";

  const resetFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setBarangayFilter("all");
    setMinUpvotes("1");
  };

  const filteredTickets = useMemo(() => {
    const minCount = Number(minUpvotes) || 1;
    return tickets.filter((tk) => {
      if (tk.status === "Archived") return false;
      if (statusFilter !== "all" && tk.status !== statusFilter) return false;
      if (categoryFilter !== "all" && tk.category !== categoryFilter)
        return false;
      if (
        barangayFilter !== "all" &&
        String(tk.barangay_id) !== barangayFilter
      ) {
        return false;
      }
      if (tk.confirmation_count < minCount) return false;
      return true;
    });
  }, [tickets, statusFilter, categoryFilter, barangayFilter, minUpvotes]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      {/* Top Filter Bar (SSOT Sec. 6.1) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-[170px] text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {FILTER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 w-[180px] text-xs">
              <SelectValue placeholder="All 8 Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All 8 Categories</SelectItem>
              {CATEGORY_CONFIG.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={barangayFilter} onValueChange={setBarangayFilter}>
            <SelectTrigger className="h-8 w-[170px] text-xs">
              <SelectValue placeholder="All 49 Barangays" />
            </SelectTrigger>
            <SelectContent className="max-h-[260px]">
              <SelectItem value="all">All 49 Barangays</SelectItem>
              {barangays.map((b) => (
                <SelectItem key={b.psgcCode} value={String(b.psgcCode)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={minUpvotes} onValueChange={setMinUpvotes}>
            <SelectTrigger className="h-8 w-[145px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Confirmations: 1+ (All)</SelectItem>
              <SelectItem value="3">Confirmations: 3+</SelectItem>
              <SelectItem value="5">Confirmations: 5+</SelectItem>
              <SelectItem value="10">Confirmations: 10+</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={resetFilters}
              className="h-8 gap-1 px-2 text-xs text-slate-600"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          )}
        </div>

        <Badge
          variant="secondary"
          className="gap-1.5 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
        >
          <Layers className="h-3.5 w-3.5 text-emerald-700" />
          {filteredTickets.length} active reports • Click a pin to view
        </Badge>
      </div>

      {/* Full-width ~70%+ Shared Tuguegarao Clustered Map */}
      <div className="min-h-0 flex-1">
        <AdminLiveMap
          tickets={filteredTickets}
          selectedTicketId={selectedTicketId}
          onSelectTicket={onSelectTicket}
        />
      </div>
    </div>
  );
}
