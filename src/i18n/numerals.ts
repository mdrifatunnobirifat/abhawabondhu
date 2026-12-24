import type { Lang, TempUnit } from '../types/weather';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)]);
}

export function formatNumber(
  value: number,
  options: { bengali?: boolean; decimals?: number } = {}
): string {
  const { bengali = true, decimals = 0 } = options;
  const fixed = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  if (!bengali) return fixed;

  try {
    const formatted = new Intl.NumberFormat('bn-BD', {
      numberingSystem: 'beng',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: false
    } as Intl.NumberFormatOptions).format(Number(fixed));
    // Ensure Bengali digits even on runtimes missing numberingSystem support
    return toBengaliDigits(formatted);
  } catch {
    return toBengaliDigits(fixed);
  }
}

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTemp(
  celsius: number | null | undefined,
  unit: TempUnit,
  bengali: boolean,
  withUnit = false
): string {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return '—';
  const converted = convertTemp(celsius, unit);
  const num = formatNumber(converted, { bengali, decimals: 0 });
  return withUnit ? `${num}°${unit}` : `${num}°`;
}

export function getHourFromIso(isoLocal: string): number {
  const match = isoLocal.match(/T(\d{2}):/);
  return match ? Number(match[1]) : 0;
}

export function getDateFromIso(isoLocal: string): string {
  return isoLocal.slice(0, 10);
}

export type DayPartKey = 'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';

export function getDayPart(hour: number): DayPartKey {
  if (hour >= 4 && hour < 6) return 'dawn';
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'noon';
  if (hour >= 15 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19) return 'evening';
  return 'night';
}

export function formatHourLabel(
  isoLocal: string,
  lang: Lang,
  bengali: boolean
): string {
  const hour24 = getHourFromIso(isoLocal);
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const hStr = formatNumber(h12, { bengali });
  if (lang === 'bn') {
    const period =
      hour24 >= 4 && hour24 < 6
        ? 'ভোর'
        : hour24 >= 6 && hour24 < 12
          ? 'সকাল'
          : hour24 >= 12 && hour24 < 15
            ? 'দুপুর'
            : hour24 >= 15 && hour24 < 17
              ? 'বিকেল'
              : hour24 >= 17 && hour24 < 19
                ? 'সন্ধ্যা'
                : 'রাত';
    return `${period} ${hStr}`;
  }
  const suffix = hour24 < 12 ? 'AM' : 'PM';
  return `${hStr} ${suffix}`;
}

export function formatTimeClock(
  isoLocal: string | null | undefined,
  lang: Lang,
  bengali: boolean
): string {
  if (!isoLocal) return '—';
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return '—';
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const hStr = formatNumber(h12, { bengali });
  const mStr = bengali
    ? toBengaliDigits(String(minute).padStart(2, '0'))
    : String(minute).padStart(2, '0');
  if (lang === 'bn') {
    return `${hStr}:${mStr}`;
  }
  return `${hStr}:${mStr} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

export function formatShortDate(dateStr: string, lang: Lang, bengali: boolean): string {
  try {
    const d = new Date(`${dateStr}T12:00:00+06:00`);
    const formatted = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      timeZone: 'Asia/Dhaka',
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    }).format(d);
    return bengali ? toBengaliDigits(formatted) : formatted;
  } catch {
    return dateStr;
  }
}

export function getDhakaNowIsoHour(nowMs = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false
  }).formatToParts(new Date(nowMs));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:00`;
}

export function getDhakaMonth(nowMs = Date.now()): number {
  const m = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    month: 'numeric'
  }).format(new Date(nowMs));
  return Number(m);
}

export function formatRelativeAge(
  fetchedAtMs: number,
  nowMs: number,
  lang: Lang,
  bengali: boolean
): { isJustNow: boolean; text: string } {
  const mins = Math.max(0, Math.floor((nowMs - fetchedAtMs) / 60000));
  if (mins < 1) {
    return { isJustNow: true, text: '' };
  }
  if (mins < 60) {
    const n = formatNumber(mins, { bengali });
    return {
      isJustNow: false,
      text: lang === 'bn' ? `${n} মিনিট` : `${n} min`
    };
  }
  const hrs = Math.floor(mins / 60);
  const n = formatNumber(hrs, { bengali });
  return {
    isJustNow: false,
    text: lang === 'bn' ? `${n} ঘণ্টা` : `${n} hr`
  };
}

export function interpolate(
  template: string,
  params: Record<string, string | number> = {}
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`
  );
}
