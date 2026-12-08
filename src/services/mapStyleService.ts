import maplibregl, { type StyleSpecification } from "maplibre-gl";
import { PMTiles, Protocol, TileType } from "pmtiles";
import {
  getBarangayCentroids,
  getBarangayFeatureCollection,
} from "@/services/barangayGeoService";

export const PMTILES_PUBLIC_PATH = "/tiles/tuguegarao.pmtiles";
export const PMTILES_PROTOCOL_URL = `pmtiles://${PMTILES_PUBLIC_PATH}`;
export const OPENFREEMAP_POSITRON_STYLE_URL =
  "https://tiles.openfreemap.org/styles/positron";
export const OPENFREEMAP_LIBERTY_STYLE_URL =
  "https://tiles.openfreemap.org/styles/liberty";

let protocolRegistered = false;

export function ensurePmtilesProtocol(): void {
  if (protocolRegistered) return;
  const protocol = new Protocol();
  maplibregl.addProtocol("pmtiles", protocol.tile);
  protocolRegistered = true;
}

export interface ResolvedMapStyle {
  style: StyleSpecification;
  sourceMode: "pmtiles" | "openfreemap" | "offline-geojson";
}

function createBarangayOverlaySourcesAndLayers(includeSymbolLabels: boolean) {
  const barangays = getBarangayFeatureCollection();
  const centroids = getBarangayCentroids();

  const sources: NonNullable<StyleSpecification["sources"]> = {
    "tuguegarao-barangays": {
      type: "geojson",
      data: barangays,
    },
    ...(includeSymbolLabels
      ? {
          "tuguegarao-barangay-centroids": {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: centroids.map((c) => ({
                type: "Feature",
                geometry: { type: "Point", coordinates: [c.lng, c.lat] },
                properties: {
                  name: c.name.toUpperCase(),
                  minzoom: c.isCompactCentro ? 13.9 : 11.8,
                },
              })),
            },
          },
        }
      : {}),
  };

  const layers: StyleSpecification["layers"] = [
    {
      id: "barangay-fill",
      type: "fill",
      source: "tuguegarao-barangays",
      paint: {
        "fill-color": "#0f2942",
        "fill-opacity": 0.02,
      },
    },
    {
      id: "barangay-outline",
      type: "line",
      source: "tuguegarao-barangays",
      paint: {
        "line-color": "rgba(15, 41, 66, 0.32)",
        "line-width": 1.15,
        "line-opacity": 0.85,
        "line-dasharray": [3, 2],
      },
    },
    ...(includeSymbolLabels
      ? ([
          {
            id: "barangay-labels-outer",
            type: "symbol",
            source: "tuguegarao-barangay-centroids",
            minzoom: 12.2,
            filter: ["<=", ["get", "minzoom"], 12],
            layout: {
              "text-field": ["get", "name"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 10,
              "text-letter-spacing": 0.06,
              "text-allow-overlap": false,
              "text-optional": true,
            },
            paint: {
              "text-color": "rgba(15, 41, 66, 0.52)",
              "text-halo-color": "rgba(255, 255, 255, 0.94)",
              "text-halo-width": 1.75,
            },
          },
          {
            id: "barangay-labels-centro",
            type: "symbol",
            source: "tuguegarao-barangay-centroids",
            minzoom: 14,
            filter: [">", ["get", "minzoom"], 12],
            layout: {
              "text-field": ["get", "name"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 9.5,
              "text-letter-spacing": 0.05,
              "text-allow-overlap": false,
              "text-optional": true,
            },
            paint: {
              "text-color": "rgba(15, 41, 66, 0.52)",
              "text-halo-color": "rgba(255, 255, 255, 0.94)",
              "text-halo-width": 1.75,
            },
          },
        ] satisfies StyleSpecification["layers"])
      : []),
  ];

  return { sources, layers };
}

function buildOfflineBarangayOnlyStyle(isAdmin: boolean): StyleSpecification {
  const overlay = createBarangayOverlaySourcesAndLayers(false);
  return {
    version: 8,
    name: "Tuguegarao Offline Fallback",
    sources: {
      ...overlay.sources,
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: {
          "background-color": "#f1f5f9",
        },
      },
      ...(isAdmin
        ? overlay.layers
        : [
            {
              id: "barangay-outline-minimal",
              type: "line" as const,
              source: "tuguegarao-barangays",
              paint: {
                "line-color": "#cbd5e1",
                "line-width": 1,
              },
            },
          ]),
    ],
  };
}

async function fetchOpenFreeMapStyle(
  isAdmin: boolean,
  detailedMap: boolean
): Promise<StyleSpecification> {
  const styleUrl =
    isAdmin && detailedMap
      ? OPENFREEMAP_LIBERTY_STYLE_URL
      : OPENFREEMAP_POSITRON_STYLE_URL;

  const res = await fetch(styleUrl);
  if (!res.ok) {
    throw new Error(`OpenFreeMap style fetch failed: ${res.status}`);
  }
  const baseStyle = (await res.json()) as StyleSpecification;
  if (!isAdmin) {
    return baseStyle;
  }

  const baseLayers = detailedMap
    ? (baseStyle.layers ?? []).map((layer) => {
        if (layer.id === "poi_r1") {
          return { ...layer, minzoom: 13 };
        }
        if (layer.id === "poi_r7") {
          return { ...layer, minzoom: 14 };
        }
        if (layer.id === "highway-name-minor") {
          return { ...layer, minzoom: 13.8 };
        }
        return layer;
      })
    : (baseStyle.layers ?? []);

  const overlay = createBarangayOverlaySourcesAndLayers(
    Boolean(baseStyle.glyphs)
  );
  return {
    ...baseStyle,
    sources: {
      ...baseStyle.sources,
      ...overlay.sources,
    },
    layers: [...baseLayers, ...overlay.layers],
  };
}

function buildPmtilesStyle(
  tileType: TileType,
  isAdmin: boolean
): StyleSpecification {
  const overlay = isAdmin
    ? createBarangayOverlaySourcesAndLayers(false)
    : { sources: {}, layers: [] };

  if (
    tileType === TileType.Png ||
    tileType === TileType.Jpeg ||
    tileType === TileType.Webp ||
    tileType === TileType.Avif
  ) {
    return {
      version: 8,
      name: "Tuguegarao Offline Raster PMTiles",
      sources: {
        "tuguegarao-pmtiles": {
          type: "raster",
          url: PMTILES_PROTOCOL_URL,
          tileSize: 256,
        },
        ...overlay.sources,
      },
      layers: [
        {
          id: "background",
          type: "background",
          paint: { "background-color": "#f1f5f9" },
        },
        {
          id: "tuguegarao-raster",
          type: "raster",
          source: "tuguegarao-pmtiles",
        },
        ...overlay.layers,
      ],
    };
  }

  return {
    version: 8,
    name: "Tuguegarao Offline Vector PMTiles",
    sources: {
      "tuguegarao-pmtiles": {
        type: "vector",
        url: PMTILES_PROTOCOL_URL,
      },
      ...overlay.sources,
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": "#f8fafc" },
      },
      {
        id: "pmtiles-water",
        type: "fill",
        source: "tuguegarao-pmtiles",
        "source-layer": "water",
        paint: { "fill-color": "#bfdbfe" },
      },
      {
        id: "pmtiles-landuse",
        type: "fill",
        source: "tuguegarao-pmtiles",
        "source-layer": "landuse",
        paint: { "fill-color": "#dcfce7", "fill-opacity": 0.45 },
      },
      {
        id: "pmtiles-buildings",
        type: "fill",
        source: "tuguegarao-pmtiles",
        "source-layer": "buildings",
        paint: { "fill-color": "#e2e8f0", "fill-outline-color": "#cbd5e1" },
      },
      {
        id: "pmtiles-roads",
        type: "line",
        source: "tuguegarao-pmtiles",
        "source-layer": "roads",
        paint: { "line-color": "#ffffff", "line-width": 2 },
      },
      {
        id: "pmtiles-transportation",
        type: "line",
        source: "tuguegarao-pmtiles",
        "source-layer": "transportation",
        paint: { "line-color": "#cbd5e1", "line-width": 1.5 },
      },
      ...overlay.layers,
    ],
  };
}

const styleCache: Partial<
  Record<"citizen" | "admin-clean" | "admin-detailed", ResolvedMapStyle>
> = {};

/**
 * Resolves the MapLibre style for Citizen (Positron) or Admin
 * (Clean Positron default, or Detailed Liberty POI/streets toggle + 49-barangay overlay).
 */
export async function resolveTuguegaraoMapStyle(
  isAdmin = false,
  detailedMap = false
): Promise<ResolvedMapStyle> {
  ensurePmtilesProtocol();
  const cacheKey = !isAdmin
    ? "citizen"
    : detailedMap
      ? "admin-detailed"
      : "admin-clean";

  if (styleCache[cacheKey]) {
    return styleCache[cacheKey]!;
  }

  try {
    const head = await fetch(PMTILES_PUBLIC_PATH, { method: "HEAD" });
    const contentType = head.headers.get("content-type") ?? "";
    if (head.ok && !contentType.includes("text/html")) {
      const archive = new PMTiles(PMTILES_PUBLIC_PATH);
      const header = await archive.getHeader();
      const resolved: ResolvedMapStyle = {
        style: buildPmtilesStyle(header.tileType, isAdmin),
        sourceMode: "pmtiles",
      };
      styleCache[cacheKey] = resolved;
      return resolved;
    }
  } catch {
    // .pmtiles not present yet -> fall back to OpenFreeMap
  }

  try {
    const style = await fetchOpenFreeMapStyle(isAdmin, detailedMap);
    const resolved: ResolvedMapStyle = {
      style,
      sourceMode: "openfreemap",
    };
    styleCache[cacheKey] = resolved;
    return resolved;
  } catch {
    return {
      style: buildOfflineBarangayOnlyStyle(isAdmin),
      sourceMode: "offline-geojson",
    };
  }
}
