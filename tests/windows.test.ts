import { describe, expect, it } from 'vitest';
import type { BlendedHour } from '../src/types/weather';
import { buildActivityPlan, buildAllActivityPlans } from '../src/core/windows';
import { computeHourlyAgreement } from '../src/core/agreement';

function makeHour(index: number, overrides: Partial<BlendedHour> = {}): BlendedHour {
  const day = Math.floor(index / 24) + 1;
  const hr = index % 24;
  const iso = `2026-06-${String(day).padStart(2, '0')}T${String(hr).padStart(2, '0')}:00`;
  return {
    time: iso,
    hoursAhead: index,
    temperature: 28,
    apparentTemp: 30,
    humidity: 55,
    precipitationMm: 0,
    rainProb: 5,
    rainVotes: 0,
    rainModelCount: 3,
    weatherCode: 1,
    windSpeed: 10,
    windGusts: 15,
    uvIndex: hr >= 7 && hr <= 17 ? 5 : 0,
    cape: 100,
    visibility: 10000,
    cloudCover: 20,
    isDay: hr >= 6 && hr <= 18,
    pm2_5: 18,
    usAqi: 55,
    agreement: computeHourlyAgreement(
      { ecmwf: 28, gfs: 28, icon: 28 },
      { ecmwf: 0, gfs: 0, icon: 0 },
      index
    ),
    models: {
      temperature: { ecmwf: 28, gfs: 28, icon: 28 },
      precipitation: { ecmwf: 0, gfs: 0, icon: 0 },
      precipitation_probability: { ecmwf: 5, gfs: 5, icon: 5 }
    },
    ...overrides
  };
}

describe('activity window scorer', () => {
  it('returns plans for all 5 activities on a dry calm day', () => {
    const hours = Array.from({ length: 48 }, (_, i) => makeHour(i));
    const plans = buildAllActivityPlans(hours);
    expect(plans).toHaveLength(5);
    expect(plans.map((p) => p.id)).not.toContain('laundry');
    for (const p of plans) {
      expect(p.bestWindow).not.toBeNull();
      expect(p.bestWindow?.status).toBe('GO');
    }
  });

  it('excludes night hours for fieldwork', () => {
    const hours = Array.from({ length: 24 }, (_, i) => makeHour(i));
    const fieldwork = buildActivityPlan('fieldwork', hours);
    const hasNight = fieldwork.hourlyRisks.some((s) => {
      const h = Number(s.time.slice(11, 13));
      return h < 6 || h > 18;
    });
    expect(hasNight).toBe(false);
  });

  it('flags storm hours as AVOID for ferry and commute', () => {
    const hours = Array.from({ length: 24 }, (_, i) =>
      i >= 12 && i <= 16
        ? makeHour(i, {
            weatherCode: 95,
            precipitationMm: 12,
            rainProb: 95,
            windGusts: 60,
            visibility: 800
          })
        : makeHour(i)
    );
    const ferry = buildActivityPlan('ferry', hours);
    const commute = buildActivityPlan('commute', hours);
    expect(ferry.worstWindow?.status).toBe('AVOID');
    expect(commute.worstWindow?.status).toBe('AVOID');
  });
});
