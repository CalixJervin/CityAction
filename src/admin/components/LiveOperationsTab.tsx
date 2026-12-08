import { useMemo, useState } from "react";
import { AlertTriangle, Clock3, Filter, Layers, RotateCcw } from "lucide-react";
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
import {
  CATEGORY_CONFIG,
  MAP_STAGES,
  getTicketMapStage,
  type MapVisualStage,
} from "@/constants/civic";
import { cn } from "@/lib/utils";
import { getAllBarangays } from "@/services/barangayGeoService";
import { evaluateTicketSla } from "@/services/slaService";
import type { SlaHealth, Ticket } from "@/types/civic";

interface LiveOperationsTabProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticket: Ticket) => void;
}

export function LiveOperationsTab({
  tickets,
  selectedTicketId,
  onSelectTicket,
}: LiveOperationsTabProps) {
  const barangays = useMemo(() => getAllBarangays(), []);

  const [mapStageFilter, setMapStageFilter] = useState<MapVisualStage | "all">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");
  const [slaFilter, setSlaFilter] = useState<"all" | SlaHealth>("all");
  const [minUpvotes, setMinUpvotes] = useState<string>("1");

  const hasActiveFilters =
    mapStageFilter !== "all" ||
    categoryFilter !== "all" ||
    barangayFilter !== "all" ||
    slaFilter !== "all" ||
    minUpvotes !== "1";

  const resetFilters = () => {
    setMapStageFilter("all");
    setCategoryFilter("all");
    setBarangayFilter("all");
    setSlaFilter("all");
    setMinUpvotes("1");
  };

  const quickAlertCounts = useMemo(() => {
    let nearing = 0;
    let overdue = 0;
    let disputed = 0;
    for (const tk of tickets) {
      if (tk.status === "Archived") continue;
      if (tk.status === "Reopened / Disputed") disputed += 1;
      const health = evaluateTicketSla(tk).health;
      if (health === "Nearing Deadline") nearing += 1;
      else if (health === "Overdue") overdue += 1;
    }
    return { nearing, overdue, disputed };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const minCount = Number(minUpvotes) || 1;
    return tickets.filter((tk) => {
      if (tk.status === "Archived") return false;
      if (
        mapStageFilter !== "all" &&
        getTicketMapStage(tk.status) !== mapStageFilter
      ) {
        return false;
      }
      if (categoryFilter !== "all" && tk.category !== categoryFilter)
        return false;
      if (
        barangayFilter !== "all" &&
        String(tk.barangay_id) !== barangayFilter
      ) {
        return false;
      }
      if (slaFilter !== "all" && evaluateTicketSla(tk).health !== slaFilter) {
        return false;
      }
      if (tk.confirmation_count < minCount) return false;
      return true;
    });
  }, [
    tickets,
    mapStageFilter,
    categoryFilter,
    barangayFilter,
    slaFilter,
    minUpvotes,
  ]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      {/* Top Filter Bar & Quick Alert Pills */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>

          <Select
            value={mapStageFilter}
            onValueChange={(value) => {
              if (value === "all") {
                setMapStageFilter("all");
                return;
              }
              const stage = MAP_STAGES.find(({ id }) => id === value);
              if (stage) setMapStageFilter(stage.id);
            }}
          >
            <SelectTrigger className="h-8 w-[165px] text-xs">
              <SelectValue placeholder="All Map Stages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Map Stages</SelectItem>
              {MAP_STAGES.map((stage) => (
                <SelectItem key={stage.id} value={stage.id}>
                  {stage.adminLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 w-[170px] text-xs">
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
            <SelectTrigger className="h-8 w-[155px] text-xs">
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

          <Select
            value={slaFilter}
            onValueChange={(v) => setSlaFilter(v as "all" | SlaHealth)}
          >
            <SelectTrigger className="h-8 w-[150px] text-xs">
              <SelectValue placeholder="All Deadlines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Deadlines</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
              <SelectItem value="Nearing Deadline">Nearing Deadline</SelectItem>
              <SelectItem value="On Track">On Track</SelectItem>
              <SelectItem value="Not Started">Not Started</SelectItem>
            </SelectContent>
          </Select>

          <Select value={minUpvotes} onValueChange={setMinUpvotes}>
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Upvotes: 1+ (All)</SelectItem>
              <SelectItem value="3">Upvotes: 3+</SelectItem>
              <SelectItem value="5">Upvotes: 5+</SelectItem>
              <SelectItem value="10">Upvotes: 10+</SelectItem>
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

        {/* Clickable Summary Status Chips + Active Pin Count */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setSlaFilter((prev) =>
                prev === "Nearing Deadline" ? "all" : "Nearing Deadline"
              )
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
              slaFilter === "Nearing Deadline"
                ? "border-amber-600 bg-amber-600 text-white"
                : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            )}
          >
            <Clock3 className="h-3 w-3" />
            {quickAlertCounts.nearing} nearing SLA
          </button>

          <button
            type="button"
            onClick={() =>
              setSlaFilter((prev) => (prev === "Overdue" ? "all" : "Overdue"))
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
              slaFilter === "Overdue"
                ? "border-red-600 bg-red-600 text-white"
                : "border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
            )}
          >
            <AlertTriangle className="h-3 w-3" />
            {quickAlertCounts.overdue} overdue
          </button>

          <button
            type="button"
            onClick={() =>
              setMapStageFilter((prev) =>
                prev === "disputed" ? "all" : "disputed"
              )
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
              mapStageFilter === "disputed"
                ? "border-[#c2410c] bg-[#c2410c] text-white"
                : "border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100"
            )}
          >
            {quickAlertCounts.disputed} disputed
          </button>

          <Badge
            variant="secondary"
            className="gap-1.5 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
          >
            <Layers className="h-3.5 w-3.5 text-emerald-700" />
            {filteredTickets.length} visible
          </Badge>
        </div>
      </div>

      {/* Full-width Shared Tuguegarao Clustered Map */}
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
