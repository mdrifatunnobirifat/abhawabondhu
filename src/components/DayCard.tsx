import { useEffect, useState } from 'react';
import type { BlendedHour, DailyModelData, Lang, TempUnit } from '../types/weather';
import { t } from '../i18n';
import {
  formatHourLabel,
  formatNumber,
  formatShortDate,
  formatTemp,
  formatTimeClock,
  getDateFromIso
} from '../i18n/numerals';
import { medianValue, weightedMean } from '../core/blend';
import { aggregateAgreement } from '../core/agreement';
import { HourChart } from './HourChart';
import { WeatherGlyph } from './Icons';

interface Props {
  daily: DailyModelData[];
  allHours: BlendedHour[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
  initialDate?: string | null;
}

export default function DaysPage({
  daily,
  allHours,
  lang,
  bengaliNumerals,
  tempUnit,
  initialDate
}: Props) {
  const days = daily.slice(0, 3);
  const [expandedDate, setExpandedDate] = useState<string | null>(
    initialDate ?? days[0]?.date ?? null
  );

  useEffect(() => {
    if (initialDate) setExpandedDate(initialDate);
  }, [initialDate]);

  const dayLabels = ['days.today', 'days.tomorrow', 'days.dayAfter'];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t(lang, 'days.title')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t(lang, 'days.tapDay')}
        </p>
      </div>

      {days.map((d, idx) => {
        const dayHours = allHours.filter((h) => getDateFromIso(h.time) === d.date);
        const maxT = weightedMean(d.temperature_2m_max);
        const minT = weightedMean(d.temperature_2m_min);
        const rainSum = medianValue(d.precipitation_sum);
        const repCode =
          dayHours.find((h) => h.isDay && (h.precipitationMm ?? 0) >= 0.4)?.weatherCode ??
          dayHours[Math.floor(dayHours.length / 2)]?.weatherCode ??
          0;
        const agreement = aggregateAgreement(dayHours);
        const isOpen = expandedDate === d.date;

        return (
          <div
            key={d.date}
            className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setExpandedDate(isOpen ? null : d.date)}
              className="w-full p-4 flex items-center justify-between gap-3 text-left min-h-[76px] hover:bg-slate-50 dark:hover:bg-river-700/40 transition"
              aria-expanded={isOpen}
            >
              <div className="flex items-center gap-3 min-w-0">
                <WeatherGlyph code={repCode} isDay className="w-11 h-11 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-base text-slate-900 dark:text-white">
                    {t(lang, dayLabels[idx] ?? 'days.dayAfter')}
                    <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                      {formatShortDate(d.date, lang, bengaliNumerals)}
                    </span>
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                    <span>
                      {t(lang, 'days.totalRain')}:{' '}
                      <strong>
                        {rainSum !== null
                          ? `${formatNumber(rainSum, { bengali: bengaliNumerals, decimals: 1 })} ${t(lang, 'units.mm')}`
                          : '—'}
                      </strong>
                    </span>
                    {agreement !== null && (
                      <span>
                        {t(lang, 'agreement.label')}:{' '}
                        <strong>{formatNumber(agreement, { bengali: bengaliNumerals })}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatTemp(maxT, tempUnit, bengaliNumerals)}{' '}
                  <span className="text-slate-400 font-normal">
                    / {formatTemp(minT, tempUnit, bengaliNumerals)}
                  </span>
                </p>
                <span className="text-xs text-slate-400">{isOpen ? '▲' : '▼'}</span>
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 dark:border-slate-700/70 p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    🌅 {t(lang, 'days.sunrise')}:{' '}
                    <strong>{formatTimeClock(d.sunrise, lang, bengaliNumerals)}</strong>
                  </span>
                  <span>
                    🌇 {t(lang, 'days.sunset')}:{' '}
                    <strong>{formatTimeClock(d.sunset, lang, bengaliNumerals)}</strong>
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    {t(lang, 'days.hourlyTitle')}
                  </p>
                  <HourChart
                    hours={dayHours}
                    lang={lang}
                    bengaliNumerals={bengaliNumerals}
                    tempUnit={tempUnit}
                  />
                </div>

                {/* Clean Readable 24-Hour Weather Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200/70 dark:border-white/10">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 dark:bg-river-900/80 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2 px-2.5">{lang === 'bn' ? 'সময়' : 'Time'}</th>
                        <th className="py-2 px-1.5 text-center">{lang === 'bn' ? 'অবস্থা' : 'Sky'}</th>
                        <th className="py-2 px-1.5 text-right">{lang === 'bn' ? 'তাপ' : 'Temp'}</th>
                        <th className="py-2 px-1.5 text-right">{lang === 'bn' ? 'অনুভূত' : 'Feels'}</th>
                        <th className="py-2 px-1.5 text-center">{lang === 'bn' ? 'বৃষ্টি' : 'Rain'}</th>
                        <th className="py-2 px-2.5 text-right">{lang === 'bn' ? 'বাতাস' : 'Wind'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                      {dayHours.map((h) => {
                        const rainBadge =
                          h.rainProb !== null
                            ? `${formatNumber(h.rainProb, { bengali: bengaliNumerals })}%`
                            : `${formatNumber(h.rainVotes, { bengali: bengaliNumerals })}/${formatNumber(h.rainModelCount, { bengali: bengaliNumerals })}`;
                        const mmText =
                          h.precipitationMm !== null && h.precipitationMm >= 0.1
                            ? ` (${formatNumber(h.precipitationMm, { bengali: bengaliNumerals, decimals: 1 })})`
                            : '';
                        return (
                          <tr
                            key={h.time}
                            className="hover:bg-slate-50/70 dark:hover:bg-white/5"
                          >
                            <td className="py-2 px-2.5 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {formatHourLabel(h.time, lang, bengaliNumerals)}
                            </td>
                            <td className="py-1.5 px-1.5 text-center">
                              <WeatherGlyph
                                code={h.weatherCode}
                                isDay={h.isDay}
                                className="w-7 h-7 mx-auto"
                              />
                            </td>
                            <td className="py-2 px-1.5 text-right font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                              {formatTemp(h.temperature, tempUnit, bengaliNumerals)}
                            </td>
                            <td className="py-2 px-1.5 text-right text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                              {formatTemp(h.apparentTemp, tempUnit, bengaliNumerals)}
                            </td>
                            <td className="py-2 px-1.5 text-center text-sky-700 dark:text-sky-300 whitespace-nowrap">
                              {rainBadge}
                              {mmText}
                            </td>
                            <td className="py-2 px-2.5 text-right text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                              {h.windSpeed !== null
                                ? `${formatNumber(h.windSpeed, { bengali: bengaliNumerals })}`
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
