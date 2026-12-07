import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  STATUS_COLORS,
  TUGUEGARAO_CENTER,
  TUGUEGARAO_DEFAULT_ZOOM,
} from "@/constants/civic";
import { resolveTuguegaraoMapStyle } from "@/services/mapStyleService";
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectTicketRef = useRef(onSelectTicket);
  const [mapReady, setMapReady] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [locating, setLocating] = useState(false);

  onSelectTicketRef.current = onSelectTicket;

  useEffect(() => {
    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;

    async function init() {
      if (!containerRef.current) return;
      const { style } = await resolveTuguegaraoMapStyle();
      if (cancelled || !containerRef.current) return;

      mapInstance = new maplibregl.Map({
        container: containerRef.current,
        style,
        center: TUGUEGARAO_CENTER,
        zoom: 13.6,
        attributionControl: false,
      });

      mapRef.current = mapInstance;

      mapInstance.on("load", () => {
        if (cancelled) return;
        setMapReady(true);
      });

      mapInstance.on("zoom", () => {
        if (!mapInstance) return;
        const pct = Math.round((mapInstance.getZoom() / 13.6) * 100);
        setZoomPercent(pct);
      });
    }

    init();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current = null;
      if (mapInstance) mapInstance.remove();
    };
  }, []);

  // Render / update status-colored markers with confirmation_count & device_id outline
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    for (const ticket of tickets) {
      const isOwn = ticket.reporter_device_id === deviceId;
      const isSelected = ticket.ticket_id === selectedTicketId;
      const statusHex = STATUS_COLORS[ticket.status]?.hex ?? "#0ea5e9";

      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute(
        "aria-label",
        `${ticket.ticket_id} - ${ticket.status} (${ticket.confirmation_count})`
      );

      const sizePx = ticket.confirmation_count >= 10 ? 34 : 30;
      el.style.width = `${sizePx}px`;
      el.style.height = `${sizePx}px`;
      el.style.borderRadius = "9999px";
      el.style.backgroundColor = statusHex;
      el.style.color = "#ffffff";
      el.style.fontWeight = "700";
      el.style.fontSize = "12px";
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.style.justifyContent = "center";
      el.style.cursor = "pointer";
      el.style.transition = "transform 150ms ease, box-shadow 150ms ease";

      // Own-report highlighting: outlined pin style (rule: distinguished via device_id)
      if (isOwn) {
        el.style.border = "2.5px solid #ffffff";
        el.style.boxShadow = isSelected
          ? "0 0 0 3px #0f172a, 0 4px 10px rgba(0,0,0,0.28)"
          : "0 0 0 2px #0f172a, 0 2px 6px rgba(0,0,0,0.22)";
      } else {
        el.style.border = "2px solid #ffffff";
        el.style.boxShadow = isSelected
          ? "0 0 0 3px #047857, 0 4px 10px rgba(0,0,0,0.25)"
          : "0 2px 6px rgba(0,0,0,0.22)";
      }

      if (isSelected) {
        el.style.transform = "scale(1.16)";
        el.style.zIndex = "20";
      }

      el.textContent = String(ticket.confirmation_count);

      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectTicketRef.current(ticket);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([ticket.lng, ticket.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [tickets, selectedTicketId, deviceId, mapReady]);

  // Center map on selected ticket
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedTicketId) return;
    const target = tickets.find((t) => t.ticket_id === selectedTicketId);
    if (target) {
      map.flyTo({
        center: [target.lng, target.lat],
        zoom: Math.max(map.getZoom(), TUGUEGARAO_DEFAULT_ZOOM),
        duration: 500,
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
          duration: 600,
        });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative flex flex-col border-b border-slate-200 bg-white">
      <div className="relative h-[32dvh] min-h-[190px] max-h-[265px] w-full bg-slate-100">
        <div ref={containerRef} className="h-full w-full" />

        {/* Top-left Use my location */}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="absolute top-2.5 left-2.5 z-10 h-8 gap-1.5 rounded-full bg-white/95 px-3 text-xs font-medium text-emerald-700 shadow-sm hover:bg-white"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? "..." : useMyLocationLabel}
        </Button>

        {/* Top-right Zoom pill (- 100% +) */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center rounded-full bg-white/95 p-0.5 shadow-sm border border-slate-200">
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

      {/* Map footer bar matching wireframe */}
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
            <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
            {verifyLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
