import type { BlendedHour, Lang, ModelId, TempUnit } from '../types/weather';
import { MODEL_IDS } from '../types/weather';
import { t } from '../i18n';
import { convertTemp, formatHourLabel, formatNumber, formatTemp } from '../i18n/numerals';

interface Props {
  futureHours: BlendedHour[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
}

const MODEL_META: Record<ModelId, { label: string; color: string }> = {
  ecmwf: { label: 'ECMWF (EU)', color: '#0f766e' },
  icon: { label: 'ICON (DE)', color: '#2563eb' },
  gfs: { label: 'GFS (US)', color: '#d97706' }
};

export default function ModelCompare({
  futureHours,
  lang,
  bengaliNumerals,
  tempUnit
}: Props) {
  const slice = futureHours.slice(0, 48);
  const current = slice[0];

  const hasTemp = (id: ModelId) =>
    slice.some((h) => h.models.temperature[id] !== null);
  const hasPrecip = (id: ModelId) =>
    slice.some((h) => h.models.precipitation[id] !== null);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t(lang, 'models.title')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t(lang, 'models.subtitle')}
        </p>
      </div>

      {/* Snapshot table */}
      {current && (
        <div className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
            {t(lang, 'models.currentSnapshot')}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {MODEL_IDS.map((id) => {
              const tempVal = current.models.temperature[id];
              const pVal = current.models.precipitation[id];
              const probVal = current.models.precipitation_probability[id];
              return (
                <div
                  key={id}
                  className="rounded-xl bg-slate-50 dark:bg-river-900/70 p-2.5 border-t-4"
                  style={{ borderTopColor: MODEL_META[id].color }}
                >
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {MODEL_META[id].label}
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {tempVal !== null
                      ? formatTemp(tempVal, tempUnit, bengaliNumerals)
                      : t(lang, 'models.missingInModel')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pVal !== null
                      ? `${formatNumber(pVal, { bengali: bengaliNumerals, decimals: 1 })} ${t(lang, 'units.mm')}`
                      : t(lang, 'models.missingInModel')}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {probVal !== null
                      ? `${t(lang, 'models.rainProb')}: ${formatNumber(probVal, { bengali: bengaliNumerals })}%`
                      : `${t(lang, 'models.rainProb')}: ${t(lang, 'models.missingInModel')}`}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
            {t(lang, 'models.weightsNote')}
          </p>
        </div>
      )}

      {/* Temperature Multi-Line Chart */}
      <div className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 p-4 shadow-sm space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {t(lang, 'models.tempChart')}
        </h3>
        <Legend availability={{ ecmwf: hasTemp('ecmwf'), icon: hasTemp('icon'), gfs: hasTemp('gfs') }} lang={lang} />
        <MultiLineSvg
          hours={slice}
          getValue={(h, id) => {
            const v = h.models.temperature[id];
            return v !== null ? convertTemp(v, tempUnit) : null;
          }}
          unitLabel="°"
          lang={lang}
          bengaliNumerals={bengaliNumerals}
        />
      </div>

      {/* Rain Multi-Line Chart */}
      <div className="rounded-2xl bg-white dark:bg-river-800 border border-slate-200/80 dark:border-slate-700/80 p-4 shadow-sm space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {t(lang, 'models.rainChart')}
        </h3>
        <Legend availability={{ ecmwf: hasPrecip('ecmwf'), icon: hasPrecip('icon'), gfs: hasPrecip('gfs') }} lang={lang} />
        <MultiLineSvg
          hours={slice}
          getValue={(h, id) => h.models.precipitation[id]}
          unitLabel=""
          lang={lang}
          bengaliNumerals={bengaliNumerals}
          minFloor={0}
          minRange={2}
        />
      </div>
    </section>
  );
}

function Legend({
  availability,
  lang
}: {
  availability: Record<ModelId, boolean>;
  lang: Lang;
}) {
  return (
    <div className="flex flex-wrap gap-3 text-xs">
      {MODEL_IDS.map((id) => (
        <span key={id} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
          <span
            className="w-3 h-1 rounded-full inline-block"
            style={{ backgroundColor: MODEL_META[id].color }}
          />
          <span>{MODEL_META[id].label}</span>
          {!availability[id] && (
            <span className="text-[11px] text-rose-600 dark:text-rose-400">
              ({t(lang, 'models.missingInModel')})
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

function MultiLineSvg({
  hours,
  getValue,
  unitLabel,
  lang,
  bengaliNumerals,
  minFloor,
  minRange = 2
}: {
  hours: BlendedHour[];
  getValue: (h: BlendedHour, id: ModelId) => number | null;
  unitLabel: string;
  lang: Lang;
  bengaliNumerals: boolean;
  minFloor?: number;
  minRange?: number;
}) {
  if (hours.length < 2) return null;

  const allVals: number[] = [];
  for (const h of hours) {
    for (const id of MODEL_IDS) {
      const v = getValue(h, id);
      if (v !== null) allVals.push(v);
    }
  }
  if (allVals.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-slate-500">
        {t(lang, 'models.missingInModel')}
      </p>
    );
  }

  const w = 520;
  const h = 165;
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minV = minFloor !== undefined ? Math.min(minFloor, rawMin) : Math.floor(rawMin - 1);
  const maxV = Math.max(minV + minRange, Math.ceil(rawMax + (minFloor !== undefined ? 0.5 : 1)));
  const range = Math.max(1, maxV - minV);

  const xAt = (i: number) => padL + (i / (hours.length - 1)) * plotW;
  const yAt = (v: number) => padT + plotH - ((v - minV) / range) * plotH;
  const step = Math.max(1, Math.floor(hours.length / 4));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[300px] h-auto" aria-hidden="true">
        {[minV, (minV + maxV) / 2, maxV].map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              y1={yAt(tick)}
              x2={w - padR}
              y2={yAt(tick)}
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 6}
              y={yAt(tick) + 4}
              textAnchor="end"
              fontSize="11"
              fill="currentColor"
              fillOpacity="0.65"
            >
              {formatNumber(tick, { bengali: bengaliNumerals, decimals: tick % 1 === 0 ? 0 : 1 })}
              {unitLabel}
            </text>
          </g>
        ))}

        {MODEL_IDS.map((id) => {
          let d = '';
          let started = false;
          hours.forEach((hr, i) => {
            const val = getValue(hr, id);
            if (val === null) {
              started = false;
              return;
            }
            const x = xAt(i).toFixed(1);
            const y = yAt(val).toFixed(1);
            d += started ? ` L ${x} ${y}` : `M ${x} ${y}`;
            started = true;
          });
          if (!d) return null;
          return (
            <path
              key={id}
              d={d}
              fill="none"
              stroke={MODEL_META[id].color}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {hours.map((hr, i) => {
          if (i % step !== 0 && i !== hours.length - 1) return null;
          return (
            <text
              key={hr.time}
              x={xAt(i)}
              y={h - 6}
              textAnchor={i === 0 ? 'start' : i === hours.length - 1 ? 'end' : 'middle'}
              fontSize="11"
              fill="currentColor"
              fillOpacity="0.65"
            >
              {formatHourLabel(hr.time, lang, bengaliNumerals)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
