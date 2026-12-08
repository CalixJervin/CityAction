import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  AdminHeatmapMap,
  type AnalyticsMapViewMode,
  type RecurringSpotCluster,
} from "@/admin/components/AdminHeatmapMap";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { CATEGORY_CONFIG, DEDUP_RADIUS_METERS } from "@/constants/civic";
import { cn } from "@/lib/utils";
import {
  distanceMeters,
  getAllBarangays,
  getBarangayByCode,
} from "@/services/barangayGeoService";
import { evaluateTicketSla } from "@/services/slaService";
import type { Ticket } from "@/types/civic";

interface AnalyticsTabProps {
  tickets: Ticket[];
  onViewBarangayInQueue?: (barangayName: string) => void;
}

type PeriodFilter = "30d" | "90d" | "180d" | "365d" | "all";
type SlaOutcomeFilter = "all" | "met" | "missed";

function buildRecurringSpots(resolvedTickets: Ticket[]): RecurringSpotCluster[] {
  const visited = new Set<string>();
  const clusters: RecurringSpotCluster[] = [];

  for (let i = 0; i < resolvedTickets.length; i++) {
    const seed = resolvedTickets[i];
    if (visited.has(seed.ticket_id)) continue;

    const group: Ticket[] = [seed];
    visited.add(seed.ticket_id);

    let cursor = 0;
    while (cursor < group.length) {
      const current = group[cursor];
      for (const candidate of resolvedTickets) {
        if (visited.has(candidate.ticket_id)) continue;
        if (candidate.category !== current.category) continue;
        const dist = distanceMeters(
          current.lng,
          current.lat,
          candidate.lng,
          candidate.lat
        );
        if (dist <= DEDUP_RADIUS_METERS) {
          visited.add(candidate.ticket_id);
          group.push(candidate);
        }
      }
      cursor += 1;
    }

    if (group.length >= 2) {
      const avgLat =
        group.reduce((sum, tk) => sum + tk.lat, 0) / group.length;
      const avgLng =
        group.reduce((sum, tk) => sum + tk.lng, 0) / group.length;

      const slaSamples = group
        .map((tk) => evaluateTicketSla(tk))
        .filter((s) => s.started);
      const avgResolutionHours =
        slaSamples.length > 0
          ? Math.round(
              slaSamples.reduce((sum, s) => sum + s.elapsedHours, 0) /
                slaSamples.length
            )
          : null;

      clusters.push({
        id: `spot-${seed.ticket_id}`,
        category: seed.category,
        barangayName: seed.barangay_name,
        barangayCode: seed.barangay_id,
        landmarkLabel:
          seed.nearest_landmark?.trim() || `${seed.barangay_name} cluster`,
        lat: avgLat,
        lng: avgLng,
        count: group.length,
        avgResolutionHours,
      });
    }
  }

  return clusters.sort((a, b) => b.count - a.count);
}

export function AnalyticsTab({
  tickets,
  onViewBarangayInQueue,
}: AnalyticsTabProps) {
  const barangays = useMemo(() => getAllBarangays(), []);

  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [officeFilter, setOfficeFilter] = useState<string>("all");
  const [barangayFilter, setBarangayFilter] = useState<string>("all");
  const [slaOutcomeFilter, setSlaOutcomeFilter] =
    useState<SlaOutcomeFilter>("all");

  const [mapViewMode, setMapViewMode] =
    useState<AnalyticsMapViewMode>("choropleth");
  const [selectedBarangayCode, setSelectedBarangayCode] = useState<
    number | null
  >(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);

  const hasActiveFilters =
    periodFilter !== "all" ||
    categoryFilter !== "all" ||
    officeFilter !== "all" ||
    barangayFilter !== "all" ||
    slaOutcomeFilter !== "all";

  const resetFilters = () => {
    setPeriodFilter("all");
    setCategoryFilter("all");
    setOfficeFilter("all");
    setBarangayFilter("all");
    setSlaOutcomeFilter("all");
  };

  // Strict historical scope: Resolved & Archived tickets only
  const filteredResolved = useMemo(() => {
    const nowMs = Date.now();
    const periodDays =
      periodFilter === "30d"
        ? 30
        : periodFilter === "90d"
          ? 90
          : periodFilter === "180d"
            ? 180
            : periodFilter === "365d"
              ? 365
              : null;

    return tickets.filter((tk) => {
      if (tk.status !== "Resolved" && tk.status !== "Archived") return false;

      if (periodDays !== null) {
        const refIso = tk.resolved_at ?? tk.created_at;
        const ageDays = (nowMs - Date.parse(refIso)) / 86_400_000;
        if (ageDays > periodDays) return false;
      }

      if (categoryFilter !== "all" && tk.category !== categoryFilter) {
        return false;
      }

      if (officeFilter !== "all") {
        if (officeFilter === "barangay") {
          if (!tk.primary_office_id?.startsWith("bgy-")) return false;
        } else if (tk.primary_office_id !== officeFilter) {
          return false;
        }
      }

      if (
        barangayFilter !== "all" &&
        String(tk.barangay_id) !== barangayFilter
      ) {
        return false;
      }

      if (slaOutcomeFilter !== "all") {
        const sla = evaluateTicketSla(tk);
        if (slaOutcomeFilter === "met" && sla.health !== "On Track") {
          return false;
        }
        if (slaOutcomeFilter === "missed" && sla.health !== "Overdue") {
          return false;
        }
      }

      return true;
    });
  }, [
    tickets,
    periodFilter,
    categoryFilter,
    officeFilter,
    barangayFilter,
    slaOutcomeFilter,
  ]);

  const metrics = useMemo(() => {
    const resolvedCount = filteredResolved.length;
    const slaEvaluated = filteredResolved.filter(
      (t) => evaluateTicketSla(t).started
    );
    const slaMetCount = slaEvaluated.filter(
      (t) => evaluateTicketSla(t).health === "On Track"
    ).length;
    const slaCompliancePct =
      slaEvaluated.length > 0
        ? Math.round((slaMetCount / slaEvaluated.length) * 100)
        : 0;

    const avgResolutionHoursNum =
      slaEvaluated.length > 0
        ? slaEvaluated.reduce(
            (sum, t) => sum + evaluateTicketSla(t).elapsedHours,
            0
          ) / slaEvaluated.length
        : null;

    const avgResolutionLabel =
      avgResolutionHoursNum === null
        ? "—"
        : avgResolutionHoursNum >= 24
          ? `${(avgResolutionHoursNum / 24).toFixed(1)} days`
          : `${avgResolutionHoursNum.toFixed(1)} hrs`;

    const barangayMap = new Map<
      number,
      {
        psgcCode: number;
        name: string;
        count: number;
        slaMet: number;
        slaBreached: number;
        slaTotal: number;
        avgHoursSum: number;
      }
    >();

    for (const tk of filteredResolved) {
      const existing = barangayMap.get(tk.barangay_id) ?? {
        psgcCode: tk.barangay_id,
        name: tk.barangay_name,
        count: 0,
        slaMet: 0,
        slaBreached: 0,
        slaTotal: 0,
        avgHoursSum: 0,
      };
      existing.count += 1;
      const sla = evaluateTicketSla(tk);
      if (sla.started) {
        existing.slaTotal += 1;
        existing.avgHoursSum += sla.elapsedHours;
        if (sla.health === "On Track") existing.slaMet += 1;
        else if (sla.health === "Overdue") existing.slaBreached += 1;
      }
      barangayMap.set(tk.barangay_id, existing);
    }

    const topBarangays = Array.from(barangayMap.values())
      .map((item) => {
        const avgHrs =
          item.slaTotal > 0 ? item.avgHoursSum / item.slaTotal : null;
        return {
          psgcCode: item.psgcCode,
          name: item.name,
          count: item.count,
          slaBreached: item.slaBreached,
          avgTimeLabel:
            avgHrs === null
              ? "—"
              : avgHrs >= 24
                ? `${(avgHrs / 24).toFixed(1)} days`
                : `${Math.round(avgHrs)} hrs`,
        };
      })
      .sort((a, b) => b.count - a.count);

    const recurringSpots = buildRecurringSpots(filteredResolved);

    return {
      resolvedCount,
      avgResolutionLabel,
      slaMetCount,
      slaEvaluatedCount: slaEvaluated.length,
      slaCompliancePct,
      topBarangays,
      recurringSpots,
    };
  }, [filteredResolved]);

  const topBarangay = metrics.topBarangays[0] ?? null;
  const maxBarangayCount = topBarangay?.count || 1;
  const topBarangaySharePct =
    topBarangay && metrics.resolvedCount > 0
      ? Math.round((topBarangay.count / metrics.resolvedCount) * 100)
      : 0;

  // Auto-focus top barangay if none manually clicked yet
  const effectiveBarangayCode =
    selectedBarangayCode ?? topBarangay?.psgcCode ?? null;

  const activeBarangayDetail = useMemo(() => {
    if (effectiveBarangayCode === null) return null;
    const summary = metrics.topBarangays.find(
      (b) => b.psgcCode === effectiveBarangayCode
    );
    if (summary) return summary;
    const fallback = getBarangayByCode(effectiveBarangayCode);
    if (!fallback) return null;
    return {
      psgcCode: fallback.psgcCode,
      name: fallback.name,
      count: 0,
      slaBreached: 0,
      avgTimeLabel: "—",
    };
  }, [effectiveBarangayCode, metrics.topBarangays]);

  const periodContextLabel =
    periodFilter === "30d"
      ? "Last 30 days"
      : periodFilter === "90d"
        ? "Last 90 days"
        : periodFilter === "180d"
          ? "Last 6 months"
          : periodFilter === "365d"
            ? "Last 12 months"
            : "All time";

  return (
    <ScrollArea className="h-full">
      <div className="space-y-4 p-4 pb-8">
        {/* 4 Crisp KPI Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-slate-500">
                Resolved tickets
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {metrics.resolvedCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {categoryFilter === "all" ? "All categories" : categoryFilter},{" "}
                {periodContextLabel.toLowerCase()}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-slate-500">
                Average resolution time
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {metrics.avgResolutionLabel}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Measured from dispatch to closure
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-slate-500">SLA met</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                {metrics.slaCompliancePct}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {metrics.slaMetCount} of {metrics.slaEvaluatedCount} dispatched
                tickets
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-slate-500">Top barangay</p>
              <p className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-950">
                {topBarangay ? topBarangay.name : "—"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {topBarangay
                  ? `${topBarangay.count} cases, ${topBarangaySharePct}% of the total`
                  : "No resolved tickets"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Single Clean Filter & Map-View Control Strip */}
        <Card className="border-slate-200 bg-white py-0 shadow-none">
          <CardContent className="space-y-3 p-3.5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  PERIOD
                </p>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(
                    [
                      { id: "30d", label: "This month" },
                      { id: "90d", label: "Last 90d" },
                      { id: "180d", label: "6 months" },
                      { id: "365d", label: "12 months" },
                      { id: "all", label: "All time" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPeriodFilter(opt.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                        periodFilter === opt.id
                          ? "bg-[#0f2942] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  CATEGORY
                </p>
                <Select
                  value={categoryFilter}
                  onValueChange={setCategoryFilter}
                >
                  <SelectTrigger className="h-8 w-[180px] text-xs">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {CATEGORY_CONFIG.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  OFFICE
                </p>
                <Select value={officeFilter} onValueChange={setOfficeFilter}>
                  <SelectTrigger className="h-8 w-[155px] text-xs">
                    <SelectValue placeholder="All offices" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All offices</SelectItem>
                    <SelectItem value="city-eng">City Engineering</SelectItem>
                    <SelectItem value="cenro">CENRO</SelectItem>
                    <SelectItem value="posu">POSU</SelectItem>
                    <SelectItem value="barangay">Barangay Councils</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  BARANGAY
                </p>
                <Select
                  value={barangayFilter}
                  onValueChange={setBarangayFilter}
                >
                  <SelectTrigger className="h-8 w-[160px] text-xs">
                    <SelectValue placeholder="All barangays" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[260px]">
                    <SelectItem value="all">All barangays</SelectItem>
                    {barangays.map((b) => (
                      <SelectItem key={b.psgcCode} value={String(b.psgcCode)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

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

            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2.5">
              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  SLA OUTCOME
                </p>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "met", label: "Met" },
                      { id: "missed", label: "Breached" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSlaOutcomeFilter(opt.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                        slaOutcomeFilter === opt.id
                          ? "bg-[#0f2942] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  MAP VIEW
                </p>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(
                    [
                      { id: "choropleth", label: "Barangay shading" },
                      { id: "heatmap", label: "Hotspot blur" },
                      { id: "recurrence", label: "Recurrence" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMapViewMode(tab.id)}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                        mapViewMode === tab.id
                          ? "bg-[#0f2942] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Clean 2-Column Workspace (Map Left + Cohesive Insights Panel Right) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-8">
            <Card className="border-slate-200 bg-white p-3 shadow-none">
              <AdminHeatmapMap
                resolvedTickets={filteredResolved}
                viewMode={mapViewMode}
                selectedBarangayCode={effectiveBarangayCode}
                onSelectBarangay={(code) => {
                  setSelectedBarangayCode(code);
                  setMapViewMode("choropleth");
                }}
                recurringSpots={metrics.recurringSpots}
                selectedSpotId={selectedSpotId}
                onSelectSpot={(id) => setSelectedSpotId(id)}
              />
            </Card>
            <p className="px-1 text-[11px] text-slate-500">
              Shading uses one sequential color scale for counts, so darker
              always means more resolved cases. Click a barangay or a ranked
              row to see the tickets behind the number.
            </p>
          </div>

          <Card className="border-slate-200 bg-white py-0 shadow-none lg:col-span-4">
            <CardContent className="flex h-full flex-col gap-4 p-4">
              {/* 1. Selected Barangay Summary */}
              {activeBarangayDetail && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-xs bg-[#9a3412]" />
                    <p className="truncate text-sm font-bold text-slate-950">
                      {activeBarangayDetail.name}{" "}
                      <span className="font-normal text-slate-500">
                        (selected on map)
                      </span>
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">
                    {activeBarangayDetail.count} resolved · avg{" "}
                    {activeBarangayDetail.avgTimeLabel}
                  </p>
                  <p className="text-xs text-slate-600">
                    {activeBarangayDetail.slaBreached} breached SLA
                  </p>
                  {onViewBarangayInQueue && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        onViewBarangayInQueue(activeBarangayDetail.name)
                      }
                      className="mt-3 h-9 w-full bg-[#0f2942] text-xs font-semibold text-white hover:bg-[#1a3a5c]"
                    >
                      View the {activeBarangayDetail.count} tickets
                    </Button>
                  )}
                </div>
              )}

              {/* 2. Top Barangays for These Filters */}
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Top barangays for these filters
                </p>
                {metrics.topBarangays.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">
                    No resolved tickets match these filters.
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    {metrics.topBarangays.slice(0, 5).map((item, idx) => {
                      const widthPct = Math.max(
                        10,
                        Math.round((item.count / maxBarangayCount) * 100)
                      );
                      const isSelected =
                        effectiveBarangayCode === item.psgcCode;
                      return (
                        <button
                          key={item.psgcCode}
                          type="button"
                          onClick={() => {
                            setSelectedBarangayCode(item.psgcCode);
                            setMapViewMode("choropleth");
                          }}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-slate-50",
                            isSelected && "bg-slate-100/80"
                          )}
                        >
                          <span className="w-3 text-xs font-medium tabular-nums text-slate-400">
                            {idx + 1}
                          </span>
                          <span className="w-28 truncate text-xs font-semibold text-slate-800">
                            {item.name}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#c2410c]"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="w-6 text-right text-xs font-bold tabular-nums text-slate-900">
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <Separator />

              {/* 3. Recurring Spots */}
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Recurring spots
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Repeat resolved tickets, same category, within 15 m
                </p>

                {metrics.recurringSpots.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">
                    No repeat resolved spots within 15 m match these filters.
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    {metrics.recurringSpots.slice(0, 4).map((spot) => (
                      <div
                        key={spot.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {spot.barangayName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {spot.count} repeats · {spot.category}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setMapViewMode("recurrence");
                            setSelectedSpotId(spot.id);
                          }}
                          className="h-7 px-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/70"
                        >
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ScrollArea>
  );
}
