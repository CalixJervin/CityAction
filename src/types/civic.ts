import type { Feature, FeatureCollection, Polygon } from "geojson";

export type LanguageCode = "en" | "fil";

export type IntakeChannel =
  | "Citizen App"
  | "Walk-In Desk"
  | "Phone Call"
  | "SMS Report"
  | "Radio Relay";

export type SlaHealth =
  | "Not Started"
  | "On Track"
  | "Nearing Deadline"
  | "Overdue";

export type IssueCategory =
  | "Roads / Potholes"
  | "Drainage / Flooding"
  | "Streetlights"
  | "Garbage / Solid Waste"
  | "Illegal Dumping"
  | "Water / Sewerage"
  | "Public Infrastructure / Public Facilities"
  | "Environment";

export type TicketStatus =
  | "Submitted / Pending"
  | "Verified"
  | "Dispatched to [Office]"
  | "In Progress"
  | "Work Completed"
  | "Pending Verification"
  | "Resolved"
  | "Rejected"
  | "Reopened / Disputed"
  | "Archived";

export interface GeoPoint {
  type: "Point";
  /** [lng, lat] in EPSG:4326 (PostGIS ticket_location compatible) */
  coordinates: [number, number];
}

export interface BarangayProperties {
  adm1_psgc: number;
  adm2_psgc: number;
  adm3_psgc: number;
  adm4_psgc: number;
  adm4_en: string;
  geo_level: string;
  geom_src: string;
  len_crs: number;
  area_crs: number;
  len_km: number;
  area_km2: number;
}

export type BarangayFeature = Feature<Polygon, BarangayProperties> & {
  id: number;
};

export type BarangayFeatureCollection = FeatureCollection<
  Polygon,
  BarangayProperties
>;

export interface BarangayOption {
  psgcCode: number;
  name: string;
}

export interface StatusHistoryEntry {
  ticket_id: string;
  old_status: TicketStatus | null;
  new_status: TicketStatus;
  changed_by: string;
  note?: string;
  changed_at: string;
}

export interface Ticket {
  ticket_id: string;
  category: IssueCategory;
  status: TicketStatus;
  primary_office_id: string | null;
  primary_office_name: string | null;
  lat: number;
  lng: number;
  /** Mirrors PostGIS GIST-indexed Point column */
  ticket_location: GeoPoint;
  barangay_id: number;
  barangay_name: string;
  confirmation_count: number;
  reporter_device_id: string;
  reporter_name?: string;
  mobile_number?: string;
  description?: string;
  before_photo_url: string;
  after_photo_url: string | null;
  after_photo_approved: boolean;
  rejection_reason: string | null;
  est_sla_label: string;
  created_at: string;
  dispatched_at?: string | null;
  resolved_at: string | null;
  nearest_landmark?: string | null;
  dispatch_notes?: string | null;
  dispute_rejection_reason?: string | null;
  is_proxy_submission: boolean;
  intake_channel?: IntakeChannel;
  history: StatusHistoryEntry[];
}

export interface SubmitTicketInput {
  category: IssueCategory;
  lat: number;
  lng: number;
  barangay_id: number;
  barangay_name: string;
  before_photo_url: string;
  description?: string;
  mobile_number: string;
  reporter_name?: string;
  device_id: string;
}

export interface SubmitProxyTicketInput {
  intake_channel: Exclude<IntakeChannel, "Citizen App">;
  category: IssueCategory;
  lat: number;
  lng: number;
  barangay_id: number;
  barangay_name: string;
  before_photo_url?: string;
  description?: string;
  mobile_number: string;
  reporter_name?: string;
  admin_name?: string;
}

export interface ReportDraft {
  id: "active-draft";
  beforePhotoDataUrl: string | null;
  category: IssueCategory | "";
  lng: number;
  lat: number;
  barangayId: number | null;
  barangayName: string;
  isBarangayManuallyOverridden: boolean;
  description: string;
  mobileNumber: string;
  updatedAt: string;
}
