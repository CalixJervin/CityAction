import { useMemo, useState } from "react";
import { Download, Search, ShieldAlert, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { STATUS_COLORS } from "@/constants/civic";
import { cn } from "@/lib/utils";
import { evaluateTicketSla } from "@/services/slaService";
import type { SlaHealth, Ticket } from "@/types/civic";

interface QueueSlaTabProps {
  tickets: Ticket[];
  barangayFilter?: string | null;
  onClearBarangayFilter?: () => void;
  onOpenTicket: (ticket: Ticket) => void;
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function QueueSlaTab({
  tickets,
  barangayFilter,
  onClearBarangayFilter,
  onOpenTicket,
}: QueueSlaTabProps) {
  const [search, setSearch] = useState("");
  const [slaFilter, setSlaFilter] = useState<"ALL" | SlaHealth>("ALL");

  const disputedTickets = useMemo(
    () => tickets.filter((tk) => tk.status === "Reopened / Disputed"),
    [tickets]
  );

  const queueRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((tk) => tk.status !== "Archived")
      .map((tk) => ({
        ticket: tk,
        sla: evaluateTicketSla(tk),
      }))
      .filter(({ ticket, sla }) => {
        if (
          barangayFilter &&
          ticket.barangay_name.toLowerCase() !== barangayFilter.toLowerCase()
        ) {
          return false;
        }
        if (slaFilter !== "ALL" && sla.health !== slaFilter) return false;
        if (!q) return true;
        return (
          ticket.ticket_id.toLowerCase().includes(q) ||
          (ticket.mobile_number ?? "").toLowerCase().includes(q) ||
          ticket.barangay_name.toLowerCase().includes(q) ||
          ticket.category.toLowerCase().includes(q)
        );
      });
  }, [tickets, search, slaFilter, barangayFilter]);

  const handleExportCsv = () => {
    const headers = [
      "Ticket ID",
      "Category",
      "Barangay",
      "Status",
      "Assigned Office",
      "Upvotes",
      "SLA Health",
      "Elapsed Hours",
      "Target Hours",
      "Mobile Number",
      "Dispatched At",
    ];
    const lines = [
      headers.map(escapeCsv).join(","),
      ...queueRows.map(({ ticket, sla }) =>
        [
          ticket.ticket_id,
          ticket.category,
          ticket.barangay_name,
          ticket.status,
          ticket.primary_office_name ?? "Unassigned",
          ticket.confirmation_count,
          sla.health,
          sla.started ? sla.elapsedHours : "Not Started",
          sla.targetHours,
          ticket.mobile_number ?? "",
          ticket.dispatched_at ?? "",
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tuguegarao-civic-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      {/* Pinned Accountability Alert for Disputed / Reopened Tickets */}
      {disputedTickets.length > 0 && (
        <Alert className="border-orange-300 bg-orange-50 text-orange-950">
          <ShieldAlert className="h-4 w-4 text-orange-700" />
          <AlertTitle className="text-xs font-bold">
            Attention: {disputedTickets.length} Reopened Report
            {disputedTickets.length > 1 ? "s" : ""}
          </AlertTitle>
          <AlertDescription className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-orange-900">
            <span>
              Residents reported these issues are still not fixed after closure
              without a repair photo:
            </span>
            {disputedTickets.map((tk) => (
              <Button
                key={tk.ticket_id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onOpenTicket(tk)}
                className="h-6 border-orange-300 bg-white px-2 text-[11px] font-bold text-orange-900 hover:bg-orange-100"
              >
                {tk.ticket_id} ({tk.barangay_name})
              </Button>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {/* Search + SLA Quick Filter + Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Ticket ID (TUG-2026-XXXX), mobile, or barangay..."
              className="h-9 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {barangayFilter && (
              <Badge className="mr-1 h-8 gap-1.5 bg-[#0f2942] px-2.5 text-xs font-semibold text-white">
                Barangay: {barangayFilter}
                {onClearBarangayFilter && (
                  <button
                    type="button"
                    aria-label="Clear barangay filter"
                    onClick={onClearBarangayFilter}
                    className="rounded-full p-0.5 hover:bg-white/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </Badge>
            )}
            {(
              [
                "ALL",
                "Overdue",
                "Nearing Deadline",
                "On Track",
                "Not Started",
              ] as const
            ).map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={slaFilter === option ? "default" : "outline"}
                  onClick={() => setSlaFilter(option)}
                  className={cn(
                    "h-8 text-xs",
                    slaFilter === option &&
                      "bg-slate-900 text-white hover:bg-slate-800"
                  )}
                >
                  {option === "ALL" ? "All" : option}
                </Button>
              )
            )}
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleExportCsv}
          className="h-9 gap-1.5 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>

      {/* SLA Queue Table */}
      <Card className="min-h-0 flex-1 overflow-hidden border-slate-200 bg-white py-0 shadow-none">
        <ScrollArea className="h-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/90">
                <TableHead className="text-xs font-semibold text-slate-700">Ticket</TableHead>
                <TableHead className="text-xs font-semibold text-slate-700">Category</TableHead>
                <TableHead className="text-xs font-semibold text-slate-700">Barangay</TableHead>
                <TableHead className="text-xs font-semibold text-slate-700">Status</TableHead>
                <TableHead className="text-xs font-semibold text-slate-700">
                  Assigned To
                </TableHead>
                <TableHead className="text-center text-xs font-semibold text-slate-700">
                  Confirmed
                </TableHead>
                <TableHead className="text-xs font-semibold text-slate-700">
                  Deadline Status
                </TableHead>
                <TableHead className="text-right text-xs font-semibold text-slate-700">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queueRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-xs text-slate-400"
                  >
                    No tickets match your search or SLA filter.
                  </TableCell>
                </TableRow>
              ) : (
                queueRows.map(({ ticket, sla }) => (
                  <TableRow key={ticket.ticket_id}>
                    <TableCell className="align-top">
                      <p className="text-xs font-bold text-slate-950">
                        {ticket.ticket_id}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {ticket.mobile_number ?? "No mobile"}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-800">
                      {ticket.category}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">
                      {ticket.barangay_name}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-semibold",
                          STATUS_COLORS[ticket.status]?.badgeClass
                        )}
                      >
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {ticket.primary_office_name ?? (
                        <span className="italic text-slate-400">
                          Unassigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-xs font-bold text-slate-900">
                      {ticket.confirmation_count}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={sla.badgeClass}>
                        {sla.badgeLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenTicket(ticket)}
                        className="h-7 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}
