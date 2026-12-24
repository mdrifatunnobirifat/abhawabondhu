import type {
  BlendedHour,
  HourlyModelData,
  ModelValues,
  NormalizedAirQuality,
  NormalizedForecast,
  NullableNumber
} from '../types/weather';
import { MODEL_IDS } from '../types/weather';
import { computeHourlyAgreement } from './agreement';
import { MODEL_WEIGHTS, RAIN_VOTE_MM_THRESHOLD } from './thresholds';

/**
 * Weighted mean renormalized across non-null models.
 */
export function weightedMean(
  values: ModelValues,
  weights = MODEL_WEIGHTS
): NullableNumber {
  let sum = 0;
  let totalWeight = 0;
  for (const id of MODEL_IDS) {
    const v = values[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      const w = weights[id];
      sum += v * w;
      totalWeight += w;
    }
  }
  if (totalWeight === 0) return null;
  return sum / totalWeight;
}

/**
 * Median across non-null models (robust to a single rain outlier).
 */
export function medianValue(values: ModelValues): NullableNumber {
  const nums: number[] = [];
  for (const id of MODEL_IDS) {
    const v = values[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      nums.push(v);
    }
  }
  if (nums.length === 0) return null;
  nums.sort((a, b) => a - b);
  const mid = Math.floor(nums.length / 2);
  if (nums.length % 2 === 1) return nums[mid];
  return (nums[mid - 1] + nums[mid]) / 2;
}

/**
 * Max across non-null models (for conservative safety fields like weather_code severity).
 */
export function maxValue(values: ModelValues): NullableNumber {
  let best: NullableNumber = null;
  for (const id of MODEL_IDS) {
    const v = values[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      if (best === null || v > best) best = v;
    }
  }
  return best;
}

/**
 * Min across non-null models (for conservative visibility).
 */
export function minValue(values: ModelValues): NullableNumber {
  let best: NullableNumber = null;
  for (const id of MODEL_IDS) {
    const v = values[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      if (best === null || v < best) best = v;
    }
  }
  return best;
}

/**
 * Select a representative WMO weather code: prefer thunderstorm/rain severity
 * when models vote rain, otherwise ECMWF -> ICON -> GFS.
 */
function pickWeatherCode(codes: ModelValues): NullableNumber {
  const valid: number[] = [];
  for (const id of MODEL_IDS) {
    const v = codes[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      valid.push(v);
    }
  }
  if (valid.length === 0) return null;
  const maxCode = Math.max(...valid);
  if (maxCode >= 95) return maxCode;
  if (codes.ecmwf !== null) return codes.ecmwf;
  if (codes.icon !== null) return codes.icon;
  if (codes.gfs !== null) return codes.gfs;
  return valid[0];
}

function countRainVotes(precip: ModelValues): { votes: number; total: number } {
  let votes = 0;
  let total = 0;
  for (const id of MODEL_IDS) {
    const v = precip[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      total += 1;
      if (v >= RAIN_VOTE_MM_THRESHOLD) votes += 1;
    }
  }
  return { votes, total };
}

function pickIsDay(isDay: ModelValues): boolean {
  const v = isDay.ecmwf ?? isDay.icon ?? isDay.gfs;
  if (v === null) return true;
  return v >= 0.5;
}

export function blendForecast(
  forecast: NormalizedForecast,
  airQuality: NormalizedAirQuality | null,
  startIsoHour?: string
): BlendedHour[] {
  const aqiByTime = new Map<string, { pm2_5: NullableNumber; us_aqi: NullableNumber }>();
  if (airQuality) {
    for (const h of airQuality.hourly) {
      aqiByTime.set(h.time, { pm2_5: h.pm2_5, us_aqi: h.us_aqi });
    }
  }

  let startIndex = 0;
  if (startIsoHour) {
    const found = forecast.hourly.findIndex((h) => h.time >= startIsoHour);
    if (found >= 0) startIndex = found;
  }

  return forecast.hourly.map((h: HourlyModelData, idx: number): BlendedHour => {
    const hoursAhead = Math.max(0, idx - startIndex);
    const { votes, total } = countRainVotes(h.precipitation);
    const aqi = aqiByTime.get(h.time);
    const agreement = computeHourlyAgreement(h.temperature_2m, h.precipitation, hoursAhead);

    return {
      time: h.time,
      hoursAhead,
      temperature: weightedMean(h.temperature_2m),
      apparentTemp: weightedMean(h.apparent_temperature),
      humidity: weightedMean(h.relative_humidity_2m),
      precipitationMm: medianValue(h.precipitation),
      rainProb: weightedMean(h.precipitation_probability),
      rainVotes: votes,
      rainModelCount: total,
      weatherCode: pickWeatherCode(h.weather_code),
      windSpeed: weightedMean(h.wind_speed_10m),
      windGusts: maxValue(h.wind_gusts_10m),
      uvIndex: weightedMean(h.uv_index),
      cape: maxValue(h.cape),
      visibility: minValue(h.visibility),
      cloudCover: weightedMean(h.cloud_cover),
      isDay: pickIsDay(h.is_day),
      pm2_5: aqi?.pm2_5 ?? null,
      usAqi: aqi?.us_aqi ?? null,
      agreement,
      models: {
        temperature: h.temperature_2m,
        precipitation: h.precipitation,
        precipitation_probability: h.precipitation_probability
      }
    };
  });
}
