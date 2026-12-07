import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import { Badge } from "@/components/ui/badge";
import { TUGUEGARAO_CENTER } from "@/constants/civic";
import type { Ticket } from "@/types/civic";

interface AdminHeatmapMapProps {
  /** Strictly resolved and archived tickets only */
  resolvedTickets: Ticket[];
  heatmapEnabled: boolean;
}

const HEATMAP_SOURCE_ID = "admin-resolved-hotspot-tickets";
const HEATMAP_LAYER_ID = "admin-resolved-hotspot-heatmap";
const POINT_LAYER_ID = "admin-resolved-hotspot-points";

export function AdminHeatmapMap({
  resolvedTickets,
  heatmapEnabled,
}: AdminHeatmapMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const geojsonData = useMemo<FeatureCollection<Point>>(() => {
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

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      mapInstance.addSource(HEATMAP_SOURCE_ID, {
        type: "geojson",
        data: geojsonData,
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

      setMapReady(true);
    },
    // Initial source/layer attachment uses current geojsonData; updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource(HEATMAP_SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (src) {
      src.setData(geojsonData);
    }
  }, [geojsonData, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer(HEATMAP_LAYER_ID)) {
      map.setLayoutProperty(
        HEATMAP_LAYER_ID,
        "visibility",
        heatmapEnabled ? "visible" : "none"
      );
    }
  }, [heatmapEnabled, mapReady]);

  return (
    <div className="space-y-2.5">
      <div className="relative h-[320px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <TuguegaraoMap
          isAdmin={true}
          center={TUGUEGARAO_CENTER}
          zoom={12.8}
          onMapLoad={handleMapLoad}
        />
      </div>

      {/* Heatmap Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        <div className="flex items-center gap-2">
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

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-white bg-emerald-700 shadow-2xs" />
            Completed Repair
          </span>
          <Badge variant="secondary" className="h-5 text-[10px] font-semibold">
            {resolvedTickets.length} completed repairs
          </Badge>
        </div>
      </div>
    </div>
  );
}
