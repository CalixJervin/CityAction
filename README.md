# Tuguegarao City Participatory Civic Issue Tracking Platform

A responsive civic reporting prototype for Tuguegarao City that connects residents with the City Action Center and field offices. The application provides two interfaces:

- **Citizen PWA** at `/` for reporting, confirming, tracking, and verifying civic issues
- **City Action Center** at `/admin` for dispatching, monitoring, moderating, and analyzing reports

This project supports a shared Supabase backend and a browser-only demo. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to load and save shared reports. Without either variable, or with `?demo=1`, reports remain in browser `localStorage`. Offline drafts stay in IndexedDB. Authentication is not implemented.

The project follows the **Civic Issue Tracking System - System Overview (SSOT), v1.1** and the companion **Prototype Development Guide**. The SSOT is authoritative for system rules; this README documents the current implementation and should be updated when prototype behavior changes.

## Highlights

### Citizen PWA

- Mobile-first, two-tab interface for **Home** and **Reports**
- English and Filipino interface copy
- Camera-only before-photo capture with image compression
- Fixed-center reporting map with point-in-polygon barangay detection
- Searchable selection for Tuguegarao City's 49 barangays
- Manual barangay override and out-of-bounds detection
- 15-meter duplicate detection for open reports in the same category
- Confirmation/upvote support for existing reports
- IndexedDB draft persistence with a `localStorage` fallback
- Offline connectivity alerts and an installable PWA experience
- iOS Safari install instructions
- Ticket timelines, after-photo upload, dispute/reopen, and resolution visibility

### City Action Center

- Persistent desktop sidebar and mobile navigation sheet
- Live operations map with six legend-matched status-stage filters, plus category, barangay, SLA, and confirmation-count filters
- Triage and rejection with required reasons
- Walk-in, phone, and SMS proxy report logging
- Dispatch to City Engineering, CENRO, POSU, or a barangay council
- Printable/SMS-ready dispatch details
- Admin-proxy crew status updates
- Before/after photo moderation
- Queue search, SLA health filters, disputed-report alerts, and CSV export
- Recharts-based office scorecards and category breakdowns
- Resolved-case-only hotspot heatmap

## Ticket Lifecycle

The mock workflow supports the following statuses:

1. `Submitted / Pending`
2. `Verified`
3. `Dispatched to [Office]`
4. `In Progress`
5. `Work Completed`
6. `Pending Verification`
7. `Resolved`

Reports may also become `Rejected`, `Reopened / Disputed`, or `Archived`.

Citizen and admin updates are synchronized between browser tabs through the shared `localStorage` ticket store. Resolved and rejected reports remain visible for the configurable 3–5 day prototype window, with four days used as the default, before archival behavior removes them from normal visible lists.

## Report Categories and SLAs

| Category | Target SLA | Typical office |
|---|---:|---|
| Drainage / Flooding | 24 hours | City Engineering / CENRO |
| Roads / Potholes | 5 days | City Engineering |
| Water / Sewerage | 24 hours for hazardous cases | City Engineering / POSU |
| Streetlights | To be finalized | City Engineering |
| Garbage / Solid Waste | To be finalized | CENRO |
| Illegal Dumping | To be finalized | CENRO |
| Public Infrastructure / Public Facilities | To be finalized | City Engineering / POSU |
| Environment | To be finalized | CENRO |

SLA targets not yet marked "To be finalized" in the SSOT remain open decision items. SLA health is classified as **Not Started**, **On Track**, **Nearing Deadline**, or **Overdue**. For active reports, the timer starts when the ticket is first dispatched.

## Map Status Stages

Every live map uses six visual stages. The admin live-feed status filter uses these same groups, so choosing a stage shows tickets with any status mapped to that stage:

| Admin map stage | Ticket statuses | Citizen map label |
|---|---|---|
| Pending review | Submitted / Pending | Under review |
| Active | Verified, Dispatched to [Office], In Progress | In progress |
| Awaiting citizen | Work Completed, Pending Verification | Needs photo |
| Resolved | Resolved, Archived* | Fixed |
| Rejected | Rejected | Rejected |
| Disputed | Reopened / Disputed | Reopened |

*Archived tickets map to the Resolved stage, but are excluded from live maps and appear only in analytics. Pins use stage fill color plus a stage icon and expose the exact ticket status as text in the detail panel or drawer.

## Maps and Offline Support

The application uses MapLibre GL JS and provides a three-stage map-style fallback:

1. Local `.pmtiles` archive at `public/tiles/tuguegarao.pmtiles`
2. Keyless OpenFreeMap styles
3. Local 49-barangay GeoJSON boundaries

The barangay boundaries come from `src/data/tuguegarao-barangays.json`. Turf performs point-in-polygon barangay lookup and 15-meter duplicate detection.

Citizen and admin live-report maps use the six supplied 128px status pin PNGs in `public/map-pins/`. Larger source variants are not needed by the maps.

The service worker caches the app shell, manifest, icon, status pin PNGs, tile assets, and OpenFreeMap resources. Optional offline map archives can be added as:

```text
public/tiles/tuguegarao.pmtiles
```

## Tech Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS 4
- Radix UI / shadcn-style components
- MapLibre GL JS
- PMTiles
- Turf.js
- Recharts
- Lucide React
- IndexedDB / localStorage

## Getting Started

### Requirements

- Node.js 20 or newer
- npm

### Install and run

```bash
npm install
npm run dev
```

Open:

- Citizen PWA: `http://localhost:5173/`
- City Action Center: `http://localhost:5173/admin`

To expose Vite to another device on the local network, uncomment `server.host: true` in `vite.config.ts`.

### Validation and build

```bash
npm run lint
npm run build
npm run preview
```

`npm run lint` performs the TypeScript no-emit check. `npm run build` runs the TypeScript project build and creates the production bundle in `dist/`.

### Vercel deployment

The project includes `vercel.json` with an SPA rewrite from non-file routes to `index.html`. This ensures direct visits and page refreshes at `/admin` load the React application instead of returning a Vercel 404.

## Project Structure

```text
├── public/
│   ├── map-pins/
│   │   └── status-specific 128px PNG markers
│   ├── icons/icon.svg
│   ├── manifest.json
│   └── sw.js
├── src/
│   ├── admin/
│   │   ├── AdminApp.tsx
│   │   └── components/
│   │       ├── AdminHeatmapMap.tsx
│   │       ├── AdminLiveMap.tsx
│   │       ├── AnalyticsTab.tsx
│   │       ├── LiveOperationsTab.tsx
│   │       ├── ProxyReportDialog.tsx
│   │       ├── QueueSlaTab.tsx
│   │       └── TicketActionSheet.tsx
│   ├── components/
│   │   ├── map/
│   │   │   ├── TuguegaraoHomeMap.tsx
│   │   │   ├── TuguegaraoMap.tsx
│   │   │   └── TuguegaraoReportsMap.tsx
│   │   ├── ui/
│   │   ├── BarangayCombobox.tsx
│   │   ├── CameraCaptureField.tsx
│   │   ├── HomeTab.tsx
│   │   └── ReportsTab.tsx
│   ├── constants/civic.ts
│   ├── data/tuguegarao-barangays.json
│   ├── hooks/
│   │   ├── useDeviceId.ts
│   │   ├── useNetworkStatus.ts
│   │   └── usePwaInstall.ts
│   ├── i18n/translations.ts
│   ├── services/
│   │   ├── barangayGeoService.ts
│   │   ├── mapStyleService.ts
│   │   ├── offlineDraftStore.ts
│   │   ├── slaService.ts
│   │   └── ticketService.ts
│   ├── types/civic.ts
│   ├── App.tsx
│   └── main.tsx
├── components.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Prototype Data and Storage

The application seeds deterministic demo tickets when no data exists in browser storage. It persists:

- tickets and status history in `localStorage`
- the citizen's device ID in `localStorage`
- the language preference in `localStorage`
- report drafts in IndexedDB

Clear the browser data or remove the application-specific keys in Developer Tools to reset the prototype. Data is browser-origin-specific and is not shared with a production database.

## Future Integration

Before production use, replace the mock ticket service with APIs backed by PostgreSQL/PostGIS and add:

- authenticated citizen and dispatcher accounts
- server-side OTP or mobile verification
- secure photo and media storage
- PostGIS spatial queries and GIST indexes
- centralized SLA and notification services
- real SMS/radio/dispatch integrations
- audit logs and role-based access control

## Supabase-backed deployment

Set these Vercel project environment variables for Production and Preview, then redeploy:

```text
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-key>
```

Use the Vite preset, root directory `.`, install command `npm ci`, build command `npm run build`, and output `dist`. Both variables are public browser configuration; never use a service-role key. Partial configuration shows a connection error rather than silently falling back to demo data.

The integration uses the existing `tickets`, `ticket_history`, `next_ticket_id()` and `increment_ticket_confirmation()` database objects. Apply `supabase/migrations/202612100001_atomic_ticket_changes.sql` once on top of that schema. The migration was applied to the connected CityAction project during setup. It adds an invoker-rights RPC that saves ticket changes and history atomically, generates IDs in the database, and rejects stale field updates. It does not change existing RLS policies.

Live reports refresh every 15 seconds while the page is visible, and when returning to the page or coming online. Failed writes show an error and preserve the form. Database mode never seeds or falls back to demo tickets. Photos remain inline data URLs in the existing text columns; no storage bucket is required.

- Shared reports: `/` and `/admin`
- Local demo: `/?demo=1` and `/admin?demo=1`

**Prototype access:** the current database policies allow anonymous reads, inserts, and ticket updates. The admin page has no authentication. Reporter names and phone numbers must not be treated as private under this configuration. Add authenticated staff roles and restrictive RLS before accepting real personal information.

Deployment currently uses source uploads because Vercel has no GitHub installation for this repository. Connect the repository in Vercel to enable automatic deployments after pushes.

Validation: `npm run build`, `node --test tests/ticket-backend.test.cjs`, and database transaction tests (rolled back).
