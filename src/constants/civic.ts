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

export type MapVisualStage =
  | "pending_review"
  | "active_work"
  | "awaiting_citizen"
  | "resolved"
  | "rejected"
  | "disputed";

export interface MapStageMeta {
  id: MapVisualStage;
  adminLabel: string;
  citizenLabel: string;
  hex: string;
  pillClass: string;
  iconImageId: string;
}

export const MAP_STAGES: MapStageMeta[] = [
  {
    id: "pending_review",
    adminLabel: "Pending review",
    citizenLabel: "Under review",
    hex: "#64748B",
    pillClass: "bg-slate-100 text-slate-700 border-slate-300",
    iconImageId: "stage-icon-pending_review",
  },
  {
    id: "active_work",
    adminLabel: "Active",
    citizenLabel: "In progress",
    hex: "#1D4ED8",
    pillClass: "bg-blue-50 text-blue-800 border-blue-300",
    iconImageId: "stage-icon-active_work",
  },
  {
    id: "awaiting_citizen",
    adminLabel: "Awaiting citizen",
    citizenLabel: "Needs photo",
    hex: "#7E22CE",
    pillClass: "bg-purple-50 text-purple-800 border-purple-300",
    iconImageId: "stage-icon-awaiting_citizen",
  },
  {
    id: "resolved",
    adminLabel: "Resolved",
    citizenLabel: "Fixed",
    hex: "#15803D",
    pillClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
    iconImageId: "stage-icon-resolved",
  },
  {
    id: "rejected",
    adminLabel: "Rejected",
    citizenLabel: "Rejected",
    hex: "#27272A",
    pillClass: "bg-zinc-100 text-zinc-800 border-zinc-300",
    iconImageId: "stage-icon-rejected",
  },
  {
    id: "disputed",
    adminLabel: "Disputed",
    citizenLabel: "Reopened",
    hex: "#EA580C",
    pillClass: "bg-orange-50 text-orange-800 border-orange-300",
    iconImageId: "stage-icon-disputed",
  },
];

export const MAP_STAGE_BY_ID: Record<MapVisualStage, MapStageMeta> =
  Object.fromEntries(MAP_STAGES.map((stage) => [stage.id, stage])) as Record<
    MapVisualStage,
    MapStageMeta
  >;

export function getTicketMapStage(status: TicketStatus): MapVisualStage {
  switch (status) {
    case "Submitted / Pending":
      return "pending_review";
    case "Verified":
    case "Dispatched to [Office]":
    case "In Progress":
      return "active_work";
    case "Work Completed":
    case "Pending Verification":
      return "awaiting_citizen";
    case "Resolved":
    case "Archived":
      return "resolved";
    case "Rejected":
      return "rejected";
    case "Reopened / Disputed":
      return "disputed";
  }
}

export const STATUS_COLORS: Record<
  TicketStatus,
  {
    hex: string;
    badgeClass: string;
  }
> = {
  "Submitted / Pending": {
    hex: "#64748B",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  Verified: {
    hex: "#1D4ED8",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-300",
  },
  "Dispatched to [Office]": {
    hex: "#1D4ED8",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-300",
  },
  "In Progress": {
    hex: "#1D4ED8",
    badgeClass: "bg-blue-50 text-blue-900 border-blue-300",
  },
  "Work Completed": {
    hex: "#7E22CE",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-300",
  },
  "Pending Verification": {
    hex: "#7E22CE",
    badgeClass: "bg-purple-50 text-purple-900 border-purple-300",
  },
  Resolved: {
    hex: "#15803D",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300",
  },
  Rejected: {
    hex: "#27272A",
    badgeClass: "bg-zinc-100 text-zinc-800 border-zinc-400",
  },
  "Reopened / Disputed": {
    hex: "#EA580C",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-300",
  },
  Archived: {
    hex: "#64748B",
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
