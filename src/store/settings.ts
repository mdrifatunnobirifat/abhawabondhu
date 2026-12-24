import { create } from 'zustand';
import type { AppSettings, Lang, TempUnit, ThemeMode } from '../types/weather';

const STORAGE_KEY = 'abhawa_bondhu_settings_v2';

const DEFAULT_SETTINGS: AppSettings = {
  lang: 'bn',
  bengaliNumerals: true,
  tempUnit: 'C',
  theme: 'dark',
  largeText: false
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(s: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Ignore
  }
}

interface SettingsState extends AppSettings {
  setLang: (lang: Lang) => void;
  setBengaliNumerals: (val: boolean) => void;
  setTempUnit: (unit: TempUnit) => void;
  setTheme: (theme: ThemeMode) => void;
  setLargeText: (val: boolean) => void;
}

export const useSettingsStore = create<SettingsState>((set) => {
  const initial = loadSettings();
  const update = (patch: Partial<AppSettings>) =>
    set((state) => {
      const next: AppSettings = {
        lang: patch.lang ?? state.lang,
        bengaliNumerals: patch.bengaliNumerals ?? state.bengaliNumerals,
        tempUnit: patch.tempUnit ?? state.tempUnit,
        theme: patch.theme ?? state.theme,
        largeText: patch.largeText ?? state.largeText
      };
      saveSettings(next);
      return next;
    });

  return {
    ...initial,
    setLang: (lang) =>
      update({
        lang,
        bengaliNumerals: lang === 'bn'
      }),
    setBengaliNumerals: (bengaliNumerals) => update({ bengaliNumerals }),
    setTempUnit: (tempUnit) => update({ tempUnit }),
    setTheme: (theme) => update({ theme }),
    setLargeText: (largeText) => update({ largeText })
  };
});
