import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point, Polygon } from "geojson";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import {
  ensureRecurrenceCountSprites,
  getRecurrenceCountImageId,
} from "@/components/map/mapStageSprites";
import { Badge } from "@/components/ui/badge";
import { TUGUEGARAO_CENTER } from "@/constants/civic";
import { getBarangayFeatureCollection } from "@/services/barangayGeoService";
import type { BarangayProperties, IssueCategory, Ticket } from "@/types/civic";

export type AnalyticsMapViewMode = "choropleth" | "heatmap" | "recurrence";

export interface RecurringSpotCluster {
  id: string;
  category: IssueCategory;
  barangayName: string;
  barangayCode: number;
  landmarkLabel: string;
  lat: number;
  lng: number;
  count: number;
  avgResolutionHours: number | null;
}

interface AdminHeatmapMapProps {
  /** Strictly resolved and archived tickets only */
  resolvedTickets: Ticket[];
  viewMode: AnalyticsMapViewMode;
  selectedBarangayCode: number | null;
  onSelectBarangay: (psgcCode: number) => void;
  recurringSpots: RecurringSpotCluster[];
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
}

const CHOROPLETH_SOURCE_ID = "admin-analytics-choropleth-source";
const CHOROPLETH_FILL_LAYER_ID = "admin-analytics-choropleth-fill";
const CHOROPLETH_SELECTED_LAYER_ID = "admin-analytics-choropleth-selected";

const HEATMAP_SOURCE_ID = "admin-resolved-hotspot-tickets";
const HEATMAP_LAYER_ID = "admin-resolved-hotspot-heatmap";
const POINT_LAYER_ID = "admin-resolved-hotspot-points";

const RECURRENCE_SOURCE_ID = "admin-analytics-recurrence-source";
const RECURRENCE_SELECTED_LAYER_ID = "admin-analytics-recurrence-selected";
const RECURRENCE_CIRCLE_LAYER_ID = "admin-analytics-recurrence-circles";
const RECURRENCE_COUNT_LAYER_ID = "admin-analytics-recurrence-counts";

export function AdminHeatmapMap({
  resolvedTickets,
  viewMode,
  selectedBarangayCode,
  onSelectBarangay,
  recurringSpots,
  selectedSpotId,
  onSelectSpot,
}: AdminHeatmapMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onSelectBarangayRef = useRef(onSelectBarangay);
  const onSelectSpotRef = useRef(onSelectSpot);
  const [mapReady, setMapReady] = useState(false);

  onSelectBarangayRef.current = onSelectBarangay;
  onSelectSpotRef.current = onSelectSpot;

  const choroplethGeojson = useMemo<
    FeatureCollection<Polygon, BarangayProperties & { resolved_count: number; is_selected: boolean }>
  >(() => {
    const countsByCode = new Map<number, number>();
    for (const tk of resolvedTickets) {
      countsByCode.set(
        tk.barangay_id,
        (countsByCode.get(tk.barangay_id) ?? 0) + 1
      );
    }

    const base = getBarangayFeatureCollection();
    return {
      type: "FeatureCollection",
      features: base.features.map((feat) => ({
        ...feat,
        properties: {
          ...feat.properties,
          resolved_count: countsByCode.get(feat.properties.adm4_psgc) ?? 0,
          is_selected: feat.properties.adm4_psgc === selectedBarangayCode,
        },
      })),
    };
  }, [resolvedTickets, selectedBarangayCode]);

  const heatmapGeojson = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: "FeatureCollection",
      features: resolvedTickets.map((tk) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [tk.lng, tk.lat],
        },
        properties: {
          ticket_id: tk.ticket_id,
          category: tk.category,
          barangay: tk.barangay_name,
          weight: Math.min(1, Math.max(0.3, tk.confirmation_count / 12)),
        },
      })),
    };
  }, [resolvedTickets]);

  const recurrenceGeojson = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: "FeatureCollection",
      features: recurringSpots.map((spot) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [spot.lng, spot.lat],
        },
        properties: {
          spot_id: spot.id,
          count: spot.count,
          count_icon: getRecurrenceCountImageId(spot.count),
          is_selected: spot.id === selectedSpotId,
        },
      })),
    };
  }, [recurringSpots, selectedSpotId]);

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      ensureRecurrenceCountSprites(
        mapInstance,
        recurringSpots.map((s) => s.count)
      );

      // 1. Choropleth polygons underneath barangay dashed borders & labels
      mapInstance.addSource(CHOROPLETH_SOURCE_ID, {
        type: "geojson",
        data: choroplethGeojson,
      });

      const beforeOutline = mapInstance.getLayer("barangay-outline")
        ? "barangay-outline"
        : undefined;

      mapInstance.addLayer(
        {
          id: CHOROPLETH_FILL_LAYER_ID,
          type: "fill",
          source: CHOROPLETH_SOURCE_ID,
          paint: {
            "fill-color": [
              "interpolate",
              ["linear"],
              ["get", "resolved_count"],
              0,
              "#f8fafc",
              1,
              "#fef3c7",
              2,
              "#fed7aa",
              4,
              "#ea580c",
              6,
              "#9a3412",
            ],
            "fill-opacity": 0.82,
          },
        },
        beforeOutline
      );

      mapInstance.addLayer({
        id: CHOROPLETH_SELECTED_LAYER_ID,
        type: "line",
        source: CHOROPLETH_SOURCE_ID,
        filter: ["==", ["get", "is_selected"], true],
        paint: {
          "line-color": "#0f2942",
          "line-width": 2.75,
        },
      });

      // 2. Spatial Hotspot Heatmap
      mapInstance.addSource(HEATMAP_SOURCE_ID, {
        type: "geojson",
        data: heatmapGeojson,
      });

      mapInstance.addLayer({
        id: HEATMAP_LAYER_ID,
        type: "heatmap",
        source: HEATMAP_SOURCE_ID,
        paint: {
          "heatmap-weight": ["get", "weight"],
          "heatmap-intensity": 1.35,
          "heatmap-radius": 38,
          "heatmap-opacity": 0.82,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(33,102,172,0)",
            0.2,
            "#38bdf8",
            0.45,
            "#fde047",
            0.7,
            "#fb923c",
            1,
            "#dc2626",
          ],
        },
      });

      mapInstance.addLayer({
        id: POINT_LAYER_ID,
        type: "circle",
        source: HEATMAP_SOURCE_ID,
        paint: {
          "circle-radius": 4.5,
          "circle-color": "#047857",
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.9,
        },
      });

      // 3. 15m Recurring Same-Category Spots
      mapInstance.addSource(RECURRENCE_SOURCE_ID, {
        type: "geojson",
        data: recurrenceGeojson,
      });

      mapInstance.addLayer({
        id: RECURRENCE_SELECTED_LAYER_ID,
        type: "circle",
        source: RECURRENCE_SOURCE_ID,
        filter: ["==", ["get", "is_selected"], true],
        paint: {
          "circle-radius": 22,
          "circle-color": "transparent",
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#0f2942",
        },
      });

      mapInstance.addLayer({
        id: RECURRENCE_CIRCLE_LAYER_ID,
        type: "circle",
        source: RECURRENCE_SOURCE_ID,
        paint: {
          "circle-color": "#c2410c",
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "count"],
            2,
            13,
            5,
            18,
          ],
          "circle-stroke-width": 2.25,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.96,
        },
      });

      mapInstance.addLayer({
        id: RECURRENCE_COUNT_LAYER_ID,
        type: "symbol",
        source: RECURRENCE_SOURCE_ID,
        layout: {
          "icon-image": ["get", "count_icon"],
          "icon-size": 0.72,
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      mapInstance.on("click", CHOROPLETH_FILL_LAYER_ID, (e) => {
        const psgc = e.features?.[0]?.properties?.adm4_psgc as
          | number
          | undefined;
        if (psgc !== undefined) {
          onSelectBarangayRef.current(Number(psgc));
        }
      });

      mapInstance.on("mouseenter", CHOROPLETH_FILL_LAYER_ID, () => {
        mapInstance.getCanvas().style.cursor = "pointer";
      });
      mapInstance.on("mouseleave", CHOROPLETH_FILL_LAYER_ID, () => {
        mapInstance.getCanvas().style.cursor = "";
      });

      const handleSpotClick = (e: maplibregl.MapLayerMouseEvent) => {
        const spotId = e.features?.[0]?.properties?.spot_id as
          | string
          | undefined;
        if (spotId) onSelectSpotRef.current(spotId);
      };

      for (const layerId of [
        RECURRENCE_CIRCLE_LAYER_ID,
        RECURRENCE_COUNT_LAYER_ID,
      ]) {
        mapInstance.on("click", layerId, handleSpotClick);
        mapInstance.on("mouseenter", layerId, () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", layerId, () => {
          mapInstance.getCanvas().style.cursor = "";
        });
      }

      setMapReady(true);
    },
    // Initial source/layer attachment uses current data; updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync GeoJSON sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    ensureRecurrenceCountSprites(
      map,
      recurringSpots.map((s) => s.count)
    );
    (
      map.getSource(CHOROPLETH_SOURCE_ID) as maplibregl.GeoJSONSource | undefined
    )?.setData(choroplethGeojson);
    (
      map.getSource(HEATMAP_SOURCE_ID) as maplibregl.GeoJSONSource | undefined
    )?.setData(heatmapGeojson);
    (
      map.getSource(RECURRENCE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined
    )?.setData(recurrenceGeojson);
  }, [
    choroplethGeojson,
    heatmapGeojson,
    recurrenceGeojson,
    recurringSpots,
    mapReady,
  ]);

  // Toggle visibility cleanly across the 3 view modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const setVis = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(
          layerId,
          "visibility",
          visible ? "visible" : "none"
        );
      }
    };

    setVis(CHOROPLETH_FILL_LAYER_ID, viewMode === "choropleth");
    setVis(CHOROPLETH_SELECTED_LAYER_ID, viewMode === "choropleth");

    setVis(HEATMAP_LAYER_ID, viewMode === "heatmap");
    setVis(POINT_LAYER_ID, viewMode === "heatmap");

    setVis(RECURRENCE_SELECTED_LAYER_ID, viewMode === "recurrence");
    setVis(RECURRENCE_CIRCLE_LAYER_ID, viewMode === "recurrence");
    setVis(RECURRENCE_COUNT_LAYER_ID, viewMode === "recurrence");
  }, [viewMode, mapReady]);

  // Center gently on a selected recurring spot
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || viewMode !== "recurrence" || !selectedSpotId) {
      return;
    }
    const spot = recurringSpots.find((s) => s.id === selectedSpotId);
    if (spot) {
      map.flyTo({
        center: [spot.lng, spot.lat],
        zoom: Math.max(map.getZoom(), 14.5),
        duration: 400,
      });
    }
  }, [selectedSpotId, recurringSpots, viewMode, mapReady]);

  return (
    <div className="space-y-2.5">
      <div className="relative h-[430px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <TuguegaraoMap
          isAdmin={true}
          center={TUGUEGARAO_CENTER}
          zoom={12.8}
          onMapLoad={handleMapLoad}
        />
      </div>

      {/* Mode-Aware Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        {viewMode === "choropleth" && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-700">
              Resolved cases per barangay
            </span>
            {[
              { label: "0", color: "#f8fafc" },
              { label: "1", color: "#fef3c7" },
              { label: "2–3", color: "#fed7aa" },
              { label: "4–5", color: "#ea580c" },
              { label: "6+", color: "#9a3412" },
            ].map((swatch) => (
              <span
                key={swatch.label}
                className="inline-flex items-center gap-1.5"
              >
                <span
                  className="h-3 w-3 rounded-xs border border-slate-300"
                  style={{ backgroundColor: swatch.color }}
                />
                {swatch.label}
              </span>
            ))}
          </div>
        )}

        {viewMode === "heatmap" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">
              Repair Concentration:
            </span>
            <span>Fewer repairs</span>
            <span
              aria-hidden="true"
              className="h-2.5 w-24 rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, #38bdf8 0%, #fde047 45%, #fb923c 75%, #dc2626 100%)",
              }}
            />
            <span>More repairs</span>
          </div>
        )}

        {viewMode === "recurrence" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <span className="h-3 w-3 rounded-full border border-white bg-[#c2410c]" />
              Repeat Resolved Spot (same category within 15 m)
            </span>
          </div>
        )}

        <Badge variant="secondary" className="h-5 text-[10px] font-semibold">
          {viewMode === "recurrence"
            ? `${recurringSpots.length} recurring spots`
            : `${resolvedTickets.length} resolved / archived`}
        </Badge>
      </div>
    </div>
  );
}
