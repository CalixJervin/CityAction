import {
  ARCHIVE_VISIBILITY_DAYS,
  CATEGORY_CONFIG,
  DEDUP_RADIUS_METERS,
  isOpenForDeduplication,
} from "@/constants/civic";
import { distanceMeters } from "@/services/barangayGeoService";
import type { IssueCategory, SubmitTicketInput, Ticket } from "@/types/civic";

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

function buildSeedTickets(currentDeviceId: string): Ticket[] {
  return [
    {
      ticket_id: "TUG-2026-0142",
      category: "Drainage / Flooding",
      status: "Pending Verification",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering",
      lat: 17.6172,
      lng: 121.7275,
      ticket_location: { type: "Point", coordinates: [121.7275, 17.6172] },
      barangay_id: 201529010,
      barangay_name: "Centro 8",
      confirmation_count: 13,
      reporter_device_id: currentDeviceId,
      description:
        "Clogged storm drain near corner Rizal St. causing knee-deep water during rain.",
      before_photo_url: makeMockPhotoSvg(
        "Clogged Drain (Before)",
        "#1e293b",
        "#d97706"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "24 hours",
      created_at: daysAgoIso(2),
      resolved_at: null,
      is_proxy_submission: false,
      history: [
        {
          ticket_id: "TUG-2026-0142",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(2),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Action Center Admin",
          note: "Verified by City Action Center",
          changed_at: daysAgoIso(1.8),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Verified",
          new_status: "Dispatched to [Office]",
          changed_by: "Action Center Admin",
          note: "Assigned to City Engineering Drainage Team",
          changed_at: daysAgoIso(1.5),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Dispatched to [Office]",
          new_status: "Work Completed",
          changed_by: "Action Center Proxy",
          note: "Field crew reported declogging complete",
          changed_at: daysAgoIso(0.3),
        },
        {
          ticket_id: "TUG-2026-0142",
          old_status: "Work Completed",
          new_status: "Pending Verification",
          changed_by: "System",
          note: "Awaiting citizen after-photo verification",
          changed_at: daysAgoIso(0.3),
        },
      ],
    },
    {
      ticket_id: "TUG-2026-0128",
      category: "Streetlights",
      status: "Resolved",
      primary_office_id: "city-eng",
      primary_office_name: "City Engineering",
      lat: 17.6075,
      lng: 121.7255,
      ticket_location: { type: "Point", coordinates: [121.7255, 17.6075] },
      barangay_id: 201529007,
      barangay_name: "Centro 5",
      confirmation_count: 4,
      reporter_device_id: currentDeviceId,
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
      created_at: daysAgoIso(3),
      resolved_at: daysAgoIso(1),
      is_proxy_submission: false,
      history: [
        {
          ticket_id: "TUG-2026-0128",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(3),
        },
        {
          ticket_id: "TUG-2026-0128",
          old_status: "Submitted / Pending",
          new_status: "Dispatched to [Office]",
          changed_by: "Action Center Admin",
          note: "Assigned to City Engineering Electrical Unit",
          changed_at: daysAgoIso(2.2),
        },
        {
          ticket_id: "TUG-2026-0128",
          old_status: "Work Completed",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Closed by Action Center (Force Closed Without After-Photo)",
          changed_at: daysAgoIso(1),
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
      primary_office_name: "City Engineering",
      lat: 17.616,
      lng: 121.716,
      ticket_location: { type: "Point", coordinates: [121.716, 17.616] },
      barangay_id: 201529034,
      barangay_name: "Ugac Norte",
      confirmation_count: 7,
      reporter_device_id: "other-device-demo-02",
      description:
        "Deep asphalt pothole along outer lane causing motorbikes to swerve.",
      before_photo_url: makeMockPhotoSvg(
        "Road Pothole (Before)",
        "#1f2937",
        "#6366f1"
      ),
      after_photo_url: null,
      after_photo_approved: false,
      rejection_reason: null,
      est_sla_label: "5 days",
      created_at: daysAgoIso(1.2),
      resolved_at: null,
      is_proxy_submission: false,
      history: [
        {
          ticket_id: "TUG-2026-0139",
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: "Citizen App",
          note: "Submitted via Citizen App",
          changed_at: daysAgoIso(1.2),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Submitted / Pending",
          new_status: "Verified",
          changed_by: "Action Center Admin",
          note: "Verified by City Action Center",
          changed_at: daysAgoIso(0.9),
        },
        {
          ticket_id: "TUG-2026-0139",
          old_status: "Verified",
          new_status: "In Progress",
          changed_by: "Action Center Proxy",
          note: "Road patching crew on site",
          changed_at: daysAgoIso(0.4),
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
      updatedTicket = {
        ...t,
        status: "Reopened / Disputed",
        resolved_at: null,
        history: [
          ...t.history,
          {
            ticket_id: t.ticket_id,
            old_status: t.status,
            new_status: "Reopened / Disputed",
            changed_by: "Citizen Dispute",
            note: "Disputed by citizen — issue reported as not fixed",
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
