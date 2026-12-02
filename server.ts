import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  BuiltInLanguageCode,
  CompetitionLevel,
  ContentFormat,
  ContentIdea,
  DetailLevel,
  DomainIdea,
  EducationalPoint,
  FutureHorizon,
  FutureIdea,
  GroundingSource,
  IdeaDomain,
  LanguageCode,
  NicheSearchResult,
  RegionFocus,
  SolutionItem,
  SubNiche,
  TrendingTopic,
  WorkMode,
} from './src/types.ts';

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Initialize Gemini client strictly on server side
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// --- Rate Limiting (Sliding Window In-Memory) ---
interface RateWindow {
  timestamps: number[];
}

function createRateLimiter(maxRequests: number, windowMs: number, message: string) {
  const store = new Map<string, RateWindow>();

  // Periodic cleanup to avoid unbounded memory growth
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, entry] of store.entries()) {
      const fresh = entry.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        store.delete(key);
      } else {
        entry.timestamps = fresh;
      }
    }
  }, Math.max(60_000, windowMs)).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const entry = store.get(clientIp) || { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: message,
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    entry.timestamps.push(now);
    store.set(clientIp, entry);
    next();
  };
}

// --- Input Validation ---
function validateTopicQuery(raw: unknown): { valid: true; query: string } | { valid: false; error: string } {
  if (typeof raw !== 'string') {
    return { valid: false, error: 'Please enter a text topic to search.' };
  }
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) {
    return { valid: false, error: 'Topic must be at least 2 characters long.' };
  }
  if (cleaned.length > 120) {
    return { valid: false, error: 'Topic must be 120 characters or fewer.' };
  }
  return { valid: true, query: cleaned };
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function normalizeCompetition(value: unknown): CompetitionLevel {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'low') return 'Low';
    if (lower === 'high') return 'High';
  }
  return 'Medium';
}

function normalizeFormat(value: unknown, fallbackIndex: number): ContentFormat {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'video' || lower === 'youtube') return 'video';
    if (lower === 'blog' || lower === 'article') return 'blog';
    if (lower === 'short' || lower === 'shorts' || lower === 'reels' || lower === 'shorts/reels') return 'short';
  }
  if (fallbackIndex < 12) return 'video';
  if (fallbackIndex < 24) return 'blog';
  return 'short';
}

function parseModelJson(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(withoutFences) as Record<string, unknown>;
  } catch {
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(withoutFences.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('Unable to parse structured niche analysis from model output.');
  }
}

// --- Short-TTL Caches ---
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<NicheSearchResult>>();
const suggestionCache = new Map<string, CacheEntry<string[]>>();
const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;
const SUGGESTION_CACHE_TTL_MS = 15 * 60 * 1000;

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number, maxSize: number) {
  if (cache.size >= maxSize) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// --- Curated Creator Topics for Instant Autocomplete Fallback ---
const CURATED_CREATOR_TOPICS = [
  'personal finance',
  'personal finance for freelancers',
  'space exploration',
  'astrophotography for beginners',
  'home fitness',
  'calisthenics and mobility',
  'ai productivity workflows',
  'solopreneur SaaS',
  'specialty coffee and espresso',
  'sustainable living and zero waste',
  'indie game development',
  'mechanical keyboards',
  'minimalist travel packing',
  'smart home automation',
  'urban container gardening',
  'marathon and trail running',
  'plant-based meal prep',
  'digital minimalism',
  'retro tech restoration',
  'home studio filmmaking',
  'budget interior design',
  'electric vehicles and charging',
  'cybersecurity for creators',
  'language learning hacks',
];

const ALLOWED_REGIONS: RegionFocus[] = [
  'Global',
  'North America',
  'South Asia',
  'Europe',
  'Middle East',
  'East Asia',
];

function validateRegion(raw: unknown): RegionFocus {
  if (typeof raw === 'string' && ALLOWED_REGIONS.includes(raw as RegionFocus)) {
    return raw as RegionFocus;
  }
  return 'Global';
}

function validateDetailLevel(raw: unknown): DetailLevel {
  return raw === 'standard' ? 'standard' : 'deep';
}

const LANGUAGE_NAMES: Record<BuiltInLanguageCode, string> = {
  en: 'English',
  zh: 'Mandarin Chinese (Simplified Chinese)',
  hi: 'Hindi',
  es: 'Spanish',
  ar: 'Modern Standard Arabic',
  fr: 'French',
  bn: 'Bengali',
  pt: 'Portuguese',
  id: 'Indonesian',
  ur: 'Urdu',
  ru: 'Russian',
  de: 'Standard German',
  ja: 'Japanese',
  pcm: 'Nigerian Pidgin',
  arz: 'Egyptian Arabic',
  mr: 'Marathi',
  vi: 'Vietnamese',
  te: 'Telugu',
  sw: 'Swahili',
  ha: 'Hausa',
  tr: 'Turkish',
};

const EXTRA_LANGUAGE_NAMES: Record<string, string> = {
  pa: 'Punjabi',
  ps: 'Pashto',
  sd: 'Sindhi',
  skr: 'Saraiki',
  bal: 'Balochi',
  ks: 'Kashmiri',
  fa: 'Persian (Farsi)',
  ko: 'Korean',
  it: 'Italian',
  ta: 'Tamil',
  gu: 'Gujarati',
  ml: 'Malayalam',
  kn: 'Kannada',
  or: 'Odia',
  as: 'Assamese',
  bho: 'Bhojpuri',
  ne: 'Nepali',
  si: 'Sinhala',
  th: 'Thai',
  ms: 'Malay',
  tl: 'Filipino (Tagalog)',
  my: 'Burmese',
  km: 'Khmer',
  lo: 'Lao',
  uk: 'Ukrainian',
  pl: 'Polish',
  nl: 'Dutch',
  el: 'Greek',
  he: 'Hebrew',
  ro: 'Romanian',
  hu: 'Hungarian',
  cs: 'Czech',
  sk: 'Slovak',
  bg: 'Bulgarian',
  sr: 'Serbian',
  hr: 'Croatian',
  sv: 'Swedish',
  no: 'Norwegian',
  da: 'Danish',
  fi: 'Finnish',
  ca: 'Catalan',
  az: 'Azerbaijani',
  uz: 'Uzbek',
  kk: 'Kazakh',
  ky: 'Kyrgyz',
  tg: 'Tajik',
  tk: 'Turkmen',
  ka: 'Georgian',
  hy: 'Armenian',
  ku: 'Kurdish (Kurmanji)',
  ckb: 'Kurdish (Sorani)',
  am: 'Amharic',
  so: 'Somali',
  om: 'Oromo',
  yo: 'Yoruba',
  ig: 'Igbo',
  zu: 'Zulu',
  xh: 'Xhosa',
  af: 'Afrikaans',
  mg: 'Malagasy',
  rw: 'Kinyarwanda',
  sn: 'Shona',
  sq: 'Albanian',
  lt: 'Lithuanian',
  lv: 'Latvian',
  et: 'Estonian',
  sl: 'Slovenian',
  bs: 'Bosnian',
  mk: 'Macedonian',
  is: 'Icelandic',
  ga: 'Irish',
  cy: 'Welsh',
  mn: 'Mongolian',
  ug: 'Uyghur',
  dv: 'Dhivehi',
  yi: 'Yiddish',
  la: 'Latin',
  eo: 'Esperanto',
};

function sanitizeLanguageLabel(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\p{L}\p{N}\s()\-/']/gu, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 60) return null;
  return cleaned;
}

function resolveLanguageSelection(
  rawCode: unknown,
  rawName: unknown
): { code: LanguageCode; name: string } {
  if (typeof rawCode === 'string') {
    const trimmed = rawCode.trim();
    if (trimmed in LANGUAGE_NAMES) {
      return {
        code: trimmed as BuiltInLanguageCode,
        name: LANGUAGE_NAMES[trimmed as BuiltInLanguageCode],
      };
    }
    if (trimmed in EXTRA_LANGUAGE_NAMES) {
      return {
        code: trimmed,
        name: EXTRA_LANGUAGE_NAMES[trimmed],
      };
    }
    const cleanName = sanitizeLanguageLabel(rawName) || sanitizeLanguageLabel(trimmed.replace(/^custom:/i, ''));
    if (cleanName) {
      const cleanCode = trimmed.startsWith('custom:')
        ? `custom:${cleanName.toLowerCase().slice(0, 40)}`
        : trimmed.slice(0, 48);
      return { code: cleanCode, name: cleanName };
    }
  }
  const cleanName = sanitizeLanguageLabel(rawName);
  if (cleanName) {
    return { code: `custom:${cleanName.toLowerCase().slice(0, 40)}`, name: cleanName };
  }
  return { code: 'en', name: 'English' };
}

const ALLOWED_HORIZONS: FutureHorizon[] = [
  '2027-2030',
  'Early 2027',
  'Mid-Late 2027',
  '2028-2030',
];

function validateFutureHorizon(raw: unknown): FutureHorizon {
  if (typeof raw === 'string' && ALLOWED_HORIZONS.includes(raw as FutureHorizon)) {
    return raw as FutureHorizon;
  }
  return '2027-2030';
}

function normalizeWorkMode(value: unknown, fallbackIndex: number): WorkMode {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower.includes('offline') || lower.includes('in-person') || lower.includes('local')) return 'Offline';
    if (lower.includes('hybrid') || lower.includes('both')) return 'Hybrid';
    if (lower.includes('online') || lower.includes('remote') || lower.includes('digital')) return 'Online';
  }
  if (fallbackIndex % 3 === 0) return 'Offline';
  if (fallbackIndex % 3 === 1) return 'Online';
  return 'Hybrid';
}

const ORDERED_DOMAINS: IdeaDomain[] = [
  'Physical',
  'Digital',
  'Social Media',
  'Business',
  'Health',
  'Other',
];

function normalizeIdeaDomain(value: unknown, fallbackIndex: number): IdeaDomain {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower.includes('phys')) return 'Physical';
    if (lower.includes('digit') || lower.includes('tech') || lower.includes('software')) return 'Digital';
    if (lower.includes('social') || lower.includes('media') || lower.includes('creator')) return 'Social Media';
    if (lower.includes('busi') || lower.includes('commerce') || lower.includes('income')) return 'Business';
    if (lower.includes('health') || lower.includes('wellness') || lower.includes('fit')) return 'Health';
    if (lower.includes('other') || lower.includes('community') || lower.includes('edu')) return 'Other';
  }
  return ORDERED_DOMAINS[fallbackIndex % ORDERED_DOMAINS.length];
}

const coreResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overview: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        audienceSize: { type: Type.STRING },
        competitionLevel: { type: Type.STRING },
        competitionReason: { type: Type.STRING },
        monetizationPotential: { type: Type.STRING },
        entryStrategy: { type: Type.STRING },
      },
      required: [
        'summary',
        'targetAudience',
        'audienceSize',
        'competitionLevel',
        'competitionReason',
        'monetizationPotential',
        'entryStrategy',
      ],
    },
    trendingTopics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          whyTrending: { type: Type.STRING },
          momentum: { type: Type.STRING },
        },
        required: ['title', 'whyTrending', 'momentum'],
      },
    },
    keywords: {
      type: Type.OBJECT,
      properties: {
        searchTerms: { type: Type.ARRAY, items: { type: Type.STRING } },
        hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
        audienceQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['searchTerms', 'hashtags', 'audienceQuestions'],
    },
    subNiches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          competitionLevel: { type: Type.STRING },
          opportunity: { type: Type.STRING },
        },
        required: ['name', 'description', 'competitionLevel', 'opportunity'],
      },
    },
    recommendedSources: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          url: { type: Type.STRING },
        },
        required: ['title', 'url'],
      },
    },
  },
  required: ['overview', 'trendingTopics', 'keywords', 'subNiches', 'recommendedSources'],
};

const ideasResponseSchema = {
  type: Type.OBJECT,
  properties: {
    contentIdeas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          format: { type: Type.STRING },
          angle: { type: Type.STRING },
          targetKeyword: { type: Type.STRING },
        },
        required: ['title', 'format', 'angle', 'targetKeyword'],
      },
    },
  },
  required: ['contentIdeas'],
};

const knowledgeResponseSchema = {
  type: Type.OBJECT,
  properties: {
    educationalInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          concept: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['concept', 'explanation'],
      },
    },
    solutions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          problem: { type: Type.STRING },
          solution: { type: Type.STRING },
          actionStep: { type: Type.STRING },
        },
        required: ['problem', 'solution', 'actionStep'],
      },
    },
    futureIdeas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          horizon: { type: Type.STRING },
          description: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
        },
        required: ['title', 'horizon', 'description', 'whyItMatters'],
      },
    },
  },
  required: ['educationalInsights', 'solutions', 'futureIdeas'],
};

const domainResponseSchema = {
  type: Type.OBJECT,
  properties: {
    domainIdeas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          domain: { type: Type.STRING },
          mode: { type: Type.STRING },
          targetDate: { type: Type.STRING },
          description: { type: Type.STRING },
          requirements: { type: Type.STRING },
          potentialOutcome: { type: Type.STRING },
        },
        required: [
          'title',
          'domain',
          'mode',
          'targetDate',
          'description',
          'requirements',
          'potentialOutcome',
        ],
      },
    },
  },
  required: ['domainIdeas'],
};

let groundingCooldownUntil = 0;
let liteGroundingCooldownUntil = 0;
let hydrogenCooldownUntil = 0;

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

function markHydrogenQuotaCooldown(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  const isDailyLimit = msg.includes('PerDay') || msg.includes('per day');
  const durationMs = isDailyLimit ? 60 * 60 * 1000 : 5 * 60 * 1000;
  const nextUntil = Date.now() + durationMs;
  if (Date.now() >= hydrogenCooldownUntil) {
    console.log('[NicheScope] Primary model quota reached; routing requests to gemini-3.1-flash-lite.');
  }
  hydrogenCooldownUntil = Math.max(hydrogenCooldownUntil, nextUntil);
  groundingCooldownUntil = Math.max(groundingCooldownUntil, nextUntil);
}

interface StructuredCoreResult {
  parsed: Record<string, unknown>;
  groundingChunks: unknown[];
}

async function generateStructuredCore(
  prompt: string,
  today: string
): Promise<StructuredCoreResult> {
  if (!ai) throw new Error('GEMINI_API_KEY is not configured on the server.');

  let groundingChunks: unknown[] = [];

  if (Date.now() >= groundingCooldownUntil && Date.now() >= hydrogenCooldownUntil) {
    try {
      const groundedRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Use Google Search grounding to incorporate the latest live web developments and sources as of ${today}. Return ONLY valid JSON matching the requested schema, with no markdown fences or commentary.\n\n${prompt}`,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      groundingChunks = groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      if (groundedRes.text) {
        try {
          const parsed = parseModelJson(groundedRes.text);
          return { parsed, groundingChunks };
        } catch {
          // Grounded response returned prose/markdown; fall through to structured JSON while preserving chunks
        }
      }
    } catch (err) {
      if (isQuotaError(err)) {
        markHydrogenQuotaCooldown(err);
      } else {
        groundingCooldownUntil = Date.now() + 5 * 60 * 1000;
      }
    }
  } else if (Date.now() >= liteGroundingCooldownUntil) {
    try {
      const groundedLite = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Use Google Search grounding to gather the latest real-time developments and sources as of ${today}. Return ONLY valid JSON matching the requested schema, with no markdown fences or commentary.\n\n${prompt}`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      groundingChunks = groundedLite.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      if (groundedLite.text) {
        try {
          const parsed = parseModelJson(groundedLite.text);
          return { parsed, groundingChunks };
        } catch {
          // Preserve groundingChunks and fall through cleanly to structured JSON
        }
      }
    } catch {
      liteGroundingCooldownUntil = Date.now() + 10 * 60 * 1000;
    }
  }

  let lastError: unknown = null;

  if (Date.now() >= hydrogenCooldownUntil) {
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: coreResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      if (res.text) {
        return { parsed: parseModelJson(res.text), groundingChunks };
      }
    } catch (err) {
      lastError = err;
      if (isQuotaError(err)) {
        markHydrogenQuotaCooldown(err);
      }
    }
  }

  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: coreResponseSchema,
      },
    });
    if (res.text) {
      return { parsed: parseModelJson(res.text), groundingChunks };
    }
  } catch (err) {
    lastError = err;
  }

  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: `${prompt}\n\nReturn ONLY a strict valid JSON object matching the exact keys requested.`,
      config: {
        responseMimeType: 'application/json',
      },
    });
    if (res.text) {
      return { parsed: parseModelJson(res.text), groundingChunks };
    }
  } catch (err) {
    lastError = err;
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('No structured response returned from the search model.');
}

async function generateExpandedContentIdeas(prompt: string): Promise<Record<string, unknown>> {
  if (!ai) return {};
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: ideasResponseSchema,
      },
    });
    return parseModelJson(res.text || '{}');
  } catch {
    if (Date.now() < hydrogenCooldownUntil) {
      return {};
    }
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: ideasResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return parseModelJson(res.text || '{}');
    } catch (err) {
      if (isQuotaError(err)) {
        markHydrogenQuotaCooldown(err);
      }
      return {};
    }
  }
}

async function generateDeepKnowledge(prompt: string): Promise<Record<string, unknown>> {
  if (!ai) return {};
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: knowledgeResponseSchema,
      },
    });
    return parseModelJson(res.text || '{}');
  } catch {
    if (Date.now() < hydrogenCooldownUntil) {
      return {};
    }
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: knowledgeResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return parseModelJson(res.text || '{}');
    } catch (err) {
      if (isQuotaError(err)) {
        markHydrogenQuotaCooldown(err);
      }
      return {};
    }
  }
}

async function generateDomainEcosystemIdeas(prompt: string): Promise<Record<string, unknown>> {
  if (!ai) return {};
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: domainResponseSchema,
      },
    });
    return parseModelJson(res.text || '{}');
  } catch {
    if (Date.now() < hydrogenCooldownUntil) {
      return {};
    }
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: domainResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return parseModelJson(res.text || '{}');
    } catch (err) {
      if (isQuotaError(err)) {
        markHydrogenQuotaCooldown(err);
      }
      return {};
    }
  }
}

async function runNicheSearch(
  query: string,
  region: RegionFocus,
  detailLevel: DetailLevel,
  language: LanguageCode,
  futureHorizon: FutureHorizon,
  languageNameOverride?: string
): Promise<NicheSearchResult> {
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const today = new Date().toISOString().slice(0, 10);
  const depthInstruction =
    detailLevel === 'deep'
      ? 'Provide thorough educational detail, concrete benchmarks where relevant, and sharp actionable advice.'
      : 'Provide concise, scannable, high-signal creator insights and takeaways.';

  const languageName =
    languageNameOverride ||
    (language in LANGUAGE_NAMES ? LANGUAGE_NAMES[language as BuiltInLanguageCode] : undefined) ||
    EXTRA_LANGUAGE_NAMES[language] ||
    'English';
  const languageInstruction =
    language === 'en'
      ? 'Write all descriptive text values in clear English.'
      : `Write ALL descriptive text values (summaries, audience, strategy, trending titles & reasons, content idea titles & angles, audience questions, sub-niche names/descriptions/opportunities, educational concepts & explanations, problems/solutions/action steps, future ideas, and online/offline domain ideas) naturally in ${languageName}. Keep JSON keys in English, keep competitionLevel strictly "Low" | "Medium" | "High", keep format strictly "video" | "blog" | "short", keep mode strictly "Online" | "Offline" | "Hybrid", and keep domain strictly "Physical" | "Digital" | "Social Media" | "Business" | "Health" | "Other".`;

  const corePrompt = `You are NicheScope, a live real-time global search and creator intelligence engine.
Today's date is ${today}. Focus region: ${region}. Target upcoming horizon: ${futureHorizon}. Output language: ${languageName}.
Topic / Query: "${query}" (handle any topic worldwide—small everyday questions or huge global industries).
${depthInstruction}
${languageInstruction}

Return a valid JSON object with:
- "overview": summary (3 informative sentences explaining "${query}", latest real-time relevance as of ${today}, and demand into ${futureHorizon}), targetAudience, audienceSize, competitionLevel ("Low", "Medium", or "High"), competitionReason, monetizationPotential, and entryStrategy (2 concrete sentences).
- "trendingTopics": 12 currently popular topics in "${query}" as of ${today} with title, whyTrending, and momentum ("Rising fast", "Breakout", or "Steady demand").
- "keywords": searchTerms (14 phrases), hashtags (14 starting with #), audienceQuestions (8 questions people search).
- "subNiches": 12 distinct, less competitive sub-niches with name, concise description, competitionLevel ("Low", "Medium", or "High"), and opportunity.
- "recommendedSources": 4 to 5 real, authoritative https:// domain homepages relevant to "${query}" (never invent fake deep article URLs).`;

  const ideasPrompt = `You are a viral content strategist generating a massive library of original ideas for "${query}" as of ${today} for upcoming horizon ${futureHorizon} (region: ${region}, language: ${languageName}).
${languageInstruction}

Return a valid JSON object with:
- "contentIdeas": EXACTLY 36 distinct, high-performing ideas — 12 with format "video", 12 with format "blog", and 12 with format "short". Keep each angle sharp and concise (1 clear sentence), with a catchy title and specific targetKeyword.`;

  const knowledgePrompt = `You are an expert educator and futurist analyzing "${query}" as of ${today}, forecasting specifically for upcoming dates in ${futureHorizon} (region focus: ${region}, output language: ${languageName}).
${depthInstruction}
${languageInstruction}

Return a valid JSON object with:
- "educationalInsights": 12 essential educational takeaways, core concepts, or benchmarks teaching the user deeply about "${query}". Each needs concept and concise explanation (1-2 clear sentences).
- "solutions": 12 common problems, mistakes, or challenges people face in "${query}", each with problem, concise solution, and actionStep.
- "futureIdeas": 12 forward-looking ideas, innovations, or upcoming opportunities specifically timed for ${futureHorizon} in "${query}". Each needs title, horizon (specific upcoming dates/quarters such as "Q1 2027", "Mid-2027", "Late 2027", "2028", "2029–2030"), concise description, and whyItMatters.`;

  const domainPrompt = `You are a real-world strategist creating complete Online and Offline ideas across every field for "${query}" as of ${today}, targeted for upcoming dates in ${futureHorizon} (region: ${region}, language: ${languageName}).
${languageInstruction}

Return a valid JSON object with:
- "domainIdeas": EXACTLY 18 practical ideas covering ALL 6 domains (3 items each for "Physical", "Digital", "Social Media", "Business", "Health", and "Other"), balanced across "Offline", "Online", and "Hybrid" work modes.
For each item include:
- title (clear actionable project/work/service name)
- domain (strictly one of: "Physical", "Digital", "Social Media", "Business", "Health", "Other")
- mode (strictly one of: "Online", "Offline", "Hybrid")
- targetDate (specific upcoming launch/opportunity window inside ${futureHorizon}, e.g. "Jan–Mar 2027", "Mid-2027", "2028+")
- description (1-2 concise sentences of real-world information and how it works)
- requirements (skills, tools, equipment, or setup needed)
- potentialOutcome (expected income, impact, health benefit, or growth outcome).`;

  const [{ parsed, groundingChunks }, ideasParsed, knowledgeParsed, domainParsed] = await Promise.all([
    generateStructuredCore(corePrompt, today),
    generateExpandedContentIdeas(ideasPrompt),
    generateDeepKnowledge(knowledgePrompt),
    generateDomainEcosystemIdeas(domainPrompt),
  ]);

  const rawOverview = (parsed.overview ?? {}) as Record<string, unknown>;
  const rawEducation = Array.isArray(knowledgeParsed.educationalInsights)
    ? knowledgeParsed.educationalInsights
    : [];
  const rawSolutions = Array.isArray(knowledgeParsed.solutions)
    ? knowledgeParsed.solutions
    : [];
  const rawFuture = Array.isArray(knowledgeParsed.futureIdeas)
    ? knowledgeParsed.futureIdeas
    : [];
  const rawDomainIdeas = Array.isArray(domainParsed.domainIdeas)
    ? domainParsed.domainIdeas
    : [];
  const rawTopics = Array.isArray(parsed.trendingTopics) ? parsed.trendingTopics : [];
  const rawIdeas = Array.isArray(ideasParsed.contentIdeas)
    ? ideasParsed.contentIdeas
    : Array.isArray(parsed.contentIdeas)
    ? parsed.contentIdeas
    : [];
  const rawKeywords = (parsed.keywords ?? {}) as Record<string, unknown>;
  const rawSubNiches = Array.isArray(parsed.subNiches) ? parsed.subNiches : [];
  const rawRecommendedSources = Array.isArray(parsed.recommendedSources)
    ? parsed.recommendedSources
    : [];

  const educationalInsights: EducationalPoint[] = rawEducation.slice(0, 12).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      concept: String(obj.concept || `Core concept ${idx + 1}`).slice(0, 140),
      explanation: String(obj.explanation || 'Foundational principle in this subject.').slice(0, 420),
    };
  });

  const solutions: SolutionItem[] = rawSolutions.slice(0, 12).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      problem: String(obj.problem || `Common challenge ${idx + 1} in ${query}`).slice(0, 200),
      solution: String(obj.solution || 'Structured approach to resolve this challenge effectively.').slice(0, 420),
      actionStep: String(obj.actionStep || 'Start with a small measurable test this week.').slice(0, 260),
    };
  });

  const futureIdeas: FutureIdea[] = rawFuture.slice(0, 12).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      title: String(obj.title || `Next-wave ${query} opportunity ${idx + 1}`).slice(0, 180),
      horizon: String(obj.horizon || futureHorizon).slice(0, 60),
      description: String(obj.description || 'Emerging trend reshaping how audiences engage with this field.').slice(0, 400),
      whyItMatters: String(obj.whyItMatters || 'Early adopters capture authority before competition peaks.').slice(0, 280),
    };
  });

  const domainIdeas: DomainIdea[] = rawDomainIdeas.slice(0, 18).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      title: String(obj.title || `${query} real-world initiative ${idx + 1}`).slice(0, 180),
      domain: normalizeIdeaDomain(obj.domain, idx),
      mode: normalizeWorkMode(obj.mode, idx),
      targetDate: String(obj.targetDate || futureHorizon).slice(0, 60),
      description: String(obj.description || 'Practical online/offline initiative built around current and upcoming demand.').slice(0, 360),
      requirements: String(obj.requirements || 'Core skills, basic setup, and consistent execution plan.').slice(0, 240),
      potentialOutcome: String(obj.potentialOutcome || 'Sustainable value, skill growth, and scalable opportunity.').slice(0, 240),
    };
  });

  const trendingTopics: TrendingTopic[] = rawTopics.slice(0, 12).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      title: String(obj.title || `${query} trend ${idx + 1}`).slice(0, 180),
      whyTrending: String(obj.whyTrending || 'Growing creator and audience interest.').slice(0, 360),
      momentum: String(obj.momentum || 'Rising').slice(0, 60),
    };
  });

  const contentIdeas: ContentIdea[] = rawIdeas.slice(0, 36).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const format = normalizeFormat(obj.format, idx);
    const title = String(obj.title || `Creator guide to ${query} #${idx + 1}`).slice(0, 200);
    return {
      id: `${format}-${idx + 1}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36)}`,
      title,
      format,
      angle: String(obj.angle || 'Break down key insights with clear examples.').slice(0, 500),
      targetKeyword: String(obj.targetKeyword || query).slice(0, 120),
    };
  });

  const searchTerms = Array.isArray(rawKeywords.searchTerms)
    ? rawKeywords.searchTerms.map((k) => String(k).trim()).filter(Boolean).slice(0, 16)
    : [];

  const hashtags = Array.isArray(rawKeywords.hashtags)
    ? rawKeywords.hashtags
        .map((h) => {
          const clean = String(h).trim().replace(/\s+/g, '');
          if (!clean) return '';
          return clean.startsWith('#') ? clean : `#${clean}`;
        })
        .filter(Boolean)
        .slice(0, 16)
    : [];

  const audienceQuestions = Array.isArray(rawKeywords.audienceQuestions)
    ? rawKeywords.audienceQuestions.map((q) => String(q).trim()).filter(Boolean).slice(0, 8)
    : [];

  const subNiches: SubNiche[] = rawSubNiches.slice(0, 12).map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      name: String(obj.name || `${query} sub-niche ${idx + 1}`).slice(0, 120),
      description: String(obj.description || 'Focused audience segment with lower saturation.').slice(0, 360),
      competitionLevel: normalizeCompetition(obj.competitionLevel),
      opportunity: String(obj.opportunity || 'Underserved search and video demand.').slice(0, 300),
    };
  });

  // Extract grounded web sources first; supplement with recommended canonical sources + live exploration links
  const seenUrls = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of groundingChunks) {
    const web = (chunk as { web?: { uri?: string; title?: string } }).web;
    const rawUrl = web?.uri;
    if (!rawUrl || !isSafeHttpUrl(rawUrl) || seenUrls.has(rawUrl)) continue;
    seenUrls.add(rawUrl);
    const domain = extractDomain(rawUrl);
    sources.push({
      title: (web?.title || domain || 'Web source').slice(0, 160),
      url: rawUrl,
      domain,
    });
    if (sources.length >= 12) break;
  }

  if (sources.length < 4) {
    for (const item of rawRecommendedSources) {
      const obj = (item ?? {}) as Record<string, unknown>;
      const rawUrl = String(obj.url || '').trim();
      if (!rawUrl || !isSafeHttpUrl(rawUrl) || seenUrls.has(rawUrl)) continue;
      seenUrls.add(rawUrl);
      const domain = extractDomain(rawUrl);
      sources.push({
        title: String(obj.title || domain || 'Reference').slice(0, 160),
        url: rawUrl,
        domain,
      });
      if (sources.length >= 8) break;
    }

    // Add live real-time exploration links for the searched keyword
    const encodedQuery = encodeURIComponent(query);
    const liveLinks: GroundingSource[] = [
      {
        title: `Google Trends: ${query}`,
        url: `https://trends.google.com/trends/explore?q=${encodedQuery}`,
        domain: 'trends.google.com',
      },
      {
        title: `Google Scholar Research: ${query}`,
        url: `https://scholar.google.com/scholar?q=${encodedQuery}`,
        domain: 'scholar.google.com',
      },
      {
        title: `YouTube Latest Videos: ${query}`,
        url: `https://www.youtube.com/results?search_query=${encodedQuery}`,
        domain: 'youtube.com',
      },
    ];
    for (const link of liveLinks) {
      if (!seenUrls.has(link.url) && sources.length < 9) {
        seenUrls.add(link.url);
        sources.push(link);
      }
    }
  }

  return {
    query,
    region,
    detailLevel,
    language,
    futureHorizon,
    searchedAt: new Date().toISOString(),
    overview: {
      summary: String(rawOverview.summary || `Creator niche overview for ${query}.`).slice(0, 900),
      targetAudience: String(rawOverview.targetAudience || 'Beginners, enthusiasts, and active learners looking for practical advice.').slice(0, 360),
      audienceSize: String(rawOverview.audienceSize || 'Broad multi-platform audience').slice(0, 120),
      competitionLevel: normalizeCompetition(rawOverview.competitionLevel),
      competitionReason: String(rawOverview.competitionReason || 'Balanced mix of established creators and emerging formats.').slice(0, 360),
      monetizationPotential: String(rawOverview.monetizationPotential || 'Sponsorships, affiliate products, and ad revenue').slice(0, 360),
      entryStrategy: String(rawOverview.entryStrategy || 'Focus on narrow beginner problems and high-retention tutorials before broadening.').slice(0, 400),
    },
    educationalInsights,
    solutions,
    futureIdeas,
    domainIdeas,
    trendingTopics,
    contentIdeas,
    keywords: {
      searchTerms,
      hashtags,
      audienceQuestions,
    },
    subNiches,
    sources,
  };
}

async function getSmartSuggestions(partialQuery: string): Promise<string[]> {
  const lower = partialQuery.toLowerCase();
  const localMatches = CURATED_CREATOR_TOPICS.filter((topic) => topic.toLowerCase().includes(lower)).slice(0, 6);

  if (!ai || partialQuery.length < 2) {
    return localMatches;
  }

  const cached = getCached(suggestionCache, lower);
  if (cached) return cached;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: `Return 6 concise, popular content-creator niche search queries that autocomplete or relate closely to "${partialQuery}". Keep each query 2-5 words, lowercase, plain search phrases.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as unknown;
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map((s) => String(s).trim())
        .filter((s) => s.length >= 2 && s.length <= 80)
        .slice(0, 6);
      if (cleaned.length > 0) {
        setCached(suggestionCache, lower, cleaned, SUGGESTION_CACHE_TTL_MS, 200);
        return cleaned;
      }
    }
  } catch {
    // Graceful fallback to local matching if autocomplete request fails
  }

  return localMatches;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  const searchLimiter = createRateLimiter(
    20,
    10 * 60 * 1000,
    'Too many searches right now. Please wait a few minutes before searching again.'
  );
  const suggestionLimiter = createRateLimiter(
    60,
    60 * 1000,
    'Too many suggestion requests. Slow down slightly.'
  );
  const uiTranslateCache = new Map<string, { value: Record<string, string>; expiresAt: number }>();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/translate-ui', suggestionLimiter, async (req: Request, res: Response) => {
    const targetName = sanitizeLanguageLabel(req.body?.targetLanguageName);
    const sourceStrings = req.body?.strings;
    if (!targetName || !sourceStrings || typeof sourceStrings !== 'object' || Array.isArray(sourceStrings)) {
      res.status(400).json({ error: 'Valid targetLanguageName and strings object are required.' });
      return;
    }

    const sanitizedEntries: Array<[string, string]> = [];
    for (const [k, v] of Object.entries(sourceStrings as Record<string, unknown>)) {
      if (typeof k === 'string' && /^[a-zA-Z0-9_]{1,40}$/.test(k) && typeof v === 'string' && v.length <= 240) {
        sanitizedEntries.push([k, v]);
      }
      if (sanitizedEntries.length >= 80) break;
    }
    if (sanitizedEntries.length === 0) {
      res.status(400).json({ error: 'No translatable strings supplied.' });
      return;
    }

    const cacheKey = targetName.toLowerCase();
    const cached = getCached(uiTranslateCache, cacheKey);
    if (cached) {
      res.json({ languageName: targetName, translations: cached });
      return;
    }

    if (!ai) {
      res.json({ languageName: targetName, translations: Object.fromEntries(sanitizedEntries) });
      return;
    }

    const prompt = `Translate the values of this JSON object into natural, clear ${targetName} for a web application interface. Keep every JSON key exact and unchanged. Keep brand name "NicheScope" intact. Return valid JSON only.\n\n${JSON.stringify(Object.fromEntries(sanitizedEntries))}`;

    for (const model of ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        if (resp.text) {
          const parsed = parseModelJson(resp.text);
          const merged: Record<string, string> = {};
          for (const [k, orig] of sanitizedEntries) {
            const tr = parsed[k];
            merged[k] = typeof tr === 'string' && tr.trim().length > 0 ? tr.trim() : orig;
          }
          setCached(uiTranslateCache, cacheKey, merged, 60 * 60 * 1000, 80);
          res.json({ languageName: targetName, translations: merged });
          return;
        }
      } catch (err) {
        if (model === 'gemini-4-hydrogen' && isQuotaError(err)) {
          markHydrogenQuotaCooldown(err);
        }
      }
    }

    res.json({ languageName: targetName, translations: Object.fromEntries(sanitizedEntries) });
  });

  app.post('/api/search', searchLimiter, async (req: Request, res: Response) => {
    const validation = validateTopicQuery(req.body?.query);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const query = validation.query;
    const region = validateRegion(req.body?.region);
    const detailLevel = validateDetailLevel(req.body?.detailLevel);
    const { code: language, name: languageName } = resolveLanguageSelection(
      req.body?.language,
      req.body?.languageName
    );
    const futureHorizon = validateFutureHorizon(req.body?.futureHorizon);
    const forceRefresh = req.body?.forceRefresh === true;
    const cacheKey = `${query.toLowerCase()}::${region}::${detailLevel}::${language}::${languageName.toLowerCase()}::${futureHorizon}`;
    const cached = forceRefresh ? null : getCached(searchCache, cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const result = await runNicheSearch(
        query,
        region,
        detailLevel,
        language,
        futureHorizon,
        languageName
      );
      setCached(searchCache, cacheKey, result, SEARCH_CACHE_TTL_MS, 100);
      res.json(result);
    } catch (err) {
      console.error('Search error:', err);
      const message = err instanceof Error ? err.message : 'Unexpected search failure.';
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('not configured')) {
        res.status(503).json({
          error: 'Search service is not ready yet. Please verify your Gemini API key in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Search quota temporarily reached. Please wait a moment and try again, or check your Gemini API quota in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({
        error: 'We could not complete your niche search right now. Please try again.',
      });
    }
  });

  app.get('/api/suggestions', suggestionLimiter, async (req: Request, res: Response) => {
    const raw = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (raw.length === 0) {
      res.json({ suggestions: CURATED_CREATOR_TOPICS.slice(0, 6) });
      return;
    }
    if (raw.length > 80) {
      res.status(400).json({ error: 'Query too long.' });
      return;
    }
    const suggestions = await getSmartSuggestions(raw);
    res.json({ suggestions });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NicheScope server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NicheScope server:', err);
  process.exit(1);
});
