import maplibregl, { type StyleSpecification } from "maplibre-gl";
import { PMTiles, Protocol, TileType } from "pmtiles";
import { getBarangayFeatureCollection } from "@/services/barangayGeoService";

export const PMTILES_PUBLIC_PATH = "/tiles/tuguegarao.pmtiles";
export const PMTILES_PROTOCOL_URL = `pmtiles://${PMTILES_PUBLIC_PATH}`;
export const OPENFREEMAP_POSITRON_STYLE_URL =
  "https://tiles.openfreemap.org/styles/positron";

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

function createBarangayOverlaySourcesAndLayers() {
  const barangays = getBarangayFeatureCollection();
  return {
    sources: {
      "tuguegarao-barangays": {
        type: "geojson" as const,
        data: barangays,
      },
    },
    layers: [
      {
        id: "barangay-fill",
        type: "fill" as const,
        source: "tuguegarao-barangays",
        paint: {
          "fill-color": "#059669",
          "fill-opacity": 0.05,
        },
      },
      {
        id: "barangay-outline",
        type: "line" as const,
        source: "tuguegarao-barangays",
        paint: {
          "line-color": "#047857",
          "line-width": 1.4,
          "line-opacity": 0.55,
          "line-dasharray": [2, 2],
        },
      },
    ],
  };
}

function buildOfflineBarangayOnlyStyle(): StyleSpecification {
  const overlay = createBarangayOverlaySourcesAndLayers();
  return {
    version: 8,
    name: "Tuguegarao Offline Barangay Fallback",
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
      ...overlay.layers,
    ],
  };
}

async function fetchOpenFreeMapPositronStyle(): Promise<StyleSpecification> {
  const res = await fetch(OPENFREEMAP_POSITRON_STYLE_URL);
  if (!res.ok) {
    throw new Error(`OpenFreeMap style fetch failed: ${res.status}`);
  }
  const baseStyle = (await res.json()) as StyleSpecification;
  const overlay = createBarangayOverlaySourcesAndLayers();

  return {
    ...baseStyle,
    sources: {
      ...baseStyle.sources,
      ...overlay.sources,
    },
    layers: [...(baseStyle.layers ?? []), ...overlay.layers],
  };
}

function buildPmtilesStyle(tileType: TileType): StyleSpecification {
  const overlay = createBarangayOverlaySourcesAndLayers();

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

  // Vector MVT PMTiles style (OpenMapTiles / Protomaps compatible base layers)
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

let cachedOnlineOrPmtilesStyle: ResolvedMapStyle | null = null;

/**
 * 1. Tries local /tiles/tuguegarao.pmtiles via pmtiles:// (offline-capable).
 * 2. Falls back to keyless OpenFreeMap Positron vector style when online.
 * 3. Falls back to pure local 49-barangay GeoJSON style when offline.
 */
export async function resolveTuguegaraoMapStyle(): Promise<ResolvedMapStyle> {
  ensurePmtilesProtocol();

  if (cachedOnlineOrPmtilesStyle) {
    return cachedOnlineOrPmtilesStyle;
  }

  try {
    const head = await fetch(PMTILES_PUBLIC_PATH, { method: "HEAD" });
    const contentType = head.headers.get("content-type") ?? "";
    if (head.ok && !contentType.includes("text/html")) {
      const archive = new PMTiles(PMTILES_PUBLIC_PATH);
      const header = await archive.getHeader();
      const resolved: ResolvedMapStyle = {
        style: buildPmtilesStyle(header.tileType),
        sourceMode: "pmtiles",
      };
      cachedOnlineOrPmtilesStyle = resolved;
      return resolved;
    }
  } catch {
    // .pmtiles not present yet -> try OpenFreeMap keyless vector fallback
  }

  try {
    const style = await fetchOpenFreeMapPositronStyle();
    const resolved: ResolvedMapStyle = {
      style,
      sourceMode: "openfreemap",
    };
    cachedOnlineOrPmtilesStyle = resolved;
    return resolved;
  } catch {
    return {
      style: buildOfflineBarangayOnlyStyle(),
      sourceMode: "offline-geojson",
    };
  }
}
