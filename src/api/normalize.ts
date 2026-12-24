import type {
  DailyModelData,
  HourlyModelData,
  ModelId,
  ModelValues,
  NormalizedAirQuality,
  NormalizedForecast,
  NullableNumber
} from '../types/weather';
import { API_MODEL_MAP, MODEL_IDS } from '../types/weather';

type RawSeries = Record<string, (number | string | null)[] | undefined>;

function toNullableNumber(val: unknown): NullableNumber {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

function readModelValues(raw: RawSeries, baseKey: string, idx: number): ModelValues {
  const out: ModelValues = { ecmwf: null, gfs: null, icon: null };
  for (const id of MODEL_IDS as readonly ModelId[]) {
    const suffixed = `${baseKey}_${API_MODEL_MAP[id]}`;
    const arr = raw[suffixed];
    if (Array.isArray(arr)) {
      out[id] = toNullableNumber(arr[idx]);
    } else if (id === 'ecmwf' && Array.isArray(raw[baseKey])) {
      // Fallback if Open-Meteo returns unsuffixed series for single-model response
      out[id] = toNullableNumber(raw[baseKey]?.[idx]);
    }
  }
  return out;
}

export interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  hourly?: RawSeries;
  daily?: RawSeries;
}

export function normalizeForecastResponse(
  data: OpenMeteoForecastResponse,
  fetchedAt = Date.now()
): NormalizedForecast {
  const hourlyRaw = data.hourly ?? {};
  const times = Array.isArray(hourlyRaw.time)
    ? hourlyRaw.time.map((t) => String(t))
    : [];

  const hourly: HourlyModelData[] = times.map((time, i) => ({
    time,
    temperature_2m: readModelValues(hourlyRaw, 'temperature_2m', i),
    apparent_temperature: readModelValues(hourlyRaw, 'apparent_temperature', i),
    relative_humidity_2m: readModelValues(hourlyRaw, 'relative_humidity_2m', i),
    precipitation: readModelValues(hourlyRaw, 'precipitation', i),
    precipitation_probability: readModelValues(hourlyRaw, 'precipitation_probability', i),
    weather_code: readModelValues(hourlyRaw, 'weather_code', i),
    wind_speed_10m: readModelValues(hourlyRaw, 'wind_speed_10m', i),
    wind_gusts_10m: readModelValues(hourlyRaw, 'wind_gusts_10m', i),
    uv_index: readModelValues(hourlyRaw, 'uv_index', i),
    cape: readModelValues(hourlyRaw, 'cape', i),
    visibility: readModelValues(hourlyRaw, 'visibility', i),
    cloud_cover: readModelValues(hourlyRaw, 'cloud_cover', i),
    is_day: readModelValues(hourlyRaw, 'is_day', i)
  }));

  const dailyRaw = data.daily ?? {};
  const dates = Array.isArray(dailyRaw.time)
    ? dailyRaw.time.map((d) => String(d))
    : [];

  const pickFirstString = (key: string, idx: number): string | null => {
    const direct = dailyRaw[key];
    if (Array.isArray(direct) && direct[idx]) return String(direct[idx]);
    for (const id of MODEL_IDS) {
      const sArr = dailyRaw[`${key}_${API_MODEL_MAP[id]}`];
      if (Array.isArray(sArr) && sArr[idx]) return String(sArr[idx]);
    }
    return null;
  };

  const daily: DailyModelData[] = dates.map((date, i) => ({
    date,
    sunrise: pickFirstString('sunrise', i),
    sunset: pickFirstString('sunset', i),
    temperature_2m_max: readModelValues(dailyRaw, 'temperature_2m_max', i),
    temperature_2m_min: readModelValues(dailyRaw, 'temperature_2m_min', i),
    precipitation_sum: readModelValues(dailyRaw, 'precipitation_sum', i),
    uv_index_max: readModelValues(dailyRaw, 'uv_index_max', i)
  }));

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    fetchedAt,
    hourly,
    daily
  };
}

export interface OpenMeteoAirQualityResponse {
  current?: {
    pm2_5?: number | null;
    us_aqi?: number | null;
  };
  hourly?: RawSeries;
}

export function normalizeAirQualityResponse(
  data: OpenMeteoAirQualityResponse,
  fetchedAt = Date.now()
): NormalizedAirQuality {
  const hourlyRaw = data.hourly ?? {};
  const times = Array.isArray(hourlyRaw.time)
    ? hourlyRaw.time.map((t) => String(t))
    : [];

  return {
    fetchedAt,
    current: {
      pm2_5: toNullableNumber(data.current?.pm2_5),
      us_aqi: toNullableNumber(data.current?.us_aqi)
    },
    hourly: times.map((time, i) => ({
      time,
      pm2_5: toNullableNumber(hourlyRaw.pm2_5?.[i]),
      pm10: toNullableNumber(hourlyRaw.pm10?.[i]),
      us_aqi: toNullableNumber(hourlyRaw.us_aqi?.[i])
    }))
  };
}
