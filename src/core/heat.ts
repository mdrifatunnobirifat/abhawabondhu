import type { BmdHeatWaveTier, HeatTier } from '../types/weather';
import { BMD_HEAT_WAVE_THRESHOLDS, HEAT_STRESS_THRESHOLDS } from './thresholds';

export function getHeatStressTier(apparentTempC: number | null | undefined): HeatTier {
  if (apparentTempC === null || apparentTempC === undefined) return 'normal';
  if (apparentTempC >= HEAT_STRESS_THRESHOLDS.danger) return 'danger';
  if (apparentTempC >= HEAT_STRESS_THRESHOLDS.risk) return 'risk';
  if (apparentTempC >= HEAT_STRESS_THRESHOLDS.caution) return 'caution';
  return 'normal';
}

export function getBmdHeatWaveTier(maxTempC: number | null | undefined): BmdHeatWaveTier {
  if (maxTempC === null || maxTempC === undefined) return 'none';
  if (maxTempC >= BMD_HEAT_WAVE_THRESHOLDS.extreme) return 'extreme';
  if (maxTempC >= BMD_HEAT_WAVE_THRESHOLDS.severe) return 'severe';
  if (maxTempC >= BMD_HEAT_WAVE_THRESHOLDS.moderate) return 'moderate';
  if (maxTempC >= BMD_HEAT_WAVE_THRESHOLDS.mild) return 'mild';
  return 'none';
}

/**
 * Optional NWS Rothfusz heat-index cross-check (°C).
 * Valid when air temperature >= 27°C and relative humidity >= 40%.
 */
export function computeHeatIndexC(tempC: number, humidityPct: number): number | null {
  if (tempC < 27 || humidityPct < 40) return null;
  const T = (tempC * 9) / 5 + 32;
  const R = humidityPct;
  const hiF =
    -42.379 +
    2.04901523 * T +
    10.14333127 * R -
    0.22475541 * T * R -
    0.00683783 * T * T -
    0.05481717 * R * R +
    0.00122874 * T * T * R +
    0.00085282 * T * R * R -
    0.00000199 * T * T * R * R;
  return ((hiF - 32) * 5) / 9;
}

export function getAqiCategoryKey(usAqi: number | null | undefined): string {
  if (usAqi === null || usAqi === undefined) return 'aqi.moderate';
  if (usAqi <= 50) return 'aqi.good';
  if (usAqi <= 100) return 'aqi.moderate';
  if (usAqi <= 150) return 'aqi.sensitive';
  if (usAqi <= 200) return 'aqi.unhealthy';
  if (usAqi <= 300) return 'aqi.veryUnhealthy';
  return 'aqi.hazardous';
}
