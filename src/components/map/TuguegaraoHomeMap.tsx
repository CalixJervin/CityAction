import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { LocateFixed, Maximize2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TUGUEGARAO_DEFAULT_ZOOM } from "@/constants/civic";
import { resolveTuguegaraoMapStyle } from "@/services/mapStyleService";
import { cn } from "@/lib/utils";

interface TuguegaraoHomeMapProps {
  lng: number;
  lat: number;
  onCenterChange: (lng: number, lat: number) => void;
  onRequestFullscreen?: () => void;
  useMyLocationLabel: string;
  dragHintLabel: string;
  className?: string;
  isFullscreen?: boolean;
}

export function TuguegaraoHomeMap({
  lng,
  lat,
  onCenterChange,
  onRequestFullscreen,
  useMyLocationLabel,
  dragHintLabel,
  className,
  isFullscreen = false,
}: TuguegaraoHomeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onCenterChangeRef = useRef(onCenterChange);
  const lastEmittedRef = useRef<{ lng: number; lat: number }>({ lng, lat });
  const [locating, setLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  onCenterChangeRef.current = onCenterChange;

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
        center: [lng, lat],
        zoom: isFullscreen ? 15.5 : TUGUEGARAO_DEFAULT_ZOOM,
        attributionControl: false,
      });

      mapRef.current = mapInstance;

      mapInstance.on("load", () => {
        if (cancelled) return;
        setMapReady(true);
        const center = mapInstance!.getCenter();
        lastEmittedRef.current = { lng: center.lng, lat: center.lat };
        onCenterChangeRef.current(center.lng, center.lat);
      });

      mapInstance.on("moveend", () => {
        if (!mapInstance) return;
        const center = mapInstance.getCenter();
        const prev = lastEmittedRef.current;
        if (
          Math.abs(center.lng - prev.lng) > 1e-6 ||
          Math.abs(center.lat - prev.lat) > 1e-6
        ) {
          lastEmittedRef.current = { lng: center.lng, lat: center.lat };
          onCenterChangeRef.current(center.lng, center.lat);
        }
      });
    }

    init();

    return () => {
      cancelled = true;
      mapRef.current = null;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
    // Initialize once per mount; external coordinate jumps are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen]);

  // Sync map center if coordinates were updated externally (e.g., returning from fullscreen drawer)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const prev = lastEmittedRef.current;
    if (Math.abs(lng - prev.lng) > 1e-5 || Math.abs(lat - prev.lat) > 1e-5) {
      lastEmittedRef.current = { lng, lat };
      map.jumpTo({ center: [lng, lat] });
    }
  }, [lng, lat, mapReady]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextLng = pos.coords.longitude;
        const nextLat = pos.coords.latitude;
        lastEmittedRef.current = { lng: nextLng, lat: nextLat };
        mapRef.current?.flyTo({
          center: [nextLng, nextLat],
          zoom: Math.max(mapRef.current.getZoom(), 16),
          duration: 650,
        });
        onCenterChangeRef.current(nextLng, nextLat);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100",
        isFullscreen ? "h-full rounded-none border-0" : "h-[210px]",
        className
      )}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Fixed non-movable center pin: citizens drag the map underneath */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="-mt-7 flex flex-col items-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-rose-600 text-white shadow-lg">
            <MapPin className="h-5 w-5 fill-white text-rose-600" />
          </div>
          <div className="h-2.5 w-2.5 -mt-1 rotate-45 bg-rose-600 shadow" />
          <div className="mt-0.5 h-1.5 w-4 rounded-full bg-slate-900/30 blur-[1px]" />
        </div>
      </div>

      {/* Top-left GPS geolocate button */}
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

      {/* Top-right fullscreen toggle (inline mode only) */}
      {!isFullscreen && onRequestFullscreen && (
        <Button
          type="button"
          size="icon"
          variant="secondary"
          aria-label="Open fullscreen map"
          onClick={onRequestFullscreen}
          className="absolute top-2.5 right-2.5 z-10 h-8 w-8 rounded-lg bg-white/95 text-slate-700 shadow-sm hover:bg-white"
        >
          <Maximize2 className="h-4 w-4" />
        </Button>
      )}

      {/* Bottom center instruction pill */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center">
        <Badge className="rounded-full border-0 bg-slate-900/80 px-3 py-1 text-[11px] font-medium text-white shadow">
          {dragHintLabel}
        </Badge>
      </div>
    </div>
  );
}
