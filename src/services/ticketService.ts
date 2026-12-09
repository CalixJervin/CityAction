import { databaseEnabled, databaseRequest, getRemoteTickets, setRemoteTickets } from "./ticketBackend";
import {
  ARCHIVE_VISIBILITY_DAYS,
  CATEGORY_CONFIG,
  DEDUP_RADIUS_METERS,
  isOpenForDeduplication,
} from "@/constants/civic";
import { buildHistoricalSeedTickets } from "@/data/historicalSeedTickets";
import {
  detectBarangayAtPoint,
  distanceMeters,
} from "@/services/barangayGeoService";
import type {
  IssueCategory,
  SubmitProxyTicketInput,
  SubmitTicketInput,
  Ticket,
} from "@/types/civic";

const STORAGE_KEY = "tuguegarao_civic_mock_tickets_v2";

/** Simple deterministic SVG placeholder thumbnails for categories without live photos */
function makeMockPhotoSvg(
  label: string,
  bg: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280"><rect width="400" height="280" fill="${bg}"/><circle cx="200" cy="122" r="46" fill="${accent}" opacity="0.88"/><rect x="132" y="190" width="136" height="14" rx="7" fill="#ffffff" opacity="0.45"/><text x="200" y="242" text-anchor="middle" font-family="system-ui,sans-serif" font-size="18" font-weight="700" fill="#ffffff">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function resolveBarangayMeta(
  lng: number,
  lat: number,
  fallbackId = 201529010,
  fallbackName = "Centro 8"
): { barangay_id: number; barangay_name: string } {
  const detected = detectBarangayAtPoint(lng, lat);
  return detected
    ? { barangay_id: detected.psgcCode, barangay_name: detected.name }
    : { barangay_id: fallbackId, barangay_name: fallbackName };
}

function buildSeedTickets(currentDeviceId: string): Ticket[] {
  const liveSeeds: Ticket[] = [
    {
      ticket_id: "TUG-2026-0148",
      category: "Drainage / Flooding",
      status: "Pending Verification",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6101,
      lng: 121.7221,
      ticket_location: { type: "Point", coordinates: [121.7221, 17.6101] },
      ...resolveBarangayMeta(121.7221, 17.6101),
      confirmation_count: 14,
      reporter_device_id: currentDeviceId,
      reporter_name: "Juan Dela Cruz",
      mobile_number: "0917-555-0192",
      description:
        "Blocked roadside drainage inlet overflowing during heavy rain; clearing reported complete.",
      before_photo_url: "/sample-pictures/before/clogged-drain-1.png",
      after_photo_url: "/sample-pictures/after/clogged-drain-1.png",
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(14),
      dispatched_at: hoursAgoIso(11),
      resolved_at: null,
      nearest_landmark: "Near Tuguegarao Commercial Center Perimeter Drain",
      dispatch_notes: "Check inlet grate and remove packed silt.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0148",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App (0917-555-0192)",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(14),
        },
        {
          ticket_id: "TUG-2026-0148",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to City Engineering Office",
          changed_at: hoursAgoIso(11),
        },
        {
          ticket_id: "TUG-2026-0148",
          old_status: "Dispatched to [Office]",
          new_status: "Pending Verification",
          changed_by: "Citizen Verification",
          note: "After-photo uploaded for Action Center moderation",
          changed_at: hoursAgoIso(2),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0147",
      category: "Roads / Potholes",
      status: "In Progress",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6251,
      lng: 121.7181,
      ticket_location: { type: "Point", coordinates: [121.7181, 17.6251] },
      ...resolveBarangayMeta(121.7181, 17.6251),
      confirmation_count: 9,
      reporter_device_id: "other-device-demo-02",
      reporter_name: "Pedro Penduko",
      mobile_number: "0920-881-3341",
      description:
        "Deep asphalt pothole along outer lane posing hazard to tricycles and motorcycles.",
      before_photo_url: "/sample-pictures/before/pothole-3.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: hoursAgoIso(108),
      dispatched_at: hoursAgoIso(96),
      resolved_at: null,
      nearest_landmark: "Near Caritan Norte Highway Crossing",
      dispatch_notes: "Bring cold-mix asphalt patch and safety cones.",
      is_proxy_submission: true,
      intake_channel: "Walk-In Desk",
      history: [
        {
          ticket_id: "TUG-2026-0147",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Admin Proxy (Walk-In Desk)",
          note: "Logged at Walk-In Desk",
          changed_at: hoursAgoIso(108),
        },
        {
          ticket_id: "TUG-2026-0147",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Assigned to City Engineering Office",
          changed_at: hoursAgoIso(96),
        },
        {
          ticket_id: "TUG-2026-0147",
          old_status: "Dispatched to [Office]",
          new_status: "In Progress",
          changed_by: "Action Center Proxy",
          note: "Road patching crew deployed on site",
          changed_at: hoursAgoIso(18),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0146",
      category: "Garbage / Solid Waste",
      status: "Submitted / Pending",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6183,
      lng: 121.7194,
      ticket_location: { type: "Point", coordinates: [121.7194, 17.6183] },
      ...resolveBarangayMeta(121.7194, 17.6183),
      confirmation_count: 5,
      reporter_device_id: "citizen-demo-0146",
      reporter_name: "Carlos Magno",
      mobile_number: "0995-321-7740",
      description:
        "Uncollected pile of household and market waste blocking corner pedestrian path.",
      before_photo_url: "/sample-pictures/before/garbage-solid-waste-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(6),
      resolved_at: null,
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0146",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(6),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0145",
      category: "Illegal Dumping",
      status: "Dispatched to [Office]",
      primary_office_id: "cenro",
      primary_office_name: "CENRO (Environment & Natural Resources)",
      lat: 17.6507,
      lng: 121.715,
      ticket_location: { type: "Point", coordinates: [121.715, 17.6507] },
      ...resolveBarangayMeta(121.715, 17.6507),
      confirmation_count: 7,
      reporter_device_id: "citizen-demo-0145",
      reporter_name: "Maria Clara Reyes",
      mobile_number: "0917-612-8834",
      description:
        "Mixed construction debris and plastic sacks dumped beside open roadside lot.",
      before_photo_url: "/sample-pictures/before/illegal-dumping-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "48 hours",
      created_at: hoursAgoIso(64),
      dispatched_at: hoursAgoIso(55),
      resolved_at: null,
      nearest_landmark: "Along Linao–Carig Access Road",
      dispatch_notes: "Dispatch CENRO dump truck and coordinate barangay tanod.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0145",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(64),
        },
        {
          ticket_id: "TUG-2026-0145",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to CENRO",
          changed_at: hoursAgoIso(55),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0144",
      category: "Streetlights",
      status: "Reopened / Disputed",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6184,
      lng: 121.7184,
      ticket_location: { type: "Point", coordinates: [121.7184, 17.6184] },
      ...resolveBarangayMeta(121.7184, 17.6184),
      confirmation_count: 6,
      reporter_device_id: currentDeviceId,
      reporter_name: "Elena Gilbert",
      mobile_number: "0917-990-1204",
      description:
        "Streetlight post flickering and turning completely dark after sunset.",
      before_photo_url: "/sample-pictures/before/streetlight-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "48 hours",
      created_at: hoursAgoIso(56),
      dispatched_at: hoursAgoIso(44),
      resolved_at: null,
      nearest_landmark: "Near Caritan Roadside Waiting Shed",
      dispatch_notes: "Inspect luminaire breaker and wiring.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0144",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(56),
        },
        {
          ticket_id: "TUG-2026-0144",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Assigned to City Engineering Electrical Unit",
          changed_at: hoursAgoIso(44),
        },
        {
          ticket_id: "TUG-2026-0144",
          old_status: "Work Completed",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Closed by Action Center without after-photo",
          changed_at: hoursAgoIso(20),
        },
        {
          ticket_id: "TUG-2026-0144",
          old_status: "Resolved",
          new_status: "Reopened / Disputed",
          changed_by: "Original Reporter",
          note: "Streetlight still shuts off at night; reopened for re-inspection.",
          changed_at: hoursAgoIso(5),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0143",
      category: "Roads / Potholes",
      status: "Work Completed",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6251,
      lng: 121.7198,
      ticket_location: { type: "Point", coordinates: [121.7198, 17.6251] },
      ...resolveBarangayMeta(121.7198, 17.6251),
      confirmation_count: 4,
      reporter_device_id: "citizen-demo-0143",
      reporter_name: "Ramon Bautista",
      mobile_number: "0928-711-0045",
      description:
        "Cracked pavement depression filled with rainwater near intersection.",
      before_photo_url: "/sample-pictures/before/pothole-2.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: hoursAgoIso(40),
      dispatched_at: hoursAgoIso(32),
      resolved_at: null,
      nearest_landmark: "Corner near Caritan Norte Elementary School",
      dispatch_notes: "Asphalt patch completed by crew; awaiting citizen confirmation photo.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0143",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(40),
        },
        {
          ticket_id: "TUG-2026-0143",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Assigned to City Engineering Office",
          changed_at: hoursAgoIso(32),
        },
        {
          ticket_id: "TUG-2026-0143",
          old_status: "Dispatched to [Office]",
          new_status: "Work Completed",
          changed_by: "Action Center Proxy",
          note: "Paving crew finished patch; open for citizen after-photo verification",
          changed_at: hoursAgoIso(4),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0142",
      category: "Roads / Potholes",
      status: "Resolved",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6182,
      lng: 121.7261,
      ticket_location: { type: "Point", coordinates: [121.7261, 17.6182] },
      ...resolveBarangayMeta(121.7261, 17.6182),
      confirmation_count: 11,
      reporter_device_id: "citizen-demo-0142",
      reporter_name: "Marco Polo",
      mobile_number: "0917-412-9001",
      description:
        "Large road pothole along downtown carriageway patched and leveled.",
      before_photo_url: "/sample-pictures/before/pothole-1.png",
      after_photo_url: "/sample-pictures/after/pothole-1.png",
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: daysAgoIso(3.2),
      dispatched_at: daysAgoIso(2.9),
      resolved_at: daysAgoIso(1.1),
      nearest_landmark: "Near Centro Public Market Avenue",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0142",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(3.2),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Assigned to City Engineering Office",
          changed_at: daysAgoIso(2.9),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Citizen after-photo verified and closed",
          changed_at: daysAgoIso(1.1),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0141",
      category: "Water / Sewerage",
      status: "Resolved",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6252,
      lng: 121.7162,
      ticket_location: { type: "Point", coordinates: [121.7162, 17.6252] },
      ...resolveBarangayMeta(121.7162, 17.6252),
      confirmation_count: 3,
      reporter_device_id: "citizen-demo-0141",
      reporter_name: "Rosa Rosal",
      mobile_number: "0916-702-4419",
      description:
        "Leaking sewerage cover and standing wastewater along residential curb.",
      before_photo_url: "/sample-pictures/before/sewerage-1.png",
      after_photo_url: "/sample-pictures/after/sewerage-1.png",
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: daysAgoIso(3.4),
      dispatched_at: daysAgoIso(3.1),
      resolved_at: daysAgoIso(2.3),
      nearest_landmark: "Near Caritan Oeste Side Street",
      is_proxy_submission: true,
      intake_channel: "SMS Report",
      history: [
        {
          ticket_id: "TUG-2026-0141",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Admin Proxy (SMS Report)",
          note: "Logged via SMS proxy desk",
          changed_at: daysAgoIso(3.4),
        },
        {
          ticket_id: "TUG-2026-0141",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to City Engineering Office",
          changed_at: daysAgoIso(3.1),
        },
        {
          ticket_id: "TUG-2026-0141",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Repair photo approved and closed",
          changed_at: daysAgoIso(2.3),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0140",
      category: "Illegal Dumping",
      status: "Rejected",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6139,
      lng: 121.7313,
      ticket_location: { type: "Point", coordinates: [121.7313, 17.6139] },
      ...resolveBarangayMeta(121.7313, 17.6139),
      confirmation_count: 1,
      reporter_device_id: "other-device-demo-01",
      reporter_name: "Lito Lapid",
      mobile_number: "0927-112-4090",
      description:
        "Piles of bundled garden trimmings placed beside private residential gate.",
      before_photo_url: "/sample-pictures/before/garden-trimmings-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason:
        "Private property residential yard trimmings; scheduled for regular barangay Tuesday collection rather than emergency CENRO dispatch.",
      est_sla_label: "48 hours",
      created_at: daysAgoIso(2.5),
      resolved_at: daysAgoIso(1.5),
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0140",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(2.5),
        },
        {
          ticket_id: "TUG-2026-0140",
          old_status: "Submitted / Pending",
          new_status: "Rejected",
          changed_by: "Action Center Admin",
          note: "Declined during verification review",
          changed_at: daysAgoIso(1.5),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0139",
      category: "Environment",
      status: "Verified",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6119,
      lng: 121.7331,
      ticket_location: { type: "Point", coordinates: [121.7331, 17.6119] },
      ...resolveBarangayMeta(121.7331, 17.6119, 201529013, "Centro 10"),
      confirmation_count: 2,
      reporter_device_id: "citizen-demo-0139",
      reporter_name: "Ana Santos",
      mobile_number: "0917-300-8812",
      description:
        "Overgrown tree limbs leaning close to roadside pedestrian walkway.",
      before_photo_url: "/sample-pictures/before/environment-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "72 hours",
      created_at: hoursAgoIso(16),
      resolved_at: null,
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0139",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(16),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Dispatcher #02",
          note: "Verified — ready for CENRO dispatch",
          changed_at: hoursAgoIso(12),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0138",
      category: "Public Infrastructure / Public Facilities",
      status: "Dispatched to [Office]",
      primary_office_id: "posu",
      primary_office_name: "POSU (Public Order & Safety)",
      lat: 17.6079,
      lng: 121.7259,
      ticket_location: { type: "Point", coordinates: [121.7259, 17.6079] },
      ...resolveBarangayMeta(121.7259, 17.6079, 201529007, "Centro 5"),
      confirmation_count: 4,
      reporter_device_id: "citizen-demo-0138",
      reporter_name: "Lorna Tolentino",
      mobile_number: "0919-605-2214",
      description:
        "Damaged steel bollard and pedestrian railing beside waiting shed.",
      before_photo_url: "/sample-pictures/before/infrastructure-1.png",
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: hoursAgoIso(28),
      dispatched_at: hoursAgoIso(20),
      resolved_at: null,
      nearest_landmark: "Beside Centro 5 Waiting Shed",
      dispatch_notes: "Secure loose metal railing and repaint hazard post.",
      is_proxy_submission: true,
      intake_channel: "Phone Call",
      history: [
        {
          ticket_id: "TUG-2026-0138",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Dispatcher #02 (Phone Call)",
          note: "Logged via Phone Call proxy intake",
          changed_at: hoursAgoIso(28),
        },
        {
          ticket_id: "TUG-2026-0138",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to POSU",
          changed_at: hoursAgoIso(20),
        },
      ],
    },
  ];

  return [...liveSeeds, ...buildHistoricalSeedTickets()];
}

let mutationTickets: Ticket[] | null = null;

function loadTickets(currentDeviceId: string): Ticket[] {
  if (mutationTickets) return mutationTickets;
  if (databaseEnabled) return getRemoteTickets();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Ticket[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure and re-seed
  }
  const seeded = buildSeedTickets(currentDeviceId);
  saveTickets(seeded);
  return seeded;
}

function saveTickets(tickets: Ticket[]): void {
  if (mutationTickets) { mutationTickets = tickets; return; }
  if (databaseEnabled) throw new Error("Database writes must be awaited.");
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // ignore quota errors in prototype storage
  }
}

function generateTicketId(existing: Ticket[]): string {
  const maxSuffix = existing.reduce((max, t) => {
    const match = /^TUG-2026-(\d+)$/.exec(t.ticket_id);
    if (!match) return max;
    return Math.max(max, Number(match[1]));
  }, 513);
  const next = String(maxSuffix + 1).padStart(4, "0");
  return `TUG-2026-${next}`;
}

const localTicketService = {
  listAllTickets(currentDeviceId = "admin-portal"): Ticket[] {
    return loadTickets(currentDeviceId);
  },

  /**
   * Mirrors SSOT Section 8.5 SQL visibility rule:
   * status != 'Archived' AND (resolved_at IS NULL OR resolved_at > NOW() - INTERVAL '4 days')
   */
  listVisibleMapTickets(currentDeviceId: string): Ticket[] {
    const cutoffMs = Date.now() - ARCHIVE_VISIBILITY_DAYS * 86_400_000;
    return loadTickets(currentDeviceId).filter((ticket) => {
      if (ticket.status === "Archived") return false;
      if (!ticket.resolved_at) return true;
      return new Date(ticket.resolved_at).getTime() > cutoffMs;
    });
  },

  /**
   * 15-meter same-category deduplication check (Prototype Guide Section 7 / SSOT 5.5).
   */
  findNearbyDuplicate(
    currentDeviceId: string,
    lng: number,
    lat: number,
    category: IssueCategory
  ): { ticket: Ticket; distanceMeters: number } | null {
    const visible = this.listVisibleMapTickets(currentDeviceId);
    let closest: { ticket: Ticket; distanceMeters: number } | null = null;

    for (const ticket of visible) {
      if (ticket.category !== category) continue;
      if (!isOpenForDeduplication(ticket.status)) continue;
      const dist = distanceMeters(lng, lat, ticket.lng, ticket.lat);
      if (dist <= DEDUP_RADIUS_METERS) {
        if (!closest || dist < closest.distanceMeters) {
          closest = { ticket, distanceMeters: Math.round(dist * 10) / 10 };
        }
      }
    }
    return closest;
  },

  submitTicket(input: SubmitTicketInput): Ticket {
    const tickets = loadTickets(input.device_id);
    const nowIso = new Date().toISOString();
    const ticketId = generateTicketId(tickets);
    const catMeta = CATEGORY_CONFIG.find((c) => c.value === input.category);

    const newTicket: Ticket = {
      ticket_id: ticketId,
      category: input.category,
      status: "Submitted / Pending",
      primary_office_id: null,
      primary_office_name: null,
      lat: input.lat,
      lng: input.lng,
      ticket_location: {
        type: "Point",
        coordinates: [input.lng, input.lat],
      },
      barangay_id: input.barangay_id,
      barangay_name: input.barangay_name,
      confirmation_count: 1,
      reporter_device_id: input.device_id,
      reporter_name: input.reporter_name,
      mobile_number: input.mobile_number,
      description: input.description?.trim() || undefined,
      before_photo_url: input.before_photo_url,
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: catMeta?.slaLabel ?? "48 hours",
      created_at: nowIso,
      resolved_at: null,
      is_proxy_submission: false,
      history: [
        {
          ticket_id: ticketId,
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: nowIso,
        },
      ],
    };

    const updated = [newTicket, ...tickets];
    saveTickets(updated);
    return newTicket;
  },

  upvoteTicket(currentDeviceId: string, ticketId: string): Ticket | null {
    const tickets = loadTickets(currentDeviceId);
    let updatedTicket: Ticket | null = null;
    const next = tickets.map((t) => {
      if (t.ticket_id.toUpperCase() !== ticketId.toUpperCase()) return t;
      updatedTicket = {
        ...t,
        confirmation_count: t.confirmation_count + 1,
      };
      return updatedTicket;
    });
    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  getTicketById(currentDeviceId: string, query: string): Ticket | null {
    const normalized = query.trim().toUpperCase();
    if (!normalized) return null;
    const tickets = loadTickets(currentDeviceId);
    return (
      tickets.find(
        (t) =>
          t.ticket_id.toUpperCase() === normalized ||
          t.ticket_id.toUpperCase().endsWith(normalized)
      ) ?? null
    );
  },

  submitAfterPhoto(
    currentDeviceId: string,
    ticketId: string,
    afterPhotoUrl: string
  ): Ticket | null {
    const tickets = loadTickets(currentDeviceId);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id.toUpperCase() !== ticketId.toUpperCase()) return t;
      updatedTicket = {
        ...t,
        after_photo_url: afterPhotoUrl,
        after_photo_approved: true,
        status: "Resolved",
        resolved_at: nowIso,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Resolved",
            changed_by: "Citizen Verification",
            note: "Citizen uploaded after-photo and verified completion",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });
    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  disputeTicket(currentDeviceId: string, ticketId: string): Ticket | null {
    const tickets = loadTickets(currentDeviceId);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id.toUpperCase() !== ticketId.toUpperCase()) return t;
      // Only allow the original poster to dispute at first
      if (t.reporter_device_id !== currentDeviceId) return t;
      updatedTicket = {
        ...t,
        status: "Reopened / Disputed",
        dispute_rejection_reason: null,
        resolved_at: null,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Reopened / Disputed",
            changed_by: "Original Reporter",
            note: "Disputed by original reporter — issue reported as not fixed",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });
    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  submitProxyTicket(input: SubmitProxyTicketInput): Ticket {
    const tickets = loadTickets("admin-proxy");
    const nowIso = new Date().toISOString();
    const ticketId = generateTicketId(tickets);
    const catMeta = CATEGORY_CONFIG.find((c) => c.value === input.category);
    const adminActor = input.admin_name ?? "Dispatcher #02";

    const newTicket: Ticket = {
      ticket_id: ticketId,
      category: input.category,
      status: "Submitted / Pending",
      primary_office_id: null,
      primary_office_name: null,
      lat: input.lat,
      lng: input.lng,
      ticket_location: {
        type: "Point",
        coordinates: [input.lng, input.lat],
      },
      barangay_id: input.barangay_id,
      barangay_name: input.barangay_name,
      confirmation_count: 1,
      reporter_device_id: `proxy-${input.intake_channel.toLowerCase().replace(/\s+/g, "-")}`,
      reporter_name: input.reporter_name?.trim() || "Walk-In / SMS Citizen",
      mobile_number: input.mobile_number.trim(),
      description: input.description?.trim() || undefined,
      before_photo_url:
        input.before_photo_url ||
        makeMockPhotoSvg(
          `${input.intake_channel} Report`,
          "#1e293b",
          "#059669"
        ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: catMeta?.slaLabel ?? "48 hours",
      created_at: nowIso,
      resolved_at: null,
      is_proxy_submission: true,
      intake_channel: input.intake_channel,
      history: [
        {
          ticket_id: ticketId,
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: `${adminActor} (${input.intake_channel})`,
          note: `Logged via ${input.intake_channel} proxy intake`,
          changed_at: nowIso,
        },
      ],
    };

    const updated = [newTicket, ...tickets];
    saveTickets(updated);
    return newTicket;
  },

  verifyTicket(ticketId: string, adminName = "Dispatcher #02"): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Verified",
        rejection_reason: null,
        resolved_at: null,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Verified",
            changed_by: adminName,
            note: "Approved & verified by City Action Center",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  rejectTicket(
    ticketId: string,
    reason: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const trimmed = reason.trim();
    if (!trimmed) return null;
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Rejected",
        rejection_reason: trimmed,
        resolved_at: nowIso,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Rejected",
            changed_by: adminName,
            note: `Rejected: ${trimmed}`,
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  dispatchTicket(
    ticketId: string,
    officeId: string,
    officeName: string,
    options?:
      | string
      | {
          nearestLandmark?: string;
          dispatchNotes?: string;
          adminName?: string;
        }
  ): Ticket | null {
    const opts =
      typeof options === "string"
        ? { adminName: options }
        : (options ?? {});
    const adminName = opts.adminName ?? "Dispatcher #02";
    const landmark = opts.nearestLandmark?.trim() || null;
    const notes = opts.dispatchNotes?.trim() || null;

    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const noteParts = [`Dispatched to ${officeName}`];
    if (landmark) noteParts.push(`Landmark: ${landmark}`);
    if (notes) noteParts.push(`Notes: ${notes}`);

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Dispatched to [Office]",
        primary_office_id: officeId,
        primary_office_name: officeName,
        // SLA starts when an office is first dispatched/informed
        dispatched_at: t.dispatched_at ?? nowIso,
        nearest_landmark: landmark ?? t.nearest_landmark ?? null,
        dispatch_notes: notes ?? t.dispatch_notes ?? null,
        resolved_at: null,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Dispatched to [Office]",
            changed_by: adminName,
            note: noteParts.join(" • "),
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  rejectDisputedClaim(
    ticketId: string,
    reason: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const trimmed = reason.trim();
    if (!trimmed) return null;
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Resolved",
        after_photo_approved: true,
        dispute_rejection_reason: trimmed,
        resolved_at: nowIso,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Resolved",
            changed_by: adminName,
            note: `Dispute Rejected: ${trimmed}`,
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  markInProgress(
    ticketId: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "In Progress",
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "In Progress",
            changed_by: `${adminName} (Proxy)`,
            note: "Field crew confirmed work in progress via radio/SMS",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  logWorkCompleted(
    ticketId: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Pending Verification",
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Work Completed",
            changed_by: `${adminName} (Proxy)`,
            note: "Field crew reported repair completed via radio/SMS",
            changed_at: nowIso,
          },
          {
            ticket_id: t.ticket_id,
            old_status: "Work Completed",
            new_status: "Pending Verification",
            changed_by: "System",
            note: "Triggered citizen after-photo verification prompt",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  approveAfterPhotoAndClose(
    ticketId: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Resolved",
        after_photo_approved: true,
        resolved_at: nowIso,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Resolved",
            changed_by: adminName,
            note: "Approved citizen after-photo & closed (disputes foreclosed)",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  forceCloseWithoutPhoto(
    ticketId: string,
    adminName = "Dispatcher #02"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        status: "Resolved",
        after_photo_approved: false,
        resolved_at: nowIso,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Resolved",
            changed_by: adminName,
            note: "Closed without repair photo (citizen can reopen if unresolved)",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  uploadAdminBeforePhoto(
    ticketId: string,
    beforePhotoUrl: string,
    adminName = "Action Center Staff"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        before_photo_url: beforePhotoUrl,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: t.status,
            changed_by: adminName,
            note: "Staff uploaded reported issue photo",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },

  uploadAdminAfterPhoto(
    ticketId: string,
    afterPhotoUrl: string,
    adminName = "Action Center Staff"
  ): Ticket | null {
    const tickets = loadTickets(adminName);
    const nowIso = new Date().toISOString();
    let updatedTicket: Ticket | null = null;

    const next = tickets.map((t) => {
      if (t.ticket_id !== ticketId) return t;
      updatedTicket = {
        ...t,
        after_photo_url: afterPhotoUrl,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: t.status,
            changed_by: adminName,
            note: "Staff uploaded repair proof photo",
            changed_at: nowIso,
          },
        ],
      };
      return updatedTicket;
    });

    if (updatedTicket) saveTickets(next);
    return updatedTicket;
  },
};

const mutationNames = [
  "submitTicket", "upvoteTicket", "submitAfterPhoto", "disputeTicket",
  "submitProxyTicket", "verifyTicket", "rejectTicket", "dispatchTicket",
  "rejectDisputedClaim", "markInProgress", "logWorkCompleted",
  "approveAfterPhotoAndClose", "forceCloseWithoutPhoto",
  "uploadAdminBeforePhoto", "uploadAdminAfterPhoto",
] as const;
type MutationName = typeof mutationNames[number];
type AsyncMutations = {
  [K in MutationName]: (...args: Parameters<typeof localTicketService[K]>) => Promise<ReturnType<typeof localTicketService[K]>>;
};
function toDatabaseRow(ticket: Ticket): Record<string, unknown> {
  const { history: _history, ticket_location: _location, ...row } = ticket;
  return row;
}
async function mutate(name: MutationName, args: unknown[]): Promise<Ticket | null> {
  const method = localTicketService[name] as (...values: unknown[]) => Ticket | null;
  if (!databaseEnabled) return method.apply(localTicketService, args);
  const before = getRemoteTickets();
  let proposed: Ticket | null;
  mutationTickets = before;
  try { proposed = method.apply(localTicketService, args); }
  finally { mutationTickets = null; }
  if (!proposed) throw new Error("This report could not be changed. Refresh and try again.");
  let saved: Ticket;
  if (name === "upvoteTicket") {
    const rows = await databaseRequest<Ticket[]>("rpc/increment_ticket_confirmation", {
      method: "POST", body: JSON.stringify({ p_ticket_id: proposed.ticket_id }),
    });
    if (!rows[0]) throw new Error("Report no longer exists.");
    const previous = before.find(t => t.ticket_id === proposed.ticket_id)!;
    saved = { ...previous, confirmation_count: rows[0].confirmation_count };
  } else {
    const previous = before.find(t => t.ticket_id === proposed.ticket_id);
    const inserting = name === "submitTicket" || name === "submitProxyTicket";
    const row = toDatabaseRow(proposed);
    delete row.ticket_id;
    const original = previous ? toDatabaseRow(previous) : {};
    const changes = Object.fromEntries(Object.entries(row).filter(([key, value]) =>
      inserting || JSON.stringify(value ?? null) !== JSON.stringify(original[key] ?? null)));
    const expected = Object.fromEntries(Object.keys(changes).map(key => [key, original[key] ?? null]));
    saved = await databaseRequest<Ticket>("rpc/cityaction_save_ticket", {
      method: "POST", body: JSON.stringify({
        p_ticket_id: inserting ? null : proposed.ticket_id,
        p_changes: changes, p_expected: inserting ? {} : expected,
        p_history: proposed.history.slice(inserting ? 0 : previous?.history.length ?? 0),
      }),
    });
    saved.ticket_location = { type: "Point", coordinates: [saved.lng, saved.lat] };
  }
  setRemoteTickets([saved, ...getRemoteTickets().filter(t => t.ticket_id !== saved.ticket_id)]);
  return saved;
}
const asyncMutations = Object.fromEntries(mutationNames.map(name =>
  [name, (...args: unknown[]) => mutate(name, args)])) as AsyncMutations;
export const ticketService = { ...localTicketService, ...asyncMutations };
