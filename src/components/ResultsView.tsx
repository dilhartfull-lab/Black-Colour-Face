import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Clock,
  Compass,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Film,
  FileText,
  Flame,
  Gauge,
  Globe,
  Hash,
  HeartPulse,
  HelpCircle,
  Layers,
  Lightbulb,
  MapPin,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  CompetitionLevel,
  ContentFormat,
  ContentIdea,
  DomainIdea,
  FilterTab,
  IdeaDomain,
  LanguageCode,
  NicheSearchResult,
  WorkMode,
} from '../types';
import type { TranslationStrings } from '../i18n';
import { getLanguageOption } from '../i18n';
import { makeSafeIdeaId } from '../firebase';

interface ResultsViewProps {
  query: string;
  result: NicheSearchResult | null;
  loading: boolean;
  error: string | null;
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  onRetry: () => void;
  onSearchTopic: (topic: string) => void;
  savedIdeaIds: Set<string>;
  savingIdeaId: string | null;
  onToggleSaveIdea: (idea: ContentIdea) => void;
  onOpenHowToUse: () => void;
  t: TranslationStrings;
  currentLanguage: LanguageCode;
  customLanguageName?: string;
}

function CompetitionIndicator({ level }: { level: CompetitionLevel }) {
  if (level === 'Low') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Low competition</span>
      </span>
    );
  }
  if (level === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-400">
        <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>High competition</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
      <Gauge className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Medium competition</span>
    </span>
  );
}

function FormatLabel({ format }: { format: ContentFormat }) {
  if (format === 'video') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400">
        <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Video</span>
      </span>
    );
  }
  if (format === 'blog') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Blog Article</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
      <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Shorts / Reels</span>
    </span>
  );
}

const LOADING_STAGES = [
  { minSec: 0, label: 'Analyzing global demand & audience profile' },
  { minSec: 2.5, label: 'Compiling educational insights & real-world solutions' },
  { minSec: 5.5, label: 'Forecasting 2027+ future opportunities & sub-niches' },
  { minSec: 8.5, label: 'Finalizing content ideas, keywords & reference links' },
];

function LiveSearchTimer({ query, researchingLabel }: { query: string; researchingLabel: string }) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = Date.now();
    setElapsedMs(0);
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => window.clearInterval(id);
  }, [query]);

  const seconds = elapsedMs / 1000;
  let stageLabel = LOADING_STAGES[0].label;
  for (const stage of LOADING_STAGES) {
    if (seconds >= stage.minSec) {
      stageLabel = stage.label;
    }
  }

  // Asymptotic progress bar up to 94% while waiting
  const progressPct = Math.min(94, Math.round((1 - Math.exp(-seconds / 6)) * 96));

  return (
    <div
      className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/30 p-5 sm:p-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
            {researchingLabel} &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
            {stageLabel}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800/80 bg-white dark:bg-slate-900 px-3.5 py-2 self-start sm:self-auto">
          <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
            {seconds.toFixed(1)}s
          </span>
        </div>
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}

function ResultsSkeleton({ query, researchingLabel }: { query: string; researchingLabel: string }) {
  return (
    <div className="space-y-8" aria-busy="true" aria-label={`Loading niche analysis for ${query}`}>
      <LiveSearchTimer query={query} researchingLabel={researchingLabel} />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 animate-pulse">
        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-4 h-7 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="mt-2 h-4 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-100 dark:border-slate-800 pt-6">
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/70">
              <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse space-y-3"
            >
              <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Localized filter tabs are computed inside ResultsView

function downloadReportTxt(result: NicheSearchResult) {
  const lines: string[] = [
    `NicheScope Full Report: ${result.query}`,
    `Generated: ${new Date(result.searchedAt).toLocaleString()}`,
    `Region: ${result.region || 'Global'}`,
    `Upcoming Target Horizon: ${result.futureHorizon || '2027-2030'}`,
    '====================================================',
    '',
    'NICHE OVERVIEW',
    result.overview.summary,
    `Target Audience: ${result.overview.targetAudience}`,
    `Audience Size: ${result.overview.audienceSize}`,
    `Competition: ${result.overview.competitionLevel} — ${result.overview.competitionReason}`,
    `Monetization: ${result.overview.monetizationPotential}`,
    `Entry Strategy: ${result.overview.entryStrategy}`,
    '',
    'EDUCATIONAL DEEP DIVE',
    ...(result.educationalInsights || []).map((e, i) => `${i + 1}. ${e.concept}: ${e.explanation}`),
    '',
    'PROBLEMS & SOLUTIONS',
    ...(result.solutions || []).map(
      (s, i) => `${i + 1}. Problem: ${s.problem}\n   Solution: ${s.solution}\n   Next Step: ${s.actionStep}`
    ),
    '',
    'FUTURE OUTLOOK & UPCOMING IDEAS',
    ...(result.futureIdeas || []).map(
      (f, i) => `${i + 1}. [${f.horizon}] ${f.title}\n   ${f.description}\n   Why it matters: ${f.whyItMatters}`
    ),
    '',
    'ONLINE & OFFLINE IDEAS ACROSS EVERY FIELD',
    ...(result.domainIdeas || []).map(
      (d, i) =>
        `${i + 1}. [${d.mode} | ${d.domain} | ${d.targetDate}] ${d.title}\n   ${d.description}\n   Requirements: ${d.requirements}\n   Outcome: ${d.potentialOutcome}`
    ),
    '',
    'TRENDING TOPICS',
    ...result.trendingTopics.map((t, i) => `${i + 1}. ${t.title} (${t.momentum}) — ${t.whyTrending}`),
    '',
    'CONTENT IDEAS',
    ...result.contentIdeas.map(
      (c, i) => `${i + 1}. [${c.format.toUpperCase()}] ${c.title}\n   Keyword: ${c.targetKeyword}\n   Angle: ${c.angle}`
    ),
    '',
    'POPULAR KEYWORDS & HASHTAGS',
    `Search Terms: ${result.keywords.searchTerms.join(', ')}`,
    `Hashtags: ${result.keywords.hashtags.join(' ')}`,
    `Audience Questions: ${(result.keywords.audienceQuestions || []).join(' | ')}`,
    '',
    'SUB-NICHES',
    ...result.subNiches.map((s, i) => `${i + 1}. ${s.name} (${s.competitionLevel}) — ${s.description} | Opportunity: ${s.opportunity}`),
    '',
    'SOURCES & LINKS',
    ...result.sources.map((src) => `- ${src.title}: ${src.url}`),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `nichescope-${result.query.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

type DomainFilterOption = 'all' | 'Online' | 'Offline' | IdeaDomain;

const DOMAIN_FILTER_OPTIONS: { id: DomainFilterOption; label: string }[] = [
  { id: 'all', label: 'All Fields' },
  { id: 'Online', label: 'Online' },
  { id: 'Offline', label: 'Offline' },
  { id: 'Physical', label: 'Physical' },
  { id: 'Digital', label: 'Digital' },
  { id: 'Social Media', label: 'Social Media' },
  { id: 'Business', label: 'Business' },
  { id: 'Health', label: 'Health' },
  { id: 'Other', label: 'Other' },
];

function DomainBadgeIcon({ domain }: { domain: IdeaDomain }) {
  if (domain === 'Physical') return <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (domain === 'Digital') return <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (domain === 'Social Media') return <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (domain === 'Business') return <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (domain === 'Health') return <HeartPulse className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

function WorkModeBadge({ mode }: { mode: WorkMode }) {
  if (mode === 'Online') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
        <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Online</span>
      </span>
    );
  }
  if (mode === 'Offline') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Offline</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Hybrid</span>
    </span>
  );
}

export function ResultsView({
  query,
  result,
  loading,
  error,
  activeTab,
  onTabChange,
  onRetry,
  onSearchTopic,
  savedIdeaIds,
  savingIdeaId,
  onToggleSaveIdea,
  onOpenHowToUse,
  t,
  currentLanguage,
  customLanguageName,
}: ResultsViewProps) {
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [domainFilter, setDomainFilter] = useState<DomainFilterOption>('all');

  useEffect(() => {
    setDomainFilter('all');
  }, [result?.query, result?.futureHorizon]);

  const filterTabs: { id: FilterTab; label: string; tooltip: string }[] = [
    { id: 'all', label: t.tabAll, tooltip: 'Show overview, ideas, keywords, solutions, future outlook, and sources' },
    { id: 'video', label: t.tabVideo, tooltip: 'Filter to long-form video content ideas' },
    { id: 'blog', label: t.tabBlog, tooltip: 'Filter to blog article and written guide ideas' },
    { id: 'short', label: t.tabShort, tooltip: 'Filter to Shorts and Reels vertical video ideas' },
    { id: 'keywords', label: t.tabKeywords, tooltip: 'Focus on related search terms, hashtags, and audience questions' },
    { id: 'future', label: t.tabFuture, tooltip: 'Focus on educational insights, solutions, 2027+ forecasts, and field ideas' },
  ];

  function copyHashtag(tag: string) {
    void navigator.clipboard?.writeText(tag);
    setCopiedTag(tag);
    window.setTimeout(() => {
      setCopiedTag((prev) => (prev === tag ? null : prev));
    }, 1400);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live Global Niche & Knowledge Search
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {query}
          </h1>
        </div>
        <ResultsSkeleton query={query} researchingLabel={t.researchingLabel} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Could not load niche results
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {error}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {t.tryAgain}
            </button>
            <a
              href="/how-to-use"
              onClick={(e) => {
                e.preventDefault();
                onOpenHowToUse();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>Need help? How to use</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Search className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            No results loaded yet
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Type any topic or niche in the search box above to generate trends, content ideas, keywords, and sources.
          </p>
          <div className="mt-5">
            <a
              href="/how-to-use"
              onClick={(e) => {
                e.preventDefault();
                onOpenHowToUse();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>Need help? How to use</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const filteredIdeas =
    activeTab === 'video' || activeTab === 'blog' || activeTab === 'short'
      ? result.contentIdeas.filter((idea) => idea.format === activeTab)
      : result.contentIdeas;

  const showOverviewAndTrends = activeTab === 'all';
  const showEducationSolutionsFuture = activeTab === 'all' || activeTab === 'future';
  const showIdeas = activeTab === 'all' || activeTab === 'video' || activeTab === 'blog' || activeTab === 'short';
  const showKeywords = activeTab === 'all' || activeTab === 'keywords';
  const showSubNichesAndSources = activeTab === 'all';

  return (
    <div className="space-y-10">
      {/* Results Header + Export + Filter Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Report · {result.region || 'Global'} · {result.futureHorizon || '2027-2030'} ·{' '}
              {new Date(result.searchedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {result.query}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => downloadReportTxt(result)}
            title="Download the full niche report as a .txt file"
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>{t.downloadReport}</span>
          </button>
        </div>

        {result.language && result.language !== currentLanguage && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 px-4 py-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <span>{t.translateResultsPrompt}</span>
            <button
              type="button"
              onClick={() => onSearchTopic(result.query)}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              {t.translateResultsButton} ({getLanguageOption(currentLanguage, customLanguageName).nativeName})
            </button>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Filter niche results"
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/70 dark:border-slate-800 self-start max-w-full"
        >
          {filterTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={tab.tooltip}
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Niche Overview */}
      {showOverviewAndTrends && (
        <section aria-labelledby="overview-heading">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="overview-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.overviewHeading}
              </h2>
              <CompetitionIndicator level={result.overview.competitionLevel} />
            </div>

            <p className="mt-3 text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-4xl">
              {result.overview.summary}
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Audience Size</span>
                </div>
                <p className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {result.overview.audienceSize}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Competition Assessment</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-snug">
                  {result.overview.competitionReason}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Monetization Potential</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-snug">
                  {result.overview.monetizationPotential}
                </p>
              </div>
            </div>

            {(result.overview.targetAudience || result.overview.entryStrategy) && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                {result.overview.targetAudience && (
                  <div>
                    <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Target Audience
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {result.overview.targetAudience}
                    </p>
                  </div>
                )}
                {result.overview.entryStrategy && (
                  <div>
                    <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Actionable Entry Strategy
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {result.overview.entryStrategy}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Educational Deep Dive */}
      {showEducationSolutionsFuture && result.educationalInsights && result.educationalInsights.length > 0 && (
        <section aria-labelledby="education-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2
                id="education-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.educationHeading}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {result.educationalInsights.length} concepts
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.educationalInsights.map((item, idx) => (
              <div
                key={`${item.concept}-${idx}`}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <span className="font-mono text-xs font-medium tabular-nums text-blue-600 dark:text-blue-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {item.concept}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Problems & Complete Solutions */}
      {showEducationSolutionsFuture && result.solutions && result.solutions.length > 0 && (
        <section aria-labelledby="solutions-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h2
                id="solutions-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.solutionsHeading}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {result.solutions.length} solutions
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {result.solutions.map((sol, idx) => (
              <div key={`${sol.problem}-${idx}`} className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4">
                  <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                    Challenge {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {sol.problem}
                  </h3>
                </div>
                <div className="md:col-span-5">
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Solution
                  </span>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sol.solution}
                  </p>
                </div>
                <div className="md:col-span-3">
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    Next Action
                  </span>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {sol.actionStep}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Future Outlook & Upcoming Ideas */}
      {showEducationSolutionsFuture && result.futureIdeas && result.futureIdeas.length > 0 && (
        <section aria-labelledby="future-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2
                id="future-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.futureHeading}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {result.futureIdeas.length} forecasts
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.futureIdeas.map((idea, idx) => (
              <div
                key={`${idea.title}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-blue-700 dark:text-blue-400 font-medium">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{idea.horizon}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    {idea.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {idea.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Why it matters: </span>
                    {idea.whyItMatters}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSearchTopic(idea.title)}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Explore
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4b. Online & Offline Ideas Across Physical, Digital, Social Media, Business, Health & Other */}
      {showEducationSolutionsFuture && result.domainIdeas && result.domainIdeas.length > 0 && (
        <section aria-labelledby="domain-ideas-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2
                id="domain-ideas-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.domainIdeasHeading}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {
                result.domainIdeas.filter((item: DomainIdea) =>
                  domainFilter === 'all'
                    ? true
                    : domainFilter === 'Online' || domainFilter === 'Offline'
                    ? item.mode === domainFilter || item.mode === 'Hybrid'
                    : item.domain === domainFilter
                ).length
              }{' '}
              ideas
            </span>
          </div>

          <div
            role="group"
            aria-label="Filter online and offline field ideas"
            className="mb-5 flex flex-wrap items-center gap-1.5"
          >
            {DOMAIN_FILTER_OPTIONS.map((opt) => {
              const active = domainFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDomainFilter(opt.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.domainIdeas
              .filter((item: DomainIdea) =>
                domainFilter === 'all'
                  ? true
                  : domainFilter === 'Online' || domainFilter === 'Offline'
                  ? item.mode === domainFilter || item.mode === 'Hybrid'
                  : item.domain === domainFilter
              )
              .map((item: DomainIdea, idx: number) => (
                <article
                  key={`${item.domain}-${item.title}-${idx}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <WorkModeBadge mode={item.mode} />
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                          <DomainBadgeIcon domain={item.domain} />
                          <span>{item.domain}</span>
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-blue-700 dark:text-blue-400">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{item.targetDate}</span>
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Requirements: </span>
                      {item.requirements}
                    </p>
                    <div className="flex items-end justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">Outcome: </span>
                        {item.potentialOutcome}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSearchTopic(item.title)}
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                      >
                        Explore
                      </button>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}

      {/* 5. Trending Topics (10) & 6. Content Ideas (15) */}
      {(showOverviewAndTrends || showIdeas) && (
        <div
          className={`grid grid-cols-1 gap-8 ${
            showOverviewAndTrends ? 'lg:grid-cols-12' : ''
          }`}
        >
          {showOverviewAndTrends && (
            <section aria-labelledby="trending-heading" className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h2
                    id="trending-heading"
                    className="font-display text-lg font-bold text-slate-900 dark:text-white"
                  >
                    {t.trendingHeading}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {result.trendingTopics.length} topics
                  </span>
                </div>

                <ol className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {result.trendingTopics.map((topic, index) => (
                    <li key={`${topic.title}-${index}`} className="py-3.5 first:pt-4 last:pb-1">
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500 pt-0.5 shrink-0">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onSearchTopic(topic.title)}
                            className="group text-left font-medium text-sm text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                          >
                            <span>{topic.title}</span>
                            <ArrowUpRight
                              className="inline-block ml-1 h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity"
                              aria-hidden="true"
                            />
                          </button>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {topic.whyTrending}
                          </p>
                          <p className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                            {topic.momentum}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {showIdeas && (
            <section
              aria-labelledby="ideas-heading"
              className={showOverviewAndTrends ? 'lg:col-span-7' : ''}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  <h2
                    id="ideas-heading"
                    className="font-display text-lg font-bold text-slate-900 dark:text-white"
                  >
                    {activeTab === 'video'
                      ? t.tabVideo
                      : activeTab === 'blog'
                      ? t.tabBlog
                      : activeTab === 'short'
                      ? t.tabShort
                      : t.ideasHeading}
                  </h2>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {filteredIdeas.length} ideas
                </span>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  showOverviewAndTrends ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {filteredIdeas.map((idea) => {
                  const safeId = makeSafeIdeaId(result.query, idea.title);
                  const isSaved = savedIdeaIds.has(safeId);
                  const isSaving = savingIdeaId === safeId;

                  return (
                    <article
                      key={idea.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <FormatLabel format={idea.format} />
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{idea.targetKeyword}</span>
                        </div>
                        <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                          {idea.title}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {idea.angle}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSearchTopic(idea.targetKeyword)}
                          className="text-xs font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 truncate transition-colors cursor-pointer"
                          title={`Search "${idea.targetKeyword}"`}
                        >
                          Explore keyword
                        </button>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onToggleSaveIdea(idea)}
                          aria-pressed={isSaved}
                          title={isSaved ? 'Remove this idea from Saved Ideas' : 'Save this idea to My Saved Ideas'}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.savedIdea}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isSaving ? '...' : t.saveIdea}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredIdeas.length === 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No content ideas found for this tab.
                  </p>
                  <a
                    href="/how-to-use"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenHowToUse();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Need help? How to use</span>
                  </a>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* 7. Popular Keywords, Audience Questions & Hashtags */}
      {showKeywords && (
        <section aria-labelledby="keywords-heading">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            <h2
              id="keywords-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t.keywordsHeading}
            </h2>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-800">
                  Related Search Terms (click to explore)
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.keywords.searchTerms.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => onSearchTopic(term)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{term}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-800">
                  Creator Hashtags (click to copy)
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.keywords.hashtags.map((tag) => {
                    const isCopied = copiedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => copyHashtag(tag)}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Hash className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                          <span className="truncate">{tag.replace(/^#/, '')}</span>
                        </span>
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {result.keywords.audienceQuestions && result.keywords.audienceQuestions.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-3">
                  Questions People Also Search (click to research)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {result.keywords.audienceQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => onSearchTopic(question)}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <span>{question}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 8. Sub-niches (5) */}
      {showSubNichesAndSources && (
        <section aria-labelledby="subniches-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2
                id="subniches-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {t.subNichesHeading}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Focused segments inside {result.query} with strong creator upside
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.subNiches.map((sub) => (
              <div
                key={sub.name}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <CompetitionIndicator level={sub.competitionLevel} />
                  </div>
                  <h3 className="mt-2.5 font-display text-base font-bold text-slate-900 dark:text-white">
                    {sub.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {sub.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Opportunity: </span>
                    {sub.opportunity}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onSearchTopic(sub.name)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <span>Explore sub-niche</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. Latest Links & Sources */}
      {showSubNichesAndSources && (
        <section aria-labelledby="sources-heading">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
              <h2
                id="sources-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                {t.sourcesHeading}
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {result.sources.length} clickable links
              </span>
            </div>

            {result.sources.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                No external source citations were returned for this query.
              </p>
            ) : (
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {result.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {src.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {src.domain}
                        </p>
                      </div>
                      <ExternalLink
                        className="h-4 w-4 shrink-0 text-slate-400 mt-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
