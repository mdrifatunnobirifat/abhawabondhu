import type { Lang } from '../types/weather';
import type { RemoteVersionInfo } from '../utils/appUpdate';
import { formatNumber } from '../i18n/numerals';

interface Props {
  update: RemoteVersionInfo;
  lang: Lang;
  bengaliNumerals: boolean;
  onDismiss: () => void;
}

export function UpdateBanner({ update, lang, bengaliNumerals, onDismiss }: Props) {
  const buildText = formatNumber(update.buildNumber, { bengali: bengaliNumerals });

  return (
    <div
      className="rounded-3xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-indigo-500/15 p-4 shadow-lg"
      role="status"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-amber-200">
            {lang === 'bn'
              ? `✨ নতুন আপডেট পাওয়া গেছে! (বিল্ড #${buildText})`
              : `✨ New update available! (Build #${buildText})`}
          </p>
          {update.message && (
            <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-200 line-clamp-2">
              {update.message}
            </p>
          )}
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300/80">
            {lang === 'bn'
              ? 'নিচের বাটনে চাপ দিলে নতুন APK ডাউনলোড হবে — তারপর ট্যাপ করে Update দিন।'
              : 'Tap below to download the new APK, then open it to update.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={update.apkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="cta-gold-pill inline-flex items-center justify-center min-h-[42px] rounded-full px-5 text-xs font-bold text-slate-950 hover:brightness-105 transition"
        >
          {lang === 'bn' ? 'এখনই আপডেট করুন ↓' : 'Update Now ↓'}
        </a>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[42px] rounded-full px-4 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition"
        >
          {lang === 'bn' ? 'পরে' : 'Later'}
        </button>
      </div>
    </div>
  );
}
