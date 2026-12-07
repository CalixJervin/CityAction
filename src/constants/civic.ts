import type { IssueCategory, TicketStatus } from "@/types/civic";

export const DEDUP_RADIUS_METERS = 15;
export const ARCHIVE_VISIBILITY_DAYS = 4;
export const VERIFICATION_RADIUS_METERS = 75;

/** Default center near Tuguegarao City Hall / Centro */
export const TUGUEGARAO_CENTER: [number, number] = [121.727, 17.6132];
export const TUGUEGARAO_DEFAULT_ZOOM = 14.2;

export const CITY_OFFICES: Array<{
  id: string;
  name: string;
  fullName: string;
}> = [
  {
    id: "city-eng",
    name: "City Engineering",
    fullName: "City Engineering Office",
  },
  {
    id: "cenro",
    name: "CENRO",
    fullName: "CENRO (Environment & Natural Resources)",
  },
  {
    id: "posu",
    name: "POSU",
    fullName: "POSU (Public Order & Safety)",
  },
];

export const CATEGORY_CONFIG: Array<{
  value: IssueCategory;
  slaLabel: string;
  slaHours: number;
  typicalOffice: string;
}> = [
  {
    value: "Roads / Potholes",
    slaLabel: "5 days",
    slaHours: 120,
    typicalOffice: "City Engineering",
  },
  {
    value: "Drainage / Flooding",
    slaLabel: "24 hours",
    slaHours: 24,
    typicalOffice: "City Engineering / CENRO",
  },
  {
    value: "Streetlights",
    slaLabel: "48 hours",
    slaHours: 48,
    typicalOffice: "City Engineering",
  },
  {
    value: "Garbage / Solid Waste",
    slaLabel: "24 hours",
    slaHours: 24,
    typicalOffice: "CENRO",
  },
  {
    value: "Illegal Dumping",
    slaLabel: "48 hours",
    slaHours: 48,
    typicalOffice: "CENRO",
  },
  {
    value: "Water / Sewerage",
    slaLabel: "24 hours",
    slaHours: 24,
    typicalOffice: "City Engineering / POSU",
  },
  {
    value: "Public Infrastructure / Public Facilities",
    slaLabel: "5 days",
    slaHours: 120,
    typicalOffice: "City Engineering / POSU",
  },
  {
    value: "Environment",
    slaLabel: "72 hours",
    slaHours: 72,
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
    hex: "#b45309",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
  Verified: {
    hex: "#0369a1",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-300",
  },
  "Dispatched to [Office]": {
    hex: "#1e40af",
    badgeClass: "bg-blue-50 text-blue-900 border-blue-300",
  },
  "In Progress": {
    hex: "#4338ca",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-300",
  },
  "Work Completed": {
    hex: "#0f766e",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-300",
  },
  "Pending Verification": {
    hex: "#0f766e",
    badgeClass: "bg-teal-50 text-teal-900 border-teal-400",
  },
  Resolved: {
    hex: "#15803d",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
  },
  Rejected: {
    hex: "#9f1239",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-300",
  },
  "Reopened / Disputed": {
    hex: "#c2410c",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-300",
  },
  Archived: {
    hex: "#475569",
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
