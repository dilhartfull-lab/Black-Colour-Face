export type CompetitionLevel = 'Low' | 'Medium' | 'High';

export type ContentFormat = 'video' | 'blog' | 'short';

export type FilterTab = 'all' | 'video' | 'blog' | 'short' | 'keywords' | 'future';

export type AppView = 'home' | 'results' | 'saved' | 'history' | 'privacy' | 'how-to-use';

export type DetailLevel = 'standard' | 'deep';

export type RegionFocus =
  | 'Global'
  | 'North America'
  | 'South Asia'
  | 'Europe'
  | 'Middle East'
  | 'East Asia';

export type BuiltInLanguageCode =
  | 'en'
  | 'zh'
  | 'hi'
  | 'es'
  | 'ar'
  | 'fr'
  | 'bn'
  | 'pt'
  | 'id'
  | 'ur'
  | 'ru'
  | 'de'
  | 'ja'
  | 'pcm'
  | 'arz'
  | 'mr'
  | 'vi'
  | 'te'
  | 'sw'
  | 'ha'
  | 'tr';

export type LanguageCode = BuiltInLanguageCode | (string & {});

export type FutureHorizon = '2027-2030' | 'Early 2027' | 'Mid-Late 2027' | '2028-2030';

export type WorkMode = 'Online' | 'Offline' | 'Hybrid';

export type IdeaDomain =
  | 'Physical'
  | 'Digital'
  | 'Social Media'
  | 'Business'
  | 'Health'
  | 'Other';

export interface SearchPreferences {
  region: RegionFocus;
  detailLevel: DetailLevel;
  defaultTab: FilterTab;
  language: LanguageCode;
  customLanguageName?: string;
  futureHorizon: FutureHorizon;
}

export interface NicheOverview {
  summary: string;
  targetAudience: string;
  audienceSize: string;
  competitionLevel: CompetitionLevel;
  competitionReason: string;
  monetizationPotential: string;
  entryStrategy: string;
}

export interface EducationalPoint {
  concept: string;
  explanation: string;
}

export interface SolutionItem {
  problem: string;
  solution: string;
  actionStep: string;
}

export interface FutureIdea {
  title: string;
  horizon: string;
  description: string;
  whyItMatters: string;
}

export interface DomainIdea {
  title: string;
  domain: IdeaDomain;
  mode: WorkMode;
  targetDate: string;
  description: string;
  requirements: string;
  potentialOutcome: string;
}

export interface TrendingTopic {
  title: string;
  whyTrending: string;
  momentum: string;
}

export interface ContentIdea {
  id: string;
  title: string;
  format: ContentFormat;
  angle: string;
  targetKeyword: string;
}

export interface SubNiche {
  name: string;
  description: string;
  competitionLevel: CompetitionLevel;
  opportunity: string;
}

export interface GroundingSource {
  title: string;
  url: string;
  domain: string;
}

export interface NicheSearchResult {
  query: string;
  region?: RegionFocus;
  detailLevel?: DetailLevel;
  language?: LanguageCode;
  futureHorizon?: FutureHorizon;
  searchedAt: string;
  overview: NicheOverview;
  educationalInsights: EducationalPoint[];
  solutions: SolutionItem[];
  futureIdeas: FutureIdea[];
  domainIdeas: DomainIdea[];
  trendingTopics: TrendingTopic[];
  contentIdeas: ContentIdea[];
  keywords: {
    searchTerms: string[];
    hashtags: string[];
    audienceQuestions: string[];
  };
  subNiches: SubNiche[];
  sources: GroundingSource[];
}

export interface SavedIdeaRecord {
  id: string;
  uid: string;
  niche: string;
  title: string;
  format: ContentFormat;
  angle: string;
  targetKeyword: string;
  createdAtMs: number;
}

export interface SearchHistoryRecord {
  id: string;
  uid: string;
  query: string;
  competitionLevel: CompetitionLevel;
  audienceSize: string;
  overviewSummary: string;
  createdAtMs: number;
}
