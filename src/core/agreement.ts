import type { AgreementLevel, AgreementResult, ModelValues } from '../types/weather';
import { MODEL_IDS } from '../types/weather';
import { AGREEMENT_THRESHOLDS, RAIN_VOTE_MM_THRESHOLD } from './thresholds';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getValidNumbers(values: ModelValues): number[] {
  const out: number[] = [];
  for (const id of MODEL_IDS) {
    const v = values[id];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      out.push(v);
    }
  }
  return out;
}

export function getAgreementLevel(score: number | null): AgreementLevel {
  if (score === null) return 'single';
  if (score >= AGREEMENT_THRESHOLDS.high) return 'high';
  if (score >= AGREEMENT_THRESHOLDS.medium) return 'medium';
  return 'low';
}

/**
 * Exact blueprint §4.2 hourly agreement formula (0–100).
 * Measures how closely available models agree — never claims accuracy.
 */
export function computeHourlyAgreement(
  temps: ModelValues,
  precips: ModelValues,
  hoursAhead: number
): AgreementResult {
  const validTemps = getValidNumbers(temps);
  const validPrecips = getValidNumbers(precips);
  const availableModels = Math.max(validTemps.length, validPrecips.length);

  if (availableModels <= 1) {
    return {
      score: null,
      level: 'single',
      availableModels,
      tempSpread: 0,
      rainVotes: validPrecips.filter((p) => p >= RAIN_VOTE_MM_THRESHOLD).length,
      rainSplit: false,
      mmSpread: 0,
      penalties: { temp: 0, rain: 0, lead: 0 }
    };
  }

  const tempSpread =
    validTemps.length >= 2 ? Math.max(...validTemps) - Math.min(...validTemps) : 0;
  const tempPenalty = Math.min(40, tempSpread * 12);

  const nRainModels = validPrecips.length;
  const rainVotes = validPrecips.filter((p) => p >= RAIN_VOTE_MM_THRESHOLD).length;
  const rainSplit = nRainModels >= 2 && rainVotes > 0 && rainVotes < nRainModels;
  const mmSpread =
    nRainModels >= 2 ? Math.max(...validPrecips) - Math.min(...validPrecips) : 0;
  const rainPenalty = (rainSplit ? 30 : 0) + Math.min(20, mmSpread * 5);

  const clampedLead = Math.max(0, hoursAhead);
  const leadPenalty = Math.min(15, (clampedLead / 72) * 15);

  const score = Math.round(clamp(100 - tempPenalty - rainPenalty - leadPenalty, 0, 100));

  return {
    score,
    level: getAgreementLevel(score),
    availableModels,
    tempSpread: Number(tempSpread.toFixed(1)),
    rainVotes,
    rainSplit,
    mmSpread: Number(mmSpread.toFixed(1)),
    penalties: {
      temp: Number(tempPenalty.toFixed(1)),
      rain: Number(rainPenalty.toFixed(1)),
      lead: Number(leadPenalty.toFixed(1))
    }
  };
}

/**
 * Aggregate agreement for a window or day:
 * mean of hourly scores, capped at the minimum of rain-critical hours
 * (hours where any model disagrees on rain or expects >= 0.2 mm).
 */
export function aggregateAgreement(
  hours: { agreement: AgreementResult; precipitationMm: number | null }[]
): number | null {
  const scored = hours.filter((h) => h.agreement.score !== null);
  if (scored.length === 0) return null;

  const mean =
    scored.reduce((acc, h) => acc + (h.agreement.score ?? 0), 0) / scored.length;

  const rainCritical = scored.filter(
    (h) => h.agreement.rainSplit || h.agreement.rainVotes > 0 || (h.precipitationMm ?? 0) >= RAIN_VOTE_MM_THRESHOLD
  );

  if (rainCritical.length > 0) {
    const minRainScore = Math.min(...rainCritical.map((h) => h.agreement.score ?? 100));
    return Math.round(Math.min(mean, minRainScore));
  }

  return Math.round(mean);
}
