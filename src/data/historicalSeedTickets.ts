import { CATEGORY_CONFIG, CITY_OFFICES } from "@/constants/civic";
import {
  detectBarangayAtPoint,
  getAllBarangays,
  getBarangayCenter,
} from "@/services/barangayGeoService";
import type { IntakeChannel, IssueCategory, Ticket } from "@/types/civic";

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function makeFallbackSvg(label: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280"><rect width="400" height="280" fill="${bg}"/><circle cx="200" cy="122" r="46" fill="${accent}" opacity="0.88"/><rect x="132" y="190" width="136" height="14" rx="7" fill="#ffffff" opacity="0.45"/><text x="200" y="242" text-anchor="middle" font-family="system-ui,sans-serif" font-size="18" font-weight="700" fill="#ffffff">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function resolvePhotosForCategory(
  category: IssueCategory,
  variant: number
): { before: string; after: string } {
  switch (category) {
    case "Roads / Potholes":
      return variant % 2 === 0
        ? {
            before: "/sample-pictures/before/pothole-1.png",
            after: "/sample-pictures/after/pothole-1.png",
          }
        : {
            before: "/sample-pictures/before/pothole-2.png",
            after: "/sample-pictures/after/pothole-2.png",
          };
    case "Drainage / Flooding":
      return {
        before: "/sample-pictures/before/clogged-drain-1.png",
        after: "/sample-pictures/after/clogged-drain-1.png",
      };
    case "Water / Sewerage":
      return {
        before: "/sample-pictures/before/sewerage-1.png",
        after: "/sample-pictures/after/sewerage-1.png",
      };
    case "Garbage / Solid Waste":
      return {
        before: "/sample-pictures/before/garbage-solid-waste-1.png",
        after: makeFallbackSvg("Collection Cleared (After)", "#064e3b", "#10b981"),
      };
    case "Illegal Dumping":
      return {
        before: "/sample-pictures/before/illegal-dumping-1.png",
        after: makeFallbackSvg("Dumpsite Cleared (After)", "#064e3b", "#10b981"),
      };
    case "Streetlights":
      return {
        before: "/sample-pictures/before/streetlight-1.png",
        after: makeFallbackSvg("Streetlight Restored (After)", "#064e3b", "#10b981"),
      };
    case "Public Infrastructure / Public Facilities":
      return {
        before: makeFallbackSvg("Facility Repair (Before)", "#1e293b", "#38bdf8"),
        after: makeFallbackSvg("Facility Restored (After)", "#064e3b", "#10b981"),
      };
    case "Environment":
      return {
        before: makeFallbackSvg("Environmental Hazard (Before)", "#1e293b", "#10b981"),
        after: makeFallbackSvg("Site Cleared (After)", "#064e3b", "#10b981"),
      };
  }
}

interface HistoricalSpec {
  barangay: string;
  category: IssueCategory;
  daysAgoResolved: number;
  /** Repair duration from dispatch to closure (determines SLA Met vs Breached) */
  repairHours: number;
  office: "city-eng" | "cenro" | "posu" | "barangay";
  confirmations: number;
  dLat: number;
  dLng: number;
  landmark?: string;
  channel?: IntakeChannel;
  photoApproved?: boolean;
}

// 62 historical Archived tickets spanning 6 months (days 6..178 ago),
// including 4 deliberate <=15m recurring same-category problem spots.
const HISTORICAL_SPECS: HistoricalSpec[] = [
  // === RECURRING SPOT #1: Ugac Norte — Roads / Potholes (4 repeats within 15m) ===
  { barangay: "Ugac Norte", category: "Roads / Potholes", daysAgoResolved: 18, repairHours: 46, office: "city-eng", confirmations: 9, dLat: 0.00002, dLng: 0.00001, landmark: "Ugac Norte National Hwy / Petron Junction" },
  { barangay: "Ugac Norte", category: "Roads / Potholes", daysAgoResolved: 54, repairHours: 78, office: "city-eng", confirmations: 6, dLat: 0.00004, dLng: 0.00003, landmark: "Ugac Norte National Hwy / Petron Junction" },
  { barangay: "Ugac Norte", category: "Roads / Potholes", daysAgoResolved: 102, repairHours: 132, office: "city-eng", confirmations: 7, dLat: 0.00001, dLng: 0.00004, landmark: "Ugac Norte National Hwy / Petron Junction" },
  { barangay: "Ugac Norte", category: "Roads / Potholes", daysAgoResolved: 151, repairHours: 64, office: "city-eng", confirmations: 5, dLat: 0.00003, dLng: 0.00002, landmark: "Ugac Norte National Hwy / Petron Junction" },

  // === RECURRING SPOT #2: Centro 8 — Drainage / Flooding (3 repeats within 15m) ===
  { barangay: "Centro 8", category: "Drainage / Flooding", daysAgoResolved: 14, repairHours: 16, office: "city-eng", confirmations: 11, dLat: -0.00002, dLng: 0.00002, landmark: "Gonzaga St. Market Culvert" },
  { barangay: "Centro 8", category: "Drainage / Flooding", daysAgoResolved: 72, repairHours: 31, office: "city-eng", confirmations: 8, dLat: -0.00004, dLng: 0.00001, landmark: "Gonzaga St. Market Culvert" },
  { barangay: "Centro 8", category: "Drainage / Flooding", daysAgoResolved: 134, repairHours: 20, office: "city-eng", confirmations: 7, dLat: -0.00001, dLng: 0.00004, landmark: "Gonzaga St. Market Culvert" },

  // === RECURRING SPOT #3: Carig — Illegal Dumping (3 repeats within 15m) ===
  { barangay: "Carig", category: "Illegal Dumping", daysAgoResolved: 26, repairHours: 28, office: "cenro", confirmations: 5, dLat: 0.00003, dLng: -0.00002, landmark: "Carig Junction Roadside Lot" },
  { barangay: "Carig", category: "Illegal Dumping", daysAgoResolved: 88, repairHours: 58, office: "cenro", confirmations: 4, dLat: 0.00005, dLng: -0.00001, landmark: "Carig Junction Roadside Lot" },
  { barangay: "Carig", category: "Illegal Dumping", daysAgoResolved: 160, repairHours: 34, office: "cenro", confirmations: 6, dLat: 0.00002, dLng: -0.00003, landmark: "Carig Junction Roadside Lot" },

  // === RECURRING SPOT #4: Ugac Sur — Water / Sewerage (2 repeats within 15m) ===
  { barangay: "Ugac Sur", category: "Water / Sewerage", daysAgoResolved: 41, repairHours: 18, office: "city-eng", confirmations: 6, dLat: 0.00001, dLng: -0.00002, landmark: "Ugac Sur Main Valve Corner" },
  { barangay: "Ugac Sur", category: "Water / Sewerage", daysAgoResolved: 118, repairHours: 32, office: "city-eng", confirmations: 4, dLat: 0.00003, dLng: -0.00004, landmark: "Ugac Sur Main Valve Corner" },

  // === Remaining 50 Historical Tickets across 6 Months & 18+ Barangays ===
  // Month 1 (6..30 days ago)
  { barangay: "Centro 1", category: "Streetlights", daysAgoResolved: 7, repairHours: 26, office: "barangay", confirmations: 4, dLat: 0.0006, dLng: -0.0004, channel: "SMS Report" },
  { barangay: "Buntun", category: "Drainage / Flooding", daysAgoResolved: 9, repairHours: 19, office: "city-eng", confirmations: 6, dLat: -0.0008, dLng: 0.0007 },
  { barangay: "Caritan Norte", category: "Garbage / Solid Waste", daysAgoResolved: 11, repairHours: 14, office: "cenro", confirmations: 3, dLat: 0.0005, dLng: 0.0005 },
  { barangay: "Ugac Norte", category: "Streetlights", daysAgoResolved: 12, repairHours: 39, office: "city-eng", confirmations: 5, dLat: -0.0012, dLng: -0.0009, channel: "Walk-In Desk" },
  { barangay: "Centro 8", category: "Garbage / Solid Waste", daysAgoResolved: 16, repairHours: 29, office: "cenro", confirmations: 7, dLat: 0.0007, dLng: -0.0006 },
  { barangay: "San Gabriel", category: "Public Infrastructure / Public Facilities", daysAgoResolved: 21, repairHours: 84, office: "posu", confirmations: 3, dLat: 0.0009, dLng: -0.0004 },
  { barangay: "Caggay", category: "Roads / Potholes", daysAgoResolved: 23, repairHours: 96, office: "city-eng", confirmations: 8, dLat: -0.001, dLng: 0.0008 },
  { barangay: "Carig", category: "Environment", daysAgoResolved: 25, repairHours: 42, office: "cenro", confirmations: 4, dLat: -0.0014, dLng: 0.0012 },
  { barangay: "Atulayan Norte", category: "Water / Sewerage", daysAgoResolved: 28, repairHours: 21, office: "city-eng", confirmations: 3, dLat: 0.0006, dLng: -0.0008 },

  // Month 2-3 (31..90 days ago)
  { barangay: "Centro 5", category: "Streetlights", daysAgoResolved: 33, repairHours: 36, office: "barangay", confirmations: 4, dLat: 0.0004, dLng: 0.0003 },
  { barangay: "Ugac Sur", category: "Drainage / Flooding", daysAgoResolved: 36, repairHours: 22, office: "city-eng", confirmations: 7, dLat: -0.0009, dLng: 0.0006, channel: "Phone Call" },
  { barangay: "Centro 10", category: "Garbage / Solid Waste", daysAgoResolved: 39, repairHours: 16, office: "cenro", confirmations: 5, dLat: 0.0005, dLng: -0.0005 },
  { barangay: "Linao East", category: "Roads / Potholes", daysAgoResolved: 44, repairHours: 140, office: "city-eng", confirmations: 6, dLat: -0.0007, dLng: -0.0009 },
  { barangay: "Centro 8", category: "Public Infrastructure / Public Facilities", daysAgoResolved: 47, repairHours: 68, office: "posu", confirmations: 4, dLat: -0.0005, dLng: -0.0003 },
  { barangay: "Annafunan East", category: "Drainage / Flooding", daysAgoResolved: 51, repairHours: 30, office: "city-eng", confirmations: 5, dLat: 0.0008, dLng: 0.0006 },
  { barangay: "Caritan Norte", category: "Streetlights", daysAgoResolved: 57, repairHours: 44, office: "city-eng", confirmations: 3, dLat: -0.0006, dLng: 0.0004 },
  { barangay: "Buntun", category: "Roads / Potholes", daysAgoResolved: 61, repairHours: 88, office: "city-eng", confirmations: 9, dLat: 0.001, dLng: -0.0008 },
  { barangay: "Tanza", category: "Environment", daysAgoResolved: 65, repairHours: 52, office: "cenro", confirmations: 2, dLat: 0.0007, dLng: -0.0005 },
  { barangay: "Ugac Norte", category: "Drainage / Flooding", daysAgoResolved: 69, repairHours: 27, office: "city-eng", confirmations: 8, dLat: 0.0014, dLng: 0.0009 },
  { barangay: "Centro 1", category: "Garbage / Solid Waste", daysAgoResolved: 74, repairHours: 12, office: "cenro", confirmations: 4, dLat: -0.0004, dLng: 0.0005, channel: "SMS Report" },
  { barangay: "Carig", category: "Roads / Potholes", daysAgoResolved: 79, repairHours: 108, office: "city-eng", confirmations: 6, dLat: 0.0015, dLng: 0.001 },
  { barangay: "San Gabriel", category: "Streetlights", daysAgoResolved: 82, repairHours: 56, office: "barangay", confirmations: 3, dLat: -0.0007, dLng: 0.0006 },
  { barangay: "Caggay", category: "Illegal Dumping", daysAgoResolved: 85, repairHours: 36, office: "cenro", confirmations: 5, dLat: 0.0009, dLng: -0.0007 },
  { barangay: "Centro 5", category: "Water / Sewerage", daysAgoResolved: 89, repairHours: 19, office: "city-eng", confirmations: 4, dLat: -0.0004, dLng: -0.0004 },

  // Month 4-6 (91..178 days ago)
  { barangay: "Ugac Sur", category: "Garbage / Solid Waste", daysAgoResolved: 94, repairHours: 18, office: "cenro", confirmations: 6, dLat: 0.0011, dLng: 0.0007 },
  { barangay: "Caritan Norte", category: "Drainage / Flooding", daysAgoResolved: 99, repairHours: 34, office: "city-eng", confirmations: 5, dLat: 0.0008, dLng: -0.0007 },
  { barangay: "Pengue", category: "Public Infrastructure / Public Facilities", daysAgoResolved: 105, repairHours: 96, office: "posu", confirmations: 3, dLat: -0.0006, dLng: 0.0005, photoApproved: false },
  { barangay: "Centro 8", category: "Streetlights", daysAgoResolved: 109, repairHours: 40, office: "city-eng", confirmations: 6, dLat: 0.0004, dLng: 0.0006 },
  { barangay: "Atulayan Norte", category: "Roads / Potholes", daysAgoResolved: 114, repairHours: 112, office: "city-eng", confirmations: 4, dLat: -0.0009, dLng: 0.0008 },
  { barangay: "Ugac Norte", category: "Garbage / Solid Waste", daysAgoResolved: 121, repairHours: 22, office: "cenro", confirmations: 7, dLat: -0.0008, dLng: 0.0012 },
  { barangay: "Centro 10", category: "Drainage / Flooding", daysAgoResolved: 126, repairHours: 20, office: "city-eng", confirmations: 5, dLat: -0.0005, dLng: 0.0004 },
  { barangay: "Cataggaman Nuevo", category: "Environment", daysAgoResolved: 130, repairHours: 64, office: "cenro", confirmations: 2, dLat: 0.0007, dLng: -0.0006 },
  { barangay: "Buntun", category: "Public Infrastructure / Public Facilities", daysAgoResolved: 138, repairHours: 144, office: "posu", confirmations: 4, dLat: -0.0007, dLng: -0.001 },
  { barangay: "Centro 1", category: "Water / Sewerage", daysAgoResolved: 141, repairHours: 15, office: "city-eng", confirmations: 3, dLat: 0.0003, dLng: 0.0004 },
  { barangay: "Linao East", category: "Streetlights", daysAgoResolved: 145, repairHours: 38, office: "barangay", confirmations: 3, dLat: 0.0006, dLng: 0.0007 },
  { barangay: "Carig", category: "Drainage / Flooding", daysAgoResolved: 148, repairHours: 28, office: "city-eng", confirmations: 6, dLat: -0.0011, dLng: -0.0008 },
  { barangay: "Larion Alto", category: "Roads / Potholes", daysAgoResolved: 154, repairHours: 92, office: "city-eng", confirmations: 3, dLat: 0.0008, dLng: 0.0005 },
  { barangay: "Centro 8", category: "Illegal Dumping", daysAgoResolved: 157, repairHours: 44, office: "cenro", confirmations: 5, dLat: -0.0003, dLng: 0.0005 },
  { barangay: "Ugac Norte", category: "Water / Sewerage", daysAgoResolved: 162, repairHours: 30, office: "city-eng", confirmations: 6, dLat: 0.001, dLng: -0.0011 },
  { barangay: "Annafunan East", category: "Garbage / Solid Waste", daysAgoResolved: 165, repairHours: 17, office: "cenro", confirmations: 3, dLat: -0.0006, dLng: 0.0005 },
  { barangay: "San Gabriel", category: "Drainage / Flooding", daysAgoResolved: 168, repairHours: 23, office: "city-eng", confirmations: 4, dLat: 0.0005, dLng: 0.0008 },
  { barangay: "Centro 5", category: "Public Infrastructure / Public Facilities", daysAgoResolved: 170, repairHours: 76, office: "posu", confirmations: 2, dLat: -0.0003, dLng: 0.0004 },
  { barangay: "Caggay", category: "Streetlights", daysAgoResolved: 172, repairHours: 62, office: "city-eng", confirmations: 4, dLat: 0.0006, dLng: 0.0009, photoApproved: false },
  { barangay: "Caritan Norte", category: "Illegal Dumping", daysAgoResolved: 174, repairHours: 36, office: "cenro", confirmations: 3, dLat: -0.0008, dLng: -0.0005 },
  { barangay: "Ugac Sur", category: "Roads / Potholes", daysAgoResolved: 175, repairHours: 84, office: "city-eng", confirmations: 5, dLat: 0.0009, dLng: -0.0009 },
  { barangay: "Buntun", category: "Garbage / Solid Waste", daysAgoResolved: 176, repairHours: 19, office: "cenro", confirmations: 4, dLat: 0.0007, dLng: 0.0009 },
  { barangay: "Atulayan Norte", category: "Environment", daysAgoResolved: 177, repairHours: 80, office: "cenro", confirmations: 2, dLat: -0.0005, dLng: -0.0006 },
  { barangay: "Tanza", category: "Drainage / Flooding", daysAgoResolved: 177, repairHours: 21, office: "city-eng", confirmations: 3, dLat: -0.0006, dLng: 0.0006 },
  { barangay: "Leonarda", category: "Streetlights", daysAgoResolved: 178, repairHours: 42, office: "barangay", confirmations: 2, dLat: 0.0004, dLng: -0.0004 },
  { barangay: "Centro 1", category: "Roads / Potholes", daysAgoResolved: 178, repairHours: 72, office: "city-eng", confirmations: 4, dLat: -0.0003, dLng: -0.0003 },
];

export function buildHistoricalSeedTickets(): Ticket[] {
  const barangays = getAllBarangays();
  const byName = new Map(barangays.map((b) => [b.name, b]));

  const tickets: Ticket[] = [];

  HISTORICAL_SPECS.forEach((spec, idx) => {
    const bgy = byName.get(spec.barangay);
    if (!bgy) return;

    const baseCenter = getBarangayCenter(bgy.psgcCode);
    if (!baseCenter) return;

    const candidateLng = Number((baseCenter.lng + spec.dLng).toFixed(5));
    const candidateLat = Number((baseCenter.lat + spec.dLat).toFixed(5));
    const hit = detectBarangayAtPoint(candidateLng, candidateLat);

    // Ensure point remains strictly inside its target barangay polygon
    const finalLng =
      hit && hit.psgcCode === bgy.psgcCode ? candidateLng : baseCenter.lng;
    const finalLat =
      hit && hit.psgcCode === bgy.psgcCode ? candidateLat : baseCenter.lat;

    const catMeta = CATEGORY_CONFIG.find((c) => c.value === spec.category);
    const officeInfo =
      spec.office === "barangay"
        ? {
            id: `bgy-${bgy.psgcCode}`,
            name: `Barangay Council — ${bgy.name}`,
          }
        : CITY_OFFICES.find((o) => o.id === spec.office)
          ? {
              id: spec.office,
              name:
                CITY_OFFICES.find((o) => o.id === spec.office)?.fullName ??
                "City Engineering Office",
            }
          : { id: "city-eng", name: "City Engineering Office" };

    const dispatchedDaysAgo =
      spec.daysAgoResolved + spec.repairHours / 24;
    const createdDaysAgo = dispatchedDaysAgo + 0.25;
    const createdAt = daysAgoIso(createdDaysAgo);
    const dispatchedAt = daysAgoIso(dispatchedDaysAgo);
    const resolvedAt = daysAgoIso(spec.daysAgoResolved);

    const ticketNumber = String(1 + idx).padStart(4, "0");
    const ticketId = `TUG-2026-${ticketNumber}`;
    const photos = resolvePhotosForCategory(spec.category, idx);
    const channel: IntakeChannel = spec.channel ?? "Citizen App";

    tickets.push({
      ticket_id: ticketId,
      category: spec.category,
      status: "Archived",
      primary_office_id: officeInfo.id,
      primary_office_name: officeInfo.name,
      lat: finalLat,
      lng: finalLng,
      ticket_location: {
        type: "Point",
        coordinates: [finalLng, finalLat],
      },
      barangay_id: bgy.psgcCode,
      barangay_name: bgy.name,
      confirmation_count: spec.confirmations,
      reporter_device_id: `citizen-hist-${ticketNumber}`,
      mobile_number: `0917-5${String(10 + (idx % 89))}-${String(1000 + idx * 17).slice(0, 4)}`,
      description: `${spec.category} issue resolved in ${bgy.name}.`,
      before_photo_url: photos.before,
      after_photo_url: photos.after,
      after_photo_approved: spec.photoApproved ?? true,
      rejection_reason: null,
      est_sla_label: catMeta?.slaLabel ?? "48 hours",
      created_at: createdAt,
      dispatched_at: dispatchedAt,
      resolved_at: resolvedAt,
      nearest_landmark: spec.landmark ?? `${bgy.name} Main Street`,
      is_proxy_submission: channel !== "Citizen App",
      intake_channel: channel,
      history: [
        {
          ticket_id: ticketId,
          old_status: null,
          new_status: "Submitted / Pending",
          changed_by: channel === "Citizen App" ? "Citizen App" : `Dispatcher #02 (${channel})`,
          note: "Report logged",
          changed_at: createdAt,
        },
        {
          ticket_id: ticketId,
          old_status: "Verified",
          new_status: "Dispatched to [Office]",
          changed_by: "Dispatcher #02",
          note: `Assigned to ${officeInfo.name}`,
          changed_at: dispatchedAt,
        },
        {
          ticket_id: ticketId,
          old_status: "Pending Verification",
          new_status: "Resolved",
          changed_by: "Action Center Admin",
          note: "Verified completion and archived after 4-day visibility window",
          changed_at: resolvedAt,
        },
      ],
    });
  });

  return tickets;
}
