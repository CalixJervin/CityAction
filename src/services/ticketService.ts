import {
  ARCHIVE_VISIBILITY_DAYS,
  CATEGORY_CONFIG,
  DEDUP_RADIUS_METERS,
  isOpenForDeduplication,
} from "@/constants/civic";
import { distanceMeters } from "@/services/barangayGeoService";
import type {
  IssueCategory,
  SubmitProxyTicketInput,
  SubmitTicketInput,
  Ticket,
} from "@/types/civic";

const STORAGE_KEY = "tuguegarao_civic_mock_tickets_v1";

/** Simple deterministic SVG placeholder thumbnails for seeded mock tickets */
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

function buildSeedTickets(currentDeviceId: string): Ticket[] {
  return [
    {
      ticket_id: "TUG-2026-0148",
      category: "Drainage / Flooding",
      status: "Submitted / Pending",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6176,
      lng: 121.7279,
      ticket_location: { type: "Point", coordinates: [121.7279, 17.6176] },
      barangay_id: 201529010,
      barangay_name: "Centro 8",
      confirmation_count: 14,
      reporter_device_id: "citizen-demo-0148",
      reporter_name: "Maria Clara Reyes",
      mobile_number: "0917-555-0192",
      description:
        "Blocked corner culvert along Gonzaga St. causing knee-deep water accumulation after 20 minutes of rain.",
      before_photo_url: makeMockPhotoSvg(
        "Blocked Culvert (Before)",
        "#1e293b",
        "#f59e0b"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(19),
      resolved_at: null,
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0148",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App (0917-555-0192)",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(19),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0142",
      category: "Drainage / Flooding",
      status: "Pending Verification",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6172,
      lng: 121.7275,
      ticket_location: { type: "Point", coordinates: [121.7275, 17.6172] },
      barangay_id: 201529010,
      barangay_name: "Centro 8",
      confirmation_count: 13,
      reporter_device_id: currentDeviceId,
      reporter_name: "Juan Dela Cruz",
      mobile_number: "0918-442-8810",
      description:
        "Silt and plastic debris obstructing main drainage inlet near public market.",
      before_photo_url: makeMockPhotoSvg(
        "Clogged Drain (Before)",
        "#1e293b",
        "#d97706"
      ),
      after_photo_url: makeMockPhotoSvg(
        "Cleared Inlet (After)",
        "#064e3b",
        "#10b981"
      ),
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(11),
      dispatched_at: hoursAgoIso(8),
      resolved_at: null,
      nearest_landmark: "Near Tuguegarao Public Market East Entrance",
      dispatch_notes: "Check main storm drain cover by stall row 2.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0142",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(11),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Action Center Admin",
          note: "Verified by City Action Center",
          changed_at: hoursAgoIso(9),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Verified",
          new_status: "Dispatched to [Office]",
          changed_by: "Action Center Admin",
          note: "Assigned to City Engineering Office",
          changed_at: hoursAgoIso(8),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Dispatched to [Office]",
          new_status: "Work Completed",
          changed_by: "Action Center Proxy",
          note: "Field crew reported declogging complete",
          changed_at: hoursAgoIso(2),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Work Completed",
          new_status: "Pending Verification",
          changed_by: "System",
          note: "Citizen uploaded after-photo for moderation",
          changed_at: hoursAgoIso(1),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0134",
      category: "Garbage / Solid Waste",
      status: "Verified",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6119,
      lng: 121.7331,
      ticket_location: { type: "Point", coordinates: [121.7331, 17.6119] },
      barangay_id: 201529013,
      barangay_name: "Centro 10",
      confirmation_count: 5,
      reporter_device_id: "citizen-demo-0134",
      reporter_name: "Carlos Magno",
      mobile_number: "0995-321-7740",
      description: "Uncollected pile of market refuse near riverside access road.",
      before_photo_url: makeMockPhotoSvg(
        "Uncollected Refuse (Before)",
        "#1e293b",
        "#0ea5e9"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(29),
      resolved_at: null,
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0134",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(29),
        },
        {
          ticket_id: "TUG-2026-0134",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Dispatcher #02",
          note: "Verified — ready for primary office dispatch",
          changed_at: hoursAgoIso(26),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0119",
      category: "Water / Sewerage",
      status: "Dispatched to [Office]",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6085,
      lng: 121.718,
      ticket_location: { type: "Point", coordinates: [121.718, 17.6085] },
      barangay_id: 201529052,
      barangay_name: "Ugac Sur",
      confirmation_count: 3,
      reporter_device_id: "citizen-demo-0119",
      reporter_name: "Rosa Rosal",
      mobile_number: "0916-702-4419",
      description: "Leaking water main valve eroding shoulder pavement.",
      before_photo_url: makeMockPhotoSvg(
        "Water Main Leak (Before)",
        "#1e293b",
        "#6366f1"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: hoursAgoIso(20),
      dispatched_at: hoursAgoIso(18),
      resolved_at: null,
      nearest_landmark: "Across Ugac Sur Barangay Hall",
      dispatch_notes: "Coordinate with barangay tanod for traffic cone placement.",
      is_proxy_submission: true,
      intake_channel: "SMS Report",
      history: [
        {
          ticket_id: "TUG-2026-0119",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Admin Proxy (SMS Report)",
          note: "Logged via SMS proxy desk",
          changed_at: hoursAgoIso(20),
        },
        {
          ticket_id: "TUG-2026-0119",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to City Engineering Office",
          changed_at: hoursAgoIso(18),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0128",
      category: "Streetlights",
      status: "Reopened / Disputed",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6075,
      lng: 121.7255,
      ticket_location: { type: "Point", coordinates: [121.7255, 17.6075] },
      barangay_id: 201529007,
      barangay_name: "Centro 5",
      confirmation_count: 6,
      reporter_device_id: currentDeviceId,
      reporter_name: "Elena Gilbert",
      mobile_number: "0917-990-1204",
      description:
        "Two consecutive LED streetlights flickering and completely out at night.",
      before_photo_url: makeMockPhotoSvg(
        "OUT / DARK (Before)",
        "#0f172a",
        "#ef4444"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "48 hours",
      created_at: hoursAgoIso(64),
      dispatched_at: hoursAgoIso(52),
      resolved_at: null,
      nearest_landmark: "Beside Centro 5 Chapel / Waiting Shed",
      dispatch_notes: "Inspect posts #14 and #15 for loose breaker.",
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0128",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: hoursAgoIso(64),
        },
        {
          ticket_id: "TUG-2026-0128",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Action Center Admin",
          note: "Assigned to City Engineering Electrical Unit",
          changed_at: hoursAgoIso(52),
        },
        {
          ticket_id: "TUG-2026-0128",
          old_status: "Work Completed",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Closed by Action Center (Force Closed Without After-Photo)",
          changed_at: hoursAgoIso(24),
        },
        {
          ticket_id: "TUG-2026-0128",
          old_status: "Resolved",
          new_status: "Reopened / Disputed",
          changed_by: "Citizen Dispute",
          note: "Citizen reported lights turned back off after 30 minutes; still dark at night.",
          changed_at: hoursAgoIso(6),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0115",
      category: "Illegal Dumping",
      status: "Rejected",
      primary_office_id: null,
      primary_office_name: null,
      lat: 17.6125,
      lng: 121.7325,
      ticket_location: { type: "Point", coordinates: [121.7325, 17.6125] },
      barangay_id: 201529013,
      barangay_name: "Centro 10",
      confirmation_count: 1,
      reporter_device_id: "other-device-demo-01",
      reporter_name: "Lito Lapid",
      mobile_number: "0927-112-4090",
      description:
        "Piles of garden trimmings left outside private residential gate.",
      before_photo_url: makeMockPhotoSvg(
        "Yard Waste (Before)",
        "#334155",
        "#0ea5e9"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason:
        "Private property residential yard waste; scheduled for regular barangay Tuesday collection rather than emergency CENRO dispatch.",
      est_sla_label: "48 hours",
      created_at: daysAgoIso(2.5),
      resolved_at: daysAgoIso(1.5),
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0115",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(2.5),
        },
        {
          ticket_id: "TUG-2026-0115",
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
      category: "Roads / Potholes",
      status: "In Progress",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.616,
      lng: 121.716,
      ticket_location: { type: "Point", coordinates: [121.716, 17.616] },
      barangay_id: 201529034,
      barangay_name: "Ugac Norte",
      confirmation_count: 9,
      reporter_device_id: "other-device-demo-02",
      reporter_name: "Pedro Penduko",
      mobile_number: "0920-881-3341",
      description:
        "Deep asphalt pothole along Ugac Norte highway lane posing hazard to tricycles and motorcycles.",
      before_photo_url: makeMockPhotoSvg(
        "Road Pothole (Before)",
        "#1f2937",
        "#6366f1"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: hoursAgoIso(38),
      dispatched_at: hoursAgoIso(24),
      resolved_at: null,
      nearest_landmark: "100m North of Ugac Norte Petron Station",
      dispatch_notes: "Bring cold-mix asphalt patch for outer southbound lane.",
      is_proxy_submission: true,
      intake_channel: "Walk-In Desk",
      history: [
        {
          ticket_id: "TUG-2026-0139",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Admin Proxy (Walk-In Desk)",
          note: "Logged at Walk-In Desk",
          changed_at: hoursAgoIso(38),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Action Center Admin",
          note: "Verified by City Action Center",
          changed_at: hoursAgoIso(30),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Verified",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: "Dispatched to City Engineering Office",
          changed_at: hoursAgoIso(24),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Dispatched to [Office]",
          new_status: "In Progress",
          changed_by: "Action Center Proxy",
          note: "Road patching crew on site",
          changed_at: hoursAgoIso(12),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0098",
      category: "Environment",
      status: "Archived",
      primary_office_id: "cenro",
      primary_office_name: "CENRO (Environment & Natural Resources)",
      lat: 17.655,
      lng: 121.745,
      ticket_location: { type: "Point", coordinates: [121.745, 17.655] },
      barangay_id: 201529018,
      barangay_name: "Carig",
      confirmation_count: 5,
      reporter_device_id: "citizen-demo-0098",
      reporter_name: "Ana Santos",
      mobile_number: "0917-300-8812",
      description:
        "Fallen tree branch obstructing pedestrian sidewalk near Carig junction.",
      before_photo_url: makeMockPhotoSvg(
        "Fallen Branch (Before)",
        "#1e293b",
        "#10b981"
      ),
      after_photo_url: makeMockPhotoSvg(
        "Cleared Sidewalk (After)",
        "#064e3b",
        "#10b981"
      ),
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "72 hours",
      created_at: daysAgoIso(10),
      dispatched_at: daysAgoIso(9.5),
      resolved_at: daysAgoIso(8.5),
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0098",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(10),
        },
        {
          ticket_id: "TUG-2026-0098",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Approved citizen after-photo and closed",
          changed_at: daysAgoIso(8.5),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0091",
      category: "Drainage / Flooding",
      status: "Archived",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6174,
      lng: 121.7277,
      ticket_location: { type: "Point", coordinates: [121.7277, 17.6174] },
      barangay_id: 201529010,
      barangay_name: "Centro 8",
      confirmation_count: 11,
      reporter_device_id: "citizen-demo-0091",
      reporter_name: "Marco Polo",
      mobile_number: "0917-412-9001",
      description:
        "Recurring rainwater pooling near Centro 8 market intersection.",
      before_photo_url: makeMockPhotoSvg(
        "Centro 8 Flooding (Before)",
        "#1e293b",
        "#0284c7"
      ),
      after_photo_url: makeMockPhotoSvg(
        "Drainage Cleared (After)",
        "#064e3b",
        "#10b981"
      ),
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: daysAgoIso(14),
      dispatched_at: daysAgoIso(13.8),
      resolved_at: daysAgoIso(13.2),
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0091",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(14),
        },
        {
          ticket_id: "TUG-2026-0091",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Approved citizen after-photo and closed",
          changed_at: daysAgoIso(13.2),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0084",
      category: "Drainage / Flooding",
      status: "Archived",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering Office",
      lat: 17.6156,
      lng: 121.7168,
      ticket_location: { type: "Point", coordinates: [121.7168, 17.6156] },
      barangay_id: 201529034,
      barangay_name: "Ugac Norte",
      confirmation_count: 8,
      reporter_device_id: "citizen-demo-0084",
      reporter_name: "Lorna Tolentino",
      mobile_number: "0919-605-2214",
      description:
        "Overflowing roadside canal along Ugac Norte national highway.",
      before_photo_url: makeMockPhotoSvg(
        "Ugac Canal Overflow (Before)",
        "#1e293b",
        "#0284c7"
      ),
      after_photo_url: makeMockPhotoSvg(
        "Canal Desilted (After)",
        "#064e3b",
        "#10b981"
      ),
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: daysAgoIso(18),
      dispatched_at: daysAgoIso(17.9),
      resolved_at: daysAgoIso(17.3),
      is_proxy_submission: true,
      intake_channel: "Phone Call",
      history: [
        {
          ticket_id: "TUG-2026-0084",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Dispatcher #02 (Phone Call)",
          note: "Logged via Phone Call proxy intake",
          changed_at: daysAgoIso(18),
        },
        {
          ticket_id: "TUG-2026-0084",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Approved citizen after-photo and closed",
          changed_at: daysAgoIso(17.3),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0077",
      category: "Streetlights",
      status: "Archived",
      primary_office_id: "bgy-201529007",
      primary_office_name: "Barangay Council — Centro 5",
      lat: 17.6079,
      lng: 121.7259,
      ticket_location: { type: "Point", coordinates: [121.7259, 17.6079] },
      barangay_id: 201529007,
      barangay_name: "Centro 5",
      confirmation_count: 4,
      reporter_device_id: "citizen-demo-0077",
      reporter_name: "Ramon Bautista",
      mobile_number: "0928-711-0045",
      description: "Dark alley intersection near Centro 5 chapel.",
      before_photo_url: makeMockPhotoSvg(
        "Broken Streetlamp (Before)",
        "#0f172a",
        "#f59e0b"
      ),
      after_photo_url: makeMockPhotoSvg(
        "Bulb Replaced (After)",
        "#064e3b",
        "#10b981"
      ),
      after_photo_approved: true,
      rejection_reason: null,
      est_sla_label: "48 hours",
      created_at: daysAgoIso(22),
      dispatched_at: daysAgoIso(21.8),
      resolved_at: daysAgoIso(21),
      is_proxy_submission: false,
      intake_channel: "Citizen App",
      history: [
        {
          ticket_id: "TUG-2026-0077",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(22),
        },
        {
          ticket_id: "TUG-2026-0077",
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Approved citizen after-photo and closed",
          changed_at: daysAgoIso(21),
        },
      ],
    },
  ];
}

function loadTickets(currentDeviceId: string): Ticket[] {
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

export const ticketService = {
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
