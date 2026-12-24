import type {
  ActivityId,
  ActivityPlan,
  BlendedHour,
  TimeWindow,
  WindowStatus
} from '../types/weather';
import { aggregateAgreement } from './agreement';
import {
  ACTIVITY_WEIGHTS,
  MIN_GO_WINDOW_HOURS,
  WINDOW_RISK_THRESHOLDS
} from './thresholds';

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function normLinear(value: number | null, low: number, high: number, fallback = 20): number {
  if (value === null || !Number.isFinite(value)) return fallback;
  return clamp(((value - low) / (high - low)) * 100);
}

function thunderRisk(h: BlendedHour): number {
  const code = h.weatherCode ?? 0;
  if (code >= 95) return 100;
  if (code >= 80 && (h.windGusts ?? 0) >= 35) return 65;
  if ((h.cape ?? 0) >= 1500 && (h.windGusts ?? 0) >= 40) return 75;
  if ((h.cape ?? 0) >= 1000) return 40;
  return 0;
}

function rainRisk(h: BlendedHour): number {
  const mm = h.precipitationMm ?? 0;
  const prob = h.rainProb ?? (h.rainModelCount > 0 ? (h.rainVotes / h.rainModelCount) * 100 : 0);
  const mmScore = mm <= 0.1 ? 0 : normLinear(mm, 0.2, 8, 0);
  const probScore = normLinear(prob, 15, 85, 0) * 0.7;
  return clamp(Math.max(mmScore, probScore));
}

export function computeActivityHourRisk(activity: ActivityId, h: BlendedHour): number {
  const w = ACTIVITY_WEIGHTS[activity];
  const rRain = rainRisk(h);
  const rThunder = thunderRisk(h);
  const rGusts = normLinear(h.windGusts, 15, 55, 10);
  const rWind = normLinear(h.windSpeed, 12, 40, 10);
  const rHeat = normLinear(h.apparentTemp ?? h.temperature, 30, 42, 15);
  const rUv = normLinear(h.uvIndex, 3, 10, 0);
  const rPm25 = normLinear(h.pm2_5, 15, 150, 20);
  const rAqi = normLinear(h.usAqi, 50, 220, 20);
  const rVis = clamp(100 - normLinear(h.visibility, 300, 4000, 90));

  switch (activity) {
    case 'commute':
      return clamp(
        rRain * w.rain +
          rThunder * w.thunder +
          rGusts * w.gusts +
          rHeat * w.heat +
          rAqi * w.aqi
      );
    case 'heat':
      return clamp(rHeat * w.apparent + rUv * w.uv);
    case 'air':
      return clamp(rPm25 * w.pm25 + rAqi * w.aqi);
    case 'fieldwork':
      return clamp(
        rRain * w.rain +
          rHeat * w.heat +
          rThunder * w.thunder +
          rWind * w.wind
      );
    case 'ferry':
      return clamp(
        rGusts * w.gusts +
          rThunder * w.thunder +
          rVis * w.visibility
      );
  }
}

export function riskToStatus(risk: number): WindowStatus {
  if (risk < WINDOW_RISK_THRESHOLDS.goMax) return 'GO';
  if (risk <= WINDOW_RISK_THRESHOLDS.waitMax) return 'WAIT';
  return 'AVOID';
}

function addOneHourIso(isoLocal: string): string {
  const d = new Date(`${isoLocal}:00+06:00`);
  d.setHours(d.getHours() + 1);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:00`;
}

/**
 * 1-hour moving average smoothing (average of [i-1, i, i+1] where available,
 * with center weighted 0.5 and neighbors 0.25 each to prevent flicker).
 */
function smoothRisks(raw: number[]): number[] {
  if (raw.length <= 2) return raw;
  return raw.map((val, i) => {
    const prev = i > 0 ? raw[i - 1] : val;
    const next = i < raw.length - 1 ? raw[i + 1] : val;
    return prev * 0.25 + val * 0.5 + next * 0.25;
  });
}

export const ALL_ACTIVITIES: readonly ActivityId[] = [
  'commute',
  'heat',
  'air',
  'fieldwork',
  'ferry'
] as const;

export const DAYLIGHT_ONLY_ACTIVITIES = new Set<ActivityId>(['fieldwork']);

export function buildActivityPlan(
  activity: ActivityId,
  futureHours: BlendedHour[]
): ActivityPlan {
  const horizon = futureHours.slice(0, 72);
  const eligible = DAYLIGHT_ONLY_ACTIVITIES.has(activity)
    ? horizon.filter((h) => h.isDay)
    : horizon;

  if (eligible.length === 0) {
    return {
      id: activity,
      bestWindow: null,
      worstWindow: null,
      windows: [],
      hourlyRisks: [],
      adviceKey: 'when.advice.allCaution',
      adviceParams: {}
    };
  }

  const rawRisks = eligible.map((h) => computeActivityHourRisk(activity, h));
  const smoothed = smoothRisks(rawRisks);

  const hourlyRisks = eligible.map((h, i) => ({
    time: h.time,
    risk: Math.round(smoothed[i]),
    status: riskToStatus(smoothed[i])
  }));

  // Merge adjacent hours with the same status (and contiguous in time for daylight activities)
  const windows: TimeWindow[] = [];
  let bucket: { hour: BlendedHour; risk: number; status: WindowStatus }[] = [];

  const flush = () => {
    if (bucket.length === 0) return;
    const status = bucket[0].status;
    const avgRisk = Math.round(bucket.reduce((s, b) => s + b.risk, 0) / bucket.length);
    const avgAgreement = aggregateAgreement(bucket.map((b) => b.hour));
    windows.push({
      startTime: bucket[0].hour.time,
      endTime: addOneHourIso(bucket[bucket.length - 1].hour.time),
      hours: bucket.length,
      status,
      avgRisk,
      avgAgreement
    });
    bucket = [];
  };

  for (let i = 0; i < eligible.length; i++) {
    const item = { hour: eligible[i], risk: smoothed[i], status: hourlyRisks[i].status };
    if (bucket.length === 0) {
      bucket.push(item);
      continue;
    }
    const prev = bucket[bucket.length - 1];
    const gapHours = item.hour.hoursAhead - prev.hour.hoursAhead;
    if (item.status === prev.status && gapHours <= 1) {
      bucket.push(item);
    } else {
      flush();
      bucket.push(item);
    }
  }
  flush();

  const minGo = MIN_GO_WINDOW_HOURS[activity];
  const validGoWindows = windows.filter((w) => w.status === 'GO' && w.hours >= minGo);
  const avoidWindows = windows.filter((w) => w.status === 'AVOID');

  // Prefer the soonest strong GO window (lowest risk among ties, slight bias to earlier)
  const bestWindow =
    validGoWindows.length > 0
      ? [...validGoWindows].sort((a, b) => a.avgRisk - b.avgRisk || b.hours - a.hours)[0]
      : null;

  const worstWindow =
    avoidWindows.length > 0
      ? [...avoidWindows].sort((a, b) => b.avgRisk - a.avgRisk || b.hours - a.hours)[0]
      : null;

  let adviceKey = 'when.advice.allCaution';
  if (bestWindow && bestWindow.hours === eligible.length) {
    adviceKey = 'when.advice.allGood';
  } else if (worstWindow && worstWindow.hours === eligible.length) {
    adviceKey = 'when.advice.allAvoid';
  } else if (bestWindow) {
    adviceKey = 'when.advice.bestAt';
  } else if (worstWindow) {
    adviceKey = 'when.advice.avoidAt';
  }

  return {
    id: activity,
    bestWindow,
    worstWindow,
    windows,
    hourlyRisks,
    adviceKey,
    adviceParams: {}
  };
}

export function buildAllActivityPlans(futureHours: BlendedHour[]): ActivityPlan[] {
  return ALL_ACTIVITIES.map((id) => buildActivityPlan(id, futureHours));
}
