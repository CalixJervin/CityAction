import type { IssueCategory, TicketStatus } from "@/types/civic";

export const DEDUP_RADIUS_METERS = 15;
export const ARCHIVE_VISIBILITY_DAYS = 4;
export const VERIFICATION_RADIUS_METERS = 75;

/** Default center near Tuguegarao City Hall / Centro */
export const TUGUEGARAO_CENTER: [number, number] = [121.727, 17.6132];
export const TUGUEGARAO_DEFAULT_ZOOM = 14.2;

export const CATEGORY_CONFIG: Array<{
  value: IssueCategory;
  slaLabel: string;
  typicalOffice: string;
}> = [
  {
    value: "Roads / Potholes",
    slaLabel: "5 days",
    typicalOffice: "City Engineering",
  },
  {
    value: "Drainage / Flooding",
    slaLabel: "24 hours",
    typicalOffice: "City Engineering / CENRO",
  },
  {
    value: "Streetlights",
    slaLabel: "48 hours",
    typicalOffice: "City Engineering",
  },
  {
    value: "Garbage / Solid Waste",
    slaLabel: "24 hours",
    typicalOffice: "CENRO",
  },
  {
    value: "Illegal Dumping",
    slaLabel: "48 hours",
    typicalOffice: "CENRO",
  },
  {
    value: "Water / Sewerage",
    slaLabel: "24 hours",
    typicalOffice: "City Engineering / POSU",
  },
  {
    value: "Public Infrastructure / Public Facilities",
    slaLabel: "5 days",
    typicalOffice: "City Engineering / POSU",
  },
  {
    value: "Environment",
    slaLabel: "72 hours",
    typicalOffice: "CENRO",
  },
];

export const STATUS_COLORS: Record<
  TicketStatus,
  {
    hex: string;
    badgeClass: string;
  }
> = {
  "Submitted / Pending": {
    hex: "#f59e0b",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
  },
  Verified: {
    hex: "#0ea5e9",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-300",
  },
  "Dispatched to [Office]": {
    hex: "#6366f1",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-300",
  },
  "In Progress": {
    hex: "#8b5cf6",
    badgeClass: "bg-violet-100 text-violet-800 border-violet-300",
  },
  "Work Completed": {
    hex: "#14b8a6",
    badgeClass: "bg-teal-100 text-teal-800 border-teal-300",
  },
  "Pending Verification": {
    hex: "#0d9488",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-400",
  },
  Resolved: {
    hex: "#10b981",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  Rejected: {
    hex: "#ef4444",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-300",
  },
  "Reopened / Disputed": {
    hex: "#f97316",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
  },
  Archived: {
    hex: "#64748b",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
};

export function isOpenForDeduplication(status: TicketStatus): boolean {
  return (
    status !== "Resolved" &&
    status !== "Rejected" &&
    status !== "Archived"
  );
}
