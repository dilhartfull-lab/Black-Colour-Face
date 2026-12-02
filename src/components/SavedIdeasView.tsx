import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { ContentFormat, SavedIdeaRecord } from '../types';
import type { TranslationStrings } from '../i18n';

interface SavedIdeasViewProps {
  user: User | null;
  authLoading?: boolean;
  ideas: SavedIdeaRecord[];
  onRemoveIdea: (ideaId: string) => void;
  onExploreNiche: (niche: string) => void;
  onGoHome: () => void;
  onSignIn: () => void;
  onOpenPrivacy: () => void;
  onOpenHowToUse: () => void;
  t: TranslationStrings;
}

function sanitizeCsvCell(val: string): string {
  const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function SavedIdeasView({
  user,
  authLoading = false,
  ideas,
  onRemoveIdea,
  onExploreNiche,
  onGoHome,
  onSignIn,
  onOpenPrivacy,
  onOpenHowToUse,
  t,
}: SavedIdeasViewProps) {
  const [formatFilter, setFormatFilter] = useState<'all' | ContentFormat>('all');
  const [searchFilter, setSearchFilter] = useState('');

  const filteredIdeas = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (formatFilter !== 'all' && idea.format !== formatFilter) return false;
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.niche.toLowerCase().includes(q) ||
        idea.targetKeyword.toLowerCase().includes(q) ||
        idea.angle.toLowerCase().includes(q)
      );
    });
  }, [ideas, formatFilter, searchFilter]);

  function handleExportTxt() {
    const lines = [
      'NicheScope — Saved Content Ideas',
      `Exported: ${new Date().toLocaleString()}`,
      `Total Ideas: ${filteredIdeas.length}`,
      '----------------------------------------',
      '',
    ];
    filteredIdeas.forEach((idea, index) => {
      lines.push(`${index + 1}. ${idea.title}`);
      lines.push(`   Format: ${idea.format.toUpperCase()} | Niche: ${idea.niche} | Keyword: ${idea.targetKeyword}`);
      lines.push(`   Angle: ${idea.angle}`);
      lines.push('');
    });
    downloadFile('nichescope-saved-ideas.txt', lines.join('\n'), 'text/plain;charset=utf-8');
  }

  function handleExportCsv() {
    const headers = ['Title', 'Format', 'Niche', 'Target Keyword', 'Angle', 'Saved Date'];
    const rows = filteredIdeas.map((idea) => [
      sanitizeCsvCell(idea.title),
      sanitizeCsvCell(idea.format),
      sanitizeCsvCell(idea.niche),
      sanitizeCsvCell(idea.targetKeyword),
      sanitizeCsvCell(idea.angle),
      sanitizeCsvCell(new Date(idea.createdAtMs).toISOString()),
    ]);
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadFile('nichescope-saved-ideas.csv', csv, 'text/csv;charset=utf-8');
  }

  if (authLoading && !user) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
          <Bookmark className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t.savedPageTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Sign in with Google to save content ideas across sessions and export them to TXT or CSV.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
        >
          {t.signInWithGoogle}
        </button>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          By signing in, you agree to our{' '}
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onOpenPrivacy();
            }}
            className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Privacy Policy
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.savedPageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {ideas.length} {ideas.length === 1 ? 'idea' : 'ideas'} saved to your library
          </p>
        </div>

        {ideas.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportTxt}
              disabled={filteredIdeas.length === 0}
              title="Download your saved ideas as a plain text (.txt) file"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Export TXT</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredIdeas.length === 0}
              title="Download your saved ideas as a spreadsheet (.csv) file"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        )}
      </div>

      {ideas.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-12 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            No saved ideas yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Search any creator niche and click Save on ideas you want to produce later.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Explore niches
            </button>
            <a
              href="/how-to-use"
              onClick={(e) => {
                e.preventDefault();
                onOpenHowToUse();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Need help? How to use
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/70 dark:border-slate-800 self-start">
              {(
                [
                  { id: 'all', label: 'All', tooltip: 'Show all saved ideas' },
                  { id: 'video', label: 'Video', tooltip: 'Filter saved video ideas' },
                  { id: 'blog', label: 'Blog', tooltip: 'Filter saved blog ideas' },
                  { id: 'short', label: 'Shorts/Reels', tooltip: 'Filter saved Shorts/Reels ideas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.tooltip}
                  onClick={() => setFormatFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                    formatFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter saved ideas..."
                aria-label="Filter saved ideas"
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {filteredIdeas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No saved ideas match your current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredIdeas.map((idea) => (
                <article
                  key={idea.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                        {idea.format === 'video' ? (
                          <Film className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                        ) : idea.format === 'blog' ? (
                          <FileText className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                        ) : (
                          <Smartphone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {idea.format === 'short'
                          ? 'Shorts/Reels'
                          : idea.format === 'blog'
                          ? 'Blog'
                          : 'Video'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onExploreNiche(idea.niche)}
                        className="truncate hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                      >
                        {idea.niche}
                      </button>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {idea.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {idea.angle}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Keyword: {idea.targetKeyword}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveIdea(idea.id)}
                      aria-label={`Remove ${idea.title}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
