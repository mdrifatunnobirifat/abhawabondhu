import { useState } from 'react';
import { useSettingsStore } from '../store/settings';
import { getDistrictById, useLocationsStore } from '../store/locations';
import { clearWeatherCache } from '../store/cache';
import { BMD_OFFICIAL_URL } from '../core/thresholds';
import { buildIosScriptableCode } from '../utils/widgetExport';
import {
  checkForAppUpdate,
  CURRENT_APP_VERSION,
  CURRENT_COMMIT_SHA,
  isUpdateAvailable,
  type RemoteVersionInfo
} from '../utils/appUpdate';
import { t } from '../i18n';
import { ExternalIcon } from '../components/Icons';

interface Props {
  onCacheCleared: () => void;
  onOpenWidget: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  availableUpdate: RemoteVersionInfo | null;
  onUpdateFound: (info: RemoteVersionInfo | null) => void;
}

export function SettingsPage({
  onCacheCleared,
  onOpenWidget,
  canInstallPwa,
  onInstallPwa,
  availableUpdate,
  onUpdateFound
}: Props) {
  const {
    lang,
    bengaliNumerals,
    tempUnit,
    theme,
    largeText,
    setLang,
    setBengaliNumerals,
    setTempUnit,
    setTheme,
    setLargeText
  } = useSettingsStore();

  const selected = useLocationsStore((s) => s.selected);
  const district = getDistrictById(selected.districtId);
  const placeName =
    (lang === 'bn' ? selected.placeLabelBn : selected.placeLabelEn) ||
    (lang === 'bn' ? district.bn : district.en);

  const [clearedMsg, setClearedMsg] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'url' | 'script' | null>(null);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<
    'idle' | 'checking' | 'latest' | 'found' | 'error'
  >('idle');

  const handleCheckUpdate = async () => {
    setUpdateCheckStatus('checking');
    const remote = await checkForAppUpdate();
    if (!remote) {
      setUpdateCheckStatus('error');
      return;
    }
    if (isUpdateAvailable(remote)) {
      onUpdateFound(remote);
      setUpdateCheckStatus('found');
    } else {
      setUpdateCheckStatus('latest');
    }
  };

  const widgetUrl = `${window.location.origin}/?view=widget`;

  const copyText = async (text: string, key: 'url' | 'script') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleClear = async () => {
    await clearWeatherCache();
    setClearedMsg(true);
    onCacheCleared();
    setTimeout(() => setClearedMsg(false), 2500);
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        {t(lang, 'settings.title')}
      </h2>

      <div className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 divide-y divide-slate-100 dark:divide-slate-700/70 shadow-sm">
        {/* Language */}
        <Row label={t(lang, 'settings.language')}>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-river-900 p-1">
            <SegBtn active={lang === 'bn'} onClick={() => setLang('bn')}>
              বাংলা
            </SegBtn>
            <SegBtn active={lang === 'en'} onClick={() => setLang('en')}>
              EN
            </SegBtn>
          </div>
        </Row>

        {/* Bengali numerals */}
        <Row label={t(lang, 'settings.numerals')}>
          <Toggle checked={bengaliNumerals} onChange={setBengaliNumerals} />
        </Row>

        {/* Temp Unit */}
        <Row label={t(lang, 'settings.tempUnit')}>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-river-900 p-1">
            <SegBtn active={tempUnit === 'C'} onClick={() => setTempUnit('C')}>
              °C
            </SegBtn>
            <SegBtn active={tempUnit === 'F'} onClick={() => setTempUnit('F')}>
              °F
            </SegBtn>
          </div>
        </Row>

        {/* Theme */}
        <Row label={t(lang, 'settings.theme')}>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-river-900 p-1">
            <SegBtn active={theme === 'system'} onClick={() => setTheme('system')}>
              {t(lang, 'settings.themeSystem')}
            </SegBtn>
            <SegBtn active={theme === 'light'} onClick={() => setTheme('light')}>
              {t(lang, 'settings.themeLight')}
            </SegBtn>
            <SegBtn active={theme === 'dark'} onClick={() => setTheme('dark')}>
              {t(lang, 'settings.themeDark')}
            </SegBtn>
          </div>
        </Row>

        {/* Larger text */}
        <Row label={t(lang, 'settings.largeText')}>
          <Toggle checked={largeText} onChange={setLargeText} />
        </Row>

        {/* Clear cache */}
        <div className="p-4">
          <button
            type="button"
            onClick={handleClear}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-river-900 transition"
          >
            {t(lang, 'settings.clearCache')}
          </button>
          {clearedMsg && (
            <p className="mt-2 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {t(lang, 'settings.cacheCleared')}
            </p>
          )}
        </div>
      </div>

      {/* Home Screen Widget & Install */}
      <div className="rounded-3xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-white/10 p-4 shadow-md space-y-3">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
            {lang === 'bn' ? '📱 ফোনের স্ক্রিনে উইজেট' : '📱 Home-Screen Widget'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'bn'
              ? 'উইজেট প্রিভিউ দেখুন, iOS Scriptable কোড কপি করুন, অথবা Android APK উইজেট বিল্ড করুন।'
              : 'Preview the compact widget, copy the iOS Scriptable code, or install on your home screen.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenWidget}
            className="cta-gold-pill min-h-[42px] rounded-full px-4 text-xs font-bold text-slate-950"
          >
            {lang === 'bn' ? 'উইজেট প্রিভিউ দেখুন' : 'Preview Widget'}
          </button>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="min-h-[42px] rounded-full bg-brand-700 hover:bg-brand-800 text-white px-4 text-xs font-semibold transition"
            >
              {lang === 'bn' ? 'হোম স্ক্রিনে অ্যাপ যোগ করুন' : 'Install to Home Screen'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => copyText(widgetUrl, 'url')}
            className="min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-river-900 text-xs font-semibold text-slate-800 dark:text-slate-200 px-3"
          >
            {copiedKey === 'url'
              ? lang === 'bn' ? '✓ লিংক কপি হয়েছে' : '✓ Link copied'
              : lang === 'bn' ? 'Widget URL কপি (Android)' : 'Copy Widget URL'}
          </button>

          <button
            type="button"
            onClick={() =>
              copyText(
                buildIosScriptableCode(selected.lat, selected.lon, placeName),
                'script'
              )
            }
            className="min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-river-900 text-xs font-semibold text-slate-800 dark:text-slate-200 px-3"
          >
            {copiedKey === 'script'
              ? lang === 'bn' ? '✓ কোড কপি হয়েছে' : '✓ Code copied'
              : lang === 'bn' ? 'iOS Scriptable কোড কপি' : 'Copy iOS Scriptable Code'}
          </button>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {lang === 'bn'
            ? 'Android-এ আসল হোম-স্ক্রিন উইজেট পেতে এই প্রজেক্টে Capacitor + AppWidget যুক্ত করা হয়েছে।'
            : 'For a native Android home-screen widget, Capacitor + AppWidget is included.'}
        </p>
      </div>

      {/* App Version & Auto-Update from GitHub */}
      <div className="rounded-3xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-white/10 p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
              {lang === 'bn' ? '🔄 অ্যাপ আপডেট (GitHub)' : '🔄 App Updates (GitHub)'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? `বর্তমান ভার্সন: v${CURRENT_APP_VERSION} (${CURRENT_COMMIT_SHA})`
                : `Installed version: v${CURRENT_APP_VERSION} (${CURRENT_COMMIT_SHA})`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckUpdate}
            disabled={updateCheckStatus === 'checking'}
            className="min-h-[40px] rounded-full bg-slate-100 dark:bg-river-900 border border-slate-300 dark:border-white/15 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-60"
          >
            {updateCheckStatus === 'checking'
              ? lang === 'bn' ? 'চেক হচ্ছে...' : 'Checking...'
              : lang === 'bn' ? 'আপডেট চেক করুন' : 'Check updates'}
          </button>
        </div>

        {updateCheckStatus === 'latest' && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {lang === 'bn'
              ? '✓ আপনার অ্যাপটি সর্বশেষ ভার্সনে আছে।'
              : '✓ You are on the latest version.'}
          </p>
        )}
        {updateCheckStatus === 'error' && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {lang === 'bn'
              ? 'আপডেট তথ্য আনা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।'
              : 'Could not check for updates. Check your connection.'}
          </p>
        )}
        {availableUpdate && (
          <a
            href={availableUpdate.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cta-gold-pill inline-flex items-center justify-center w-full min-h-[42px] rounded-full text-xs font-bold text-slate-950"
          >
            {lang === 'bn'
              ? `নতুন ভার্সন v${availableUpdate.version} ডাউনলোড ও আপডেট করুন ↓`
              : `Download & Update v${availableUpdate.version} ↓`}
          </a>
        )}
      </div>

      {/* About & Attribution */}
      <div className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 p-4 shadow-sm space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
        <h3 className="font-bold text-slate-900 dark:text-white">
          {t(lang, 'settings.aboutTitle')}
        </h3>
        <p>{t(lang, 'settings.aboutBody')}</p>
        <p className="text-xs">
          {t(lang, 'settings.attribution')}{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-700 dark:text-brand-200 underline"
          >
            open-meteo.com
          </a>
        </p>
        <p className="text-xs">{t(lang, 'settings.officialNote')}</p>
        <a
          href={BMD_OFFICIAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 px-3 py-2 text-xs font-semibold min-h-[40px]"
        >
          <span>{t(lang, 'alerts.bmdButton')}</span>
          <ExternalIcon className="w-3.5 h-3.5" />
        </a>
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="p-4 flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</span>
      {children}
    </div>
  );
}

function SegBtn({
  active,
  onClick,
  children
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold transition ${
        active
          ? 'bg-white dark:bg-river-700 text-brand-800 dark:text-white shadow-sm'
          : 'text-slate-600 dark:text-slate-400'
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand-700' : 'bg-slate-300 dark:bg-slate-600'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow transform transition ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
