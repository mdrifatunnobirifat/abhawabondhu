import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAirQuality } from '../api/airQuality';
import { fetchMultiModelForecast } from '../api/openMeteo';
import { buildLocationCacheKey } from '../core/geo';
import { FORECAST_CACHE_TTL_MS } from '../core/thresholds';
import { getCachedWeather, setCachedWeather } from '../store/cache';
import type {
  NormalizedAirQuality,
  NormalizedForecast,
  SelectedLocation
} from '../types/weather';

export interface WeatherDataState {
  forecast: NormalizedForecast | null;
  airQuality: NormalizedAirQuality | null;
  loading: boolean;
  isOffline: boolean;
  error: boolean;
  lastUpdated: number | null;
  refresh: () => void;
}

export function useWeatherData(location: SelectedLocation): WeatherDataState {
  const [forecast, setForecast] = useState<NormalizedForecast | null>(null);
  const [airQuality, setAirQuality] = useState<NormalizedAirQuality | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const cacheKey = buildLocationCacheKey(location.lat, location.lon);

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    async function load(forceNetwork: boolean) {
      setError(false);

      // 1. Check IndexedDB first
      const cached = await getCachedWeather(cacheKey);
      if (cancelled) return;

      if (cached) {
        setForecast(cached.forecast);
        setAirQuality(cached.airQuality);
        setLastUpdated(cached.savedAt);
        setLoading(false);

        const age = Date.now() - cached.savedAt;
        if (!forceNetwork && age < FORECAST_CACHE_TTL_MS) {
          setIsOffline(!navigator.onLine);
          return;
        }
        if (forceNetwork) {
          setLoading(true);
        }
      } else {
        setLoading(true);
      }

      // 2. Fetch fresh data from Open-Meteo (forecast + AQI in parallel)
      try {
        const [wxRes, aqiRes] = await Promise.allSettled([
          fetchMultiModelForecast(location.lat, location.lon, controller.signal),
          fetchAirQuality(location.lat, location.lon, controller.signal)
        ]);
        if (cancelled) return;

        if (wxRes.status === 'fulfilled') {
          const freshForecast = wxRes.value;
          const freshAqi =
            aqiRes.status === 'fulfilled'
              ? aqiRes.value
              : (cached?.airQuality ?? null);
          const now = Date.now();
          setForecast(freshForecast);
          setAirQuality(freshAqi);
          setLastUpdated(now);
          setIsOffline(false);
          setError(false);
          setLoading(false);
          await setCachedWeather({
            key: cacheKey,
            forecast: freshForecast,
            airQuality: freshAqi,
            savedAt: now
          });
        } else {
          // Network fetch failed — fall back to cached if present
          if (cached) {
            setIsOffline(true);
            setError(false);
          } else {
            setIsOffline(!navigator.onLine);
            setError(true);
          }
          setLoading(false);
        }
      } catch {
        if (cancelled) return;
        if (cached) {
          setIsOffline(true);
        } else {
          setError(true);
        }
        setLoading(false);
      }
    }

    load(refreshTick > 0);

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [cacheKey, location.lat, location.lon, refreshTick]);

  // Listen to online/offline transitions
  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => {
      setIsOffline(false);
      refresh();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [refresh]);

  return { forecast, airQuality, loading, isOffline, error, lastUpdated, refresh };
}
