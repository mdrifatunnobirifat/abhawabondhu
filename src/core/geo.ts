import type { District } from '../types/weather';

export function roundCoord(val: number): string {
  return val.toFixed(2);
}

export function buildLocationCacheKey(lat: number, lon: number): string {
  return `wx:${roundCoord(lat)}:${roundCoord(lon)}`;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestDistrict(
  lat: number,
  lon: number,
  districts: District[]
): District {
  let best = districts[0];
  let minDist = Infinity;
  for (const d of districts) {
    const dist = haversineKm(lat, lon, d.lat, d.lon);
    if (dist < minDist) {
      minDist = dist;
      best = d;
    }
  }
  return best;
}

/**
 * Geographic bounding box for Bangladesh (slightly padded for border areas).
 */
export function isInsideBangladesh(lat: number, lon: number): boolean {
  return lat >= 20.4 && lat <= 26.75 && lon >= 87.9 && lon <= 92.8;
}
