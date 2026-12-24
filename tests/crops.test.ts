import { describe, expect, it } from 'vitest';
import type { BlendedHour, DailyModelData, District } from '../src/types/weather';
import { getCropAdvice } from '../src/core/crops';
import { computeHourlyAgreement } from '../src/core/agreement';

const naogaon: District = {
  id: 'naogaon',
  bn: 'নওগাঁ',
  en: 'Naogaon',
  division: 'rajshahi',
  lat: 24.7936,
  lon: 88.9318
};

const sylhet: District = {
  id: 'sylhet',
  bn: 'সিলেট',
  en: 'Sylhet',
  division: 'sylhet',
  lat: 24.8949,
  lon: 91.8687
};

function makeHour(overrides: Partial<BlendedHour> = {}): BlendedHour {
  return {
    time: '2026-12-18T12:00',
    hoursAhead: 0,
    temperature: 22,
    apparentTemp: 22,
    humidity: 60,
    precipitationMm: 0,
    rainProb: 0,
    rainVotes: 0,
    rainModelCount: 3,
    weatherCode: 0,
    windSpeed: 8,
    windGusts: 12,
    uvIndex: 4,
    cape: 50,
    visibility: 6000,
    cloudCover: 10,
    isDay: true,
    pm2_5: 30,
    usAqi: 120,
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

const dryDaily: DailyModelData[] = [
  {
    date: '2026-12-18',
    sunrise: '2026-12-18T06:35',
    sunset: '2026-12-18T17:15',
    temperature_2m_max: { ecmwf: 24, gfs: 24, icon: 24 },
    temperature_2m_min: { ecmwf: 12, gfs: 12, icon: 12 },
    precipitation_sum: { ecmwf: 0, gfs: 0, icon: 0 },
    uv_index_max: { ecmwf: 5, gfs: 5, icon: 5 }
  }
];

describe('seasonal crop & farming advice', () => {
  it('recommends January crops and Barind guidance for Naogaon in December', () => {
    const advice = getCropAdvice(
      naogaon,
      [makeHour({ temperature: 11, visibility: 900, weatherCode: 45 })],
      dryDaily,
      12
    );
    expect(advice.nextMonthBn).toBe('জানুয়ারি');
    expect(advice.nextMonthCropsBn.some((c) => c.includes('বোরো'))).toBe(true);
    expect(advice.regionalNoteBn).toContain('বরেন্দ্র');
    expect(advice.weatherTipsBn.some((t) => t.includes('কুয়াশা'))).toBe(true);
  });

  it('gives mango storm note for Naogaon in April', () => {
    const advice = getCropAdvice(
      naogaon,
      [makeHour({ precipitationMm: 4, rainProb: 80, windGusts: 48 })],
      dryDaily,
      4
    );
    expect(advice.regionalNoteBn).toContain('আমের');
    expect(advice.weatherTipsBn.some((t) => t.includes('স্প্রে'))).toBe(true);
    expect(advice.weatherTipsBn.some((t) => t.includes('মাচা'))).toBe(true);
  });

  it('gives haor flash-flood Boro note for Sylhet in April', () => {
    const advice = getCropAdvice(sylhet, [makeHour()], dryDaily, 4);
    expect(advice.regionalNoteBn).toContain('হাওর');
  });
});
