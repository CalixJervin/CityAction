# Tuguegarao City — Participatory Civic Issue Tracking Platform

A dual-surface frontend prototype for **Tuguegarao City** built around a hub-and-spoke civic issue tracking model (`Citizens ↔ City Action Center ↔ Involved Offices / Barangays`):
- **`/` — Citizen-Facing Mobile PWA:** Offline-first report submission, 49-barangay point-in-polygon detection, 15 m deduplication, ticket tracking, and after-photo verification.
- **`/admin` — City Action Center Admin Dashboard:** Persistent left-sidebar dispatch console for verification, single-office routing, Admin-Proxy crew status updates, SLA queue monitoring, and resolved-case hotspot analytics.

> **Prototype Scope:** Backend API responses and spatial database operations are mocked client-side (aligned with PostgreSQL + PostGIS `geom` and `ticket_location` contracts) in [`src/services/ticketService.ts`](./src/services/ticketService.ts). Actions in `/admin` and `/` share `localStorage` state in real time across browser tabs.

---

## Key Features

### Citizen Mobile PWA (`/`)
- **Strict Two-Tab Mobile UI (`100dvh`)**: `Home` (Report Submission) and `Reports` (Map & Ticket Tracking), paired with a top `EN` / `PH FIL` language toggle.
- **Zero-Signup Citizen Flow**: Low-friction identification via required `mobile_number` (OTP deferred in prototype) and a locally persisted `device_id` to outline the citizen's own pins on the map.
- **MapLibre GL JS + `.pmtiles` + OpenFreeMap Fallback**:
  - Uses `maplibre-gl` with the `pmtiles://` protocol pointing to `/tiles/tuguegarao.pmtiles` for offline vector/raster tile hosting.
  - Automatically falls back to the keyless **OpenFreeMap Positron** vector style when `tuguegarao.pmtiles` is absent, and to a local 49-barangay GeoJSON map when offline.
- **Offline 49-Barangay Geofencing**:
  - Fixed center pin on the Home map (citizens pan/drag the map underneath).
  - Real-time point-in-polygon detection via `@turf/boolean-point-in-polygon` against [`src/data/tuguegarao-barangays.json`](./src/data/tuguegarao-barangays.json).
  - Searchable `shadcn/ui` Combobox override with `isBarangayManuallyOverridden`, `"Reset to pinned location"`, and out-of-bounds warning badge.
- **Offline-First Drafting & PWA**:
  - Valid `manifest.json`, Service Worker ([`public/sw.js`](./public/sw.js)), and IndexedDB draft persistence ([`src/services/offlineDraftStore.ts`](./src/services/offlineDraftStore.ts)).
  - Connectivity-bound submit button (`"Offline — Draft Saved Locally"` when offline) and custom `beforeinstallprompt` install button with iOS Safari fallback instructions.
- **15 m Deduplication & Verification Loop**:
  - Detects open tickets in the same category within **15 meters** and prompts `"Upvote / Confirm"` instead of creating duplicate pins.
  - Camera-only photo capture (`capture="environment"`), after-photo repair verification on `Pending Verification` tickets, dispute/reopen on force-closed `Resolved` tickets, and a 4-day post-resolution/rejection visibility window.

### City Action Center Admin Dashboard (`/admin`)
- **Persistent Left-Hand Sidebar Navbar**: Anchors **`+ Log Walk-In/SMS Report`** at the top above three dedicated workspace sections (`Live Operations`, `Queue & SLA Monitor`, `Analytics & Heatmaps`).
- **Live Operations (Sidebar Section 1)**: Full-area clustered MapLibre map (~70%+ of workspace) + top filter bar (`Status`, `Category`, `Barangay`, `Upvote Count`) + right slide-over `Sheet` drawer for Verification (`Approve & Verify` / `Reject` with mandatory reason), Single-Office Dispatch (`City Engineering`, `CENRO`, `POSU`, or 49 Barangay Councils) + Printable/SMS Dispatch Slip modal, Admin-Proxy updates (`Mark In Progress` → `Log Work Completed`), and Before/After Photo Moderation (`Approve After Photo & Close` / `Force Close Without Photo`).
- **Ticket Queue & SLA Monitor (Sidebar Section 2)**: Pinned accountability `Alert` for `Reopened / Disputed` tickets, Ticket ID / mobile / barangay search, color-coded `On Track` / `Nearing Deadline` / `Overdue` SLA badges, and one-click CSV export.
- **Analytics, Heatmaps & Archive (Sidebar Section 3)**: Toggleable **Resolved-Case Hotspot Heatmap** built strictly from resolved and archived tickets, paired with release-quality Recharts bar charts for Department/Barangay SLA Scorecards and Category Breakdown.

---

## Tech Stack

- **Framework:** Vite + React 19 + TypeScript + Tailwind CSS v4
- **UI & Charts:** `shadcn/ui` (`alert`, `alert-dialog`, `badge`, `button`, `card`, `chart`, `command`, `dialog`, `drawer`, `input`, `label`, `popover`, `progress`, `scroll-area`, `select`, `separator`, `sheet`, `skeleton`, `sonner`, `table`, `tabs`, `textarea`), `recharts`
- **Maps & Spatial:** `maplibre-gl`, `pmtiles`, `@turf/boolean-point-in-polygon`, `@turf/distance`, `@turf/helpers`
- **Icons:** `lucide-react`

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Installation & Local Development
```bash
npm install
npm run dev
```
- Citizen Mobile PWA: `http://localhost:5173/`
- City Action Center Admin Dashboard: `http://localhost:5173/admin`

### Typecheck & Production Build
```bash
npm run lint
npm run build
npm run preview
```

### Optional Offline `.pmtiles` Setup
To serve cropped offline map tiles for Tuguegarao City instead of the OpenFreeMap Positron fallback, place your archive at:
```text
public/tiles/tuguegarao.pmtiles
```
The app checks for `/tiles/tuguegarao.pmtiles` automatically on load and switches to `pmtiles://` when a valid archive header is detected.

---

## Project Structure

```text
├── public/
│   ├── icons/icon.svg                    # PWA app icon
│   ├── manifest.json                     # Web App Manifest
│   └── sw.js                             # Service Worker (app shell + tile caching)
├── src/
│   ├── admin/
│   │   ├── AdminApp.tsx                  # /admin sidebar shell & shared state
│   │   └── components/
│   │       ├── AdminHeatmapMap.tsx       # Resolved-case MapLibre heatmap layer
│   │       ├── AdminLiveMap.tsx          # Clustered GIS operations map
│   │       ├── AnalyticsTab.tsx          # Resolved hotspots & Recharts bar charts
│   │       ├── LiveOperationsTab.tsx     # Filter bar + Live Operations map view
│   │       ├── ProxyReportDialog.tsx     # + Log Walk-In/SMS Report proxy modal
│   │       ├── QueueSlaTab.tsx           # SLA table, Disputed alert & CSV export
│   │       └── TicketActionSheet.tsx     # Slide-over triage, dispatch & moderation
│   ├── components/
│   │   ├── map/
│   │   │   ├── TuguegaraoHomeMap.tsx     # Fixed center-pin submission map
│   │   │   └── TuguegaraoReportsMap.tsx  # 1/3-height status & confirmation map
│   │   ├── ui/                           # shadcn/ui primitives
│   │   ├── BarangayCombobox.tsx          # Searchable barangay override + reset
│   │   ├── CameraCaptureField.tsx        # Camera-only photo capture & compression
│   │   ├── HomeTab.tsx                   # Report submission, dedup & offline drafts
│   │   └── ReportsTab.tsx                # Ticket search, timeline, verify & dispute
│   ├── constants/civic.ts                # Categories, SLAs, status colors, constants
│   ├── data/tuguegarao-barangays.json    # 49 Tuguegarao City PSGC GeoJSON polygons
│   ├── hooks/                            # useDeviceId, useNetworkStatus, usePwaInstall
│   ├── i18n/translations.ts              # English (EN) & Filipino (FIL) copy
│   ├── services/
│   │   ├── barangayGeoService.ts         # Turf PIP lookup & meter distance checks
│   │   ├── mapStyleService.ts            # PMTiles + OpenFreeMap + offline fallback
│   │   ├── offlineDraftStore.ts          # IndexedDB offline draft persistence
│   │   ├── slaService.ts                 # Per-category SLA health evaluator
│   │   └── ticketService.ts              # Shared mocked API & localStorage store
│   └── types/civic.ts                    # TypeScript & PostGIS-aligned domain models
├── components.json                       # shadcn/ui configuration
├── package.json
└── vite.config.ts
```
