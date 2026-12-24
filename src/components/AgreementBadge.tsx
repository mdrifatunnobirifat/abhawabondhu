import { useState } from 'react';
import type { BlendedHour, Lang } from '../types/weather';
import { t } from '../i18n';
import { formatNumber } from '../i18n/numerals';
import { aggregateAgreement, getAgreementLevel } from '../core/agreement';

interface Props {
  futureHours: BlendedHour[];
  lang: Lang;
  bengaliNumerals: boolean;
}

export function AgreementBadge({ futureHours, lang, bengaliNumerals }: Props) {
  const [open, setOpen] = useState(false);

  const next6 = futureHours.slice(0, 6);
  const score = aggregateAgreement(next6);
  const level = getAgreementLevel(score);
  const maxRainVotes = Math.max(0, ...next6.map((h) => h.agreement.rainVotes));
  const avgTempSpread =
    next6.length > 0
      ? next6.reduce((s, h) => s + h.agreement.tempSpread, 0) / next6.length
      : 0;
  const availableModels = next6[0]?.agreement.availableModels ?? 0;

  const palette =
    level === 'high'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
      : level === 'medium'
        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
        : level === 'low'
          ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
          : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  const levelText =
    level === 'high'
      ? t(lang, 'agreement.high')
      : level === 'medium'
        ? t(lang, 'agreement.medium')
        : level === 'low'
          ? t(lang, 'agreement.low')
          : t(lang, 'agreement.single');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium min-h-[36px] transition active:scale-[0.98] ${palette}`}
        aria-label={`${t(lang, 'agreement.label')}: ${levelText}`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            level === 'high'
              ? 'bg-emerald-500'
              : level === 'medium'
                ? 'bg-amber-500'
                : level === 'low'
                  ? 'bg-rose-500'
                  : 'bg-slate-400'
          }`}
        />
        <span>
          {t(lang, 'agreement.label')}:{' '}
          {score !== null ? (
            <strong>
              {levelText} ({formatNumber(score, { bengali: bengaliNumerals })})
            </strong>
          ) : (
            <strong>{levelText}</strong>
          )}
        </span>
        <span className="opacity-70" aria-hidden="true">ⓘ</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-river-800 p-5 shadow-xl border border-slate-200 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t(lang, 'agreement.explainerTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {t(lang, 'agreement.explainerBody')}
            </p>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 dark:bg-river-900/70 p-3.5 text-sm">
              <p className="font-medium text-slate-800 dark:text-slate-100">
                {maxRainVotes > 0
                  ? t(lang, 'agreement.votesSummary', {
                      n: formatNumber(maxRainVotes, { bengali: bengaliNumerals })
                    })
                  : t(lang, 'agreement.votesAllDry')}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {t(lang, 'agreement.tempSpreadText', {
                  spread: formatNumber(avgTempSpread, {
                    bengali: bengaliNumerals,
                    decimals: 1
                  })
                })}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {t(lang, 'agreement.modelsAvailable', {
                  n: formatNumber(availableModels, { bengali: bengaliNumerals })
                })}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-brand-700 text-white font-semibold hover:bg-brand-800 transition"
            >
              {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
