import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  ExternalLink,
  HelpCircle,
  Link2,
  Mail,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { AppView } from '../types';
import { COMMUNITY_LINKS } from './CommunityLinks';

interface HowToUseViewProps {
  onSearchTopic: (topic: string) => void;
  onNavigate: (view: AppView) => void;
  onRestartTour: () => void;
  user: User | null;
  onSignIn: () => void;
}

const TOC_ITEMS = [
  { id: 'section-a', label: 'A. Overview' },
  { id: 'section-b', label: 'B. Getting Started' },
  { id: 'section-c', label: 'C. Search Tips' },
  { id: 'section-d', label: 'D. Reading Results' },
  { id: 'section-e', label: 'E. Idea Score' },
  { id: 'section-f', label: 'F. Save & Export' },
  { id: 'section-g', label: 'G. Sign In & Limits' },
  { id: 'section-h', label: 'H. FAQ' },
  { id: 'section-i', label: 'I. Links' },
];

const EXAMPLE_SEARCHES = [
  'space',
  'personal finance',
  'gaming',
  'cooking',
  'fitness',
  'AI tools',
];

const CHECKLIST_ITEMS = [
  {
    id: 'interest',
    label: 'Interest',
    question: 'Do you enjoy and understand this topic?',
  },
  {
    id: 'demand',
    label: 'Demand',
    question: 'Is it listed under trending topics or popular keywords?',
  },
  {
    id: 'competition',
    label: 'Competition',
    question: 'Is it Low or Medium competition, or a narrower sub-niche?',
  },
  {
    id: 'uniqueness',
    label: 'Uniqueness',
    question: 'Can you add your own angle, voice, or format?',
  },
  {
    id: 'consistency',
    label: 'Consistency',
    question: 'Can you make at least 20 pieces of content on it?',
  },
];

const FAQ_ITEMS = [
  {
    id: 'free',
    question: 'Is the app free?',
    answer:
      'Yes. NicheScope is free to use. Guests can run up to 3 searches without an account, and signing in with Google unlocks unlimited searches, Saved Ideas, Search History, and exports.',
  },
  {
    id: 'signin',
    question: 'Why was I asked to sign in?',
    answer:
      'Guests get 3 free searches per browser to explore the app. After 3 searches—or when you click Save on an idea—you are asked to sign in with Google so we can protect the service from abuse and keep your saved ideas and history tied to your account.',
  },
  {
    id: 'accuracy',
    question: 'Are the results always accurate?',
    answer:
      'No, AI can make mistakes, so verify important facts before using or publishing anything. Always open the clickable Sources links at the bottom of your report to double-check numbers, dates, and claims.',
  },
  {
    id: 'mobile',
    question: 'Can I use the app on my phone?',
    answer:
      'Yes. NicheScope works in mobile browsers on phones and tablets as well as desktop computers, with dark mode and 21 languages supported across screen sizes.',
  },
  {
    id: 'delete-data',
    question: 'How do I delete my data?',
    answer:
      'You can remove single saved ideas or history searches inside Saved Ideas and History, or open your top-right profile menu and choose "Delete my data" to permanently delete all of your saved ideas and search history from Firestore.',
  },
  {
    id: 'different-results',
    question: 'Why are my results different each time?',
    answer:
      'NicheScope combines AI generation with fresh web information and your active Search Settings (language, region, detail level, and target future horizon), so new searches or reloaded reports reflect updated trends and angles.',
  },
];

function getScoreVerdict(score: number): { label: string; detail: string; toneClass: string } {
  if (score >= 5) {
    return {
      label: 'Great idea',
      detail: 'All 5 checks passed. This topic has strong long-term creator potential.',
      toneClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (score >= 3) {
    return {
      label: 'Good idea',
      detail: 'Solid foundation. Consider narrowing the sub-niche or sharpening your unique angle.',
      toneClass: 'text-blue-700 dark:text-blue-400',
    };
  }
  return {
    label: 'Keep exploring',
    detail: 'Tick more boxes or test a related sub-niche before committing to a full series.',
    toneClass: 'text-amber-700 dark:text-amber-400',
  };
}

export function HowToUseView({
  onSearchTopic,
  onNavigate,
  onRestartTour,
  user,
  onSignIn,
}: HowToUseViewProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const score = CHECKLIST_ITEMS.filter((item) => checkedIds[item.id]).length;
  const verdict = getScoreVerdict(score);

  function toggleChecklist(id: string) {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>User Guide</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            How to Use NicheScope
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Everything you need to search effectively, evaluate content ideas, save favorites, and manage your account.
          </p>
        </div>

        <button
          type="button"
          onClick={onRestartTour}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Show tour again</span>
        </button>
      </div>

      {/* Sticky Table of Contents on Desktop */}
      <nav
        aria-label="Guide sections"
        className="md:sticky md:top-16 md:z-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-3 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {TOC_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Main Guide Body */}
      <div className="space-y-10 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
        {/* A. What is NicheScope */}
        <section
          id="section-a"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            A. What is NicheScope
          </h2>
          <p className="mt-3 max-w-3xl">
            NicheScope helps creators, entrepreneurs, and researchers find niches, trending topics, and ready-to-use content ideas using AI-powered search. For any topic you enter, it brings together market overview data, educational breakdowns, real-world solutions, keywords, future forecasts, and practical online or offline ideas in one structured report.
          </p>
        </section>

        {/* B. Getting started (step by step) */}
        <section
          id="section-b"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            B. Getting started (step by step)
          </h2>
          <ol className="mt-4 space-y-3">
            {[
              'Open the app and type a topic in the search bar.',
              'Press Enter or click Search.',
              'Wait a few seconds while results load (a live timer shows progress).',
              'Read the results, switch tabs, and pick the best ideas for your channel or project.',
              'Sign in with Google to save ideas and keep your search history. Guests can do 3 searches, then sign-in is required.',
            ].map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-3.5 border-t border-slate-100 dark:border-slate-800 pt-3 first:border-t-0 first:pt-0"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400 pt-0.5 shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* C. How to search well */}
        <section
          id="section-c"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              C. How to search well
            </h2>
            <ul className="mt-4 list-disc pl-5 space-y-2">
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Start broad, then narrow down:</span>{' '}
                Start with a broad word (for example &ldquo;space&rdquo;), then search a focused angle (for example &ldquo;black holes for beginners&rdquo;).
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Add your audience or format:</span>{' '}
                Include who the content is for or the format you want (for example &ldquo;fitness for beginners shorts ideas&rdquo;).
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Compare variations:</span>{' '}
                Try different words for the same topic and compare competition levels, trending topics, and sub-niches.
              </li>
            </ul>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Try one of these 6 example searches (clicking runs the search immediately):
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLE_SEARCHES.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onSearchTopic(topic)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>{topic}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Using the result filter tabs
            </h3>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              {[
                { name: 'All', desc: 'Shows the full report: overview, education, solutions, future outlook, trends, ideas, keywords, sub-niches, and sources.' },
                { name: 'Video Ideas', desc: 'Shows only long-form video titles, angles, and target keywords.' },
                { name: 'Blog Ideas', desc: 'Shows only written article and guide ideas.' },
                { name: 'Shorts/Reels Ideas', desc: 'Shows only quick vertical short-form video concepts.' },
                { name: 'Keywords', desc: 'Focuses on related search terms, hashtags, and audience questions.' },
                { name: 'Solutions & Future', desc: 'Focuses on educational insights, practical solutions, 2027+ forecasts, and online/offline field ideas.' },
              ].map((tab) => (
                <div
                  key={tab.name}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{tab.name}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tab.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* D. How to read the results */}
        <section
          id="section-d"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            D. How to read the results
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {[
              {
                title: 'Niche Overview',
                desc: 'Summarizes what the topic is about, who searches for it, estimated audience size, monetization potential, and how a beginner can enter.',
              },
              {
                title: 'Competition Level (Low / Medium / High)',
                desc: 'Shows how crowded the topic currently is. Low or Medium means easier visibility for new creators; High means you should pick a narrower sub-niche.',
              },
              {
                title: 'Trending Topics',
                desc: 'Highlights timely angles gaining momentum right now and explains why audiences care about them.',
              },
              {
                title: 'Content Ideas',
                desc: 'Provides ready-made Video, Blog, and Shorts/Reels titles paired with a specific angle and target keyword you can save for later.',
              },
              {
                title: 'Popular Keywords',
                desc: 'Lists search terms to use in titles, hashtags you can click to copy, and real questions audiences frequently ask.',
              },
              {
                title: 'Sub-niches',
                desc: 'Breaks a broad market into smaller, less crowded specialties you can focus on and click to explore further.',
              },
              {
                title: 'Sources',
                desc: 'Displays clickable links to external websites gathered for your query so you can verify facts and read primary articles.',
              },
            ].map((item) => (
              <div key={item.title} className="py-3.5 first:pt-1 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4">
                <h3 className="md:col-span-4 font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="md:col-span-8 text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* E. How to choose the right idea + Interactive Idea Score */}
        <section
          id="section-e"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              E. How to choose the right idea
            </h2>
            <p className="mt-1.5 text-slate-600 dark:text-slate-400">
              Use this 5-point checklist to test any topic or content idea before you invest time producing it:
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              {CHECKLIST_ITEMS.map((item, idx) => {
                const checked = Boolean(checkedIds[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      checked
                        ? 'border-blue-500 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklist(item.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {item.label}:
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{item.question}</span>
                    </div>
                  </label>
                );
              })}

              <p className="pt-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                Tip: Open the Sources links to verify facts before you publish.
              </p>
            </div>

            {/* Interactive Idea Score Card */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Idea Score
                </span>
                {score > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIds({})}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {score}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-500 dark:text-slate-400">
                  / 5
                </span>
              </div>

              <p className={`mt-2 inline-flex items-center gap-1.5 text-sm font-bold ${verdict.toneClass}`}>
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{verdict.label}</span>
              </p>

              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {verdict.detail}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                <p>0–2: Keep exploring</p>
                <p>3–4: Good idea</p>
                <p>5: Great idea</p>
              </div>
            </div>
          </div>
        </section>

        {/* F. Saving, history, and export */}
        <section
          id="section-f"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            F. Saving, history, and export
          </h2>
          <ul className="mt-4 list-disc pl-5 space-y-2.5">
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">Save ideas:</span>{' '}
              On any content idea card, click the <span className="font-semibold">Save</span> button to store it to your account.
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">Find Saved Ideas &amp; History:</span>{' '}
              Use <span className="font-semibold">Saved Ideas</span> or <span className="font-semibold">History</span> in the top navigation bar (or inside your profile menu and footer).
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">Delete individual items:</span>{' '}
              Click <span className="font-semibold">Remove</span> on a saved idea card, or the trash icon next to any search in History (or <span className="font-semibold">Clear history</span> to remove all history).
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">Export TXT or CSV:</span>{' '}
              Open <span className="font-semibold">Saved Ideas</span> and click <span className="font-semibold">Export TXT</span> or <span className="font-semibold">Export CSV</span>. You can also click <span className="font-semibold">Download Full Report</span> at the top of any search results page.
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">Delete all my data:</span>{' '}
              Click your profile photo in the top-right corner, select <span className="font-semibold">Delete my data</span>, and confirm to permanently erase all saved ideas and search history from Firestore.
            </li>
          </ul>
        </section>

        {/* G. Sign in and guest limit */}
        <section
          id="section-g"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-3"
        >
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            G. Sign in and guest limit
          </h2>
          <p>
            Guests can run <span className="font-semibold text-slate-900 dark:text-white">3 free searches</span> without signing in. After 3 guest searches, or when saving an idea, you will be prompted to sign in with Google.
          </p>
          <p>
            When you sign in with Google, NicheScope receives only your{' '}
            <span className="font-semibold text-slate-900 dark:text-white">name, email address, and profile photo</span>{' '}
            via Firebase Authentication. We never see or store your Google password.
          </p>
          {!user && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <span>Sign in with Google</span>
              </button>
            </div>
          )}
        </section>

        {/* H. FAQ (collapsible accordion) */}
        <section
          id="section-h"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              H. FAQ
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {FAQ_ITEMS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-6">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* I. Important links */}
        <section
          id="section-i"
          className="scroll-mt-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              I. Important links
            </h2>
          </div>

          {/* App navigation & legal links */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800">
              App Pages &amp; Support
            </h3>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home');
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span>Explore / Home</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="/?view=saved"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('saved');
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span>Saved Ideas</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="/?view=history"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('history');
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span>Search History</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('privacy');
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Privacy Policy</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="mailto:dilhartfull@gmail.com"
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Mail className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span className="truncate">Contact Email (dilhartfull@gmail.com)</span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onRestartTour}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Show tour again</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          {/* Official social & community links already used in the app */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800">
              Official Social Channels &amp; WhatsApp Groups
            </h3>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COMMUNITY_LINKS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 hover:border-blue-400 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {item.name} ({item.platform})
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.description}
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
