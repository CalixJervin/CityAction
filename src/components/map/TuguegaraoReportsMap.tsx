import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import {
  OWN_REPORT_RING_IMAGE_ID,
  ensureConfirmationBadgeSprites,
  getConfirmBadgeImageId,
  registerMapStageSprites,
} from "@/components/map/mapStageSprites";
import { Button } from "@/components/ui/button";
import {
  MAP_STAGE_BY_ID,
  TUGUEGARAO_CENTER,
  TUGUEGARAO_DEFAULT_ZOOM,
  getTicketMapStage,
} from "@/constants/civic";
import type { Ticket } from "@/types/civic";

interface TuguegaraoReportsMapProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  deviceId: string;
  onSelectTicket: (ticket: Ticket) => void;
  useMyLocationLabel: string;
  yourPinLabel: string;
  verifyLabel: string;
  explorePrompt: string;
}

const SOURCE_ID = "citizen-reports-source";
const OWN_RING_LAYER_ID = "citizen-reports-own-ring";
const SELECTED_RING_LAYER_ID = "citizen-reports-selected-ring";
const CIRCLES_LAYER_ID = "citizen-reports-circles";
const STAGE_ICONS_LAYER_ID = "citizen-reports-stage-icons";
const BADGE_COUNTS_LAYER_ID = "citizen-reports-badge-counts";

export function TuguegaraoReportsMap({
  tickets,
  selectedTicketId,
  deviceId,
  onSelectTicket,
  useMyLocationLabel,
  yourPinLabel,
  verifyLabel,
  explorePrompt,
}: TuguegaraoReportsMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const ticketsRef = useRef(tickets);
  const onSelectTicketRef = useRef(onSelectTicket);
  const [mapReady, setMapReady] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [locating, setLocating] = useState(false);

  ticketsRef.current = tickets;
  onSelectTicketRef.current = onSelectTicket;

  const geojsonData = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: "FeatureCollection",
      features: tickets.map((ticket) => {
        const stage = getTicketMapStage(ticket.status);
        const stageMeta = MAP_STAGE_BY_ID[stage];
        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [ticket.lng, ticket.lat],
          },
          properties: {
            ticket_id: ticket.ticket_id,
            confirmation_count: ticket.confirmation_count,
            stage_id: stage,
            stage_hex: stageMeta.hex,
            stage_icon: stageMeta.iconImageId,
            badge_icon: getConfirmBadgeImageId(ticket.confirmation_count),
            is_own: ticket.reporter_device_id === deviceId,
            is_selected: ticket.ticket_id === selectedTicketId,
          },
        };
      }),
    };
  }, [tickets, deviceId, selectedTicketId]);

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      registerMapStageSprites(mapInstance);
      ensureConfirmationBadgeSprites(
        mapInstance,
        ticketsRef.current.map((tk) => tk.confirmation_count)
      );

      mapInstance.addSource(SOURCE_ID, {
        type: "geojson",
        data: geojsonData,
      });

      mapInstance.addLayer({
        id: OWN_RING_LAYER_ID,
        type: "symbol",
        source: SOURCE_ID,
        filter: ["==", ["get", "is_own"], true],
        layout: {
          "icon-image": OWN_REPORT_RING_IMAGE_ID,
          "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.78, 14, 0.94, 16, 1.06],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      mapInstance.addLayer({
        id: SELECTED_RING_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "is_selected"], true],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 13.5, 14, 16.5, 16, 18.5],
          "circle-color": "transparent",
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#0f2942",
        },
      });

      mapInstance.addLayer({
        id: CIRCLES_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 9, 14, 11, 16, 12.5],
          "circle-color": ["get", "stage_hex"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.97,
        },
      });

      mapInstance.addLayer({
        id: STAGE_ICONS_LAYER_ID,
        type: "symbol",
        source: SOURCE_ID,
        layout: {
          "icon-image": ["get", "stage_icon"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.62, 14, 0.76, 16, 0.86],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      mapInstance.addLayer({
        id: BADGE_COUNTS_LAYER_ID,
        type: "symbol",
        source: SOURCE_ID,
        layout: {
          "icon-image": ["get", "badge_icon"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.68, 14, 0.82, 16, 0.92],
          "icon-offset": [21, -19],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      const handlePinClick = (e: maplibregl.MapLayerMouseEvent) => {
        const clickedId = e.features?.[0]?.properties?.ticket_id as
          | string
          | undefined;
        if (!clickedId) return;
        const found = ticketsRef.current.find(
          (tk) => tk.ticket_id === clickedId
        );
        if (found) onSelectTicketRef.current(found);
      };

      for (const layerId of [
        CIRCLES_LAYER_ID,
        STAGE_ICONS_LAYER_ID,
        BADGE_COUNTS_LAYER_ID,
      ]) {
        mapInstance.on("click", layerId, handlePinClick);
        mapInstance.on("mouseenter", layerId, () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", layerId, () => {
          mapInstance.getCanvas().style.cursor = "";
        });
      }

      setMapReady(true);
    },
    // Source/layers initialize once on load; data updates are pushed via setData below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleZoom = useCallback((mapInstance: maplibregl.Map) => {
    const pct = Math.round((mapInstance.getZoom() / 13.6) * 100);
    setZoomPercent(pct);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    ensureConfirmationBadgeSprites(
      map,
      tickets.map((tk) => tk.confirmation_count)
    );
    const src = map.getSource(SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (src) {
      src.setData(geojsonData);
    }
  }, [geojsonData, tickets, mapReady]);

  // Center map on selected ticket
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedTicketId) return;
    const target = tickets.find((t) => t.ticket_id === selectedTicketId);
    if (target) {
      map.flyTo({
        center: [target.lng, target.lat],
        zoom: Math.max(map.getZoom(), TUGUEGARAO_DEFAULT_ZOOM),
        duration: 450,
      });
    }
  }, [selectedTicketId, tickets, mapReady]);

  const selectedTicket = tickets.find((t) => t.ticket_id === selectedTicketId);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        mapRef.current?.flyTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 15,
          duration: 500,
        });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative flex flex-col border-b border-slate-200 bg-white">
      <div className="relative h-[32dvh] min-h-[190px] max-h-[265px] w-full bg-slate-100">
        <TuguegaraoMap
          isAdmin={false}
          center={TUGUEGARAO_CENTER}
          zoom={13.6}
          onMapLoad={handleMapLoad}
          onZoom={handleZoom}
        />

        {/* Top-left Use my location */}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="absolute top-2.5 left-2.5 z-10 h-8 gap-1.5 rounded-full bg-white/95 px-3 text-xs font-medium text-emerald-800 shadow-sm hover:bg-white"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? "..." : useMyLocationLabel}
        </Button>

        {/* Top-right Zoom pill (- 100% +) */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center rounded-full border border-slate-200 bg-white/95 p-0.5 shadow-sm">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            className="h-7 w-7 rounded-full text-slate-700"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="px-1.5 text-[11px] font-semibold tabular-nums text-slate-600">
            {zoomPercent}%
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            className="h-7 w-7 rounded-full text-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Map footer bar */}
      <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2 text-xs">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">
            {selectedTicket ? selectedTicket.barangay_name : "Tuguegarao City"}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {selectedTicket ? "Cagayan, Philippines" : explorePrompt}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-dashed border-slate-900 bg-white" />
            {yourPinLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7E22CE]" />
            {verifyLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
