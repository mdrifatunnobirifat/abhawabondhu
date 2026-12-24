import { describe, expect, it } from 'vitest';
import { isUpdateAvailable } from '../src/utils/appUpdate';

describe('appUpdate version checks', () => {
  it('detects newer GitHub Actions build number', () => {
    expect(isUpdateAvailable({ buildNumber: 6, commit: 'abc1234' }, 5, 'old5678')).toBe(true);
  });

  it('returns false when already on latest build and commit', () => {
    expect(isUpdateAvailable({ buildNumber: 5, commit: 'abc1234' }, 5, 'abc1234')).toBe(false);
    expect(isUpdateAvailable({ buildNumber: 4, commit: 'old5678' }, 5, 'abc1234')).toBe(false);
  });

  it('does not trigger false updates in local dev mode (build 0)', () => {
    expect(isUpdateAvailable({ buildNumber: 10, commit: 'abc1234' }, 0, 'local')).toBe(false);
  });
});
