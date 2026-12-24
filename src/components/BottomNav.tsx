import type { TabId, Lang } from '../types/weather';
import { t } from '../i18n';

interface Props {
  active: TabId;
  onChange: (tab: TabId) => void;
  lang: Lang;
}

const ITEMS: { id: TabId; icon: (cls: string) => JSX.Element }[] = [
  {
    id: 'today',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'when',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    id: 'days',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'models',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M4 19h16M5 15l4-5 4 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    id: 'settings',
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
    )
  }
];

export function BottomNav({ active, onChange, lang }: Props) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-river-950/95 backdrop-blur-md safe-bottom"
      aria-label="Primary"
    >
      <div className="mx-auto max-w-lg md:max-w-xl grid grid-cols-5">
        {ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`relative min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-amber-600 dark:text-amber-300 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-full bg-gradient-to-r from-amber-300 to-orange-400" />
              )}
              {item.icon(`w-5 h-5 ${isActive ? 'scale-105' : ''}`)}
              <span>{t(lang, `nav.${item.id}`)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
