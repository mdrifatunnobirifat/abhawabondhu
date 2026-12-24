import type {
  BlendedHour,
  DailyModelData,
  District,
  Lang
} from '../types/weather';
import { getCropAdvice } from '../core/crops';

interface Props {
  district: District;
  areaLabel?: string | null;
  futureHours: BlendedHour[];
  daily: DailyModelData[];
  lang: Lang;
}

export function CropAdviceCard({
  district,
  areaLabel,
  futureHours,
  daily,
  lang
}: Props) {
  const advice = getCropAdvice(district, futureHours, daily);
  const crops = lang === 'bn' ? advice.nextMonthCropsBn : advice.nextMonthCropsEn;
  const tasks = lang === 'bn' ? advice.seasonTasksBn : advice.seasonTasksEn;
  const tips = lang === 'bn' ? advice.weatherTipsBn : advice.weatherTipsEn;
  const regional = lang === 'bn' ? advice.regionalNoteBn : advice.regionalNoteEn;
  const placeName = areaLabel || (lang === 'bn' ? district.bn : district.en);

  return (
    <section className="rounded-3xl bg-white dark:bg-river-800 border border-emerald-200/70 dark:border-emerald-500/25 p-4 shadow-md space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {lang === 'bn' ? advice.seasonBn : advice.seasonEn} · {placeName}
          </p>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            {lang === 'bn'
              ? '🌱 ফসল ও মৌসুমি পরামর্শ'
              : '🌱 Crop & Seasonal Advice'}
          </h3>
        </div>
        <span className="rounded-full bg-emerald-600/10 text-emerald-800 dark:text-emerald-200 px-2.5 py-1 text-[11px] font-bold shrink-0">
          {lang === 'bn' ? advice.nextMonthBn : advice.nextMonthEn}
        </span>
      </div>

      {/* Best crops for next month */}
      <div>
        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1.5">
          {lang === 'bn'
            ? `আগামী মাসে (${advice.nextMonthBn}) ভালো ফসল:`
            : `Best crops for next month (${advice.nextMonthEn}):`}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {crops.map((c) => (
            <span
              key={c}
              className="rounded-full bg-white dark:bg-river-900/70 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:text-emerald-100"
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* Regional note (e.g. Barind tract / Naogaon, Haor, Coastal, Hills) */}
      {regional && (
        <div className="rounded-2xl bg-white/80 dark:bg-river-900/50 border border-emerald-200/60 dark:border-emerald-800/50 px-3 py-2 text-xs text-slate-800 dark:text-slate-200">
          <span className="font-bold text-emerald-800 dark:text-emerald-300">
            {lang === 'bn' ? 'এলাকাভিত্তিক: ' : 'Regional: '}
          </span>
          {regional}
        </div>
      )}

      {/* Weather-driven next 3-day farming tips */}
      <div className="space-y-1.5">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
          {lang === 'bn'
            ? 'আগামী ৩ দিনের আবহাওয়া অনুযায়ী করণীয়:'
            : 'Next 3-day weather actions:'}
        </p>
        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
          {tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="text-emerald-600 dark:text-emerald-400 mt-0.5">•</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Current season checklist */}
      <div className="space-y-1">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
          {lang === 'bn' ? 'এই মৌসুমে করণীয়:' : 'This season checklist:'}
        </p>
        <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
          {tasks.map((task) => (
            <li key={task} className="flex items-start gap-2">
              <span className="text-amber-600 dark:text-amber-400 mt-0.5">✓</span>
              <span>{task}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/40">
        {lang === 'bn'
          ? 'মৌসুম ও আবহাওয়া-ভিত্তিক সাধারণ পরামর্শ — চূড়ান্ত সিদ্ধান্তে স্থানীয় কৃষি অফিস (DAE)-এর নির্দেশনা নিন।'
          : 'General seasonal & weather-based guidance — consult your local agriculture office (DAE) for specifics.'}
      </p>
    </section>
  );
}
