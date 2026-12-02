import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Languages, Loader2, Search, X } from 'lucide-react';
import { LANGUAGES, MORE_LANGUAGES } from '../i18n';
import type { LanguageOption } from '../i18n';
import type { LanguageCode } from '../types';

interface MoreLanguagesModalProps {
  open: boolean;
  onClose: () => void;
  currentLanguage: LanguageCode;
  customLanguageName?: string;
  translating?: boolean;
  onSelectLanguage: (code: LanguageCode, languageName: string) => void;
}

export function MoreLanguagesModal({
  open,
  onClose,
  currentLanguage,
  customLanguageName,
  translating = false,
  onSelectLanguage,
}: MoreLanguagesModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSearchQuery('');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const allOptions: LanguageOption[] = [...MORE_LANGUAGES, ...LANGUAGES];
    if (!q) return MORE_LANGUAGES;
    return allOptions.filter(
      (lang) =>
        lang.englishName.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (!open) return null;

  const trimmedCustom = searchQuery.trim();
  const hasExactMatch = filteredLanguages.some(
    (l) =>
      l.englishName.toLowerCase() === trimmedCustom.toLowerCase() ||
      l.nativeName.toLowerCase() === trimmedCustom.toLowerCase()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="more-languages-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl max-h-[88vh] flex flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close more languages"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 pr-8">
          <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <h2
            id="more-languages-title"
            className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
          >
            More Languages
          </h2>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Search any world language to translate the app interface and generate niche reports in that language.
        </p>

        {/* Search input */}
        <div className="relative mt-4">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any language (e.g., Punjabi, Pashto, Korean, Italian, Farsi)..."
            aria-label="Search any language"
            className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
          />
        </div>

        {/* Custom typed language option */}
        {trimmedCustom.length >= 2 && !hasExactMatch && (
          <button
            type="button"
            disabled={translating}
            onClick={() => {
              const slug = `custom:${trimmedCustom.toLowerCase().slice(0, 40)}`;
              onSelectLanguage(slug, trimmedCustom);
            }}
            className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-3 text-left text-xs sm:text-sm font-medium text-blue-800 dark:text-blue-200 hover:bg-blue-100/80 dark:hover:bg-blue-950/70 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Translate app &amp; results to &ldquo;{trimmedCustom}&rdquo;
              </span>
            </span>
            {translating && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
          </button>
        )}

        {/* Language grid */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-[220px]">
          {filteredLanguages.length === 0 ? (
            <p className="py-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              No preset language matched &ldquo;{trimmedCustom}&rdquo;. Click the blue button above to translate into any language name you typed.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {filteredLanguages.map((lang) => {
                const isSelected =
                  lang.code === currentLanguage ||
                  (customLanguageName &&
                    lang.englishName.toLowerCase() === customLanguageName.toLowerCase());
                return (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={translating}
                    onClick={() => onSelectLanguage(lang.code, lang.englishName)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                        : 'border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      <span className="block font-medium truncate">{lang.nativeName}</span>
                      {lang.nativeName !== lang.englishName && (
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {lang.englishName}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{MORE_LANGUAGES.length}+ additional languages + custom search</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
