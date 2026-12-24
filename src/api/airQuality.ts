import type { NormalizedAirQuality } from '../types/weather';
import {
  normalizeAirQualityResponse,
  type OpenMeteoAirQualityResponse
} from './normalize';

const AQI_BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

export function buildAirQualityUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: 'pm2_5,pm10,us_aqi',
    current: 'pm2_5,us_aqi',
    timezone: 'Asia/Dhaka',
    forecast_days: '4'
  });
  return `${AQI_BASE_URL}?${params.toString()}`;
}

export async function fetchAirQuality(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<NormalizedAirQuality> {
  const res = await fetch(buildAirQualityUrl(lat, lon), { signal });
  if (!res.ok) {
    throw new Error(`Open-Meteo AQI HTTP ${res.status}`);
  }
  const json = (await res.json()) as OpenMeteoAirQualityResponse;
  return normalizeAirQualityResponse(json, Date.now());
}
