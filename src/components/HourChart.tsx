import type { BlendedHour, Lang, TempUnit } from '../types/weather';
import { convertTemp, formatHourLabel, formatNumber } from '../i18n/numerals';

interface Props {
  hours: BlendedHour[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
}

export function HourChart({ hours, lang, bengaliNumerals, tempUnit }: Props) {
  if (hours.length < 2) return null;

  const w = 520;
  const h = 160;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const temps = hours.map((hr) =>
    hr.temperature !== null ? convertTemp(hr.temperature, tempUnit) : null
  );
  const validTemps = temps.filter((v): v is number => v !== null);
  const minT = validTemps.length ? Math.floor(Math.min(...validTemps) - 1) : 15;
  const maxT = validTemps.length ? Math.ceil(Math.max(...validTemps) + 1) : 35;
  const rangeT = Math.max(2, maxT - minT);

  const rains = hours.map((hr) => hr.precipitationMm ?? 0);
  const maxRain = Math.max(2, ...rains);

  const xAt = (i: number) => padL + (i / (hours.length - 1)) * plotW;
  const yTemp = (tVal: number) => padT + plotH - ((tVal - minT) / rangeT) * plotH;

  let pathD = '';
  let started = false;
  temps.forEach((val, i) => {
    if (val === null) {
      started = false;
      return;
    }
    const x = xAt(i).toFixed(1);
    const y = yTemp(val).toFixed(1);
    pathD += started ? ` L ${x} ${y}` : `M ${x} ${y}`;
    started = true;
  });

  const step = Math.max(1, Math.floor(hours.length / 4));
  const barW = Math.max(4, plotW / hours.length - 3);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full min-w-[300px] h-auto"
        role="img"
        aria-label="Hourly temperature and rain chart"
      >
        {/* Horizontal guides */}
        {[minT, Math.round((minT + maxT) / 2), maxT].map((tick) => (
          <g key={tick}>
            <line
              x1={padL}
              y1={yTemp(tick)}
              x2={w - padR}
              y2={yTemp(tick)}
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 6}
              y={yTemp(tick) + 4}
              textAnchor="end"
              fontSize="11"
              fill="currentColor"
              fillOpacity="0.65"
            >
              {formatNumber(tick, { bengali: bengaliNumerals })}°
            </text>
          </g>
        ))}

        {/* Rain bars */}
        {rains.map((mm, i) => {
          if (mm <= 0.05) return null;
          const bh = Math.max(3, (mm / maxRain) * (plotH * 0.45));
          return (
            <rect
              key={hours[i].time}
              x={xAt(i) - barW / 2}
              y={padT + plotH - bh}
              width={barW}
              height={bh}
              rx="2"
              fill="#0ea5e9"
              fillOpacity="0.45"
            />
          );
        })}

        {/* Temperature line */}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#0f766e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* X labels */}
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
              fillOpacity="0.7"
            >
              {formatHourLabel(hr.time, lang, bengaliNumerals)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
