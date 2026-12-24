import { describe, expect, it } from 'vitest';
import type { BlendedHour, DailyModelData } from '../src/types/weather';
import { detectAlerts } from '../src/core/alerts';
import { computeHourlyAgreement } from '../src/core/agreement';

function baseHour(overrides: Partial<BlendedHour> = {}): BlendedHour {
  return {
    time: '2026-04-15T15:00',
    hoursAhead: 0,
    temperature: 30,
    apparentTemp: 32,
    humidity: 60,
    precipitationMm: 0,
    rainProb: 0,
    rainVotes: 0,
    rainModelCount: 3,
    weatherCode: 0,
    windSpeed: 10,
    windGusts: 15,
    uvIndex: 5,
    cape: 200,
    visibility: 8000,
    cloudCover: 10,
    isDay: true,
    pm2_5: 20,
    usAqi: 60,
    agreement: computeHourlyAgreement(
      { ecmwf: 30, gfs: 30, icon: 30 },
      { ecmwf: 0, gfs: 0, icon: 0 },
      0
    ),
    models: {
      temperature: { ecmwf: 30, gfs: 30, icon: 30 },
      precipitation: { ecmwf: 0, gfs: 0, icon: 0 },
      precipitation_probability: { ecmwf: 0, gfs: 0, icon: 0 }
    },
    ...overrides
  };
}

const calmDaily: DailyModelData[] = [
  {
    date: '2026-04-15',
    sunrise: '2026-04-15T05:35',
    sunset: '2026-04-15T18:20',
    temperature_2m_max: { ecmwf: 32, gfs: 32, icon: 32 },
    temperature_2m_min: { ecmwf: 24, gfs: 24, icon: 24 },
    precipitation_sum: { ecmwf: 0, gfs: 0, icon: 0 },
    uv_index_max: { ecmwf: 8, gfs: 8, icon: 8 }
  }
];

describe('alert detection', () => {
  it('triggers heavy rain, Kalbaishakhi, extreme heat, poor air, fog, and BMD heat wave', () => {
    const hours = [
      baseHour({
        precipitationMm: 14,
        cape: 1800,
        windGusts: 58,
        apparentTemp: 43,
        usAqi: 215,
        visibility: 600
      })
    ];
    const hotDaily: DailyModelData[] = [
      {
        ...calmDaily[0],
        temperature_2m_max: { ecmwf: 40.5, gfs: 39, icon: 38.5 }
      }
    ];
    const alerts = detectAlerts(hours, hotDaily, 4); // April (Kalbaishakhi season)
    const types = alerts.map((a) => a.type);
    expect(types).toContain('heavy_rain');
    expect(types).toContain('thunderstorm');
    expect(types).toContain('heat_extreme');
    expect(types).toContain('heat_wave');
    expect(types).toContain('poor_air');
    expect(types).toContain('fog');
  });

  it('does not trigger alerts on calm conditions', () => {
    const alerts = detectAlerts([baseHour()], calmDaily, 12);
    expect(alerts).toHaveLength(0);
  });
});
