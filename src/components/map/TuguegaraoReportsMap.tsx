import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import { Button } from "@/components/ui/button";
import {
  STATUS_COLORS,
  TUGUEGARAO_CENTER,
  TUGUEGARAO_DEFAULT_ZOOM,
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
const SELECTED_RING_LAYER_ID = "citizen-reports-selected-ring";
const CIRCLES_LAYER_ID = "citizen-reports-circles";
const COUNTS_LAYER_ID = "citizen-reports-counts";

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
      features: tickets.map((ticket) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [ticket.lng, ticket.lat],
        },
        properties: {
          ticket_id: ticket.ticket_id,
          confirmation_count: ticket.confirmation_count,
          status_hex: STATUS_COLORS[ticket.status]?.hex ?? "#0369a1",
          is_own: ticket.reporter_device_id === deviceId,
          is_selected: ticket.ticket_id === selectedTicketId,
        },
      })),
    };
  }, [tickets, deviceId, selectedTicketId]);

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      mapInstance.addSource(SOURCE_ID, {
        type: "geojson",
        data: geojsonData,
      });

      mapInstance.addLayer({
        id: SELECTED_RING_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["==", ["get", "is_selected"], true],
        paint: {
          "circle-radius": 16,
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
          "circle-radius": ["case", ["get", "is_selected"], 12.5, 11],
          "circle-color": ["get", "status_hex"],
          "circle-stroke-width": ["case", ["get", "is_own"], 2.5, 1.75],
          "circle-stroke-color": [
            "case",
            ["get", "is_own"],
            "#0f172a",
            "#ffffff",
          ],
          "circle-opacity": 0.96,
        },
      });

      if (mapInstance.getStyle().glyphs) {
        mapInstance.addLayer({
          id: COUNTS_LAYER_ID,
          type: "symbol",
          source: SOURCE_ID,
          layout: {
            "text-field": ["to-string", ["get", "confirmation_count"]],
            "text-font": ["Noto Sans Bold"],
            "text-size": 10.5,
            "text-allow-overlap": true,
            "text-ignore-placement": true,
          },
          paint: {
            "text-color": "#ffffff",
          },
        });
      }

      mapInstance.on("click", CIRCLES_LAYER_ID, (e) => {
        const clickedId = e.features?.[0]?.properties?.ticket_id as
          | string
          | undefined;
        if (!clickedId) return;
        const found = ticketsRef.current.find(
          (tk) => tk.ticket_id === clickedId
        );
        if (found) onSelectTicketRef.current(found);
      });

      mapInstance.on("mouseenter", CIRCLES_LAYER_ID, () => {
        mapInstance.getCanvas().style.cursor = "pointer";
      });
      mapInstance.on("mouseleave", CIRCLES_LAYER_ID, () => {
        mapInstance.getCanvas().style.cursor = "";
      });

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
    const src = map.getSource(SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (src) {
      src.setData(geojsonData);
    }
  }, [geojsonData, mapReady]);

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
            <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-white" />
            {yourPinLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />
            {verifyLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
