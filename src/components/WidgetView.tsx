import type { BlendedHour, DailyModelData, District, Lang, TempUnit } from '../types/weather';
import { t, getWmoLabel } from '../i18n';
import { formatNumber, formatTemp } from '../i18n/numerals';
import { generateSummary } from '../i18n/summaries';
import { weightedMean } from '../core/blend';
import { WeatherGlyph } from './Icons';

interface Props {
  district: District;
  locationDisplay: string;
  isGps: boolean;
  futureHours: BlendedHour[];
  allHours: BlendedHour[];
  daily: DailyModelData[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
  onExitWidget: () => void;
}

/**
 * Today-only Joyful Sky widget preview matching the native Android 4x2 widget.
 * 3-day & hourly tables live inside the full app.
 */
export default function WidgetView({
  district,
  locationDisplay,
  isGps,
  futureHours,
  daily,
  lang,
  bengaliNumerals,
  tempUnit,
  onExitWidget
}: Props) {
  const current = futureHours[0];
  const today = daily[0];

  if (!current) {
    return (
      <div className="min-h-dvh bg-[#181c26] flex items-center justify-center p-4 text-slate-300 text-sm">
        {t(lang, 'status.loading')}
      </div>
    );
  }

  const summary = generateSummary(futureHours, lang);
  const maxT = today ? weightedMean(today.temperature_2m_max) : null;
  const minT = today ? weightedMean(today.temperature_2m_min) : null;

  const cardBg = summary.willRain
    ? 'bg-gradient-to-br from-[#0284C7] via-[#475569] to-[#1E293B] text-white'
    : 'bg-gradient-to-br from-[#38BDF8] via-[#CFEFF9] to-[#FDE047] text-[#0F2548]';
  const mutedCls = summary.willRain ? 'text-slate-200' : 'text-[#475569]';
  const pillCls = summary.willRain
    ? 'bg-white/20 border-white/25 text-white'
    : 'bg-[#F8FAFC]/85 border-white text-[#0F2548]';
  const verdictBg = summary.willRain ? 'bg-[#0284C7]' : 'bg-[#10B981]';

  return (
    <div className="min-h-dvh bg-[#eef2ff] dark:bg-[#181c26] flex flex-col items-center justify-center p-4 gap-4">
      {/* Today-only Joyful Sky Widget */}
      <button
        type="button"
        onClick={onExitWidget}
        className={`w-full max-w-[380px] text-left rounded-[26px] border border-white/80 p-4 shadow-2xl transition active:scale-[0.98] ${cardBg}`}
        aria-label={lang === 'bn' ? 'পুরো অ্যাপ খুলুন' : 'Open full app'}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={isGps ? 'text-emerald-600' : ''}>📍</span>
            <span className="truncate text-sm font-bold">
              {locationDisplay || (lang === 'bn' ? district.bn : district.en)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {current.agreement.score !== null && (
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pillCls}`}>
                {lang === 'bn' ? 'মিল' : 'Agree'}{' '}
                {formatNumber(current.agreement.score, { bengali: bengaliNumerals })}%
              </span>
            )}
            <span className={`rounded-full border w-7 h-7 flex items-center justify-center text-sm font-bold ${pillCls}`}>
              ↻
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <WeatherGlyph
              code={current.weatherCode}
              isDay={current.isDay}
              className="w-14 h-14 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-3xl sm:text-4xl font-bold leading-none tabular-nums">
                {formatTemp(current.temperature, tempUnit, bengaliNumerals, true)}
              </div>
              <p className={`text-xs font-semibold truncate mt-1 ${mutedCls}`}>
                {getWmoLabel(current.weatherCode, lang)}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`inline-block rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-md ${verdictBg}`}
            >
              {summary.willRain ? '🌧 ' : '☀ '}
              {summary.headline}
            </span>
            <p className="text-[11px] font-bold mt-1">
              {t(lang, 'current.feelsLike')}{' '}
              {formatTemp(current.apparentTemp, tempUnit, bengaliNumerals, true)}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] font-bold">
          <div className={`rounded-full border py-1 px-2 text-center truncate ${pillCls}`}>
            💧{' '}
            {current.humidity !== null
              ? `${formatNumber(current.humidity, { bengali: bengaliNumerals })}%`
              : '—'}
          </div>
          <div className={`rounded-full border py-1 px-2 text-center truncate ${pillCls}`}>
            💨{' '}
            {current.windSpeed !== null
              ? `${formatNumber(current.windSpeed, { bengali: bengaliNumerals })} ${t(lang, 'units.kmh')}`
              : '—'}
          </div>
          <div className={`rounded-full border py-1 px-2 text-center truncate ${pillCls}`}>
            {current.usAqi !== null
              ? `AQI ${formatNumber(current.usAqi, { bengali: bengaliNumerals })}`
              : 'AQI —'}
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
          <span>
            {lang === 'bn' ? 'আজ:' : 'Today:'}{' '}
            {formatTemp(maxT, tempUnit, bengaliNumerals)} /{' '}
            {formatTemp(minT, tempUnit, bengaliNumerals)}
          </span>
          <span className={mutedCls}>
            {lang === 'bn' ? 'বিস্তারিত টেবিল দেখতে ট্যাপ করুন ›' : 'Tap for full table ›'}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={onExitWidget}
        className="rounded-full bg-slate-900/10 dark:bg-white/10 hover:bg-slate-900/20 dark:hover:bg-white/15 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-white transition"
      >
        {lang === 'bn' ? '← পুরো অ্যাপে ফিরে যান' : '← Back to full app'}
      </button>
    </div>
  );
}
