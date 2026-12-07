import { useMemo, useState } from "react";
import { Flame } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AdminHeatmapMap } from "@/admin/components/AdminHeatmapMap";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CATEGORY_CONFIG } from "@/constants/civic";
import { evaluateTicketSla } from "@/services/slaService";
import type { Ticket } from "@/types/civic";

interface AnalyticsTabProps {
  tickets: Ticket[];
}

const slaChartConfig = {
  completionRatePct: {
    label: "Completed (%)",
    color: "#0f5c4d",
  },
  avgHours: {
    label: "Avg Repair Time (hrs)",
    color: "#0f2942",
  },
} satisfies ChartConfig;

const categoryChartConfig = {
  sharePct: {
    label: "Share of Reports (%)",
    color: "#0f766e",
  },
} satisfies ChartConfig;

export function AnalyticsTab({ tickets }: AnalyticsTabProps) {
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);

  const metrics = useMemo(() => {
    const total = tickets.length;

    // SSOT Sec. 6.3: Heatmap is built strictly from resolved and archived tickets
    const resolvedOrArchived = tickets.filter(
      (t) => t.status === "Resolved" || t.status === "Archived"
    );

    const verifiedAfterCount = resolvedOrArchived.filter(
      (t) => t.after_photo_approved
    ).length;
    const verificationRate =
      resolvedOrArchived.length > 0
        ? Math.round((verifiedAfterCount / resolvedOrArchived.length) * 100)
        : 0;

    const dispatchedCompleted = resolvedOrArchived.filter(
      (t) => evaluateTicketSla(t).started
    );
    const avgResolutionHours =
      dispatchedCompleted.length > 0
        ? (
            dispatchedCompleted.reduce(
              (sum, t) => sum + evaluateTicketSla(t).elapsedHours,
              0
            ) / dispatchedCompleted.length
          ).toFixed(1)
        : "—";

    const duplicateConfirmations = tickets.reduce(
      (sum, t) => sum + Math.max(0, t.confirmation_count - 1),
      0
    );

    const proxyCount = tickets.filter((t) => t.is_proxy_submission).length;
    const proxyPct = total > 0 ? ((proxyCount / total) * 100).toFixed(1) : "0";

    const officeGroups = [
      {
        office: "City Engineering",
        match: (t: Ticket) =>
          t.primary_office_id === "city-eng" ||
          Boolean(t.primary_office_name?.includes("City Engineering")),
      },
      {
        office: "CENRO",
        match: (t: Ticket) =>
          t.primary_office_id === "cenro" ||
          Boolean(t.primary_office_name?.includes("CENRO")),
      },
      {
        office: "POSU",
        match: (t: Ticket) =>
          t.primary_office_id === "posu" ||
          Boolean(t.primary_office_name?.includes("POSU")),
      },
      {
        office: "Barangay Councils",
        match: (t: Ticket) =>
          Boolean(t.primary_office_id?.startsWith("bgy-")),
      },
    ];

    const scorecardData = officeGroups.map((group) => {
      const assigned = tickets.filter(group.match);
      if (assigned.length === 0) {
        return {
          office: group.office,
          completionRatePct: 0,
          avgHours: 0,
          assignedCount: 0,
        };
      }
      const completed = assigned.filter(
        (t) => t.status === "Resolved" || t.status === "Archived"
      );
      const resolutionSource = completed.length > 0 ? completed : assigned;
      const avgHrs = Math.round(
        resolutionSource.reduce(
          (sum, t) => sum + evaluateTicketSla(t).elapsedHours,
          0
        ) / resolutionSource.length
      );
      return {
        office: group.office,
        completionRatePct: Math.round(
          (completed.length / assigned.length) * 100
        ),
        avgHours: avgHrs,
        assignedCount: assigned.length,
      };
    });

    const categoryData = CATEGORY_CONFIG.map((cat) => {
      const count = tickets.filter((t) => t.category === cat.value).length;
      const shortName =
        cat.value === "Public Infrastructure / Public Facilities"
          ? "Public Facilities"
          : cat.value;
      return {
        category: shortName,
        count,
        sharePct: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      total,
      resolvedOrArchived,
      verificationRate,
      avgResolutionHours,
      duplicateConfirmations,
      proxyCount,
      proxyPct,
      scorecardData,
      categoryData,
    };
  }, [tickets]);

  return (
    <ScrollArea className="h-full">
      <div className="space-y-4 p-4 pb-8">
        {/* Top Summary KPI Cards (Active + Archived) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total Reports
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {metrics.total}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700">
                {metrics.resolvedOrArchived.length} completed •{" "}
                {metrics.verificationRate}% with repair photo
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-slate-500">
                Average Repair Time
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {metrics.avgResolutionHours} hrs
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700">
                Across completed &amp; archived reports
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-slate-500">
                Combined Citizen Reports
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {metrics.duplicateConfirmations}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700">
                Nearby residents who confirmed an existing issue
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white py-0 shadow-none">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-slate-500">
                Walk-In / Phone / SMS
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {metrics.proxyPct}%
              </p>
              <p className="mt-1 text-xs font-medium text-[#0f2942]">
                {metrics.proxyCount} reports logged by staff
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Resolved-Case Hotspot Heatmap + Bar Charts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Toggleable Resolved-Case Hotspot Heatmap (SSOT Sec. 6.3) */}
          <Card className="border-slate-200 bg-white py-0 shadow-none lg:col-span-6">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div>
                <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-950">
                  <Flame className="h-4 w-4 text-rose-600" />
                  Recurring Repair Hotspots
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Areas where completed repairs happened most often across
                  Tuguegarao (excludes open reports)
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={heatmapEnabled ? "default" : "outline"}
                onClick={() => setHeatmapEnabled((prev) => !prev)}
                className={
                  heatmapEnabled
                    ? "h-8 shrink-0 bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700"
                    : "h-8 shrink-0 text-xs font-semibold"
                }
              >
                Heatmap Layer: {heatmapEnabled ? "ON" : "OFF"}
              </Button>
            </CardHeader>
            <CardContent className="p-4">
              <AdminHeatmapMap
                resolvedTickets={metrics.resolvedOrArchived}
                heatmapEnabled={heatmapEnabled}
              />
            </CardContent>
          </Card>

          {/* Department & Barangay SLA Scorecard + Category Breakdown */}
          <div className="space-y-4 lg:col-span-6">
            <Card className="border-slate-200 bg-white py-0 shadow-none">
              <CardHeader className="border-b border-slate-100 px-4 py-3">
                <CardTitle className="text-sm font-bold text-slate-950">
                  Office &amp; Barangay Performance
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Percentage of assigned reports finished vs. average hours to
                  complete
                </p>
              </CardHeader>
              <CardContent className="p-4">
                <ChartContainer
                  config={slaChartConfig}
                  className="h-[210px] w-full"
                >
                  <BarChart
                    data={metrics.scorecardData}
                    margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="office"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      dataKey="completionRatePct"
                      fill="var(--color-completionRatePct)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="avgHours"
                      fill="var(--color-avgHours)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white py-0 shadow-none">
              <CardHeader className="border-b border-slate-100 px-4 py-3">
                <CardTitle className="text-sm font-bold text-slate-950">
                  Most Common Issue Types
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Share of total reports (%) to help plan city repair budgets
                </p>
              </CardHeader>
              <CardContent className="p-4">
                <ChartContainer
                  config={categoryChartConfig}
                  className="h-[220px] w-full"
                >
                  <BarChart
                    data={metrics.categoryData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={136}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      dataKey="sharePct"
                      fill="var(--color-sharePct)"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
