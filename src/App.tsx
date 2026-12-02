import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, BookOpen, Compass, Layers, RefreshCw, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  addSearchHistoryToFirestore,
  auth,
  clearAllSearchHistoryFromFirestore,
  deleteAllUserDataFromFirestore,
  deleteSearchHistoryFromFirestore,
  makeSafeIdeaId,
  removeSavedIdeaFromFirestore,
  saveIdeaToFirestore,
  signInWithGoogle,
  signOutUser,
  subscribeToSavedIdeas,
  subscribeToSearchHistory,
  syncUserProfile,
} from './firebase';
import type {
  AppView,
  ContentIdea,
  FilterTab,
  FutureHorizon,
  LanguageCode,
  NicheSearchResult,
  SavedIdeaRecord,
  SearchHistoryRecord,
  SearchPreferences,
} from './types';
import { EN, getLanguageOption, getTranslations, isBuiltInLanguage } from './i18n';
import type { TranslationStrings } from './i18n';
import { Header } from './components/Header';
import { Logo } from './components/Logo';
import { SearchBar } from './components/SearchBar';
import { ResultsView } from './components/ResultsView';
import { SavedIdeasView } from './components/SavedIdeasView';
import { HistoryView } from './components/HistoryView';
import { SignInPromptModal } from './components/SignInPromptModal';
import { SettingsModal } from './components/SettingsModal';
import { PrivacyPolicyView } from './components/PrivacyPolicyView';
import { DeleteDataModal } from './components/DeleteDataModal';
import { COMMUNITY_LINKS, CommunityLinks } from './components/CommunityLinks';
import { HowToUseView } from './components/HowToUseView';
import { WelcomeTourModal } from './components/WelcomeTourModal';
import { MoreLanguagesModal } from './components/MoreLanguagesModal';

const GUEST_SEARCH_STORAGE_KEY = 'nichescope_guest_searches';
const THEME_STORAGE_KEY = 'nichescope_theme';
const PREFERENCES_STORAGE_KEY = 'nichescope_preferences';
const ROUTE_SESSION_KEY = 'nichescope_active_route';
const RESULT_SESSION_KEY = 'nichescope_session_results';
const TOUR_SEEN_STORAGE_KEY = 'nichescope_tour_seen';
const UI_TRANSLATIONS_STORAGE_KEY = 'nichescope_ui_translations_v1';
const MAX_GUEST_SEARCHES = 3;

function readDynamicTranslationsCache(): Record<string, TranslationStrings> {
  try {
    const raw = localStorage.getItem(UI_TRANSLATIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TranslationStrings>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeDynamicTranslationsCache(map: Record<string, TranslationStrings>) {
  try {
    localStorage.setItem(UI_TRANSLATIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function readTourSeen(): boolean {
  try {
    return localStorage.getItem(TOUR_SEEN_STORAGE_KEY) === 'true';
  } catch {
    return true;
  }
}

function writeTourSeen() {
  try {
    localStorage.setItem(TOUR_SEEN_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

type NavEntry = { view: AppView; query?: string };

function isValidAppView(value: string | null): value is AppView {
  return (
    value === 'home' ||
    value === 'results' ||
    value === 'saved' ||
    value === 'history' ||
    value === 'privacy' ||
    value === 'how-to-use'
  );
}

function buildUrlForEntry(entry: NavEntry): string {
  if (typeof window === 'undefined') return '/';
  if (entry.view === 'home') return '/';
  if (entry.view === 'privacy') return '/privacy';
  if (entry.view === 'how-to-use') return '/how-to-use';
  const params = new URLSearchParams();
  params.set('view', entry.view);
  if (entry.view === 'results' && entry.query) {
    params.set('q', entry.query);
  }
  return `/?${params.toString()}`;
}

function saveRouteToSession(entry: NavEntry) {
  try {
    sessionStorage.setItem(ROUTE_SESSION_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage errors
  }
}

function readInitialRoute(): NavEntry {
  try {
    const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
    if (cleanPath === '/privacy') {
      return { view: 'privacy' };
    }
    if (cleanPath === '/how-to-use') {
      return { view: 'how-to-use' };
    }

    const params = new URLSearchParams(window.location.search);
    const urlView = params.get('view');
    const urlQuery = params.get('q')?.trim() || '';
    if (isValidAppView(urlView)) {
      if (urlView === 'results') {
        return urlQuery ? { view: 'results', query: urlQuery } : { view: 'home' };
      }
      return { view: urlView };
    }

    const raw = sessionStorage.getItem(ROUTE_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NavEntry>;
      if (parsed.view && isValidAppView(parsed.view)) {
        if (parsed.view === 'results') {
          return parsed.query ? { view: 'results', query: parsed.query } : { view: 'home' };
        }
        return { view: parsed.view };
      }
    }
  } catch {
    // Ignore malformed route state
  }
  return { view: 'home' };
}

function loadSessionResultCache(): Map<string, NicheSearchResult> {
  const map = new Map<string, NicheSearchResult>();
  try {
    const raw = sessionStorage.getItem(RESULT_SESSION_KEY);
    if (!raw) return map;
    const entries = JSON.parse(raw) as Array<[string, NicheSearchResult]>;
    if (Array.isArray(entries)) {
      for (const [k, v] of entries) {
        if (typeof k === 'string' && v && typeof v === 'object') {
          map.set(k, v);
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return map;
}

function persistSessionResultCache(cache: Map<string, NicheSearchResult>) {
  try {
    const latestEntries = Array.from(cache.entries()).slice(-3);
    sessionStorage.setItem(RESULT_SESSION_KEY, JSON.stringify(latestEntries));
  } catch {
    // Ignore storage quota errors
  }
}

const VALID_FUTURE_HORIZONS: FutureHorizon[] = [
  '2027-2030',
  'Early 2027',
  'Mid-Late 2027',
  '2028-2030',
];

const DEFAULT_PREFERENCES: SearchPreferences = {
  region: 'Global',
  detailLevel: 'deep',
  defaultTab: 'all',
  language: 'en',
  futureHorizon: '2027-2030',
};

const QUICK_TOPICS = [
  'fitness',
  'personal finance',
  'ai agents',
  'home solar setup',
  'space',
  'organic farming',
];

function readGuestSearchCount(): number {
  try {
    const raw = localStorage.getItem(GUEST_SEARCH_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeGuestSearchCount(count: number) {
  try {
    localStorage.setItem(GUEST_SEARCH_STORAGE_KEY, String(count));
  } catch {
    // Ignore storage quota issues
  }
}

function readPreferences(): SearchPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<SearchPreferences>;
    const validLang =
      typeof parsed.language === 'string' && parsed.language.trim().length >= 2 && parsed.language.trim().length <= 48
        ? parsed.language.trim()
        : 'en';
    const validCustomName =
      typeof parsed.customLanguageName === 'string' && parsed.customLanguageName.trim().length > 0
        ? parsed.customLanguageName.trim()
        : undefined;
    const validHorizon = VALID_FUTURE_HORIZONS.includes(parsed.futureHorizon as FutureHorizon)
      ? (parsed.futureHorizon as FutureHorizon)
      : '2027-2030';
    return {
      region: parsed.region || 'Global',
      detailLevel: parsed.detailLevel === 'standard' ? 'standard' : 'deep',
      defaultTab: parsed.defaultTab || 'all',
      language: validLang,
      customLanguageName: isBuiltInLanguage(validLang) ? undefined : validCustomName,
      futureHorizon: validHorizon,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [preferences, setPreferences] = useState<SearchPreferences>(readPreferences);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const initialRoute = useMemo<NavEntry>(() => readInitialRoute(), []);
  const initialSessionCache = useMemo(() => loadSessionResultCache(), []);
  const initialCachedResult = useMemo(() => {
    if (initialRoute.view !== 'results' || !initialRoute.query) return null;
    const key = `${initialRoute.query.toLowerCase()}::${preferences.region}::${preferences.detailLevel}::${preferences.language}::${preferences.futureHorizon}`;
    return initialSessionCache.get(key) ?? null;
  }, [initialRoute, initialSessionCache, preferences]);

  const [view, setView] = useState<AppView>(initialRoute.view);
  const [searchInput, setSearchInput] = useState(initialRoute.query ?? '');
  const [activeQuery, setActiveQuery] = useState(initialRoute.query ?? '');
  const [activeTab, setActiveTab] = useState<FilterTab>(preferences.defaultTab);

  const [result, setResult] = useState<NicheSearchResult | null>(initialCachedResult);
  const [searchLoading, setSearchLoading] = useState(
    initialRoute.view === 'results' && Boolean(initialRoute.query) && !initialCachedResult
  );
  const [searchError, setSearchError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [guestSearchCount, setGuestSearchCount] = useState<number>(readGuestSearchCount);
  const [signInModal, setSignInModal] = useState<{ open: boolean; reason: 'limit' | 'save' }>({
    open: false,
    reason: 'limit',
  });
  const pendingSearchRef = useRef<string | null>(null);
  const pendingSaveRef = useRef<ContentIdea | null>(null);
  const resultCacheRef = useRef<Map<string, NicheSearchResult>>(initialSessionCache);
  const initialAutoFetchDoneRef = useRef(false);

  const [navHistory, setNavHistory] = useState<NavEntry[]>([initialRoute]);

  const [savedIdeas, setSavedIdeas] = useState<SavedIdeaRecord[]>([]);
  const [historyItems, setHistoryItems] = useState<SearchHistoryRecord[]>([]);
  const [savingIdeaId, setSavingIdeaId] = useState<string | null>(null);
  const [deleteDataModalOpen, setDeleteDataModalOpen] = useState(false);
  const [deletingUserData, setDeletingUserData] = useState(false);
  const [dataSuccessMessage, setDataSuccessMessage] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState<boolean>(() => !readTourSeen());
  const [tourStep, setTourStep] = useState<number>(0);
  const [moreLanguagesOpen, setMoreLanguagesOpen] = useState(false);
  const [translatingUi, setTranslatingUi] = useState(false);
  const [dynamicTranslations, setDynamicTranslations] = useState<Record<string, TranslationStrings>>(
    readDynamicTranslationsCache
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  // Persist search preferences & sync document language/direction (LTR vs RTL)
  useEffect(() => {
    const langMeta = getLanguageOption(preferences.language, preferences.customLanguageName);
    document.documentElement.lang = langMeta.code;
    document.documentElement.dir = langMeta.dir;
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore
    }
  }, [preferences]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncUserProfile(nextUser).catch((err) => {
          console.error('Failed to sync profile:', err);
        });
      } else {
        setSavedIdeas([]);
        setHistoryItems([]);
      }
    });
    return unsubscribe;
  }, []);

  // Attach Firestore listeners only when auth is ready and user is signed in
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubSaved = subscribeToSavedIdeas(
      user.uid,
      (ideas) => setSavedIdeas(ideas),
      (err) => console.error('Saved ideas listener error:', err.message)
    );

    const unsubHistory = subscribeToSearchHistory(
      user.uid,
      (items) => setHistoryItems(items),
      (err) => console.error('History listener error:', err.message)
    );

    return () => {
      unsubSaved();
      unsubHistory();
    };
  }, [authReady, user]);

  const savedIdeaIds = useMemo(() => new Set(savedIdeas.map((item) => item.id)), [savedIdeas]);
  const recentQueries = useMemo(
    () => Array.from(new Set(historyItems.map((h) => h.query))).slice(0, 5),
    [historyItems]
  );

  const navigateToView = useCallback(
    (nextView: AppView, queryForView?: string, recordHistory = true) => {
      const entry: NavEntry = queryForView ? { view: nextView, query: queryForView } : { view: nextView };
      setView(nextView);
      saveRouteToSession(entry);

      if (recordHistory) {
        setNavHistory((prev) => {
          const top = prev[prev.length - 1];
          if (top && top.view === entry.view && top.query === entry.query) {
            try {
              window.history.replaceState({ nichescopeEntry: entry }, '', buildUrlForEntry(entry));
            } catch {
              // Ignore restricted iframe history calls
            }
            return prev;
          }
          const updated = [...prev.slice(-24), entry];
          try {
            window.history.pushState({ nichescopeEntry: entry }, '', buildUrlForEntry(entry));
          } catch {
            // Ignore restricted iframe history calls
          }
          return updated;
        });
      } else {
        try {
          window.history.replaceState({ nichescopeEntry: entry }, '', buildUrlForEntry(entry));
        } catch {
          // Ignore restricted iframe history calls
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const preferencesRef = useRef(preferences);
  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  // Sync device/browser Back button safely inside the app while keeping current URL on reload
  useEffect(() => {
    saveRouteToSession(initialRoute);
    try {
      window.history.replaceState({ nichescopeEntry: initialRoute }, '', buildUrlForEntry(initialRoute));
    } catch {
      // Ignore
    }

    function handlePopState(event: PopStateEvent) {
      const stateEntry = (event.state as { nichescopeEntry?: NavEntry } | null)?.nichescopeEntry;
      if (!stateEntry) return;
      setView(stateEntry.view);
      saveRouteToSession(stateEntry);
      if (stateEntry.view === 'results' && stateEntry.query) {
        setSearchInput(stateEntry.query);
        setActiveQuery(stateEntry.query);
        const currentPrefs = preferencesRef.current;
        const key = `${stateEntry.query.toLowerCase()}::${currentPrefs.region}::${currentPrefs.detailLevel}::${currentPrefs.language}::${currentPrefs.futureHorizon}`;
        const cached = resultCacheRef.current.get(key);
        if (cached) {
          setResult(cached);
          setSearchError(null);
        }
      }
      setNavHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialRoute]);

  const executeSearch = useCallback(
    async (rawQuery: string, currentUser: User | null = user, forceRefresh = false) => {
      const cleaned = rawQuery.replace(/\s+/g, ' ').trim();
      if (cleaned.length < 2) return;

      const isReloadOfActiveQuery =
        forceRefresh && cleaned.toLowerCase() === activeQuery.toLowerCase();

      if (!currentUser && !isReloadOfActiveQuery && guestSearchCount >= MAX_GUEST_SEARCHES) {
        pendingSearchRef.current = cleaned;
        setSignInModal({ open: true, reason: 'limit' });
        return;
      }

      const clientKey = `${cleaned.toLowerCase()}::${preferences.region}::${preferences.detailLevel}::${preferences.language}::${preferences.futureHorizon}`;
      const localCached = forceRefresh ? null : resultCacheRef.current.get(clientKey) ?? null;

      setSearchInput(cleaned);
      setActiveQuery(cleaned);
      setActiveTab(preferences.defaultTab);
      navigateToView('results', cleaned, !forceRefresh);

      if (localCached) {
        setResult(localCached);
        setSearchError(null);
        setSearchLoading(false);
        return;
      }

      setSearchLoading(true);
      setSearchError(null);

      try {
        const langMeta = getLanguageOption(preferences.language, preferences.customLanguageName);
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: cleaned,
            region: preferences.region,
            detailLevel: preferences.detailLevel,
            language: preferences.language,
            languageName: langMeta.englishName,
            futureHorizon: preferences.futureHorizon,
            forceRefresh,
          }),
        });

        const payload = (await response.json()) as NicheSearchResult & { error?: string };

        if (!response.ok) {
          throw new Error(payload.error || 'We could not complete your search right now.');
        }

        resultCacheRef.current.set(clientKey, payload);
        persistSessionResultCache(resultCacheRef.current);
        setResult(payload);

        if (!currentUser && !isReloadOfActiveQuery) {
          setGuestSearchCount((prev) => {
            const next = prev + 1;
            writeGuestSearchCount(next);
            return next;
          });
        } else if (currentUser && !isReloadOfActiveQuery) {
          void addSearchHistoryToFirestore(currentUser.uid, payload).catch((err) => {
            console.error('Could not save history item:', err);
          });
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Something went wrong while searching. Please try again.';
        setSearchError(message);
        setResult(null);
      } finally {
        setSearchLoading(false);
      }
    },
    [user, activeQuery, guestSearchCount, preferences, navigateToView]
  );

  // If page reloaded directly on ?view=results&q=... without cached data, fetch it automatically on that same page
  useEffect(() => {
    if (!authReady || initialAutoFetchDoneRef.current) return;
    initialAutoFetchDoneRef.current = true;
    if (initialRoute.view === 'results' && initialRoute.query && !initialCachedResult) {
      void executeSearch(initialRoute.query, user, false);
    }
  }, [authReady, initialRoute, initialCachedResult, executeSearch, user]);

  const handleGoBack = useCallback(() => {
    if (navHistory.length <= 1) {
      const homeEntry: NavEntry = { view: 'home' };
      setView('home');
      saveRouteToSession(homeEntry);
      try {
        window.history.replaceState({ nichescopeEntry: homeEntry }, '', buildUrlForEntry(homeEntry));
      } catch {
        // Ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextStack = navHistory.slice(0, -1);
    const target = nextStack[nextStack.length - 1] ?? { view: 'home' as AppView };
    setNavHistory(nextStack);
    setView(target.view);
    saveRouteToSession(target);
    try {
      window.history.replaceState({ nichescopeEntry: target }, '', buildUrlForEntry(target));
    } catch {
      // Ignore
    }

    if (target.view === 'results' && target.query) {
      setSearchInput(target.query);
      setActiveQuery(target.query);
      const clientKey = `${target.query.toLowerCase()}::${preferences.region}::${preferences.detailLevel}::${preferences.language}::${preferences.futureHorizon}`;
      const cached = resultCacheRef.current.get(clientKey);
      if (cached) {
        setResult(cached);
        setSearchError(null);
      } else {
        void executeSearch(target.query, user, false);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navHistory, preferences, executeSearch, user]);

  const handleReload = useCallback(() => {
    if (view === 'results' && activeQuery) {
      void executeSearch(activeQuery, user, true);
      return;
    }
    const currentEntry: NavEntry = view === 'results' && activeQuery ? { view, query: activeQuery } : { view };
    saveRouteToSession(currentEntry);
    try {
      window.history.replaceState({ nichescopeEntry: currentEntry }, '', buildUrlForEntry(currentEntry));
    } catch {
      // Ignore
    }
    window.location.reload();
  }, [view, activeQuery, executeSearch, user]);

  const handleReset = useCallback(() => {
    const homeEntry: NavEntry = { view: 'home' };
    resultCacheRef.current.clear();
    try {
      localStorage.removeItem(PREFERENCES_STORAGE_KEY);
      localStorage.removeItem(THEME_STORAGE_KEY);
      sessionStorage.removeItem(ROUTE_SESSION_KEY);
      sessionStorage.removeItem(RESULT_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }

    const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    setDarkMode(systemDark);
    setPreferences(DEFAULT_PREFERENCES);
    setSearchInput('');
    setActiveQuery('');
    setResult(null);
    setSearchError(null);
    setSearchLoading(false);
    setAuthNotice(null);
    setActiveTab(DEFAULT_PREFERENCES.defaultTab);
    setSettingsOpen(false);
    setSignInModal({ open: false, reason: 'limit' });
    setNavHistory([homeEntry]);
    setView('home');

    const basePath = '/';
    try {
      window.history.replaceState({ nichescopeEntry: homeEntry }, '', basePath);
    } catch {
      // Ignore
    }
    window.location.replace(basePath);
  }, []);

  const handleToggleSaveIdea = useCallback(
    async (idea: ContentIdea) => {
      if (!result) return;
      if (!user) {
        pendingSaveRef.current = idea;
        setSignInModal({ open: true, reason: 'save' });
        return;
      }

      const safeId = makeSafeIdeaId(result.query, idea.title);
      setSavingIdeaId(safeId);
      try {
        if (savedIdeaIds.has(safeId)) {
          await removeSavedIdeaFromFirestore(user.uid, safeId);
        } else {
          await saveIdeaToFirestore(user.uid, result.query, idea);
        }
      } catch (err) {
        console.error('Save idea failed:', err);
        setAuthNotice('Unable to update saved ideas right now. Please try again.');
      } finally {
        setSavingIdeaId(null);
      }
    },
    [result, user, savedIdeaIds]
  );

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthNotice(null);
    try {
      const signedInUser = await signInWithGoogle();
      setSignInModal((prev) => ({ ...prev, open: false }));

      if (pendingSearchRef.current) {
        const pending = pendingSearchRef.current;
        pendingSearchRef.current = null;
        void executeSearch(pending, signedInUser);
      }
      if (pendingSaveRef.current && result) {
        const ideaToSave = pendingSaveRef.current;
        pendingSaveRef.current = null;
        void saveIdeaToFirestore(signedInUser.uid, result.query, ideaToSave);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Sign-in did not complete. Please allow the sign-in popup and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, [executeSearch, result]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setAuthNotice(null);
    } catch {
      setAuthNotice('Could not sign out right now.');
    }
  }, []);

  const handleConfirmDeleteData = useCallback(async () => {
    if (!user) return;
    setDeletingUserData(true);
    setAuthNotice(null);
    try {
      await deleteAllUserDataFromFirestore(user.uid);
      setSavedIdeas([]);
      setHistoryItems([]);
      resultCacheRef.current.clear();
      try {
        sessionStorage.removeItem(RESULT_SESSION_KEY);
      } catch {
        // Ignore
      }
      setDeleteDataModalOpen(false);
      setDataSuccessMessage('Your search history and saved ideas have been permanently deleted.');
    } catch {
      setDeleteDataModalOpen(false);
      setAuthNotice('Unable to delete your saved data right now. Please try again.');
    } finally {
      setDeletingUserData(false);
    }
  }, [user]);

  const handleTourSkip = useCallback(() => {
    writeTourSeen();
    setTourOpen(false);
  }, []);

  const handleTourNext = useCallback(() => {
    setTourStep((prev) => {
      if (prev >= 3) {
        writeTourSeen();
        setTourOpen(false);
        return 0;
      }
      return prev + 1;
    });
  }, []);

  const handleTourPrev = useCallback(() => {
    setTourStep((prev) => Math.max(0, prev - 1));
  }, []);

  const handleRestartTour = useCallback(() => {
    navigateToView('home');
    setTourStep(0);
    setTourOpen(true);
  }, [navigateToView]);

  const handleSelectLanguageWithTranslation = useCallback(
    async (code: LanguageCode, customName?: string) => {
      const builtIn = isBuiltInLanguage(code);
      setPreferences((prev) => ({
        ...prev,
        language: code,
        customLanguageName: builtIn ? undefined : customName || prev.customLanguageName,
      }));
      setMoreLanguagesOpen(false);

      if (builtIn) return;

      const resolved = getLanguageOption(code, customName);
      if (dynamicTranslations[code]) return;

      setTranslatingUi(true);
      try {
        const res = await fetch('/api/translate-ui', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguageName: resolved.englishName,
            strings: EN,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { translations?: Partial<TranslationStrings> };
          if (data.translations) {
            const nextStrings: TranslationStrings = { ...EN, ...data.translations };
            setDynamicTranslations((prev) => {
              const updated = { ...prev, [code]: nextStrings };
              writeDynamicTranslationsCache(updated);
              return updated;
            });
          }
        }
      } catch (err) {
        console.error('Dynamic UI translation failed:', err);
      } finally {
        setTranslatingUi(false);
      }
    },
    [dynamicTranslations]
  );

  const guestRemaining = Math.max(0, MAX_GUEST_SEARCHES - guestSearchCount);
  const t = useMemo(
    () => getTranslations(preferences.language, dynamicTranslations),
    [preferences.language, dynamicTranslations]
  );
  const langOption = useMemo(
    () => getLanguageOption(preferences.language, preferences.customLanguageName),
    [preferences.language, preferences.customLanguageName]
  );

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      <Header
        currentView={view}
        onNavigate={(nextView) => navigateToView(nextView)}
        user={user}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onRequestDeleteData={() => setDeleteDataModalOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        savedCount={savedIdeas.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        language={preferences.language}
        customLanguageName={preferences.customLanguageName}
        onChangeLanguage={(lang) => {
          void handleSelectLanguageWithTranslation(lang);
        }}
        onOpenMoreLanguages={() => setMoreLanguagesOpen(true)}
        t={t}
      />

      {translatingUi && (
        <div
          role="status"
          className="border-b border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-center text-xs text-blue-700 dark:text-blue-300"
        >
          Translating interface into {langOption.nativeName}...
        </div>
      )}

      {dataSuccessMessage && (
        <div
          role="status"
          className="border-b border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-center text-xs sm:text-sm text-emerald-800 dark:text-emerald-200"
        >
          <span>{dataSuccessMessage}</span>
          <button
            type="button"
            onClick={() => setDataSuccessMessage(null)}
            className="ml-3 font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {authNotice && (
        <div
          role="status"
          className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-800 dark:text-amber-200"
        >
          <span>{authNotice}</span>
          <button
            type="button"
            onClick={() => setAuthNotice(null)}
            className="ml-3 font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-5xl px-4 sm:px-6 pt-14 sm:pt-24 pb-20"
            >
              {/* Google-style Centered Search Hero */}
              <div className="text-center">
                <div className="flex justify-center">
                  <Logo size="lg" />
                </div>
                <h1 className="mt-6 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white text-balance max-w-2xl mx-auto">
                  {t.heroTitle}
                </h1>
                <p className="mt-3.5 text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                  {t.heroSubtitle}
                </p>

                <div className="mt-8">
                  <SearchBar
                    value={searchInput}
                    onChange={setSearchInput}
                    onSubmit={(q) => void executeSearch(q)}
                    recentQueries={recentQueries}
                    loading={searchLoading}
                    variant="hero"
                    placeholder={t.heroSearchPlaceholder}
                    searchLabel={t.searchButton}
                    searchingLabel={t.searchingButton}
                  />
                </div>

                {/* Quick example niches */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <span>{t.tryLabel}</span>
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => void executeSearch(topic)}
                      className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700 hover:decoration-blue-500 transition-colors cursor-pointer"
                    >
                      {topic}
                    </button>
                  ))}
                </div>

                {/* Active Search Preferences summary + Guest counter */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {langOption.nativeName} · {preferences.region} · {preferences.futureHorizon} · {preferences.detailLevel === 'deep' ? 'Deep Research' : 'Standard'} · {t.settings}
                    </span>
                  </button>

                  <span aria-hidden="true">·</span>

                  <button
                    type="button"
                    onClick={handleReload}
                    className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>{t.reloadLabel}</span>
                  </button>

                  {authReady && !user && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {guestRemaining > 0
                          ? `${guestRemaining} of ${MAX_GUEST_SEARCHES} free guest searches remaining`
                          : 'Free guest searches used — '}
                        {guestRemaining === 0 && (
                          <button
                            type="button"
                            onClick={handleSignIn}
                            className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {t.signInWithGoogle}
                          </button>
                        )}
                      </span>
                    </>
                  )}
                </div>

                {authReady && !user && guestRemaining === 0 && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    By signing in, you agree to our{' '}
                    <a
                      href="/privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToView('privacy');
                      }}
                      className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Privacy Policy
                    </a>
                    .
                  </p>
                )}
              </div>

              {/* Capability overview strip */}
              <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800 pt-10">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>{t.capEducationTitle}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t.capEducationDesc}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>{t.capIdeasTitle}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t.capIdeasDesc}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>{t.capFutureTitle}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t.capFutureDesc}
                  </p>
                </div>
              </div>

              <CommunityLinks t={t} />
            </motion.div>
          )}

          {view === 'results' && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    <span>{t.backLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReload}
                    disabled={searchLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${searchLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{t.reloadLabel}</span>
                  </button>
                </div>
              </div>

              <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <SearchBar
                  value={searchInput}
                  onChange={setSearchInput}
                  onSubmit={(q) => void executeSearch(q)}
                  recentQueries={recentQueries}
                  loading={searchLoading}
                  variant="compact"
                  placeholder={t.compactSearchPlaceholder}
                  searchLabel={t.searchButton}
                  searchingLabel={t.searchingButton}
                />

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {langOption.shortLabel} · {preferences.region} · {preferences.futureHorizon} · {preferences.detailLevel === 'deep' ? 'Deep' : 'Standard'}
                    </span>
                  </button>

                  {authReady && !user && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {guestRemaining} free {guestRemaining === 1 ? 'search' : 'searches'} left
                    </p>
                  )}
                </div>
              </div>

              <ResultsView
                query={activeQuery}
                result={result}
                loading={searchLoading}
                error={searchError}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onRetry={() => void executeSearch(activeQuery, user, true)}
                onSearchTopic={(topic) => void executeSearch(topic)}
                savedIdeaIds={savedIdeaIds}
                savingIdeaId={savingIdeaId}
                onToggleSaveIdea={(idea) => void handleToggleSaveIdea(idea)}
                onOpenHowToUse={() => navigateToView('how-to-use')}
                t={t}
                currentLanguage={preferences.language}
                customLanguageName={preferences.customLanguageName}
              />
            </motion.div>
          )}

          {view === 'saved' && (
            <motion.div
              key="saved"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10"
            >
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.backLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reloadLabel}</span>
                </button>
              </div>

              <SavedIdeasView
                user={user}
                authLoading={!authReady}
                ideas={savedIdeas}
                onRemoveIdea={(id) => {
                  if (user) void removeSavedIdeaFromFirestore(user.uid, id);
                }}
                onExploreNiche={(niche) => void executeSearch(niche)}
                onGoHome={() => navigateToView('home')}
                onSignIn={handleSignIn}
                onOpenPrivacy={() => navigateToView('privacy')}
                onOpenHowToUse={() => navigateToView('how-to-use')}
                t={t}
              />
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10"
            >
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.backLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reloadLabel}</span>
                </button>
              </div>

              <HistoryView
                user={user}
                authLoading={!authReady}
                items={historyItems}
                onDeleteItem={(id) => {
                  if (user) void deleteSearchHistoryFromFirestore(user.uid, id);
                }}
                onClearAll={() => {
                  if (user) {
                    void clearAllSearchHistoryFromFirestore(
                      user.uid,
                      historyItems.map((i) => i.id)
                    );
                  }
                }}
                onSelectQuery={(q) => void executeSearch(q)}
                onGoHome={() => navigateToView('home')}
                onSignIn={handleSignIn}
                onOpenPrivacy={() => navigateToView('privacy')}
                onOpenHowToUse={() => navigateToView('how-to-use')}
                t={t}
              />
            </motion.div>
          )}

          {view === 'privacy' && (
            <motion.div
              key="privacy"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10"
            >
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.backLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reloadLabel}</span>
                </button>
              </div>

              <PrivacyPolicyView />
            </motion.div>
          )}

          {view === 'how-to-use' && (
            <motion.div
              key="how-to-use"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10"
            >
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.backLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reloadLabel}</span>
                </button>
              </div>

              <HowToUseView
                onSearchTopic={(topic) => void executeSearch(topic)}
                onNavigate={(nextView) => navigateToView(nextView)}
                onRestartTour={handleRestartTour}
                user={user}
                onSignIn={handleSignIn}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-7">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            {COMMUNITY_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:border-blue-500 dark:hover:text-blue-400 transition-colors"
              >
                <span>
                  {item.category === 'channel' ? `${item.name} · ${item.platform}` : item.name}
                </span>
              </a>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>{t.footerTagline}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => navigateToView('home')}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                {t.navExplore}
              </button>
              <button
                type="button"
                onClick={() => navigateToView('saved')}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                {t.navSaved}
              </button>
              <button
                type="button"
                onClick={() => navigateToView('history')}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                {t.navHistory}
              </button>
              <a
                href="/how-to-use"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToView('how-to-use');
                }}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              >
                {t.navHowToUse}
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToView('privacy');
                }}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              >
                Privacy Policy
              </a>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                {t.settings}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{t.resetLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      <SignInPromptModal
        open={signInModal.open}
        reason={signInModal.reason}
        onClose={() => setSignInModal((prev) => ({ ...prev, open: false }))}
        onSignIn={handleSignIn}
        onOpenPrivacy={() => navigateToView('privacy')}
        signingIn={signingIn}
        signInLabel={t.signInWithGoogle}
      />

      <DeleteDataModal
        open={deleteDataModalOpen}
        deleting={deletingUserData}
        onClose={() => setDeleteDataModalOpen(false)}
        onConfirm={() => void handleConfirmDeleteData()}
      />

      <WelcomeTourModal
        open={tourOpen}
        step={tourStep}
        onNext={handleTourNext}
        onPrev={handleTourPrev}
        onSkip={handleTourSkip}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={setPreferences}
        onOpenMoreLanguages={() => setMoreLanguagesOpen(true)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onResetDefaults={handleReset}
        t={t}
      />

      <MoreLanguagesModal
        open={moreLanguagesOpen}
        onClose={() => setMoreLanguagesOpen(false)}
        currentLanguage={preferences.language}
        customLanguageName={preferences.customLanguageName}
        translating={translatingUi}
        onSelectLanguage={(code, name) => {
          void handleSelectLanguageWithTranslation(code, name);
        }}
      />
    </div>
  );
}
