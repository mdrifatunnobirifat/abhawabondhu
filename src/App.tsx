import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import type { TabId } from './types/weather';
import { useSettingsStore } from './store/settings';
import { getDistrictById, useLocationsStore } from './store/locations';
import { useWeatherData } from './store/useWeatherData';
import { blendForecast } from './core/blend';
import { buildAllActivityPlans } from './core/windows';
import { detectAlerts } from './core/alerts';
import { t } from './i18n';
import { formatRelativeAge, getDhakaNowIsoHour } from './i18n/numerals';
import { CurrentCard } from './components/CurrentCard';
import { CropAdviceCard } from './components/CropAdviceCard';
import { AlertBanner } from './components/AlertBanner';
import { UpdateBanner } from './components/UpdateBanner';
import { WindowCard } from './components/WindowCard';
import { LocationPicker } from './components/LocationPicker';
import { BottomNav } from './components/BottomNav';
import { SettingsPage } from './pages/SettingsPage';
import { PinIcon, RefreshIcon, GpsIcon } from './components/Icons';
import { reverseGeocode } from './api/reverseGeocode';
import { isInsideBangladesh } from './core/geo';
import { syncLocationToNativeWidget } from './utils/nativeWidget';
import {
  checkForAppUpdate,
  isUpdateAvailable,
  type RemoteVersionInfo
} from './utils/appUpdate';

// Lazy-load heavier chart, comparison & widget views to keep initial JS lean
const DaysPage = lazy(() => import('./components/DayCard'));
const ModelCompare = lazy(() => import('./components/ModelCompare'));
const WidgetView = lazy(() => import('./components/WidgetView'));

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [tab, setTab] = useState<TabId>('today');
  const [widgetMode, setWidgetMode] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('view') === 'widget';
    } catch {
      return false;
    }
  });
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<RemoteVersionInfo | null>(null);
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [gpsToast, setGpsToast] = useState<string | null>(null);

  const { lang, bengaliNumerals, tempUnit, theme, largeText } = useSettingsStore();
  const { selected, gpsStatus, setGpsLocation, setGpsStatus } = useLocationsStore();
  const weather = useWeatherData(selected);

  const district = getDistrictById(selected.districtId);

  // Apply theme & font-size accessibility classes
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.classList.toggle('large-text', largeText);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
    };
    applyTheme();
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [theme, largeText, lang]);

  // Tick relative timestamp every minute
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Capture PWA install prompt so users can add to home screen in one tap
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Automatically check GitHub Releases for newer APK builds when online
  useEffect(() => {
    let cancelled = false;
    checkForAppUpdate().then((remote) => {
      if (cancelled || !remote) return;
      if (isUpdateAvailable(remote)) {
        setAvailableUpdate(remote);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const currentIsoHour = useMemo(() => getDhakaNowIsoHour(nowMs), [nowMs]);

  const blendedAll = useMemo(() => {
    if (!weather.forecast) return [];
    return blendForecast(weather.forecast, weather.airQuality, currentIsoHour);
  }, [weather.forecast, weather.airQuality, currentIsoHour]);

  const futureHours = useMemo(() => {
    if (blendedAll.length === 0) return [];
    const idx = blendedAll.findIndex((h) => h.time >= currentIsoHour);
    return idx >= 0 ? blendedAll.slice(idx) : blendedAll;
  }, [blendedAll, currentIsoHour]);

  const activityPlans = useMemo(
    () => buildAllActivityPlans(futureHours),
    [futureHours]
  );

  const alerts = useMemo(() => {
    if (!weather.forecast) return [];
    return detectAlerts(futureHours, weather.forecast.daily);
  }, [futureHours, weather.forecast]);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setGpsToast(
        t(lang, 'status.gpsDenied', {
          district: lang === 'bn' ? district.bn : district.en
        })
      );
      setTimeout(() => setGpsToast(null), 3500);
      return;
    }
    setGpsStatus('locating');
    setGpsToast(t(lang, 'status.gpsLocating'));
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        if (!isInsideBangladesh(lat, lon)) {
          const labels = await reverseGeocode(lat, lon);
          const detected =
            (lang === 'bn' ? labels.bn : labels.en) ||
            `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
          setGpsStatus('idle');
          setGpsToast(
            lang === 'bn'
              ? `ডিভাইসের লোকেশন বাংলাদেশের বাইরে দেখাচ্ছে (${detected}) — সম্ভবত VPN বা ল্যাপটপের IP লোকেশন। নিচের তালিকা থেকে আপনার জেলা/উপজেলা বেছে নিন।`
              : `Your device reported a location outside Bangladesh (${detected}), likely due to VPN or laptop IP geolocation. Please pick your district or upazila from the list.`
          );
          setTimeout(() => setGpsToast(null), 6500);
          return;
        }
        setGpsLocation(lat, lon);
        setGpsToast(null);
        const labels = await reverseGeocode(lat, lon);
        if (labels.bn || labels.en) {
          setGpsLocation(lat, lon, labels);
        }
      },
      () => {
        setGpsStatus('denied');
        setGpsToast(
          t(lang, 'status.gpsDenied', {
            district: lang === 'bn' ? district.bn : district.en
          })
        );
        setTimeout(() => setGpsToast(null), 4000);
      },
      { timeout: 12_000, enableHighAccuracy: true, maximumAge: 60_000 }
    );
  };

  const locationDisplay = selected.isGps
    ? (lang === 'bn' ? selected.placeLabelBn : selected.placeLabelEn) ||
      t(lang, 'status.nearDistrict', {
        district: lang === 'bn' ? district.bn : district.en
      })
    : (lang === 'bn' ? selected.placeLabelBn : selected.placeLabelEn) ||
      (lang === 'bn' ? district.bn : district.en);

  // Sync selected location to native Android home-screen widget (no-op in browser)
  useEffect(() => {
    void syncLocationToNativeWidget(
      selected.lat,
      selected.lon,
      locationDisplay,
      lang === 'bn'
    );
  }, [selected.lat, selected.lon, locationDisplay, lang]);

  const ageLabel = weather.lastUpdated
    ? (() => {
        const rel = formatRelativeAge(weather.lastUpdated, nowMs, lang, bengaliNumerals);
        return rel.isJustNow
          ? t(lang, 'status.updatedJustNow')
          : t(lang, 'status.updatedAgo', { time: rel.text });
      })()
    : '';

  if (widgetMode && weather.forecast) {
    return (
      <Suspense fallback={<SkeletonLoader />}>
        <WidgetView
          district={district}
          locationDisplay={locationDisplay}
          isGps={selected.isGps}
          futureHours={futureHours}
          allHours={blendedAll}
          daily={weather.forecast.daily}
          lang={lang}
          bengaliNumerals={bengaliNumerals}
          tempUnit={tempUnit}
          onExitWidget={() => {
            setWidgetMode(false);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.toString());
            } catch {
              // Ignore
            }
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-dvh bg-[#eef1fc] dark:bg-river-900 text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#eef1fc]/95 dark:bg-river-900/95 backdrop-blur-md border-b border-slate-200/70 dark:border-white/5 pt-safe-header">
        <div className="mx-auto max-w-lg md:max-w-xl px-4 sm:px-5 pb-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white dark:bg-river-800 border border-slate-200 dark:border-white/10 px-4 py-1.5 shadow-sm hover:border-amber-400 transition max-w-[66%]"
          >
            {selected.isGps ? (
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" aria-hidden="true" />
            ) : (
              <PinIcon className="w-4 h-4 text-amber-500 dark:text-amber-300 shrink-0" />
            )}
            <span className="truncate font-bold text-sm text-slate-900 dark:text-white">
              {locationDisplay}
            </span>
            <span className="text-slate-400 text-xs" aria-hidden="true">▾</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRequestGps}
              disabled={gpsStatus === 'locating'}
              className={`min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center transition ${
                selected.isGps
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-river-800 border-slate-200 dark:border-white/10 text-amber-600 dark:text-amber-300 hover:border-amber-400'
              }`}
              aria-label={t(lang, 'locations.useGps')}
              title={t(lang, 'locations.useGps')}
            >
              <GpsIcon className={`w-4 h-4 ${gpsStatus === 'locating' ? 'animate-pulse' : ''}`} />
            </button>

            <button
              type="button"
              onClick={weather.refresh}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-river-800 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-amber-400 transition"
              aria-label={t(lang, 'status.refresh')}
            >
              <RefreshIcon className={`w-4 h-4 ${weather.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Status / Offline bar */}
        {(ageLabel || weather.isOffline) && (
          <div className="mx-auto max-w-lg md:max-w-xl px-4 sm:px-5 pb-2.5 flex flex-wrap items-center gap-2 text-[11px]">
            {weather.isOffline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200 px-2.5 py-0.5 font-semibold">
                ● {t(lang, 'status.offlineOld')}
              </span>
            )}
            {ageLabel && (
              <span className="text-slate-500 dark:text-slate-400">{ageLabel}</span>
            )}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-lg md:max-w-xl px-4 sm:px-5 pt-4 pb-safe-nav space-y-5">
        {availableUpdate && (
          <UpdateBanner
            update={availableUpdate}
            lang={lang}
            bengaliNumerals={bengaliNumerals}
            onDismiss={() => setAvailableUpdate(null)}
          />
        )}

        {gpsToast && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
            {gpsToast}
          </div>
        )}

        {tab === 'settings' ? (
          <SettingsPage
            onCacheCleared={weather.refresh}
            onOpenWidget={() => setWidgetMode(true)}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={handleInstallPwa}
            availableUpdate={availableUpdate}
            onUpdateFound={setAvailableUpdate}
          />
        ) : weather.loading && !weather.forecast ? (
          <SkeletonLoader />
        ) : weather.error && !weather.forecast ? (
          <div className="rounded-3xl bg-white dark:bg-river-800 border border-slate-200 dark:border-slate-700 p-6 text-center space-y-3 shadow-sm">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t(lang, 'status.errorNoCache')}
            </p>
            <button
              type="button"
              onClick={weather.refresh}
              className="min-h-[44px] rounded-xl bg-brand-700 text-white px-5 font-semibold text-sm hover:bg-brand-800 transition"
            >
              {t(lang, 'status.retry')}
            </button>
          </div>
        ) : (
          <>
            {tab === 'today' && weather.forecast && (
              <>
                <AlertBanner
                  alerts={alerts}
                  lang={lang}
                  bengaliNumerals={bengaliNumerals}
                  tempUnit={tempUnit}
                />
                <CurrentCard
                  futureHours={futureHours}
                  allHours={blendedAll}
                  daily={weather.forecast.daily}
                  lang={lang}
                  bengaliNumerals={bengaliNumerals}
                  tempUnit={tempUnit}
                  onJumpToWhen={() => setTab('when')}
                  onOpenDay={(date) => {
                    setSelectedDayDate(date);
                    setTab('days');
                  }}
                />
                <CropAdviceCard
                  district={district}
                  areaLabel={lang === 'bn' ? selected.placeLabelBn : selected.placeLabelEn}
                  futureHours={futureHours}
                  daily={weather.forecast.daily}
                  lang={lang}
                />
              </>
            )}

            {tab === 'when' && (
              <section className="space-y-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t(lang, 'when.title')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t(lang, 'when.subtitle')}
                  </p>
                </div>
                {activityPlans.map((plan) => (
                  <WindowCard
                    key={plan.id}
                    plan={plan}
                    lang={lang}
                    bengaliNumerals={bengaliNumerals}
                  />
                ))}
                {weather.forecast && (
                  <CropAdviceCard
                    district={district}
                    areaLabel={lang === 'bn' ? selected.placeLabelBn : selected.placeLabelEn}
                    futureHours={futureHours}
                    daily={weather.forecast.daily}
                    lang={lang}
                  />
                )}
              </section>
            )}

            {tab === 'days' && weather.forecast && (
              <Suspense fallback={<SkeletonLoader />}>
                <DaysPage
                  daily={weather.forecast.daily}
                  allHours={blendedAll}
                  lang={lang}
                  bengaliNumerals={bengaliNumerals}
                  tempUnit={tempUnit}
                  initialDate={selectedDayDate}
                />
              </Suspense>
            )}

            {tab === 'models' && (
              <Suspense fallback={<SkeletonLoader />}>
                <ModelCompare
                  futureHours={futureHours}
                  lang={lang}
                  bengaliNumerals={bengaliNumerals}
                  tempUnit={tempUnit}
                />
              </Suspense>
            )}
          </>
        )}

        <footer className="pt-2 pb-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
          {t(lang, 'settings.disclaimerFooter')}
        </footer>
      </main>

      <BottomNav active={tab} onChange={setTab} lang={lang} />

      <LocationPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        lang={lang}
        onRequestGps={handleRequestGps}
        gpsLocating={gpsStatus === 'locating'}
      />
    </div>
  );
}

function SkeletonLoader() {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true">
      <div className="h-56 rounded-3xl bg-slate-200/80 dark:bg-river-800" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="h-20 rounded-2xl bg-slate-200/80 dark:bg-river-800" />
        <div className="h-20 rounded-2xl bg-slate-200/80 dark:bg-river-800" />
        <div className="h-20 rounded-2xl bg-slate-200/80 dark:bg-river-800" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-20 rounded-2xl bg-slate-200/80 dark:bg-river-800" />
        <div className="h-20 rounded-2xl bg-slate-200/80 dark:bg-river-800" />
      </div>
    </div>
  );
}
