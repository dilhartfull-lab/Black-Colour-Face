import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (query: string) => void;
  recentQueries?: string[];
  loading?: boolean;
  variant?: 'hero' | 'compact';
  placeholder?: string;
  searchLabel?: string;
  searchingLabel?: string;
}

const DEFAULT_SUGGESTIONS = [
  'personal finance',
  'space exploration',
  'home fitness',
  'ai productivity workflows',
  'specialty coffee',
  'indie game development',
];

export function SearchBar({
  value,
  onChange,
  onSubmit,
  recentQueries = [],
  loading = false,
  variant = 'hero',
  placeholder = 'Search any niche, topic, or creator market (e.g. space, fitness, personal finance)...',
  searchLabel = 'Search',
  searchingLabel = 'Searching',
}: SearchBarProps) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    setActiveIndex(-1);

    if (!open) return;

    if (trimmed.length === 0) {
      const merged = Array.from(new Set([...recentQueries.slice(0, 3), ...DEFAULT_SUGGESTIONS])).slice(0, 6);
      setSuggestions(merged);
      return;
    }

    const lower = trimmed.toLowerCase();
    const localRecent = recentQueries.filter((q) => q.toLowerCase().includes(lower));
    const localDefaults = DEFAULT_SUGGESTIONS.filter((q) => q.toLowerCase().includes(lower));
    setSuggestions(Array.from(new Set([...localRecent, ...localDefaults])).slice(0, 6));

    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggestions?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: string[] };
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          const combined = Array.from(
            new Set([...localRecent, ...data.suggestions])
          ).slice(0, 6);
          setSuggestions(combined);
        }
      } catch {
        // Ignore abort or transient errors
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value, open, recentQueries]);

  function triggerSearch(rawQuery: string) {
    const cleaned = rawQuery.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 2) {
      setValidationError('Enter at least 2 characters to search a niche.');
      inputRef.current?.focus();
      return;
    }
    if (cleaned.length > 120) {
      setValidationError('Search topic must be 120 characters or fewer.');
      return;
    }
    setValidationError(null);
    setOpen(false);
    onChange(cleaned);
    onSubmit(cleaned);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        triggerSearch(suggestions[activeIndex]);
      } else {
        triggerSearch(value);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  const isHero = variant === 'hero';
  const recentSet = new Set(recentQueries.map((r) => r.toLowerCase()));

  return (
    <div ref={containerRef} className={`relative w-full ${isHero ? 'max-w-2xl mx-auto' : 'max-w-3xl'}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerSearch(value);
        }}
        role="search"
        aria-label="Search creator niches"
      >
        <div
          className={`flex items-center gap-2 rounded-2xl border transition-all duration-150 ${
            isHero
              ? 'h-14 sm:h-16 px-4 sm:px-5 shadow-md shadow-slate-900/[0.04] dark:shadow-black/30'
              : 'h-12 px-3.5 shadow-sm shadow-slate-900/[0.03]'
          } ${
            open
              ? 'border-blue-500 ring-4 ring-blue-500/10 bg-white dark:bg-slate-900'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <Search
            className={`shrink-0 text-slate-400 dark:text-slate-500 ${isHero ? 'h-5 w-5' : 'h-4 w-4'}`}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              if (validationError) setValidationError(null);
              if (!open) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Search creator niche"
            aria-autocomplete="list"
            aria-expanded={open && suggestions.length > 0}
            maxLength={120}
            className={`w-full bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
              isHero ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
            }`}
          />

          {value.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setValidationError(null);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer ${
              isHero ? 'h-10 sm:h-11 px-4 sm:px-5 text-sm' : 'h-9 px-3.5 text-sm'
            }`}
          >
            <span>{loading ? searchingLabel : searchLabel}</span>
            {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </form>

      {validationError && (
        <p role="alert" className="mt-2 text-left text-xs font-medium text-red-600 dark:text-red-400 px-1">
          {validationError}
        </p>
      )}

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/10 dark:shadow-black/50 py-1.5"
        >
          {suggestions.map((item, idx) => {
            const isRecent = recentSet.has(item.toLowerCase());
            const isActive = idx === activeIndex;
            return (
              <li key={item} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    triggerSearch(item);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {isRecent ? (
                    <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  )}
                  <span className="truncate">{item}</span>
                  {isRecent && (
                    <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">
                      Recent
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
