export type ModelId = 'ecmwf' | 'gfs' | 'icon';

export const MODEL_IDS: readonly ModelId[] = ['ecmwf', 'gfs', 'icon'] as const;

export const API_MODEL_MAP: Record<ModelId, string> = {
  ecmwf: 'ecmwf_ifs025',
  gfs: 'gfs_seamless',
  icon: 'icon_seamless'
};

export type ModelValues<T = number> = Record<ModelId, T | null>;

export type NullableNumber = number | null;

export interface HourlyModelData {
  time: string; // ISO local Asia/Dhaka string e.g. "2026-12-18T14:00"
  temperature_2m: ModelValues;
  apparent_temperature: ModelValues;
  relative_humidity_2m: ModelValues;
  precipitation: ModelValues;
  precipitation_probability: ModelValues;
  weather_code: ModelValues;
  wind_speed_10m: ModelValues;
  wind_gusts_10m: ModelValues;
  uv_index: ModelValues;
  cape: ModelValues;
  visibility: ModelValues;
  cloud_cover: ModelValues;
  is_day: ModelValues;
}

export interface DailyModelData {
  date: string; // "2026-12-18"
  sunrise: string | null;
  sunset: string | null;
  temperature_2m_max: ModelValues;
  temperature_2m_min: ModelValues;
  precipitation_sum: ModelValues;
  uv_index_max: ModelValues;
}

export interface NormalizedForecast {
  latitude: number;
  longitude: number;
  fetchedAt: number;
  hourly: HourlyModelData[];
  daily: DailyModelData[];
}

export interface HourlyAirQuality {
  time: string;
  pm2_5: NullableNumber;
  pm10: NullableNumber;
  us_aqi: NullableNumber;
}

export interface NormalizedAirQuality {
  fetchedAt: number;
  current: {
    pm2_5: NullableNumber;
    us_aqi: NullableNumber;
  };
  hourly: HourlyAirQuality[];
}

export interface BlendedHour {
  time: string;
  hoursAhead: number;
  temperature: NullableNumber;
  apparentTemp: NullableNumber;
  humidity: NullableNumber;
  precipitationMm: NullableNumber;
  rainProb: NullableNumber;
  rainVotes: number;
  rainModelCount: number;
  weatherCode: NullableNumber;
  windSpeed: NullableNumber;
  windGusts: NullableNumber;
  uvIndex: NullableNumber;
  cape: NullableNumber;
  visibility: NullableNumber;
  cloudCover: NullableNumber;
  isDay: boolean;
  pm2_5: NullableNumber;
  usAqi: NullableNumber;
  agreement: AgreementResult;
  models: {
    temperature: ModelValues;
    precipitation: ModelValues;
    precipitation_probability: ModelValues;
  };
}

export type AgreementLevel = 'high' | 'medium' | 'low' | 'single';

export interface AgreementResult {
  score: number | null; // null if only 1 (or 0) model available
  level: AgreementLevel;
  availableModels: number;
  tempSpread: number;
  rainVotes: number;
  rainSplit: boolean;
  mmSpread: number;
  penalties: {
    temp: number;
    rain: number;
    lead: number;
  };
}

export type ActivityId = 'commute' | 'heat' | 'air' | 'fieldwork' | 'ferry';

export type WindowStatus = 'GO' | 'WAIT' | 'AVOID';

export interface TimeWindow {
  startTime: string;
  endTime: string; // exclusive end hour label or last hour inclusive + 1h
  hours: number;
  status: WindowStatus;
  avgRisk: number;
  avgAgreement: number | null;
}

export interface ActivityPlan {
  id: ActivityId;
  bestWindow: TimeWindow | null;
  worstWindow: TimeWindow | null;
  windows: TimeWindow[];
  hourlyRisks: { time: string; risk: number; status: WindowStatus }[];
  adviceKey: string;
  adviceParams: Record<string, string | number>;
}

export type AlertSeverity = 'danger' | 'warning' | 'info';

export type AlertType =
  | 'heavy_rain'
  | 'thunderstorm'
  | 'heat_extreme'
  | 'heat_wave'
  | 'poor_air'
  | 'fog';

export interface WeatherAlert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  titleKey: string;
  bodyKey: string;
  params: Record<string, string | number>;
  hourTime?: string;
}

export type HeatTier = 'normal' | 'caution' | 'risk' | 'danger';
export type BmdHeatWaveTier = 'none' | 'mild' | 'moderate' | 'severe' | 'extreme';

export interface Division {
  id: string;
  bn: string;
  en: string;
}

export interface District {
  id: string;
  bn: string;
  en: string;
  division: string;
  lat: number;
  lon: number;
}

export interface SelectedLocation {
  districtId: string;
  lat: number;
  lon: number;
  isGps: boolean;
  placeLabelBn?: string | null;
  placeLabelEn?: string | null;
}

export interface CachedLocationWeather {
  key: string;
  forecast: NormalizedForecast;
  airQuality: NormalizedAirQuality | null;
  savedAt: number;
}

export type Lang = 'bn' | 'en';
export type TempUnit = 'C' | 'F';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
  theme: ThemeMode;
  largeText: boolean;
}

export type TabId = 'today' | 'when' | 'days' | 'models' | 'settings';
