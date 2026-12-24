import type { BlendedHour, DailyModelData, District, Lang, TempUnit } from '../types/weather';
import { t, getWmoLabel } from '../i18n';
import { formatNumber, formatTemp, getDateFromIso } from '../i18n/numerals';
import { generateSummary } from '../i18n/summaries';
import { medianValue, weightedMean } from '../core/blend';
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
 * Compact 4x2-style widget view designed for:
 * - Phone web-widget apps (Android Web Widget / KWGT / Edge / iOS)
 * - Quick home-screen glance preview
 * Accessible via `/?view=widget`
 */
export default function WidgetView({
  district,
  locationDisplay,
  isGps,
  futureHours,
  allHours,
  daily,
  lang,
  bengaliNumerals,
  tempUnit,
  onExitWidget
}: Props) {
  const current = futureHours[0];
  const threeDays = daily.slice(0, 3);
  const dayKeys = ['days.today', 'days.tomorrow', 'days.dayAfter'];

  if (!current) {
    return (
      <div className="min-h-dvh bg-[#181c26] flex items-center justify-center p-4 text-slate-300 text-sm">
        {t(lang, 'status.loading')}
      </div>
    );
  }

  const summary = generateSummary(futureHours, lang);
  const todayMin = threeDays[0] ? weightedMean(threeDays[0].temperature_2m_min) : null;
  const todayMax = threeDays[0] ? weightedMean(threeDays[0].temperature_2m_max) : null;

  return (
    <div className="min-h-dvh bg-[#181c26] text-white flex flex-col items-center justify-center p-4 gap-4">
      {/* Compact 4x2 Phone Widget Card */}
      <button
        type="button"
        onClick={onExitWidget}
        className="w-full max-w-[380px] text-left rounded-[28px] ambient-forecast-card border border-white/10 p-4 shadow-2xl transition active:scale-[0.98]"
        aria-label={lang === 'bn' ? 'পুরো অ্যাপ খুলুন' : 'Open full app'}
      >
        {/* Top row: location + AQI pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isGps ? 'bg-emerald-400 animate-pulse' : 'bg-amber-300'
              }`}
            />
            <span className="truncate text-xs font-bold text-white/95">
              {locationDisplay || (lang === 'bn' ? district.bn : district.en)}
            </span>
          </div>
          {current.usAqi !== null && (
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200 shrink-0">
              US AQI {formatNumber(current.usAqi, { bengali: bengaliNumerals })}
            </span>
          )}
        </div>

        {/* Center row: 3D icon + big temp + simple verdict */}
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <WeatherGlyph
              code={current.weatherCode}
              isDay={current.isDay}
              className="w-16 h-16 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-4xl font-bold leading-none tabular-nums">
                {formatTemp(current.temperature, tempUnit, bengaliNumerals, true)}
              </div>
              <p className="text-xs text-white/80 truncate mt-1">
                {getWmoLabel(current.weatherCode, lang)}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${
                summary.willRain
                  ? 'bg-sky-400/20 text-sky-200'
                  : 'bg-emerald-400/20 text-emerald-200'
              }`}
            >
              {summary.willRain ? '🌧️ ' : '☀️ '}
              {summary.headline}
            </span>
            {todayMax !== null && todayMin !== null && (
              <p className="text-[11px] text-white/70 mt-1 tabular-nums">
                {formatTemp(todayMax, tempUnit, bengaliNumerals)} /{' '}
                {formatTemp(todayMin, tempUnit, bengaliNumerals)}
              </p>
            )}
          </div>
        </div>

        {/* Metrics pill row: Humidity, Wind, Agreement */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-[10px]">
          <div className="rounded-full bg-white/10 border border-white/10 py-1 px-2 text-center text-white/90 truncate">
            💧{' '}
            {current.humidity !== null
              ? `${formatNumber(current.humidity, { bengali: bengaliNumerals })}%`
              : '—'}
          </div>
          <div className="rounded-full bg-white/10 border border-white/10 py-1 px-2 text-center text-white/90 truncate">
            💨{' '}
            {current.windSpeed !== null
              ? `${formatNumber(current.windSpeed, { bengali: bengaliNumerals })} ${t(lang, 'units.kmh')}`
              : '—'}
          </div>
          <div className="rounded-full bg-white/10 border border-white/10 py-1 px-2 text-center text-amber-200 font-semibold truncate">
            {current.agreement.score !== null
              ? `${lang === 'bn' ? 'মিল' : 'Agree'} ${formatNumber(current.agreement.score, { bengali: bengaliNumerals })}%`
              : '—'}
          </div>
        </div>

        {/* Bottom 3-day compact bar */}
        {threeDays.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-white/10 grid grid-cols-3 gap-2">
            {threeDays.map((d, idx) => {
              const dayHours = allHours.filter((h) => getDateFromIso(h.time) === d.date);
              const maxT = weightedMean(d.temperature_2m_max);
              const rainSum = medianValue(d.precipitation_sum) ?? 0;
              const willRain =
                rainSum >= 0.4 ||
                dayHours.some((h) => (h.precipitationMm ?? 0) >= 0.3 || (h.rainProb ?? 0) >= 50);
              const code =
                dayHours.find((h) => h.isDay && (h.precipitationMm ?? 0) >= 0.4)?.weatherCode ??
                dayHours[Math.floor(dayHours.length / 2)]?.weatherCode ??
                0;
              return (
                <div key={d.date} className="flex items-center justify-center gap-1.5 text-[11px]">
                  <WeatherGlyph code={code} isDay className="w-6 h-6 shrink-0" />
                  <div className="leading-tight">
                    <p className="text-white/70 text-[10px]">
                      {t(lang, dayKeys[idx] ?? 'days.dayAfter')}
                    </p>
                    <p className="font-bold tabular-nums">
                      {formatTemp(maxT, tempUnit, bengaliNumerals)}
                      <span className="ml-1 text-[9px] font-normal text-white/60">
                        {willRain ? '💧' : '☀️'}
                      </span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </button>

      {/* Exit preview hint */}
      <button
        type="button"
        onClick={onExitWidget}
        className="rounded-full bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white/90 transition"
      >
        {lang === 'bn' ? '← পুরো অ্যাপে ফিরে যান' : '← Back to full app'}
      </button>
    </div>
  );
}
