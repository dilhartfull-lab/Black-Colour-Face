import { CalendarClock, Globe, Languages, Layers, Moon, RotateCcw, SlidersHorizontal, Sun, X } from 'lucide-react';
import { LANGUAGES, getLanguageOption, isBuiltInLanguage } from '../i18n';
import type { TranslationStrings } from '../i18n';
import type { DetailLevel, FilterTab, FutureHorizon, LanguageCode, RegionFocus, SearchPreferences } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: SearchPreferences;
  onUpdatePreferences: (next: SearchPreferences) => void;
  onOpenMoreLanguages: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetDefaults: () => void;
  t: TranslationStrings;
}

const REGIONS: RegionFocus[] = [
  'Global',
  'North America',
  'South Asia',
  'Europe',
  'Middle East',
  'East Asia',
];

const FUTURE_HORIZONS: { id: FutureHorizon; label: string; desc: string }[] = [
  { id: '2027-2030', label: '2027–2030', desc: 'Balanced near-term to long-term outlook' },
  { id: 'Early 2027', label: 'Early 2027', desc: 'Q1–Q2 2027 launches & immediate moves' },
  { id: 'Mid-Late 2027', label: 'Mid–Late 2027', desc: 'Q3–Q4 2027 growth & scaling plays' },
  { id: '2028-2030', label: '2028–2030', desc: 'Long-range emerging shifts & bets' },
];

export function SettingsModal({
  open,
  onClose,
  preferences,
  onUpdatePreferences,
  onOpenMoreLanguages,
  darkMode,
  onToggleDarkMode,
  onResetDefaults,
  t,
}: SettingsModalProps) {
  if (!open) return null;

  const DEFAULT_TABS: { id: FilterTab; label: string }[] = [
    { id: 'all', label: t.tabAll },
    { id: 'video', label: t.tabVideo },
    { id: 'blog', label: t.tabBlog },
    { id: 'short', label: t.tabShort },
    { id: 'keywords', label: t.tabKeywords },
    { id: 'future', label: t.tabFuture },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="settings-modal-title"
            className="font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {t.settingsTitle}
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {t.settingsSubtitle}
        </p>

        <div className="mt-6 space-y-6 divide-y divide-slate-100 dark:divide-slate-800">
          {/* Language */}
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Languages className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <label htmlFor="language-select">{t.languageLabel}</label>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Translate the app interface and generate niche reports in any of 21 languages
            </p>
            <select
              id="language-select"
              value={preferences.language}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  language: e.target.value as LanguageCode,
                  customLanguageName: undefined,
                })
              }
              className="mt-2.5 h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} — {lang.englishName}
                </option>
              ))}
              {!isBuiltInLanguage(preferences.language) && (
                <option value={preferences.language}>
                  {getLanguageOption(preferences.language, preferences.customLanguageName).nativeName} —{' '}
                  {getLanguageOption(preferences.language, preferences.customLanguageName).englishName}
                </option>
              )}
            </select>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMoreLanguages();
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.moreLanguagesButton} (Search any language)</span>
            </button>
          </div>

          {/* Appearance */}
          <div className="pt-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.appearanceLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark theme
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Dark mode' : 'Light mode'}</span>
            </button>
          </div>

          {/* Region Focus */}
          <div className="pt-5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Globe className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{t.regionLabel}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Tailor trends, audience estimates, and examples toward a region or worldwide
            </p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {REGIONS.map((region) => {
                const active = preferences.region === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, region })}
                    className={`rounded-xl px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Level */}
          <div className="pt-5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{t.detailLabel}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Choose between full educational deep-dives or concise summaries
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'deep', title: 'Deep Research', desc: 'Maximum education, solutions & future outlook' },
                  { id: 'standard', title: 'Standard', desc: 'Crisp, fast overview and key ideas' },
                ] as { id: DetailLevel; title: string; desc: string }[]
              ).map((option) => {
                const active = preferences.detailLevel === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, detailLevel: option.id })}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/50'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {option.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {option.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upcoming Target Date / Future Horizon */}
          <div className="pt-5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              <CalendarClock className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{t.futureHorizonLabel}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Focus upcoming-date forecasts and online/offline execution plans on a specific future window
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FUTURE_HORIZONS.map((horizon) => {
                const active = preferences.futureHorizon === horizon.id;
                return (
                  <button
                    key={horizon.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, futureHorizon: horizon.id })}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/50'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {horizon.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {horizon.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Results Tab */}
          <div className="pt-5">
            <label
              htmlFor="default-tab-select"
              className="block text-sm font-semibold text-slate-900 dark:text-white"
            >
              {t.defaultTabLabel}
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Which tab opens first when a search finishes
            </p>
            <select
              id="default-tab-select"
              value={preferences.defaultTab}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  defaultTab: e.target.value as FilterTab,
                })
              }
              className="mt-2.5 h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {DEFAULT_TABS.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.resetDefaults}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {t.doneButton}
          </button>
        </div>
      </div>
    </div>
  );
}
