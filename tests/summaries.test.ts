import { describe, expect, it } from 'vitest';
import type { BlendedHour } from '../src/types/weather';
import { generateSummary } from '../src/i18n/summaries';
import { computeHourlyAgreement } from '../src/core/agreement';

function hour(day: number, hr: number, overrides: Partial<BlendedHour> = {}): BlendedHour {
  return {
    time: `2026-12-${String(day).padStart(2, '0')}T${String(hr).padStart(2, '0')}:00`,
    hoursAhead: 0,
    temperature: 22,
    apparentTemp: 22,
    humidity: 55,
    precipitationMm: 0,
    rainProb: 0,
    rainVotes: 0,
    rainModelCount: 3,
    weatherCode: 0,
    windSpeed: 8,
    windGusts: 12,
    uvIndex: hr >= 7 && hr <= 16 ? 5 : 0,
    cape: 50,
    visibility: 8000,
    cloudCover: 10,
    isDay: hr >= 6 && hr <= 17,
    pm2_5: 30,
    usAqi: 185, // even with high AQI, rain/sun verdict stays crystal clear!
    agreement: computeHourlyAgreement(
      { ecmwf: 22, gfs: 22, icon: 22 },
      { ecmwf: 0, gfs: 0, icon: 0 },
      0
    ),
    models: {
      temperature: { ecmwf: 22, gfs: 22, icon: 22 },
      precipitation: { ecmwf: 0, gfs: 0, icon: 0 },
      precipitation_probability: { ecmwf: 0, gfs: 0, icon: 0 }
    },
    ...overrides
  };
}

describe('simple Bangla weather verdict', () => {
  it('says আজকে বৃষ্টি হবে না on a dry sunny day even when AQI is high', () => {
    const hours = Array.from({ length: 18 }, (_, i) => hour(18, 6 + i));
    const res = generateSummary(hours, 'bn');
    expect(res.headline).toBe('আজকে বৃষ্টি হবে না');
    expect(res.text).toContain('রোদ');
    expect(res.willRain).toBe(false);
  });

  it('says সকালে রোদ থাকবে, তবে বিকেলে বৃষ্টি হতে পারে when afternoon rains', () => {
    const hours = Array.from({ length: 18 }, (_, i) => {
      const hr = 6 + i;
      return hr >= 15 && hr <= 17
        ? hour(18, hr, { precipitationMm: 2.5, rainProb: 80, cloudCover: 90, weatherCode: 61 })
        : hour(18, hr);
    });
    const res = generateSummary(hours, 'bn');
    expect(res.headline).toBe('আজকে বৃষ্টি হবে');
    expect(res.text).toContain('সকালে রোদ থাকবে');
    expect(res.text).toContain('বিকেলে');
    expect(res.willRain).toBe(true);
  });

  it('shifts cleanly to আগামীকাল when viewed late at night (e.g. 11 PM)', () => {
    const hours = [
      hour(18, 23),
      ...Array.from({ length: 24 }, (_, i) => hour(19, i))
    ];
    const res = generateSummary(hours, 'bn');
    expect(res.isTomorrow).toBe(true);
    expect(res.headline).toBe('আগামীকাল বৃষ্টি হবে না');
    expect(res.text).toContain('রোদ');
  });
});
