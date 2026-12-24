import bn from './bn.json';
import en from './en.json';
import type { Lang } from '../types/weather';
import { interpolate } from './numerals';

const DICTS = { bn, en } as const;

export type TranslationDict = typeof bn;

export function getDict(lang: Lang): TranslationDict {
  return DICTS[lang] ?? bn;
}

export function t(
  lang: Lang,
  path: string,
  params?: Record<string, string | number>
): string {
  const parts = path.split('.');
  let current: unknown = getDict(lang);
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  if (typeof current !== 'string') return path;
  return params ? interpolate(current, params) : current;
}

export function getWmoLabel(code: number | null | undefined, lang: Lang): string {
  if (code === null || code === undefined) return t(lang, 'wmo.unknown');
  const key = `wmo.${Math.round(code)}`;
  const val = t(lang, key);
  if (val !== key) return val;
  if (code >= 95) return t(lang, 'wmo.95');
  if (code >= 80) return t(lang, 'wmo.80');
  if (code >= 61) return t(lang, 'wmo.61');
  if (code >= 51) return t(lang, 'wmo.51');
  if (code >= 45) return t(lang, 'wmo.45');
  return t(lang, 'wmo.unknown');
}
