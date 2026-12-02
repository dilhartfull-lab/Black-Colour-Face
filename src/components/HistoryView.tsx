import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowUpRight, Clock, History, Trash2 } from 'lucide-react';
import type { SearchHistoryRecord } from '../types';
import type { TranslationStrings } from '../i18n';

interface HistoryViewProps {
  user: User | null;
  authLoading?: boolean;
  items: SearchHistoryRecord[];
  onDeleteItem: (historyId: string) => void;
  onClearAll: () => void;
  onSelectQuery: (query: string) => void;
  onGoHome: () => void;
  onSignIn: () => void;
  onOpenPrivacy: () => void;
  onOpenHowToUse: () => void;
  t: TranslationStrings;
}

export function HistoryView({
  user,
  authLoading = false,
  items,
  onDeleteItem,
  onClearAll,
  onSelectQuery,
  onGoHome,
  onSignIn,
  onOpenPrivacy,
  onOpenHowToUse,
  t,
}: HistoryViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (authLoading && !user) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900"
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
          <History className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t.historyPageTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Sign in with Google to track every niche you research and revisit past discoveries anytime.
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
            {t.historyPageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {items.length} {items.length === 1 ? 'search' : 'searches'} recorded
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors cursor-pointer"
                >
                  Confirm clear all
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>Clear history</span>
              </button>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            No search history yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Your niche searches will appear here automatically so you can revisit them in one click.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Start searching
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
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums">
                    {new Date(item.createdAtMs).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.competitionLevel} competition</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.audienceSize}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectQuery(item.query)}
                  className="group mt-1.5 inline-flex items-center gap-1.5 text-left font-display text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <span>{item.query}</span>
                  <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                  {item.overviewSummary}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectQuery(item.query)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Search again
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Delete ${item.query} from history`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
