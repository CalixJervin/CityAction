import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { resolveTuguegaraoMapStyle } from "@/services/mapStyleService";
import { cn } from "@/lib/utils";

export interface TuguegaraoMapProps {
  center: [number, number];
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  /** Citizen maps stay clean and minimal; Admin maps render 49-barangay dashed borders and WebGL labels */
  isAdmin?: boolean;
  /** Switches Admin basemap between clean Positron (default) and detailed Liberty POIs */
  detailedMap?: boolean;
  className?: string;
  onMapLoad?: (map: maplibregl.Map) => void;
  onMoveEnd?: (map: maplibregl.Map) => void;
  onZoomEnd?: (map: maplibregl.Map) => void;
  onZoom?: (map: maplibregl.Map) => void;
}

export function TuguegaraoMap({
  center,
  zoom,
  minZoom = 11.5,
  maxZoom = 17.5,
  isAdmin = false,
  detailedMap = false,
  className,
  onMapLoad,
  onMoveEnd,
  onZoomEnd,
  onZoom,
}: TuguegaraoMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const appliedDetailedRef = useRef(detailedMap);
  const onMapLoadRef = useRef(onMapLoad);
  const onMoveEndRef = useRef(onMoveEnd);
  const onZoomEndRef = useRef(onZoomEnd);
  const onZoomRef = useRef(onZoom);

  onMapLoadRef.current = onMapLoad;
  onMoveEndRef.current = onMoveEnd;
  onZoomEndRef.current = onZoomEnd;
  onZoomRef.current = onZoom;

  useEffect(() => {
    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;

    async function init() {
      if (!containerRef.current) return;
      appliedDetailedRef.current = detailedMap;
      const { style } = await resolveTuguegaraoMapStyle(isAdmin, detailedMap);
      if (cancelled || !containerRef.current) return;

      mapInstance = new maplibregl.Map({
        container: containerRef.current,
        style,
        center,
        zoom,
        minZoom,
        maxZoom,
        attributionControl: false,
      });
      mapRef.current = mapInstance;

      mapInstance.on("load", () => {
        if (cancelled || !mapInstance) return;
        onMapLoadRef.current?.(mapInstance);
      });

      mapInstance.on("moveend", () => {
        if (mapInstance) onMoveEndRef.current?.(mapInstance);
      });

      mapInstance.on("zoomend", () => {
        if (mapInstance) onZoomEndRef.current?.(mapInstance);
      });

      mapInstance.on("zoom", () => {
        if (mapInstance) onZoomRef.current?.(mapInstance);
      });
    }

    init();

    return () => {
      cancelled = true;
      if (mapInstance) mapInstance.remove();
      mapRef.current = null;
    };
    // Mounted once per map view; coordinate/zoom changes use MapLibre imperative methods
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  // Swap basemap style cleanly when detailedMap toggles without recreating the map instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedDetailedRef.current === detailedMap) return;
    appliedDetailedRef.current = detailedMap;

    let cancelled = false;
    resolveTuguegaraoMapStyle(isAdmin, detailedMap).then(({ style }) => {
      if (cancelled || !mapRef.current) return;
      mapRef.current.once("style.load", () => {
        if (cancelled || !mapRef.current) return;
        onMapLoadRef.current?.(mapRef.current);
      });
      mapRef.current.setStyle(style);
    });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, detailedMap]);

  return <div ref={containerRef} className={cn("h-full w-full", className)} />;
}
