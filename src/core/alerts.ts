import type { BlendedHour, DailyModelData, WeatherAlert } from '../types/weather';
import { getBmdHeatWaveTier } from './heat';
import { getDhakaMonth } from '../i18n/numerals';
import { ALERT_THRESHOLDS } from './thresholds';
import { maxValue } from './blend';

export function detectAlerts(
  futureHours: BlendedHour[],
  daily: DailyModelData[],
  nowMonth: number = getDhakaMonth()
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const next24 = futureHours.slice(0, 24);
  const next48 = futureHours.slice(0, 48);

  if (next24.length === 0) return alerts;

  // 1. Heavy rain: >10 mm/h or >50 mm in 24h
  let maxRainHr = 0;
  let maxRainTime: string | undefined;
  let rain24hSum = 0;
  for (const h of next24) {
    const mm = h.precipitationMm ?? 0;
    rain24hSum += mm;
    if (mm > maxRainHr) {
      maxRainHr = mm;
      maxRainTime = h.time;
    }
  }
  if (
    maxRainHr > ALERT_THRESHOLDS.heavyRainHourlyMm ||
    rain24hSum > ALERT_THRESHOLDS.heavyRain24hMm
  ) {
    alerts.push({
      id: 'heavy_rain',
      type: 'heavy_rain',
      severity: 'warning',
      titleKey: 'alerts.heavyRainTitle',
      bodyKey: 'alerts.heavyRainBody',
      params: {
        max: Number(maxRainHr.toFixed(1)),
        sum: Number(rain24hSum.toFixed(0))
      },
      hourTime: maxRainTime
    });
  }

  // 2. Thunderstorm / Kalbaishakhi risk
  const isKalbaishakhiSeason = (
    ALERT_THRESHOLDS.kalbaishakhiMonths as readonly number[]
  ).includes(nowMonth);
  let maxGust = 0;
  let thunderHour: BlendedHour | null = null;
  for (const h of next24) {
    const code = h.weatherCode ?? 0;
    const gust = h.windGusts ?? 0;
    const cape = h.cape ?? 0;
    const isThunder =
      (code >= 95 && code <= 99) ||
      (isKalbaishakhiSeason &&
        cape >= ALERT_THRESHOLDS.kalbaishakhiCape &&
        gust > ALERT_THRESHOLDS.kalbaishakhiGustKmh);
    if (isThunder) {
      if (!thunderHour || gust > maxGust) {
        thunderHour = h;
      }
      maxGust = Math.max(maxGust, gust);
    }
  }
  if (thunderHour) {
    alerts.push({
      id: 'thunderstorm',
      type: 'thunderstorm',
      severity: 'danger',
      titleKey: 'alerts.thunderTitle',
      bodyKey: 'alerts.thunderBody',
      params: {
        gust: Math.round(maxGust || (thunderHour.windGusts ?? 0))
      },
      hourTime: thunderHour.time
    });
  }

  // 3. Extreme heat (apparent >= 41°C)
  let maxApparent = -Infinity;
  let heatHour: string | undefined;
  for (const h of next24) {
    const app = h.apparentTemp ?? -Infinity;
    if (app > maxApparent) {
      maxApparent = app;
      heatHour = h.time;
    }
  }
  if (maxApparent >= ALERT_THRESHOLDS.extremeHeatApparentC) {
    alerts.push({
      id: 'heat_extreme',
      type: 'heat_extreme',
      severity: 'danger',
      titleKey: 'alerts.heatExtremeTitle',
      bodyKey: 'alerts.heatExtremeBody',
      params: { val: Math.round(maxApparent) },
      hourTime: heatHour
    });
  }

  // 4. BMD heat-wave advisory (daily max >= 36°C)
  const upcomingDaily = daily.slice(0, 3);
  let maxDailyTemp = -Infinity;
  for (const d of upcomingDaily) {
    const m = maxValue(d.temperature_2m_max);
    if (m !== null && m > maxDailyTemp) {
      maxDailyTemp = m;
    }
  }
  const heatWaveTier = getBmdHeatWaveTier(
    Number.isFinite(maxDailyTemp) ? maxDailyTemp : null
  );
  if (heatWaveTier !== 'none') {
    const tierKeyMap = {
      mild: 'heat.bmdMild',
      moderate: 'heat.bmdModerate',
      severe: 'heat.bmdSevere',
      extreme: 'heat.bmdExtreme'
    } as const;
    alerts.push({
      id: 'heat_wave',
      type: 'heat_wave',
      severity: heatWaveTier === 'severe' || heatWaveTier === 'extreme' ? 'danger' : 'warning',
      titleKey: 'alerts.heatWaveTitle',
      bodyKey: 'alerts.heatWaveBody',
      params: { val: Math.round(maxDailyTemp), tierKey: tierKeyMap[heatWaveTier] }
    });
  }

  // 5. Poor air quality (US AQI > 150)
  let maxAqi = 0;
  let aqiHour: string | undefined;
  for (const h of next24) {
    const aqi = h.usAqi ?? 0;
    if (aqi > maxAqi) {
      maxAqi = aqi;
      aqiHour = h.time;
    }
  }
  if (maxAqi > ALERT_THRESHOLDS.aqiUnhealthy) {
    alerts.push({
      id: 'poor_air',
      type: 'poor_air',
      severity: maxAqi > ALERT_THRESHOLDS.aqiVeryUnhealthy ? 'danger' : 'warning',
      titleKey: 'alerts.poorAirTitle',
      bodyKey: 'alerts.poorAirBody',
      params: { aqi: Math.round(maxAqi) },
      hourTime: aqiHour
    });
  }

  // 6. Fog (visibility < 1000 m or WMO 45/48)
  let minVis = Infinity;
  let fogHour: string | undefined;
  for (const h of next48) {
    const vis = h.visibility ?? Infinity;
    const code = h.weatherCode ?? 0;
    const isFog = vis < ALERT_THRESHOLDS.fogVisibilityM || code === 45 || code === 48;
    if (isFog && vis < minVis) {
      minVis = vis;
      fogHour = h.time;
    } else if (isFog && !fogHour) {
      fogHour = h.time;
    }
  }
  if (fogHour) {
    alerts.push({
      id: 'fog',
      type: 'fog',
      severity: 'info',
      titleKey: 'alerts.fogTitle',
      bodyKey: 'alerts.fogBody',
      params: { vis: Number.isFinite(minVis) ? Math.round(minVis) : 1000 },
      hourTime: fogHour
    });
  }

  return alerts;
}
