import { useMemo, useState } from 'react';
import type { BlendedHour, DailyModelData, Lang, TempUnit } from '../types/weather';
import { t, getWmoLabel } from '../i18n';
import {
  formatHourLabel,
  formatNumber,
  formatShortDate,
  formatTemp,
  getDateFromIso
} from '../i18n/numerals';
import { buildQuickAnswerChips, generateSummary } from '../i18n/summaries';
import { getAqiCategoryKey, getHeatStressTier } from '../core/heat';
import { medianValue, weightedMean } from '../core/blend';
import { AgreementBadge } from './AgreementBadge';
import { StatusIcon, WeatherGlyph } from './Icons';

interface Props {
  futureHours: BlendedHour[];
  allHours: BlendedHour[];
  daily: DailyModelData[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
  onJumpToWhen: () => void;
  onOpenDay: (date: string) => void;
}

export function CurrentCard({
  futureHours,
  allHours,
  daily,
  lang,
  bengaliNumerals,
  tempUnit,
  onJumpToWhen,
  onOpenDay
}: Props) {
  const threeDays = daily.slice(0, 3);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [selectedHourTime, setSelectedHourTime] = useState<string | null>(null);

  const dayLabelKeys = ['days.today', 'days.tomorrow', 'days.dayAfter'];
  const current = futureHours[0];

  const activeDayDate = threeDays[activeDayIdx]?.date;
  const activeDayHours = useMemo(() => {
    if (!activeDayDate) return futureHours.slice(0, 24);
    const list = allHours.filter((h) => getDateFromIso(h.time) === activeDayDate);
    // For Today, show starting from current hour if enough remain; otherwise full day
    if (activeDayIdx === 0 && current) {
      const idx = list.findIndex((h) => h.time >= current.time);
      if (idx >= 0 && list.length - idx >= 4) return list.slice(idx);
    }
    return list;
  }, [allHours, activeDayDate, activeDayIdx, current, futureHours]);

  if (!current) return null;

  // Allow user to tap any hour pill in the carousel to preview it cleanly
  const highlightedTime =
    selectedHourTime && activeDayHours.some((h) => h.time === selectedHourTime)
      ? selectedHourTime
      : activeDayHours[0]?.time;

  const displayHour =
    activeDayHours.find((h) => h.time === highlightedTime) ?? current;

  const summary = generateSummary(futureHours, lang);
  const chips = buildQuickAnswerChips(futureHours, lang, bengaliNumerals);
  const heatTier = getHeatStressTier(displayHour.apparentTemp);
  const aqiCat = getAqiCategoryKey(current.usAqi);

  const rainDisplay =
    displayHour.rainProb !== null
      ? `${formatNumber(displayHour.rainProb, { bengali: bengaliNumerals })}%`
      : t(lang, 'current.rainVote', {
          rain: formatNumber(displayHour.rainVotes, { bengali: bengaliNumerals }),
          total: formatNumber(displayHour.rainModelCount, { bengali: bengaliNumerals })
        });

  return (
    <section className="space-y-5">
      {/* 1. Centered Tactile 3D Hero (inspired by matte charcoal weather UI) */}
      <div className="pt-2 pb-1 text-center flex flex-col items-center">
        <WeatherGlyph
          code={displayHour.weatherCode}
          isDay={displayHour.isDay}
          className="w-36 h-36 sm:w-40 sm:h-40 -mt-1 drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]"
        />

        <div className="text-[64px] sm:text-[72px] font-bold leading-none tracking-tight text-slate-900 dark:text-white tabular-nums mt-1">
          {formatTemp(displayHour.temperature, tempUnit, bengaliNumerals, true)}
        </div>

        <p className="mt-1.5 text-lg font-medium text-slate-700 dark:text-slate-100">
          {getWmoLabel(displayHour.weatherCode, lang)}
        </p>

        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {activeDayIdx === 0 && displayHour.time === current.time
            ? t(lang, 'days.today')
            : `${t(lang, dayLabelKeys[activeDayIdx] ?? 'days.today')} · ${formatHourLabel(displayHour.time, lang, bengaliNumerals)}`}
          {' · '}
          {t(lang, 'current.feelsLike')}{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {formatTemp(displayHour.apparentTemp, tempUnit, bengaliNumerals, true)}
          </strong>{' '}
          ({t(lang, `heat.${heatTier}`)})
        </p>

        {/* Simple everyday Bangla verdict */}
        <div className="mt-4 w-full rounded-3xl bg-white dark:bg-river-800/90 border border-slate-200/80 dark:border-white/10 px-4 py-3 text-left shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-xl leading-none" aria-hidden="true">
              {summary.willRain ? '🌧️' : '☀️'}
            </span>
            <p className="text-base font-bold text-slate-900 dark:text-white">
              {summary.headline}
            </p>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {summary.text}
          </p>
        </div>

        {/* Golden-yellow CTA pill + Model Agreement */}
        <div className="mt-3.5 w-full flex flex-wrap items-center justify-between gap-2.5">
          <AgreementBadge
            futureHours={futureHours}
            lang={lang}
            bengaliNumerals={bengaliNumerals}
          />
          <button
            type="button"
            onClick={onJumpToWhen}
            className="cta-gold-pill min-h-[40px] rounded-full px-5 py-1.5 text-xs sm:text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-[0.98]"
          >
            {lang === 'bn' ? 'কখন বের হবেন? →' : 'Best times →'}
          </button>
        </div>
      </div>

      {/* 2. Day Switcher Underline Tabs + Signature Pill Hourly Carousel */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-2">
          <div className="flex items-center gap-5">
            {threeDays.map((d, idx) => {
              const isAct = activeDayIdx === idx;
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => {
                    setActiveDayIdx(idx);
                    setSelectedHourTime(null);
                  }}
                  className={`relative pb-1 text-sm transition ${
                    isAct
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {t(lang, dayLabelKeys[idx] ?? 'days.dayAfter')}
                  {isAct && (
                    <span className="absolute -bottom-[9px] inset-x-0 h-[2.5px] rounded-full bg-slate-900 dark:bg-white" />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onOpenDay(activeDayDate ?? threeDays[0]?.date)}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
          >
            {lang === 'bn' ? '৩ দিন ›' : '3 Days ›'}
          </button>
        </div>

        {/* Rounded Vertical Pill Hourly Strip */}
        <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar">
          {activeDayHours.slice(0, 14).map((hr) => {
            const isSelected = hr.time === highlightedTime;
            return (
              <button
                key={hr.time}
                type="button"
                onClick={() => setSelectedHourTime(hr.time)}
                className={`shrink-0 w-[64px] rounded-full py-3.5 px-1.5 flex flex-col items-center justify-between gap-2 transition active:scale-95 ${
                  isSelected
                    ? 'pill-active-gradient text-white'
                    : 'bg-white dark:bg-river-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/5 hover:dark:bg-river-700'
                }`}
              >
                <span className="text-[11px] font-medium opacity-95 leading-tight text-center">
                  {formatHourLabel(hr.time, lang, bengaliNumerals)}
                </span>
                <WeatherGlyph
                  code={hr.weatherCode}
                  isDay={hr.isDay}
                  className="w-9 h-9"
                />
                <span className="text-sm font-bold tabular-nums">
                  {formatTemp(hr.temperature, tempUnit, bengaliNumerals)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Quick-Answer Action Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {chips.map((chip) => {
          const style =
            chip.status === 'GO'
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:bg-emerald-950/35 dark:border-emerald-700/50 dark:text-emerald-200'
              : chip.status === 'WAIT'
                ? 'border-amber-200 bg-amber-50/80 text-amber-900 dark:bg-amber-950/35 dark:border-amber-600/50 dark:text-amber-200'
                : 'border-rose-200 bg-rose-50/80 text-rose-900 dark:bg-rose-950/35 dark:border-rose-700/50 dark:text-rose-200';

          return (
            <div key={chip.id} className={`rounded-2xl border p-3 ${style}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold opacity-90">{chip.question}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/85 dark:bg-river-950/50 px-2 py-0.5 text-xs font-bold">
                  <StatusIcon status={chip.status} className="w-3.5 h-3.5" />
                  {chip.answer}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-snug opacity-90">{chip.reason}</p>
            </div>
          );
        })}
      </div>

      {/* 4. Readable 3-Day Forecast Table */}
      {threeDays.length > 0 && (
        <div className="rounded-3xl light-ambient-forecast-card dark:ambient-forecast-card border border-slate-200/80 dark:border-white/10 p-4 shadow-md">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span aria-hidden="true">📅</span>
              <span>{t(lang, 'days.title')}</span>
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-300/80">
              {t(lang, 'days.tapDay')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-white/15 text-[11px] font-semibold text-slate-500 dark:text-slate-300/80">
                  <th className="py-2 pr-2">{lang === 'bn' ? 'দিন' : 'Day'}</th>
                  <th className="py-2 px-2 text-center">{lang === 'bn' ? 'অবস্থা' : 'Sky'}</th>
                  <th className="py-2 px-2 text-center">{lang === 'bn' ? 'বৃষ্টি' : 'Rain'}</th>
                  <th className="py-2 pl-2 text-right">{lang === 'bn' ? 'সর্বোচ্চ / সর্বনিম্ন' : 'High / Low'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/10">
                {threeDays.map((d, idx) => {
                  const dayHours = allHours.filter((h) => getDateFromIso(h.time) === d.date);
                  const maxT = weightedMean(d.temperature_2m_max);
                  const minT = weightedMean(d.temperature_2m_min);
                  const rainSum = medianValue(d.precipitation_sum) ?? 0;
                  const willRain =
                    rainSum >= 0.4 ||
                    dayHours.some(
                      (h) => (h.precipitationMm ?? 0) >= 0.3 || (h.rainProb ?? 0) >= 50
                    );
                  const repCode =
                    dayHours.find((h) => h.isDay && (h.precipitationMm ?? 0) >= 0.4)
                      ?.weatherCode ??
                    dayHours[Math.floor(dayHours.length / 2)]?.weatherCode ??
                    0;

                  return (
                    <tr
                      key={d.date}
                      onClick={() => onOpenDay(d.date)}
                      className="cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
                    >
                      <td className="py-2.5 pr-2">
                        <p className="font-bold text-slate-900 dark:text-white leading-tight">
                          {t(lang, dayLabelKeys[idx] ?? 'days.dayAfter')}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-300/75">
                          {formatShortDate(d.date, lang, bengaliNumerals)}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <WeatherGlyph code={repCode} isDay className="w-8 h-8 mx-auto" />
                      </td>
                      <td className="py-2.5 px-2 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            willRain
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {willRain
                            ? lang === 'bn'
                              ? `${rainSum >= 0.5 ? `${formatNumber(rainSum, { bengali: bengaliNumerals, decimals: 0 })} মিমি` : 'হবে'}`
                              : `${rainSum >= 0.5 ? `${formatNumber(rainSum, { bengali: bengaliNumerals, decimals: 0 })} mm` : 'Likely'}`
                            : lang === 'bn'
                              ? 'নেই'
                              : 'Dry'}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 text-right font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {formatTemp(maxT, tempUnit, bengaliNumerals)}
                        <span className="text-slate-400 dark:text-slate-300/60 font-normal">
                          {' '}/ {formatTemp(minT, tempUnit, bengaliNumerals)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Compact Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <MetricTile
          label={t(lang, 'current.rainChance')}
          value={rainDisplay}
          sub={
            displayHour.precipitationMm !== null
              ? `${formatNumber(displayHour.precipitationMm, { bengali: bengaliNumerals, decimals: 1 })} ${t(lang, 'units.mm')}`
              : undefined
          }
        />
        <MetricTile
          label={t(lang, 'current.humidity')}
          value={
            displayHour.humidity !== null
              ? `${formatNumber(displayHour.humidity, { bengali: bengaliNumerals })}%`
              : '—'
          }
        />
        <MetricTile
          label={t(lang, 'current.wind')}
          value={
            displayHour.windSpeed !== null
              ? `${formatNumber(displayHour.windSpeed, { bengali: bengaliNumerals })} ${t(lang, 'units.kmh')}`
              : '—'
          }
          sub={
            displayHour.windGusts !== null
              ? `${t(lang, 'current.gusts')}: ${formatNumber(displayHour.windGusts, { bengali: bengaliNumerals })}`
              : undefined
          }
        />
        <MetricTile
          label={t(lang, 'current.uv')}
          value={
            displayHour.uvIndex !== null
              ? formatNumber(displayHour.uvIndex, { bengali: bengaliNumerals, decimals: 1 })
              : '—'
          }
        />
        <MetricTile
          label={t(lang, 'current.airQuality')}
          value={
            current.usAqi !== null
              ? `${formatNumber(current.usAqi, { bengali: bengaliNumerals })} · ${t(lang, aqiCat)}`
              : '—'
          }
          sub={t(lang, 'current.modelEstimate')}
          wide
          extra={
            current.pm2_5 !== null
              ? `PM2.5: ${formatNumber(current.pm2_5, { bengali: bengaliNumerals, decimals: 1 })} ${t(lang, 'units.ugm3')}`
              : undefined
          }
        />
      </div>
    </section>
  );
}

function MetricTile({
  label,
  value,
  sub,
  extra,
  wide = false
}: {
  label: string;
  value: string;
  sub?: string;
  extra?: string;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-white/5 p-3.5 shadow-sm ${
        wide ? 'col-span-2 flex items-center justify-between gap-3' : ''
      }`}
    >
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">{value}</p>
        {sub && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>}
      </div>
      {extra && (
        <span className="rounded-xl bg-slate-100 dark:bg-river-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
          {extra}
        </span>
      )}
    </div>
  );
}
