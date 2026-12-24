import type { ActivityPlan, Lang } from '../types/weather';
import { t } from '../i18n';
import { formatHourLabel } from '../i18n/numerals';
import { DAYLIGHT_ONLY_ACTIVITIES } from '../core/windows';
import { ActivityIcon, StatusIcon } from './Icons';

interface Props {
  plan: ActivityPlan;
  lang: Lang;
  bengaliNumerals: boolean;
}

export function WindowCard({ plan, lang, bengaliNumerals }: Props) {
  const topStatus = plan.bestWindow ? 'GO' : plan.worstWindow ? 'AVOID' : 'WAIT';

  const formatRange = (startIso: string, endIso: string) =>
    `${formatHourLabel(startIso, lang, bengaliNumerals)} – ${formatHourLabel(endIso, lang, bengaliNumerals)}`;

  const badgeStyle =
    topStatus === 'GO'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
      : topStatus === 'WAIT'
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';

  const statusText =
    topStatus === 'GO'
      ? t(lang, 'when.statusGO')
      : topStatus === 'WAIT'
        ? t(lang, 'when.statusWAIT')
        : t(lang, 'when.statusAVOID');

  const advice =
    plan.adviceKey === 'when.advice.bestAt' && plan.bestWindow
      ? t(lang, plan.adviceKey, {
          range: formatRange(plan.bestWindow.startTime, plan.bestWindow.endTime)
        })
      : plan.adviceKey === 'when.advice.avoidAt' && plan.worstWindow
        ? t(lang, plan.adviceKey, {
            range: formatRange(plan.worstWindow.startTime, plan.worstWindow.endTime)
          })
        : t(lang, plan.adviceKey);

  // Show next 24 slots as a compact color-blind-safe status timeline strip
  const strip = plan.hourlyRisks.slice(0, 24);

  return (
    <div className="rounded-3xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-white/5 p-4 shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-200 flex items-center justify-center shrink-0">
            <ActivityIcon id={plan.id} className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {t(lang, `when.activities.${plan.id}`)}
            </h3>
            {DAYLIGHT_ONLY_ACTIVITIES.has(plan.id) && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t(lang, 'when.daylightOnly')}
              </p>
            )}
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shrink-0 ${badgeStyle}`}
        >
          <StatusIcon status={topStatus} className="w-3.5 h-3.5" />
          {statusText}
        </span>
      </div>

      <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200">{advice}</p>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 px-3 py-2">
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
            {t(lang, 'when.bestWindow')}:{' '}
          </span>
          <span className="text-emerald-900 dark:text-emerald-100">
            {plan.bestWindow
              ? formatRange(plan.bestWindow.startTime, plan.bestWindow.endTime)
              : t(lang, 'when.noGoodWindow')}
          </span>
        </div>

        <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/60 px-3 py-2">
          <span className="font-semibold text-rose-800 dark:text-rose-300">
            {t(lang, 'when.worstWindow')}:{' '}
          </span>
          <span className="text-rose-900 dark:text-rose-100">
            {plan.worstWindow
              ? formatRange(plan.worstWindow.startTime, plan.worstWindow.endTime)
              : t(lang, 'when.noBadWindow')}
          </span>
        </div>
      </div>

      {strip.length > 0 && (
        <div className="mt-3">
          <div className="flex gap-0.5 h-2.5 rounded-full overflow-hidden" aria-hidden="true">
            {strip.map((slot) => (
              <div
                key={slot.time}
                className={`flex-1 ${
                  slot.status === 'GO'
                    ? 'bg-emerald-500'
                    : slot.status === 'WAIT'
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                title={`${formatHourLabel(slot.time, lang, bengaliNumerals)} — ${slot.status}`}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{formatHourLabel(strip[0].time, lang, bengaliNumerals)}</span>
            <span>{formatHourLabel(strip[strip.length - 1].time, lang, bengaliNumerals)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
