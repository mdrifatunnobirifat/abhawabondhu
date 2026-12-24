import type { NormalizedForecast } from '../types/weather';
import { API_MODEL_MAP, MODEL_IDS } from '../types/weather';
import {
  normalizeForecastResponse,
  type OpenMeteoForecastResponse
} from './normalize';

const FORECAST_BASE_URL = 'https://api.open-meteo.com/v1/forecast';

const HOURLY_VARS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation',
  'precipitation_probability',
  'weather_code',
  'wind_speed_10m',
  'wind_gusts_10m',
  'uv_index',
  'cape',
  'visibility',
  'cloud_cover',
  'is_day'
].join(',');

const DAILY_VARS = [
  'sunrise',
  'sunset',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'uv_index_max'
].join(',');

export function buildForecastUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: HOURLY_VARS,
    daily: DAILY_VARS,
    models: MODEL_IDS.map((id) => API_MODEL_MAP[id]).join(','),
    timezone: 'Asia/Dhaka',
    forecast_days: '4'
  });
  return `${FORECAST_BASE_URL}?${params.toString()}`;
}

export async function fetchMultiModelForecast(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<NormalizedForecast> {
  const res = await fetch(buildForecastUrl(lat, lon), { signal });
  if (!res.ok) {
    throw new Error(`Open-Meteo forecast HTTP ${res.status}`);
  }
  const json = (await res.json()) as OpenMeteoForecastResponse;
  return normalizeForecastResponse(json, Date.now());
}
