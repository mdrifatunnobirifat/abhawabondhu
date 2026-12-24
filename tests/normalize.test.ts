import { describe, expect, it } from 'vitest';
import { normalizeForecastResponse } from '../src/api/normalize';
import { weightedMean, medianValue } from '../src/core/blend';

describe('Open-Meteo multi-model normalizer & blending', () => {
  it('maps suffixed keys and handles null values per model', () => {
    const normalized = normalizeForecastResponse({
      latitude: 23.81,
      longitude: 90.41,
      hourly: {
        time: ['2026-06-01T12:00'],
        temperature_2m_ecmwf_ifs025: [33],
        temperature_2m_gfs_seamless: [35],
        temperature_2m_icon_seamless: [null],
        precipitation_ecmwf_ifs025: [0.0],
        precipitation_gfs_seamless: [4.2],
        precipitation_icon_seamless: [0.8],
        precipitation_probability_ecmwf_ifs025: [null],
        precipitation_probability_gfs_seamless: [70],
        precipitation_probability_icon_seamless: [null]
      },
      daily: {
        time: ['2026-06-01'],
        sunrise: ['2026-06-01T05:11'],
        sunset: ['2026-06-01T18:42'],
        temperature_2m_max_ecmwf_ifs025: [34]
      }
    });

    const h = normalized.hourly[0];
    expect(h.temperature_2m).toEqual({ ecmwf: 33, gfs: 35, icon: null });
    expect(h.precipitation_probability).toEqual({ ecmwf: null, gfs: 70, icon: null });

    // Weighted mean renormalized over ecmwf (0.45) and gfs (0.25)
    const mean = weightedMean(h.temperature_2m);
    expect(mean).toBeCloseTo((33 * 0.45 + 35 * 0.25) / 0.7, 3);

    // Median precipitation is robust to outlier 4.2
    expect(medianValue(h.precipitation)).toBe(0.8);
  });
});
