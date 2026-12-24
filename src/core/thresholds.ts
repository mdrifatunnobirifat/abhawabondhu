import type { ActivityId, ModelId } from '../types/weather';

/**
 * Starting model weights (ECMWF prioritized; tune later with local validation).
 */
export const MODEL_WEIGHTS: Record<ModelId, number> = {
  ecmwf: 0.45,
  icon: 0.30,
  gfs: 0.25
};

/** Precipitation (mm/h) above which a model counts as voting "rain". */
export const RAIN_VOTE_MM_THRESHOLD = 0.2;

/** Agreement level thresholds (0-100). */
export const AGREEMENT_THRESHOLDS = {
  high: 75,
  medium: 45
} as const;

/** Activity risk weights (lower risk score = better). */
export const ACTIVITY_WEIGHTS: Record<ActivityId, Record<string, number>> = {
  commute: { rain: 0.4, thunder: 0.25, gusts: 0.15, heat: 0.1, aqi: 0.1 },
  heat: { apparent: 0.6, uv: 0.4 },
  air: { pm25: 0.7, aqi: 0.3 },
  fieldwork: { rain: 0.35, heat: 0.3, thunder: 0.2, wind: 0.15 },
  ferry: { gusts: 0.45, thunder: 0.35, visibility: 0.2 }
};

/** Risk score thresholds mapping 0-100 risk to GO / WAIT / AVOID. */
export const WINDOW_RISK_THRESHOLDS = {
  goMax: 30, // < 30 => GO
  waitMax: 60 // 30..60 => WAIT, > 60 => AVOID
} as const;

/** Minimum consecutive GO window length (hours). */
export const MIN_GO_WINDOW_HOURS: Record<ActivityId, number> = {
  commute: 1, // blueprint: 30 min (hourly API => 1h min)
  heat: 2,
  air: 2,
  fieldwork: 2,
  ferry: 2
};

/** Heat stress tiers based on apparent temperature (°C). */
export const HEAT_STRESS_THRESHOLDS = {
  caution: 32,
  risk: 38,
  danger: 41
} as const;

/**
 * Official BMD (Bangladesh Meteorological Department) heat-wave thresholds
 * based on daily maximum air temperature (°C).
 * - Mild: 36.0 to <38.0
 * - Moderate: 38.0 to <40.0
 * - Severe: 40.0 to <42.0
 * - Very Severe / Extreme: >=42.0
 */
export const BMD_HEAT_WAVE_THRESHOLDS = {
  mild: 36,
  moderate: 38,
  severe: 40,
  extreme: 42
} as const;

/** Model-derived alert thresholds. */
export const ALERT_THRESHOLDS = {
  heavyRainHourlyMm: 10,
  heavyRain24hMm: 50,
  kalbaishakhiGustKmh: 50,
  kalbaishakhiCape: 1000,
  kalbaishakhiMonths: [3, 4, 5],
  extremeHeatApparentC: 41,
  heatCautionApparentC: 36,
  aqiUnhealthy: 150,
  aqiVeryUnhealthy: 200,
  fogVisibilityM: 1000
} as const;

/** US AQI category cutoffs. */
export const US_AQI_TIERS = {
  good: 50,
  moderate: 100,
  sensitive: 150,
  unhealthy: 200,
  veryUnhealthy: 300
} as const;

/** Cache TTL in milliseconds (30 minutes). */
export const FORECAST_CACHE_TTL_MS = 30 * 60 * 1000;

/** Max favorite districts saved locally. */
export const MAX_FAVORITES = 5;

/** BMD official portal URL (link-out only). */
export const BMD_OFFICIAL_URL = 'https://bmd.gov.bd/';
