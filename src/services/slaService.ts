import { CATEGORY_CONFIG } from "@/constants/civic";
import type { SlaHealth, Ticket } from "@/types/civic";

export interface TicketSlaEvaluation {
  health: SlaHealth;
  started: boolean;
  elapsedHours: number;
  targetHours: number;
  badgeLabel: string;
  badgeClass: string;
}

export function getCategorySlaHours(category: Ticket["category"]): number {
  return CATEGORY_CONFIG.find((c) => c.value === category)?.slaHours ?? 48;
}

/**
 * Resolves when the responsible office/barangay was first dispatched/informed.
 * SLA starts at dispatch — not at report creation or approval.
 */
export function getTicketDispatchedAt(ticket: Ticket): string | null {
  if (ticket.dispatched_at) return ticket.dispatched_at;
  const dispatchEntry = ticket.history.find(
    (h) => h.new_status === "Dispatched to [Office]"
  );
  return dispatchEntry?.changed_at ?? null;
}

export function evaluateTicketSla(ticket: Ticket): TicketSlaEvaluation {
  const targetHours = getCategorySlaHours(ticket.category);
  const dispatchedAt = getTicketDispatchedAt(ticket);

  if (!dispatchedAt) {
    return {
      health: "Not Started",
      started: false,
      elapsedHours: 0,
      targetHours,
      badgeLabel: `Not Started (Target: ${targetHours}h)`,
      badgeClass: "bg-slate-100 text-slate-600 border-slate-300",
    };
  }

  const startMs = new Date(dispatchedAt).getTime();
  const endMs = ticket.resolved_at
    ? new Date(ticket.resolved_at).getTime()
    : Date.now();
  const elapsedHours = Math.max(
    1,
    Math.round((endMs - startMs) / 3_600_000)
  );

  // Closed tickets evaluate against their actual dispatch-to-closure duration
  if (
    ticket.status === "Resolved" ||
    ticket.status === "Rejected" ||
    ticket.status === "Archived"
  ) {
    if (elapsedHours > targetHours) {
      return {
        health: "Overdue",
        started: true,
        elapsedHours,
        targetHours,
        badgeLabel: `Overdue (${elapsedHours}h/${targetHours}h)`,
        badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
      };
    }
    return {
      health: "On Track",
      started: true,
      elapsedHours,
      targetHours,
      badgeLabel: `On Track (${elapsedHours}h/${targetHours}h)`,
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
    };
  }

  const ratio = elapsedHours / targetHours;

  if (ratio >= 1) {
    return {
      health: "Overdue",
      started: true,
      elapsedHours,
      targetHours,
      badgeLabel: `Overdue (${elapsedHours}h/${targetHours}h)`,
      badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
    };
  }

  if (ratio >= 0.75) {
    return {
      health: "Nearing Deadline",
      started: true,
      elapsedHours,
      targetHours,
      badgeLabel: `Nearing Deadline (${elapsedHours}h/${targetHours}h)`,
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
    };
  }

  return {
    health: "On Track",
    started: true,
    elapsedHours,
    targetHours,
    badgeLabel: `On Track (${elapsedHours}h/${targetHours}h)`,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
  };
}
