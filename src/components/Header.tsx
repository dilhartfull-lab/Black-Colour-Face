import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  Check,
  ChevronDown,
  Globe,
  History,
  Languages,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type { AppView, LanguageCode } from '../types';
import { LANGUAGES, getLanguageOption, isBuiltInLanguage } from '../i18n';
import type { TranslationStrings } from '../i18n';
import { Logo } from './Logo';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onRequestDeleteData: () => void;
  onOpenSettings: () => void;
  savedCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  language: LanguageCode;
  customLanguageName?: string;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenMoreLanguages: () => void;
  t: TranslationStrings;
}

export function Header({
  currentView,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onRequestDeleteData,
  onOpenSettings,
  savedCount,
  darkMode,
  onToggleDarkMode,
  language,
  customLanguageName,
  onChangeLanguage,
  onOpenMoreLanguages,
  t,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentLang = getLanguageOption(language, customLanguageName);

  const initials =
    user?.displayName
      ?.split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
          aria-label="NicheScope Home"
        >
          <Logo size="sm" />
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView === 'home' || currentView === 'results'
                ? 'border-blue-600 text-slate-900 dark:border-blue-400 dark:text-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navExplore}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('saved')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView === 'saved'
                ? 'border-blue-600 text-slate-900 dark:border-blue-400 dark:text-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navSaved}{user && savedCount > 0 ? ` (${savedCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView === 'history'
                ? 'border-blue-600 text-slate-900 dark:border-blue-400 dark:text-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navHistory}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('how-to-use')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView === 'how-to-use'
                ? 'border-blue-600 text-slate-900 dark:border-blue-400 dark:text-white'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navHowToUse}
          </button>
        </nav>

        {/* Zone 3: Language switcher + Theme toggle + Profile / Sign in */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Language dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-expanded={langOpen}
              aria-haspopup="menu"
              aria-label={t.languageLabel}
              title={currentLang.nativeName}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <Languages className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>{currentLang.shortLabel}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </button>

            {langOpen && (
              <div
                role="menu"
                aria-label={t.languageLabel}
                className="absolute right-0 mt-2 w-64 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-50"
              >
                <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.languageLabel} ({LANGUAGES.length})
                </div>
                {LANGUAGES.map((opt) => {
                  const selected = opt.code === language;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeLanguage(opt.code);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-medium">{opt.nativeName}</span>
                        {opt.nativeName !== opt.englishName && (
                          <span className="ml-1.5 text-[11px] text-slate-400">
                            {opt.englishName}
                          </span>
                        )}
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}

                {!isBuiltInLanguage(language) && (
                  <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1 px-3.5 py-2 flex items-center justify-between gap-2 bg-blue-50/70 dark:bg-blue-950/40 text-xs font-semibold text-blue-700 dark:text-blue-300">
                    <span className="truncate">{currentLang.nativeName}</span>
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </div>
                )}

                <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5 px-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setLangOpen(false);
                      onOpenMoreLanguages();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.moreLanguagesButton}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {authLoading ? (
            <div className="h-10 w-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-1.5 pr-3 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User profile'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-semibold text-white">
                    {initials}
                  </span>
                )}
                <span className="hidden md:inline max-w-[130px] truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                  {user.displayName || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {user.displayName || 'Creator'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('saved');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Bookmark className="h-4 w-4 text-slate-400" />
                      {t.navSaved}
                      {savedCount > 0 && (
                        <span className="ml-auto font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {savedCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('history');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <History className="h-4 w-4 text-slate-400" />
                      {t.navHistory}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                      {t.settings}
                    </button>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onRequestDeleteData();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete my data</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      {t.signOut}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 dark:bg-white px-4 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="h-4 w-4" />
              <span>{t.signIn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary nav strip */}
      <div className="flex sm:hidden items-center justify-around border-t border-slate-100 dark:border-slate-800/80 px-2 py-1.5 text-xs font-medium">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
            currentView === 'home' || currentView === 'results'
              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t.navExplore}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
            currentView === 'saved'
              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t.navSaved}{user && savedCount > 0 ? ` (${savedCount})` : ''}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
            currentView === 'history'
              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t.navHistory}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('how-to-use')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
            currentView === 'how-to-use'
              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t.navHowToUse}
        </button>
      </div>
    </header>
  );
}
