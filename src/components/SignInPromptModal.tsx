import { Bookmark, History, Sparkles, X } from 'lucide-react';

interface SignInPromptModalProps {
  open: boolean;
  reason: 'limit' | 'save';
  onClose: () => void;
  onSignIn: () => void;
  onOpenPrivacy: () => void;
  signingIn?: boolean;
  signInLabel?: string;
}

export function SignInPromptModal({
  open,
  reason,
  onClose,
  onSignIn,
  onOpenPrivacy,
  signingIn = false,
  signInLabel = 'Sign in with Google',
}: SignInPromptModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="signin-modal-title"
          className="font-display text-xl font-bold text-slate-900 dark:text-white pr-8"
        >
          {reason === 'limit'
            ? 'You used all 3 free guest searches'
            : 'Sign in to save creator ideas'}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {reason === 'limit'
            ? 'Sign in with Google to continue researching unlimited niches, sync your search history, and export your saved content ideas.'
            : 'Create a free account with Google Sign-In to bookmark ideas, access them anytime, and export to TXT or CSV.'}
        </p>

        <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-4">
          <li className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Unlimited real-time niche searches</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Bookmark className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Save &amp; export video, blog, and Shorts ideas</span>
          </li>
          <li className="flex items-center gap-2.5">
            <History className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Synced personal search history across sessions</span>
          </li>
        </ul>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={signingIn}
            onClick={onSignIn}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <span>{signingIn ? 'Signing in...' : signInLabel}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Maybe later
          </button>
        </div>

        <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
          By signing in, you agree to our{' '}
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onClose();
              onOpenPrivacy();
            }}
            className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Privacy Policy
          </a>
          .
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onClose();
              onOpenPrivacy();
            }}
            className="hover:text-slate-900 dark:hover:text-slate-200 underline underline-offset-4"
          >
            Privacy Policy
          </a>
        </div>
      </div>
    </div>
  );
}
