import { useCallback, useEffect, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import { LocateFixed, Maximize2 } from "lucide-react";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TUGUEGARAO_DEFAULT_ZOOM } from "@/constants/civic";
import { cn } from "@/lib/utils";

interface TuguegaraoHomeMapProps {
  lng: number;
  lat: number;
  onCenterChange: (lng: number, lat: number) => void;
  onUserMovePin?: () => void;
  onRequestFullscreen?: () => void;
  useMyLocationLabel: string;
  dragHintLabel: string;
  className?: string;
  isFullscreen?: boolean;
  isAdmin?: boolean;
}

export function TuguegaraoHomeMap({
  lng,
  lat,
  onCenterChange,
  onUserMovePin,
  onRequestFullscreen,
  useMyLocationLabel,
  dragHintLabel,
  className,
  isFullscreen = false,
  isAdmin = false,
}: TuguegaraoHomeMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onCenterChangeRef = useRef(onCenterChange);
  const onUserMovePinRef = useRef(onUserMovePin);
  const lastEmittedRef = useRef<{ lng: number; lat: number }>({ lng, lat });
  const suppressNextMoveEndRef = useRef(false);
  const [locating, setLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  onCenterChangeRef.current = onCenterChange;
  onUserMovePinRef.current = onUserMovePin;

  const handleMapLoad = useCallback((mapInstance: maplibregl.Map) => {
    mapRef.current = mapInstance;
    setMapReady(true);
    const center = mapInstance.getCenter();
    lastEmittedRef.current = { lng: center.lng, lat: center.lat };
    onCenterChangeRef.current(center.lng, center.lat);
  }, []);

  const handleMoveEnd = useCallback((mapInstance: maplibregl.Map) => {
    if (suppressNextMoveEndRef.current) {
      suppressNextMoveEndRef.current = false;
      const center = mapInstance.getCenter();
      lastEmittedRef.current = { lng: center.lng, lat: center.lat };
      return;
    }

    const center = mapInstance.getCenter();
    const prev = lastEmittedRef.current;
    if (
      Math.abs(center.lng - prev.lng) > 1e-6 ||
      Math.abs(center.lat - prev.lat) > 1e-6
    ) {
      lastEmittedRef.current = { lng: center.lng, lat: center.lat };
      onUserMovePinRef.current?.();
      onCenterChangeRef.current(center.lng, center.lat);
    }
  }, []);

  // Sync map center smoothly if coordinates were updated externally (e.g., barangay auto-center)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const prev = lastEmittedRef.current;
    if (Math.abs(lng - prev.lng) > 1e-5 || Math.abs(lat - prev.lat) > 1e-5) {
      lastEmittedRef.current = { lng, lat };
      suppressNextMoveEndRef.current = true;
      map.flyTo({ center: [lng, lat], duration: 450 });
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
        suppressNextMoveEndRef.current = true;
        onUserMovePinRef.current?.();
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
      <TuguegaraoMap
        isAdmin={isAdmin}
        center={[lng, lat]}
        zoom={isFullscreen ? 15.5 : TUGUEGARAO_DEFAULT_ZOOM}
        onMapLoad={handleMapLoad}
        onMoveEnd={handleMoveEnd}
      />

      {/* Fixed non-movable classic teardrop center pin: citizens drag the map underneath */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="relative flex flex-col items-center -translate-y-[21px]">
          <svg
            width="36"
            height="44"
            viewBox="0 0 36 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-md"
          >
            <path
              d="M18 1.5C8.8873 1.5 1.5 8.8873 1.5 18C1.5 29.8 18 42.5 18 42.5C18 42.5 34.5 29.8 34.5 18C34.5 8.8873 27.1127 1.5 18 1.5Z"
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle cx="18" cy="17.5" r="7" fill="#ffffff" />
          </svg>
          <span className="-mt-1 h-2 w-6 rounded-full bg-slate-900/25 blur-[1px]" />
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
