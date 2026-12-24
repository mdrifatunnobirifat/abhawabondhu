import type { Lang, TempUnit, WeatherAlert } from '../types/weather';
import { BMD_OFFICIAL_URL } from '../core/thresholds';
import { t } from '../i18n';
import { convertTemp, formatNumber } from '../i18n/numerals';
import { ExternalIcon } from './Icons';

interface Props {
  alerts: WeatherAlert[];
  lang: Lang;
  bengaliNumerals: boolean;
  tempUnit: TempUnit;
}

export function AlertBanner({ alerts, lang, bengaliNumerals, tempUnit }: Props) {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {alerts.map((alert) => {
        const params: Record<string, string | number> = {};
        for (const [k, v] of Object.entries(alert.params)) {
          if (k === 'tierKey' && typeof v === 'string') {
            params.tier = t(lang, v);
          } else if (k === 'val' && typeof v === 'number' && alert.type === 'heat_extreme') {
            params[k] = formatNumber(convertTemp(v, tempUnit), { bengali: bengaliNumerals });
          } else if (typeof v === 'number') {
            params[k] = formatNumber(v, {
              bengali: bengaliNumerals,
              decimals: Number.isInteger(v) ? 0 : 1
            });
          } else {
            params[k] = v;
          }
        }

        const style =
          alert.severity === 'danger'
            ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-100'
            : alert.severity === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100'
              : 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/40 dark:border-sky-800 dark:text-sky-100';

        return (
          <div
            key={alert.id}
            className={`rounded-3xl border p-3.5 shadow-md ${style}`}
            role="alert"
          >
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none mt-0.5" aria-hidden="true">
                {alert.severity === 'danger'
                  ? '🚨'
                  : alert.severity === 'warning'
                    ? '⚠️'
                    : '🌫️'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm">{t(lang, alert.titleKey)}</p>
                <p className="text-xs sm:text-sm opacity-90 mt-0.5">
                  {t(lang, alert.bodyKey, params)}
                </p>
                <p className="text-[11px] opacity-75 mt-1.5">
                  {t(lang, 'alerts.disclaimer')}
                </p>
                <a
                  href={BMD_OFFICIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-slate-900/50 border border-current/20 px-2.5 py-1.5 text-xs font-semibold min-h-[36px] hover:bg-white dark:hover:bg-slate-900 transition"
                >
                  <span>{t(lang, 'alerts.bmdButton')}</span>
                  <ExternalIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
