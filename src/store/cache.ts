import { clear, get, set } from 'idb-keyval';
import type { CachedLocationWeather } from '../types/weather';

const CACHE_PREFIX = 'ab_wx_v1:';

export async function getCachedWeather(
  key: string
): Promise<CachedLocationWeather | null> {
  try {
    const val = await get<CachedLocationWeather>(CACHE_PREFIX + key);
    return val ?? null;
  } catch {
    return null;
  }
}

export async function setCachedWeather(
  entry: CachedLocationWeather
): Promise<void> {
  try {
    await set(CACHE_PREFIX + entry.key, entry);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export async function clearWeatherCache(): Promise<void> {
  try {
    await clear();
  } catch {
    // Ignore
  }
}
