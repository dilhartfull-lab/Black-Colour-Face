import { ArrowRight, Bookmark, Compass, Filter, Search, UserCheck, X } from 'lucide-react';

interface WelcomeTourModalProps {
  open: boolean;
  step: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

const TOUR_STEPS = [
  {
    stepNumber: 1,
    title: 'Type a topic here.',
    description:
      'Enter any niche, question, product, or skill in the search bar and press Search to get a complete report.',
    icon: Search,
  },
  {
    stepNumber: 2,
    title: 'Use tabs to filter ideas.',
    description:
      'Switch between All, Video Ideas, Blog Ideas, Shorts/Reels Ideas, Keywords, and Solutions & Future on your results page.',
    icon: Filter,
  },
  {
    stepNumber: 3,
    title: 'Save the ideas you like.',
    description:
      'Click the Save button on any content idea to store it in My Saved Ideas and export to TXT or CSV anytime.',
    icon: Bookmark,
  },
  {
    stepNumber: 4,
    title: 'Sign in to keep history.',
    description:
      'Guests get 3 free searches. Sign in with Google to unlock unlimited searches, saved ideas, and search history.',
    icon: UserCheck,
  },
];

export function WelcomeTourModal({
  open,
  step,
  onNext,
  onPrev,
  onSkip,
}: WelcomeTourModalProps) {
  if (!open) return null;

  const safeIndex = Math.max(0, Math.min(TOUR_STEPS.length - 1, step));
  const current = TOUR_STEPS[safeIndex];
  const Icon = current.icon;
  const isLast = safeIndex === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onSkip}
          aria-label="Skip welcome tour"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            Quick Tour · Step {current.stepNumber} of {TOUR_STEPS.length}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="welcome-tour-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {current.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {current.description}
            </p>
          </div>
        </div>

        {/* Step progress bar */}
        <div className="mt-5 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {TOUR_STEPS.map((s, idx) => (
            <div
              key={s.stepNumber}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= safeIndex
                  ? 'bg-blue-600 dark:bg-blue-400'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={onPrev}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <span>{isLast ? 'Finish' : 'Next'}</span>
              {!isLast && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
