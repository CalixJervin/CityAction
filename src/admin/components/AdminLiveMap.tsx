import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { ChevronDown, ChevronUp, Minus, Plus, RotateCcw, X } from "lucide-react";
import { TuguegaraoMap } from "@/components/map/TuguegaraoMap";
import {
  ensureConfirmationBadgeSprites,
  getConfirmBadgeImageId,
  registerMapStageSprites,
} from "@/components/map/mapStageSprites";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  MAP_STAGES,
  MAP_STAGE_BY_ID,
  STATUS_COLORS,
  TUGUEGARAO_CENTER,
  getTicketMapStage,
  type MapVisualStage,
} from "@/constants/civic";
import { cn } from "@/lib/utils";
import { evaluateTicketSla } from "@/services/slaService";
import type { Ticket } from "@/types/civic";

interface AdminLiveMapProps {
  tickets: Ticket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticket: Ticket) => void;
}

const SOURCE_ID = "admin-live-tickets";
const CLUSTERS_LAYER_ID = "admin-clusters";
const CLUSTER_COUNT_LAYER_ID = "admin-cluster-count";
const SLA_RING_LAYER_ID = "admin-unclustered-sla-ring";
const SELECTED_RING_LAYER_ID = "admin-unclustered-selected";
const PIN_LAYER_ID = "admin-unclustered-point";
const PIN_STAGE_ICON_LAYER_ID = "admin-unclustered-stage-icon";
const PIN_BADGE_LAYER_ID = "admin-unclustered-badge";

export function AdminLiveMap({
  tickets,
  selectedTicketId,
  onSelectTicket,
}: AdminLiveMapProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const listenersBoundRef = useRef<maplibregl.Map | null>(null);
  const ticketsRef = useRef(tickets);
  const selectedIdRef = useRef(selectedTicketId);
  const onSelectRef = useRef(onSelectTicket);
  const [mapReady, setMapReady] = useState(false);
  const [detailedMap, setDetailedMap] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);
  const [hiddenStages, setHiddenStages] = useState<Set<MapVisualStage>>(
    () => new Set()
  );
  const [clusterPickerTickets, setClusterPickerTickets] = useState<
    Ticket[] | null
  >(null);
  const [hoveredPin, setHoveredPin] = useState<{
    ticketId: string;
    x: number;
    y: number;
  } | null>(null);

  const stageCounts = useMemo(() => {
    const counts: Record<MapVisualStage, number> = {
      pending_review: 0,
      active_work: 0,
      awaiting_citizen: 0,
      resolved: 0,
      rejected: 0,
      disputed: 0,
    };
    for (const tk of tickets) {
      counts[getTicketMapStage(tk.status)] += 1;
    }
    return counts;
  }, [tickets]);

  const visibleTickets = useMemo(
    () =>
      tickets.filter(
        (tk) => !hiddenStages.has(getTicketMapStage(tk.status))
      ),
    [tickets, hiddenStages]
  );

  ticketsRef.current = visibleTickets;
  selectedIdRef.current = selectedTicketId;
  onSelectRef.current = onSelectTicket;

  const toggleStageVisibility = (stageId: MapVisualStage) => {
    setHiddenStages((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) {
        next.delete(stageId);
      } else {
        next.add(stageId);
      }
      return next;
    });
  };

  const geojsonData = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: "FeatureCollection",
      features: visibleTickets.map((tk) => {
        const stage = getTicketMapStage(tk.status);
        const stageMeta = MAP_STAGE_BY_ID[stage];
        const slaHealth = evaluateTicketSla(tk).health;
        const slaRingColor =
          slaHealth === "Overdue"
            ? "#dc2626"
            : slaHealth === "Nearing Deadline"
              ? "#d97706"
              : "";
        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [tk.lng, tk.lat],
          },
          properties: {
            ticket_id: tk.ticket_id,
            confirmation_count: tk.confirmation_count,
            stage_id: stage,
            stage_hex: stageMeta.hex,
            stage_icon: stageMeta.iconImageId,
            badge_icon: getConfirmBadgeImageId(tk.confirmation_count),
            has_sla_ring: slaRingColor !== "",
            sla_ring_color: slaRingColor,
            is_selected: tk.ticket_id === selectedTicketId,
          },
        };
      }),
    };
  }, [visibleTickets, selectedTicketId]);

  const handleMapLoad = useCallback(
    (mapInstance: maplibregl.Map) => {
      mapRef.current = mapInstance;

      registerMapStageSprites(mapInstance);
      ensureConfirmationBadgeSprites(
        mapInstance,
        ticketsRef.current.map((tk) => tk.confirmation_count)
      );

      if (!mapInstance.getSource(SOURCE_ID)) {
        mapInstance.addSource(SOURCE_ID, {
          type: "geojson",
          data: geojsonData,
          cluster: true,
          clusterMaxZoom: 15,
          clusterRadius: 42,
        });
      }

      // Native WebGL clusters (steady on pan, zero DOM drift)
      mapInstance.addLayer({
        id: CLUSTERS_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#0f2942",
          "circle-radius": ["step", ["get", "point_count"], 15, 10, 17, 25, 19],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      mapInstance.addLayer({
        id: SLA_RING_LAYER_ID,
        type: "circle",
        source: SOURCE_ID,
        filter: [
          "all",
          ["!", ["has", "point_count"]],
          ["==", ["get", "has_sla_ring"], true],
        ],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 14, 14, 16.5, 16, 18],
          "circle-color": "transparent",
          "circle-stroke-width": 3,
          "circle-stroke-color": ["get", "sla_ring_color"],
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
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 17, 14, 19.5, 16, 21.5],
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
          "circle-color": ["get", "stage_hex"],
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 10, 14, 12, 16, 13.5],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.98,
        },
      });

      mapInstance.addLayer({
        id: PIN_STAGE_ICON_LAYER_ID,
        type: "symbol",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["get", "stage_icon"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.68, 14, 0.82, 16, 0.92],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      mapInstance.addLayer({
        id: PIN_BADGE_LAYER_ID,
        type: "symbol",
        source: SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["get", "badge_icon"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 12, 0.68, 14, 0.82, 16, 0.92],
          "icon-offset": [22, -20],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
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
      }

      if (listenersBoundRef.current !== mapInstance) {
        listenersBoundRef.current = mapInstance;

        mapInstance.on("click", CLUSTERS_LAYER_ID, async (e) => {
          const feature = e.features?.[0];
          if (!feature) return;
          const clusterId = feature.properties?.cluster_id as
            | number
            | undefined;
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

        const handleUnclusteredPinClick = (
          e: maplibregl.MapLayerMouseEvent
        ) => {
          const rendered = mapInstance.queryRenderedFeatures(e.point, {
            layers: [
              PIN_LAYER_ID,
              PIN_STAGE_ICON_LAYER_ID,
              PIN_BADGE_LAYER_ID,
            ],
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
        };

        mapInstance.on("mousemove", (e: maplibregl.MapMouseEvent) => {
          const rendered = mapInstance.queryRenderedFeatures(e.point, {
            layers: [
              PIN_LAYER_ID,
              PIN_STAGE_ICON_LAYER_ID,
              PIN_BADGE_LAYER_ID,
            ],
          });
          const hoveredTicket = rendered
            .map((feature) => feature.properties?.ticket_id as string | undefined)
            .filter((id): id is string => Boolean(id))
            .map((id) =>
              ticketsRef.current.find((tk) => tk.ticket_id === id)
            )
            .find(
              (tk): tk is Ticket =>
                Boolean(
                  tk &&
                    tk.before_photo_url &&
                    ["pending_review", "active_work"].includes(
                      getTicketMapStage(tk.status)
                    )
                )
            );

          setHoveredPin(
            hoveredTicket
              ? { ticketId: hoveredTicket.ticket_id, x: e.point.x, y: e.point.y }
              : null
          );
        });
        mapInstance.on("mouseout", () => setHoveredPin(null));

        for (const layerId of [
          PIN_LAYER_ID,
          PIN_STAGE_ICON_LAYER_ID,
          PIN_BADGE_LAYER_ID,
        ]) {
          mapInstance.on("click", layerId, handleUnclusteredPinClick);
        }

        for (const layerId of [
          CLUSTERS_LAYER_ID,
          PIN_LAYER_ID,
          PIN_STAGE_ICON_LAYER_ID,
          PIN_BADGE_LAYER_ID,
        ]) {
          mapInstance.on("mouseenter", layerId, () => {
            mapInstance.getCanvas().style.cursor = "pointer";
          });
          mapInstance.on("mouseleave", layerId, () => {
            mapInstance.getCanvas().style.cursor = "";
          });
        }
      }

      // Ensure latest React data is synced immediately after style switches
      const src = mapInstance.getSource(SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined;
      if (src) {
        src.setData({
          type: "FeatureCollection",
          features: ticketsRef.current.map((tk) => {
            const stage = getTicketMapStage(tk.status);
            const stageMeta = MAP_STAGE_BY_ID[stage];
            const slaHealth = evaluateTicketSla(tk).health;
            const slaRingColor =
              slaHealth === "Overdue"
                ? "#dc2626"
                : slaHealth === "Nearing Deadline"
                  ? "#d97706"
                  : "";
            return {
              type: "Feature",
              geometry: {
                type: "Point",
                coordinates: [tk.lng, tk.lat],
              },
              properties: {
                ticket_id: tk.ticket_id,
                confirmation_count: tk.confirmation_count,
                stage_id: stage,
                stage_hex: stageMeta.hex,
                stage_icon: stageMeta.iconImageId,
                badge_icon: getConfirmBadgeImageId(tk.confirmation_count),
                has_sla_ring: slaRingColor !== "",
                sla_ring_color: slaRingColor,
                is_selected: tk.ticket_id === selectedIdRef.current,
              },
            };
          }),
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
    ensureConfirmationBadgeSprites(
      map,
      visibleTickets.map((tk) => tk.confirmation_count)
    );
    const src = map.getSource(SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    if (src) {
      src.setData(geojsonData);
    }
  }, [geojsonData, visibleTickets, mapReady]);

  const hoveredTicket = hoveredPin
    ? visibleTickets.find((tk) => tk.ticket_id === hoveredPin.ticketId)
    : null;
  const mapContainer = mapRef.current?.getContainer();
  const previewLeft = hoveredPin
    ? Math.min(
        Math.max(8, hoveredPin.x + 14),
        Math.max(8, (mapContainer?.clientWidth ?? 0) - 232)
      )
    : 8;
  const previewTop = hoveredPin
    ? Math.min(
        Math.max(8, hoveredPin.y + 14),
        Math.max(8, (mapContainer?.clientHeight ?? 0) - 180)
      )
    : 8;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div className="min-h-0 flex-1">
        <TuguegaraoMap
          isAdmin={true}
          detailedMap={detailedMap}
          center={TUGUEGARAO_CENTER}
          zoom={13.7}
          onMapLoad={handleMapLoad}
        />
      </div>

      {hoveredTicket &&
        hoveredPin &&
        hoveredTicket.before_photo_url &&
        ["pending_review", "active_work"].includes(
          getTicketMapStage(hoveredTicket.status)
        ) && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-20 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
            style={{ left: previewLeft, top: previewTop }}
          >
            <img
              src={hoveredTicket.before_photo_url}
              alt={`Before photo: ${hoveredTicket.category}`}
              className="h-28 w-full object-cover"
            />
            <p className="px-3 py-2 text-xs font-semibold text-slate-900">
              {hoveredTicket.category}
            </p>
          </div>
        )}

      {/* Map Detail Mode Toggle (Clean Positron vs Detailed Streets & POIs) */}
      <div className="absolute top-3 right-14 z-10 inline-flex rounded-lg border border-slate-200 bg-white/95 p-0.5 shadow-sm backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setDetailedMap(false)}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
            !detailedMap
              ? "bg-[#0f2942] text-white"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Clean map
        </button>
        <button
          type="button"
          onClick={() => setDetailedMap(true)}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
            detailedMap
              ? "bg-[#0f2942] text-white"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Detailed map
        </button>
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

      {/* Interactive Collapsible Floating Map Legend (6 Stages + SLA Rings) */}
      <Card className="absolute bottom-3 left-3 z-10 w-[238px] border-slate-200 bg-white/95 py-0 shadow-md backdrop-blur-xs">
        <CardContent className="p-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setLegendExpanded((prev) => !prev)}
              className="flex flex-1 items-center justify-between text-left"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">Map legend</p>
                {legendExpanded && (
                  <p className="text-[10px] text-slate-500">
                    Tap a stage to show or hide
                  </p>
                )}
              </div>
              {legendExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              )}
            </button>
            {hiddenStages.size > 0 && legendExpanded && (
              <button
                type="button"
                onClick={() => setHiddenStages(new Set())}
                className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#0f2942] hover:bg-slate-100"
              >
                Show all
              </button>
            )}
          </div>

          {legendExpanded && (
            <>
              <div className="mt-2 space-y-1">
                {MAP_STAGES.map((stage) => {
                  const isVisible = !hiddenStages.has(stage.id);
                  const count = stageCounts[stage.id];
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => toggleStageVisibility(stage.id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-md px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-slate-100",
                        !isVisible && "opacity-45"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex h-3.5 w-3.5 items-center justify-center rounded border text-[9px] font-bold",
                            isVisible
                              ? "border-[#0f2942] bg-[#0f2942] text-white"
                              : "border-slate-300 bg-white text-transparent"
                          )}
                        >
                          ✓
                        </span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: stage.hex }}
                        />
                        <span className="font-medium text-slate-800">
                          {stage.adminLabel}
                        </span>
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[10.5px] text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-600 bg-white" />
                    Nearing SLA
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-red-600 bg-white" />
                    Overdue
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0f2942] text-[8px] font-bold text-white">
                    +
                  </span>
                  Cluster bubble (tap to zoom in)
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
