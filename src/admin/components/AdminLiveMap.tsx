import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { STATUS_COLORS, TUGUEGARAO_CENTER } from "@/constants/civic";
import type { Ticket } from "@/types/civic";

interface AdminLiveMapProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticket: Ticket) => void;
}

const SOURCE_ID = "admin-live-tickets";
const CLUSTERS_LAYER_ID = "admin-clusters";
const CLUSTER_COUNT_LAYER_ID = "admin-cluster-count";
const SELECTED_RING_LAYER_ID = "admin-unclustered-selected";
const PIN_LAYER_ID = "admin-unclustered-point";
const PIN_COUNT_LAYER_ID = "admin-unclustered-count";

export function AdminLiveMap({
  tickets,
  selectedTicketId,
  onSelectTicket,
}: AdminLiveMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const ticketsRef = useRef(tickets);
  const onSelectRef = useRef(onSelectTicket);
  const [mapReady, setMapReady] = useState(false);
  const [clusterPickerTickets, setClusterPickerTickets] = useState<
    Ticket[] | null
  >(null);

  ticketsRef.current = tickets;
  onSelectRef.current = onSelectTicket;

  const geojsonData = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: "FeatureCollection",
      features: tickets.map((tk) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [tk.lng, tk.lat],
        },
        properties: {
          ticket_id: tk.ticket_id,
          confirmation_count: tk.confirmation_count,
          status_hex: STATUS_COLORS[tk.status]?.hex ?? "#0369a1",
          is_selected: tk.ticket_id === selectedTicketId,
        },
      })),
    };
  }, [tickets, selectedTicketId]);

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      mapInstance.addSource(SOURCE_ID, {
        type: "geojson",
        data: geojsonData,
        cluster: true,
        clusterMaxZoom: 15,
        clusterRadius: 42,
      });

      // Native WebGL clusters (steady on pan, zero DOM drift)
      mapInstance.addLayer({
        id: CLUSTERS_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#0f2942",
          "circle-radius": ["step", ["get", "point_count"], 16, 10, 19, 25, 22],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      mapInstance.addLayer({
        id: SELECTED_RING_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: [
          "all",
          ["!", ["has", "point_count"]],
          ["==", ["get", "is_selected"], true],
        ],
        paint: {
          "circle-radius": 16,
          "circle-color": "transparent",
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#0f2942",
        },
      });

      mapInstance.addLayer({
        id: PIN_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["get", "status_hex"],
          "circle-radius": ["case", ["get", "is_selected"], 12.5, 11],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.96,
        },
      });

      if (mapInstance.getStyle().glyphs) {
        mapInstance.addLayer({
          id: CLUSTER_COUNT_LAYER_ID,
          type: "symbol",
          source: SOURCE_ID,
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": ["Noto Sans Bold"],
            "text-size": 12,
            "text-allow-overlap": true,
            "text-ignore-placement": true,
          },
          paint: {
            "text-color": "#ffffff",
          },
        });

        mapInstance.addLayer({
          id: PIN_COUNT_LAYER_ID,
          type: "symbol",
          source: SOURCE_ID,
          filter: ["!", ["has", "point_count"]],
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

      mapInstance.on("click", CLUSTERS_LAYER_ID, async (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number | undefined;
        if (clusterId === undefined) return;
        const src = mapInstance.getSource(
          SOURCE_ID
        ) as maplibregl.GeoJSONSource;
        try {
          const zoom = await src.getClusterExpansionZoom(clusterId);
          const coords = (feature.geometry as Point).coordinates as [
            number,
            number,
          ];
          setClusterPickerTickets(null);
          mapInstance.easeTo({
            center: coords,
            zoom: Math.min(17, zoom),
            duration: 400,
          });
        } catch {
          // ignore
        }
      });

      mapInstance.on("click", PIN_LAYER_ID, (e) => {
        const rendered = mapInstance.queryRenderedFeatures(e.point, {
          layers: [PIN_LAYER_ID],
        });
        const uniqueIds = Array.from(
          new Set(
            rendered
              .map((f) => f.properties?.ticket_id as string | undefined)
              .filter((id): id is string => Boolean(id))
          )
        );
        const matched = uniqueIds
          .map((id) => ticketsRef.current.find((tk) => tk.ticket_id === id))
          .filter((tk): tk is Ticket => Boolean(tk));

        if (matched.length > 1) {
          setClusterPickerTickets(matched);
        } else if (matched.length === 1) {
          setClusterPickerTickets(null);
          onSelectRef.current(matched[0]);
        }
      });

      for (const layerId of [CLUSTERS_LAYER_ID, PIN_LAYER_ID]) {
        mapInstance.on("mouseenter", layerId, () => {
          mapInstance.getCanvas().style.cursor = "pointer";
        });
        mapInstance.on("mouseleave", layerId, () => {
          mapInstance.getCanvas().style.cursor = "";
        });
      }

      setMapReady(true);
    },
    // Initialized once; updates flow via setData below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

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

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div className="min-h-0 flex-1">
        <TuguegaraoMap
          isAdmin={true}
          center={TUGUEGARAO_CENTER}
          zoom={13.7}
          onMapLoad={handleMapLoad}
        />
      </div>

      {/* Overlapping Pin Picker when multiple tickets sit at the exact same location */}
      {clusterPickerTickets && (
        <Card className="absolute top-3 left-3 z-20 w-72 border-slate-200 bg-white/95 py-0 shadow-lg">
          <CardContent className="space-y-2 p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900">
                Select Co-Located Report ({clusterPickerTickets.length})
              </p>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setClusterPickerTickets(null)}
                className="h-6 w-6"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {clusterPickerTickets.map((tk) => (
                <button
                  key={tk.ticket_id}
                  type="button"
                  onClick={() => {
                    setClusterPickerTickets(null);
                    onSelectTicket(tk);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">{tk.ticket_id}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {tk.category}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={STATUS_COLORS[tk.status]?.badgeClass}
                  >
                    {tk.status}
                  </Badge>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top-right Map Zoom & Reset Controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-col rounded-lg border border-slate-200 bg-white/95 p-0.5 shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
          className="h-8 w-8"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
          className="h-8 w-8"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Reset view"
          onClick={() =>
            mapRef.current?.flyTo({
              center: TUGUEGARAO_CENTER,
              zoom: 13.7,
              duration: 450,
            })
          }
          className="h-8 w-8"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Bottom Legend Bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 bg-white/95 px-4 py-2 text-xs font-medium text-slate-600">
        {[
          {
            label: "Submitted / Pending",
            hex: STATUS_COLORS["Submitted / Pending"].hex,
          },
          { label: "Verified", hex: STATUS_COLORS.Verified.hex },
          {
            label: "Dispatched",
            hex: STATUS_COLORS["Dispatched to [Office]"].hex,
          },
          { label: "In Progress", hex: STATUS_COLORS["In Progress"].hex },
          {
            label: "Pending Verification",
            hex: STATUS_COLORS["Pending Verification"].hex,
          },
          {
            label: "Reopened / Disputed",
            hex: STATUS_COLORS["Reopened / Disputed"].hex,
          },
          { label: "Resolved", hex: STATUS_COLORS.Resolved.hex },
          { label: "Rejected", hex: STATUS_COLORS.Rejected.hex },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.hex }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
