# Tuguegarao City — Participatory Civic Issue Tracking Platform (Citizen Mobile PWA)

A mobile-first Progressive Web App (PWA) prototype for **Tuguegarao City** enabling citizens to report local infrastructure issues, auto-detect their barangay offline, prevent duplicate pins, track repair progress, and verify completed fixes.

> **Prototype Scope:** This repository implements **only the Citizen-Facing Mobile Frontend**. Backend API responses and spatial queries are mocked client-side (aligned with PostgreSQL + PostGIS `geom` and `ticket_location` contracts) in [`src/services/ticketService.ts`](./src/services/ticketService.ts). The City Action Center Admin Web Dashboard and backend infrastructure are out of scope.

---

## Key Features

- **Strict Two-Tab Mobile UI (`100dvh`)**: `Home` (Report Submission) and `Reports` (Map & Ticket Tracking), paired with a top `EN` / `PH FIL` language toggle.
- **Zero-Signup Citizen Flow**: Low-friction identification via required `mobile_number` (OTP deferred in prototype) and a locally persisted `device_id` to outline the citizen's own pins on the map.
- **MapLibre GL JS + `.pmtiles` + OpenFreeMap Fallback**:
  - Uses `maplibre-gl` with the `pmtiles://` protocol pointing to `/tiles/tuguegarao.pmtiles` for offline vector/raster tile hosting.
  - Automatically falls back to the keyless **OpenFreeMap Positron** vector style when `tuguegarao.pmtiles` is absent, and to a pure local 49-barangay GeoJSON map when offline.
- **Offline 49-Barangay Geofencing**:
  - Fixed center pin on the Home map (citizens pan/drag the map underneath).
  - Real-time point-in-polygon detection via `@turf/boolean-point-in-polygon` against [`src/data/tuguegarao-barangays.json`](./src/data/tuguegarao-barangays.json).
  - Searchable `shadcn/ui` Combobox override with `isBarangayManuallyOverridden` state, `"Reset to pinned location"` button, and out-of-bounds warning badge.
- **Offline-First Drafting & PWA**:
  - Valid `manifest.json`, Service Worker ([`public/sw.js`](./public/sw.js)), and IndexedDB draft persistence ([`src/services/offlineDraftStore.ts`](./src/services/offlineDraftStore.ts)).
  - Connectivity-bound submit button (`"Offline — Draft Saved Locally"` when offline) and custom `beforeinstallprompt` install button with iOS Safari fallback instructions.
- **15 m Deduplication & Verification Loop**:
  - Detects open tickets in the same category within **15 meters** and prompts `"Upvote / Confirm"` instead of creating duplicate pins.
  - Supports camera-only photo capture (`capture="environment"`), after-photo repair verification on `Pending Verification` tickets, dispute/reopen on force-closed `Resolved` tickets, and a 4-day post-resolution/rejection map visibility window.

---

## Tech Stack

- **Framework:** Vite + React 19 + TypeScript + Tailwind CSS v4
- **UI Components:** `shadcn/ui` (`button`, `card`, `badge`, `input`, `textarea`, `select`, `label`, `popover`, `command`, `drawer`, `dialog`, `alert-dialog`, `alert`, `scroll-area`, `separator`, `sonner`, `skeleton`)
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
│   ├── icons/icon.svg                 # PWA app icon
│   ├── manifest.json                  # Web App Manifest
│   └── sw.js                          # Service Worker (app shell + tile caching)
├── src/
│   ├── components/
│   │   ├── map/
│   │   │   ├── TuguegaraoHomeMap.tsx  # Fixed center-pin submission map
│   │   │   └── TuguegaraoReportsMap.tsx # 1/3-height status & confirmation map
│   │   ├── ui/                        # shadcn/ui primitives
│   │   ├── BarangayCombobox.tsx       # Searchable barangay override + reset
│   │   ├── CameraCaptureField.tsx     # Camera-only photo capture & compression
│   │   ├── HomeTab.tsx                # Report submission, dedup & offline drafts
│   │   └── ReportsTab.tsx             # Ticket search, timeline, verify & dispute
│   ├── constants/civic.ts             # Categories, SLAs, status colors, constants
│   ├── data/tuguegarao-barangays.json # 49 Tuguegarao City PSGC GeoJSON polygons
│   ├── hooks/                         # useDeviceId, useNetworkStatus, usePwaInstall
│   ├── i18n/translations.ts           # English (EN) & Filipino (FIL) copy
│   ├── services/
│   │   ├── barangayGeoService.ts      # Turf PIP lookup & meter distance checks
│   │   ├── mapStyleService.ts         # PMTiles + OpenFreeMap + offline fallback
│   │   ├── offlineDraftStore.ts       # IndexedDB offline draft persistence
│   │   └── ticketService.ts           # Mocked ticket API & localStorage store
│   └── types/civic.ts                 # TypeScript & PostGIS-aligned domain models
├── components.json                    # shadcn/ui configuration
├── package.json
└── vite.config.ts
```
