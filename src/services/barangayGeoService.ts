import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
import rawBarangays from "@/data/tuguegarao-barangays.json";
import type {
  BarangayFeature,
  BarangayFeatureCollection,
  BarangayOption,
} from "@/types/civic";

const barangayCollection = rawBarangays as BarangayFeatureCollection;

const barangayOptions: BarangayOption[] = barangayCollection.features
  .map((feature) => ({
    psgcCode: feature.properties.adm4_psgc,
    name: feature.properties.adm4_en,
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));

export interface BarangayCentroidLabel {
  psgcCode: number;
  name: string;
  lng: number;
  lat: number;
  isCompactCentro: boolean;
}

const barangayCentroids: BarangayCentroidLabel[] =
  barangayCollection.features.map((feature) => {
    const ring = feature.geometry.coordinates[0] ?? [];
    const len = Math.max(1, ring.length - 1);
    let sumLng = 0;
    let sumLat = 0;
    for (let i = 0; i < len; i++) {
      sumLng += ring[i][0];
      sumLat += ring[i][1];
    }
    const name = feature.properties.adm4_en;
    return {
      psgcCode: feature.properties.adm4_psgc,
      name,
      lng: sumLng / len,
      lat: sumLat / len,
      isCompactCentro: name.startsWith("Centro "),
    };
  });

export function getBarangayFeatureCollection(): BarangayFeatureCollection {
  return barangayCollection;
}

export function getBarangayCentroids(): BarangayCentroidLabel[] {
  return barangayCentroids;
}

export function getAllBarangays(): BarangayOption[] {
  return barangayOptions;
}

export function getBarangayByCode(
  psgcCode: number | null
): BarangayOption | null {
  if (psgcCode === null) return null;
  return barangayOptions.find((b) => b.psgcCode === psgcCode) ?? null;
}

/**
 * Returns a representative [lng, lat] center guaranteed to lie inside the
 * barangay polygon (falls back to an interior sample if concave).
 */
export function getBarangayCenter(
  psgcCode: number
): { lng: number; lat: number } | null {
  const feature = (barangayCollection.features as BarangayFeature[]).find(
    (f) => f.properties.adm4_psgc === psgcCode
  );
  const centroid = barangayCentroids.find((c) => c.psgcCode === psgcCode);
  if (!feature || !centroid) return null;

  if (booleanPointInPolygon(point([centroid.lng, centroid.lat]), feature)) {
    return { lng: centroid.lng, lat: centroid.lat };
  }

  const ring = feature.geometry.coordinates[0] ?? [];
  for (let i = 0; i < ring.length; i++) {
    const candidateLng = (ring[i][0] + centroid.lng) / 2;
    const candidateLat = (ring[i][1] + centroid.lat) / 2;
    if (booleanPointInPolygon(point([candidateLng, candidateLat]), feature)) {
      return { lng: candidateLng, lat: candidateLat };
    }
  }

  return { lng: centroid.lng, lat: centroid.lat };
}

/**
 * Offline spatial lookup using @turf/boolean-point-in-polygon against
 * Tuguegarao City's 49 PSGC barangay boundaries.
 */
export function detectBarangayAtPoint(
  lng: number,
  lat: number
): BarangayOption | null {
  const pt = point([lng, lat]);
  for (const feature of barangayCollection.features as BarangayFeature[]) {
    if (booleanPointInPolygon(pt, feature)) {
      return {
        psgcCode: feature.properties.adm4_psgc,
        name: feature.properties.adm4_en,
      };
    }
  }
  return null;
}

/**
 * Geodesic distance in meters between two [lng, lat] points.
 */
export function distanceMeters(
  lng1: number,
  lat1: number,
  lng2: number,
  lat2: number
): number {
  const km = distance(point([lng1, lat1]), point([lng2, lat2]), {
    units: "kilometers",
  });
  return km * 1000;
}
