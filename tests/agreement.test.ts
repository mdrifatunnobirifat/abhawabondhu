import { describe, expect, it } from 'vitest';
import {
  aggregateAgreement,
  computeHourlyAgreement
} from '../src/core/agreement';

describe('agreement score', () => {
  it('scores high when all 3 models closely agree', () => {
    const res = computeHourlyAgreement(
      { ecmwf: 30, gfs: 30.5, icon: 30.2 },
      { ecmwf: 0, gfs: 0, icon: 0 },
      0
    );
    expect(res.score).toBeGreaterThanOrEqual(90);
    expect(res.level).toBe('high');
    expect(res.rainSplit).toBe(false);
    expect(res.availableModels).toBe(3);
  });

  it('penalizes heavily on rain split and precipitation spread', () => {
    const res = computeHourlyAgreement(
      { ecmwf: 31, gfs: 29, icon: 30 },
      { ecmwf: 0, gfs: 4.5, icon: 0.1 },
      6
    );
    expect(res.rainSplit).toBe(true);
    expect(res.rainVotes).toBe(1);
    expect(res.score).toBeLessThan(50);
  });

  it('handles missing model cleanly', () => {
    const twoModels = computeHourlyAgreement(
      { ecmwf: 28, gfs: 28.4, icon: null },
      { ecmwf: 0, gfs: 0, icon: null },
      0
    );
    expect(twoModels.availableModels).toBe(2);
    expect(twoModels.score).toBeGreaterThanOrEqual(90);

    const oneModel = computeHourlyAgreement(
      { ecmwf: 28, gfs: null, icon: null },
      { ecmwf: 0, gfs: null, icon: null },
      0
    );
    expect(oneModel.score).toBeNull();
    expect(oneModel.level).toBe('single');
  });

  it('caps aggregated agreement at minimum of rain-critical hours', () => {
    const dryAgree = computeHourlyAgreement(
      { ecmwf: 30, gfs: 30, icon: 30 },
      { ecmwf: 0, gfs: 0, icon: 0 },
      0
    );
    const rainSplit = computeHourlyAgreement(
      { ecmwf: 30, gfs: 32, icon: 31 },
      { ecmwf: 0, gfs: 5, icon: 0 },
      0
    );
    const agg = aggregateAgreement([
      { agreement: dryAgree, precipitationMm: 0 },
      { agreement: dryAgree, precipitationMm: 0 },
      { agreement: rainSplit, precipitationMm: 1 }
    ]);
    expect(agg).toBe(rainSplit.score);
  });
});
