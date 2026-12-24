import { describe, expect, it } from 'vitest';
import {
  formatNumber,
  formatTemp,
  getDayPart,
  interpolate,
  toBengaliDigits
} from '../src/i18n/numerals';
import { getWmoLabel } from '../src/i18n';
import { isInsideBangladesh } from '../src/core/geo';

describe('numerals & i18n', () => {
  it('converts ASCII digits to Bengali digits', () => {
    expect(toBengaliDigits('0123456789')).toBe('০১২৩৪৫৬৭৮৯');
    expect(toBengaliDigits(2026)).toBe('২০২৬');
  });

  it('formats numbers in Bengali or English', () => {
    expect(formatNumber(32.5, { bengali: true, decimals: 1 })).toBe('৩২.৫');
    expect(formatNumber(32.5, { bengali: false, decimals: 1 })).toBe('32.5');
    expect(formatNumber(92, { bengali: true })).toBe('৯২');
  });

  it('formats temperatures in C and F', () => {
    expect(formatTemp(30, 'C', true, true)).toBe('৩০°C');
    expect(formatTemp(30, 'F', false, true)).toBe('86°F');
    expect(formatTemp(null, 'C', true)).toBe('—');
  });

  it('maps hours to Bangladesh day-parts', () => {
    expect(getDayPart(5)).toBe('dawn');
    expect(getDayPart(8)).toBe('morning');
    expect(getDayPart(13)).toBe('noon');
    expect(getDayPart(16)).toBe('afternoon');
    expect(getDayPart(18)).toBe('evening');
    expect(getDayPart(22)).toBe('night');
  });

  it('interpolates templates and looks up WMO codes', () => {
    expect(interpolate('{n} মিমি', { n: '১০' })).toBe('১০ মিমি');
    expect(getWmoLabel(95, 'bn')).toContain('বজ্র');
    expect(getWmoLabel(0, 'en')).toBe('Clear sky');
  });

  it('guards Bangladesh bounding box against VPN/proxy coordinates', () => {
    expect(isInsideBangladesh(25.02, 88.50)).toBe(true); // Porsha, Naogaon
    expect(isInsideBangladesh(23.81, 90.41)).toBe(true); // Dhaka
    expect(isInsideBangladesh(30.16, 120.26)).toBe(false); // Xiaoshan, Hangzhou, China
  });
});
