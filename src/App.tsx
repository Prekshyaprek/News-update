import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BookOpen, Globe2, Home, ListOrdered, Newspaper, Search} from 'lucide-react';
import {AdminStudioView} from './components/AdminStudioView';
import {ArticleCard} from './components/ArticleCard';
import {ArticleReaderModal} from './components/ArticleReaderModal';
import {EditionMasthead, type BreakingWireItem} from './components/EditionMasthead';
import {FrontPageMagazine} from './components/FrontPageMagazine';
import {OfflineIndicator} from './components/OfflineIndicator';
import {StudyDeskView} from './components/StudyDeskView';
import {TopFifteenBriefing} from './components/TopFifteenBriefing';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  INTERNATIONAL_CATEGORIES,
  NEPAL_CATEGORIES,
  type DailyQuizQuestion,
  type NewsArticle,
  type NewsCategory,
  type RssFeedSource,
  type StudyNote,
  type SyncMeta,
} from './types/news';
import {
  deleteStudyNote,
  getSavedArticles,
  getStudyNotes,
  loadOfflineFeedSnapshot,
  saveOfflineFeedSnapshot,
  saveStudyNote,
  toggleSavedArticle,
} from './utils/offlineDb';

type ActiveTab = 'home' | 'top15' | 'nepal' | 'international' | 'study' | 'studio';

const DEFAULT_SYNC_META: SyncMeta = {
  lastSyncedAt: null,
  nextSyncAt: null,
  syncIntervalMinutes: 60,
  isSyncing: false,
  totalArticles: 0,
};

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [topFifteen, setTopFifteen] = useState<NewsArticle[]>([]);
  const [breakingItems, setBreakingItems] = useState<BreakingWireItem[]>([]);
  const [feeds, setFeeds] = useState<RssFeedSource[]>([]);
  const [syncMeta, setSyncMeta] = useState<SyncMeta>(DEFAULT_SYNC_META);
  const [quizQuestions, setQuizQuestions] = useState<DailyQuizQuestion[]>([]);

  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [savedArticles, setSavedArticles] = useState<NewsArticle[]>([]);
  const [studyNotes, setStudyNotes] = useState<StudyNote[]>([]);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [pullDistance, setPullDistance] = useState(0);

  const isSyncingRef = useRef(false);
  const lastLiveFetchAtRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const pullStartYRef = useRef<number | null>(null);
  const pullDistanceRef = useRef(0);

  const savedIds = useMemo(() => new Set(savedArticles.map((a) => a.id)), [savedArticles]);

  const loadLocalStudyData = useCallback(async () => {
    const [saved, notes] = await Promise.all([getSavedArticles(), getStudyNotes()]);
    setSavedArticles(saved);
    setStudyNotes(notes);
  }, []);

  const fetchEditionData = useCallback(
    async (opts?: {forceFresh?: boolean; background?: boolean}) => {
      const forceFresh = opts?.forceFresh !== false;
      const isBackground = Boolean(opts?.background);

      if (isBackground) {
        isSyncingRef.current = true;
        setIsSyncing(true);
      }

      lastLiveFetchAtRef.current = Date.now();

      try {
        const newsUrl = forceFresh ? '/api/news?fresh=1' : '/api/news';
        const [newsRes, quizRes] = await Promise.all([
          fetch(newsUrl, {cache: 'no-store'}),
          fetch('/api/quiz', {cache: 'no-store'}),
        ]);

        if (!newsRes.ok) throw new Error('Network error');
        const data = await newsRes.json();

        const nextArticles: NewsArticle[] = Array.isArray(data.articles) ? data.articles : [];
        const nextTopFifteen: NewsArticle[] = Array.isArray(data.topFifteen) ? data.topFifteen : [];
        const nextBreaking: BreakingWireItem[] = Array.isArray(data.breaking) ? data.breaking : [];
        const nextFeeds: RssFeedSource[] = Array.isArray(data.feeds) ? data.feeds : [];
        const nextMeta: SyncMeta = data.syncMeta || DEFAULT_SYNC_META;

        setArticles(nextArticles);
        setTopFifteen(nextTopFifteen);
        setBreakingItems(nextBreaking);
        setFeeds(nextFeeds);
        setSyncMeta(nextMeta);
        setFetchError(
          nextArticles.length === 0
            ? 'No headlines were returned from the feed server yet. Tap Refresh to fetch now.'
            : null,
        );
        await saveOfflineFeedSnapshot(nextArticles, nextMeta);

        if (quizRes.ok) {
          const quizData = await quizRes.json();
          if (Array.isArray(quizData.questions)) {
            setQuizQuestions(quizData.questions);
          }
        }
      } catch {
        const snapshot = await loadOfflineFeedSnapshot();
        if (snapshot.articles.length > 0) {
          setArticles(snapshot.articles);
          setTopFifteen(
            snapshot.articles
              .filter((a) => a.isTopFifteen)
              .sort((a, b) => (a.topFifteenRank ?? 99) - (b.topFifteenRank ?? 99))
              .slice(0, 15),
          );
          setBreakingItems(
            snapshot.articles.slice(0, 10).map((a) => ({
              id: a.id,
              title: a.title,
              section: a.section,
              sourceName: a.sourceName,
            })),
          );
          if (snapshot.syncMeta) setSyncMeta(snapshot.syncMeta);
          setFetchError(null);
        } else {
          setFetchError(
            'Unable to reach the live news feed service right now. Check your connection and tap Retry Sync.',
          );
        }
      } finally {
        setLoading(false);
        if (isBackground) {
          isSyncingRef.current = false;
          setIsSyncing(false);
        }
      }
    },
    [],
  );

  const handleSyncNow = useCallback(async () => {
    if (!navigator.onLine || isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);
    setFetchError(null);
    lastLiveFetchAtRef.current = Date.now();
    try {
      const res = await fetch('/api/sync', {method: 'POST', cache: 'no-store'});
      if (!res.ok) {
        throw new Error('Sync failed');
      }
      await fetchEditionData({forceFresh: false});
    } catch {
      setFetchError('Live feed sync could not complete. Please tap Retry Sync.');
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [fetchEditionData]);

  useEffect(() => {
    let cancelled = false;
    loadLocalStudyData();

    loadOfflineFeedSnapshot().then((snapshot) => {
      if (cancelled || snapshot.articles.length === 0) return;
      setArticles((prev) => (prev.length === 0 ? snapshot.articles : prev));
      setTopFifteen((prev) =>
        prev.length === 0
          ? snapshot.articles
              .filter((a) => a.isTopFifteen)
              .sort((a, b) => (a.topFifteenRank ?? 99) - (b.topFifteenRank ?? 99))
              .slice(0, 15)
          : prev,
      );
      setBreakingItems((prev) =>
        prev.length === 0
          ? snapshot.articles.slice(0, 10).map((a) => ({
              id: a.id,
              title: a.title,
              section: a.section,
              sourceName: a.sourceName,
            }))
          : prev,
      );
      if (snapshot.syncMeta) setSyncMeta(snapshot.syncMeta);
      setLoading(false);
    });

    fetchEditionData({forceFresh: true, background: true});

    const poll = setInterval(() => {
      if (navigator.onLine && !isSyncingRef.current) {
        fetchEditionData({forceFresh: true, background: true});
      }
    }, 2 * 60 * 1000);

    const handleVisibility = () => {
      if (
        !document.hidden &&
        navigator.onLine &&
        !isSyncingRef.current &&
        Date.now() - lastLiveFetchAtRef.current >= 15_000
      ) {
        fetchEditionData({forceFresh: true, background: true});
      }
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      const scrollingDown = currentY > lastScrollYRef.current + 12;
      lastScrollYRef.current = currentY;
      const nearBottom =
        window.innerHeight + currentY >= document.documentElement.scrollHeight - 480;

      if (
        ((scrollingDown && currentY > 360) || nearBottom) &&
        navigator.onLine &&
        !isSyncingRef.current &&
        Date.now() - lastLiveFetchAtRef.current >= 15_000
      ) {
        fetchEditionData({forceFresh: true, background: true});
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY <= 0 && e.touches.length === 1) {
        pullStartYRef.current = e.touches[0].clientY;
      } else {
        pullStartYRef.current = null;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (pullStartYRef.current === null || window.scrollY > 0) return;
      const delta = e.touches[0].clientY - pullStartYRef.current;
      if (delta > 12) {
        const clamped = Math.min(84, delta * 0.6);
        pullDistanceRef.current = clamped;
        setPullDistance(clamped);
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const handleTouchEnd = () => {
      if (pullDistanceRef.current >= 56 && navigator.onLine && !isSyncingRef.current) {
        handleSyncNow();
      }
      pullStartYRef.current = null;
      pullDistanceRef.current = 0;
      setPullDistance(0);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('scroll', handleScroll, {passive: true});
    window.addEventListener('touchstart', handleTouchStart, {passive: true});
    window.addEventListener('touchmove', handleTouchMove, {passive: true});
    window.addEventListener('touchend', handleTouchEnd, {passive: true});

    return () => {
      cancelled = true;
      clearInterval(poll);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [fetchEditionData, handleSyncNow, loadLocalStudyData]);

  useEffect(() => {
    if (!loading && articles.length === 0 && isOnline && !isSyncingRef.current) {
      const timer = setTimeout(() => {
        fetchEditionData({forceFresh: true});
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [loading, articles.length, isOnline, fetchEditionData]);

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('hd_theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  const handleToggleSave = async (article: NewsArticle) => {
    await toggleSavedArticle(article);
    await loadLocalStudyData();
  };

  const handleSaveNote = async (article: NewsArticle, noteText: string) => {
    const existing = studyNotes.find((n) => n.articleId === article.id);
    const now = new Date().toISOString();
    await saveStudyNote({
      id: existing?.id || `note-${article.id}`,
      articleId: article.id,
      articleTitle: article.title,
      section: article.section,
      category: article.category,
      note: noteText,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    if (!savedIds.has(article.id)) {
      await toggleSavedArticle(article);
    }
    await loadLocalStudyData();
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteStudyNote(noteId);
    await loadLocalStudyData();
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedCategory('all');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleOpenArticle = useCallback((article: NewsArticle) => {
    const incremented = {...article, viewCount: (article.viewCount ?? 0) + 1};
    setActiveArticle(incremented);
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? {...a, viewCount: (a.viewCount ?? 0) + 1} : a)),
    );
    if (navigator.onLine) {
      fetch(`/api/articles/${encodeURIComponent(article.id)}/view`, {method: 'POST'})
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.topFifteen)) {
            setTopFifteen(data.topFifteen);
          }
        })
        .catch(() => {
          // ignore view tracking failures offline
        });
    }
  }, []);

  const handleSelectBreaking = (articleId: string) => {
    const found = articles.find((a) => a.id === articleId);
    if (found) handleOpenArticle(found);
  };

  const searchedArticles = useMemo(() => {
    if (!searchQuery.trim()) return articles;
    const q = searchQuery.trim().toLowerCase();
    return articles.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        (art.titleNe && art.titleNe.toLowerCase().includes(q)) ||
        art.summary.toLowerCase().includes(q) ||
        art.sourceName.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q),
    );
  }, [articles, searchQuery]);

  const nepalAllArticles = useMemo(() => {
    const nowMs = Date.now();
    return searchedArticles
      .filter((a) => a.section === 'nepal')
      .sort((a, b) => {
        const ageHrsA = Math.max(0, (nowMs - new Date(a.publishedAt).getTime()) / 3_600_000);
        const ageHrsB = Math.max(0, (nowMs - new Date(b.publishedAt).getTime()) / 3_600_000);
        const scoreA = (a.judicialScore ?? (a.isManual ? 150 : 0)) + Math.max(0, 48 - ageHrsA);
        const scoreB = (b.judicialScore ?? (b.isManual ? 150 : 0)) + Math.max(0, 48 - ageHrsB);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
  }, [searchedArticles]);
  const intlAllArticles = useMemo(
    () => searchedArticles.filter((a) => a.section === 'international'),
    [searchedArticles],
  );

  const sectionFilteredArticles = useMemo(() => {
    const base = activeTab === 'nepal' ? nepalAllArticles : intlAllArticles;
    if (selectedCategory === 'all') return base;
    return base.filter((a) => a.category === selectedCategory);
  }, [activeTab, nepalAllArticles, intlAllArticles, selectedCategory]);

  const activeCategoryChoices: Array<NewsCategory | 'all'> =
    activeTab === 'nepal'
      ? ['all', ...NEPAL_CATEGORIES]
      : activeTab === 'international'
        ? ['all', ...INTERNATIONAL_CATEGORIES]
        : ['all'];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F4] text-[#18181B] dark:bg-[#121110] dark:text-[#F4F1EA] pb-20 md:pb-8">
      {pullDistance > 16 && (
        <div
          className="text-center text-xs font-semibold text-[#C8102E] dark:text-[#F87171] bg-[#FFF8F8] dark:bg-[#221515] border-b border-[#F3DCDC] dark:border-[#3A2323] transition-all"
          style={{paddingTop: `${Math.round(pullDistance * 0.25)}px`, paddingBottom: '8px'}}
        >
          {pullDistance >= 56 ? 'Release to refresh live news' : 'Pull down to refresh live news'}
        </div>
      )}
      {/* 3-Zone Top Navigation Bar */}
      <header className="border-b border-[#E5E3DD] dark:border-[#2A2825] bg-[#FFFFFF] dark:bg-[#171614]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark with Newspaper Logo */}
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="inline-flex items-center gap-2.5 font-editorial text-lg sm:text-xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F1EA] whitespace-nowrap shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <img
              src="/icon.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-md shrink-0"
            />
            <span>Hourly News Updater</span>
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-[13.5px] font-medium"
          >
            {(
              [
                ['home', 'Front Page'],
                ['top15', 'Top 15 of the Hour'],
                ['nepal', 'Nepal Desk'],
                ['international', 'International'],
                ['study', 'Study Desk'],
              ] as const
            ).map(([tabKey, label]) => {
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => handleSelectTab(tabKey)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'border-[#C8102E] dark:border-[#F87171] text-[#18181B] dark:text-[#F4F1EA] font-bold'
                      : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTab('studio')}
              className={`px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-opacity whitespace-nowrap shrink-0 ${
                activeTab === 'studio'
                  ? 'bg-[#991B1B] text-white'
                  : 'bg-[#1C1917] dark:bg-[#F4F1EA] text-[#FAF9F6] dark:text-[#121110] hover:opacity-90'
              }`}
            >
              Studio
            </button>
          </div>
        </div>
      </header>

      {/* Dual-Date Edition Bar & Breaking Wire Ticker */}
      <EditionMasthead
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        syncMeta={syncMeta}
        isSyncing={isSyncing}
        onSyncNow={handleSyncNow}
        savedCount={savedArticles.length}
        onOpenStudyDesk={() => handleSelectTab('study')}
        breakingItems={breakingItems}
        onSelectBreaking={handleSelectBreaking}
      />

      {/* Main Content Container with Crisp Editorial Margins */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-10">
        {activeTab === 'top15' ? (
          <TopFifteenBriefing
            topFifteen={topFifteen}
            loading={loading}
            isSyncing={isSyncing}
            onRetrySync={handleSyncNow}
            savedIds={savedIds}
            onOpenArticle={handleOpenArticle}
            onToggleSave={handleToggleSave}
            onStartQuiz={() => handleSelectTab('study')}
          />
        ) : activeTab === 'study' ? (
          <StudyDeskView
            savedArticles={savedArticles}
            studyNotes={studyNotes}
            quizQuestions={quizQuestions}
            onOpenArticle={handleOpenArticle}
            onRemoveSaved={handleToggleSave}
            onDeleteNote={handleDeleteNote}
          />
        ) : activeTab === 'studio' ? (
          <AdminStudioView
            authToken={authToken}
            onSetAuthToken={setAuthToken}
            articles={articles}
            feeds={feeds}
            isSyncing={isSyncing}
            onSyncNow={handleSyncNow}
            onRefreshData={fetchEditionData}
          />
        ) : activeTab === 'home' ? (
          <>
            {/* Clean Front Page Header & Quick Search */}
            <div className="pt-7 pb-1 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider font-bold text-[#52525B] dark:text-[#A1A1AA]">
                  National Desk &amp; International Desk
                </p>
                <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F1EA]">
                  Today&apos;s Front Page
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search नेपाली or English..."
                    aria-label="Search news headlines"
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-md border border-[#E4E4E7] dark:border-[#302D29] bg-[#FFFFFF] dark:bg-[#191715] text-xs text-[#18181B] dark:text-[#F4F1EA] placeholder:text-[#71717A] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectTab('top15')}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md border border-[#E4E4E7] dark:border-[#302D29] bg-[#FFFFFF] dark:bg-[#191715] hover:border-[#C8102E] transition-colors whitespace-nowrap shrink-0"
                >
                  Top 15 of the Hour
                </button>
              </div>
            </div>

            {fetchError && articles.length === 0 && !loading && (
              <div className="mt-6 rounded-xl border border-[#F3DCDC] dark:border-[#392222] bg-[#FFF8F8] dark:bg-[#1B1313] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#C8102E] dark:text-[#FCA5A5] font-medium">
                  {fetchError}
                </p>
                <button
                  type="button"
                  onClick={handleSyncNow}
                  disabled={isSyncing}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isSyncing ? 'Syncing Feeds...' : 'Retry Sync'}
                </button>
              </div>
            )}

            {loading ? (
              <div className="py-16 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
                समाचार लोड हुँदैछ... Loading today&apos;s news...
              </div>
            ) : (
              <FrontPageMagazine
                nepalArticles={nepalAllArticles}
                intlArticles={intlAllArticles}
                loading={loading}
                isSyncing={isSyncing}
                onRetrySync={handleSyncNow}
                savedIds={savedIds}
                onOpenArticle={handleOpenArticle}
                onToggleSave={handleToggleSave}
                onNavigateSection={(sec) => handleSelectTab(sec)}
              />
            )}
          </>
        ) : (
          /* Dedicated Full Desk View (National Desk or International Desk) */
          <section
            aria-label={activeTab === 'nepal' ? 'National Desk' : 'International Desk'}
            className="py-7 sm:py-9"
          >
            <div
              className={`rounded-xl border border-[#E7E5E4] dark:border-[#2E2A26] border-t-[3px] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden ${
                activeTab === 'nepal'
                  ? 'border-t-[#C8102E] dark:border-t-[#EF4444]'
                  : 'border-t-[#1D4ED8] dark:border-t-[#60A5FA]'
              }`}
            >
              <div
                className={`px-6 sm:px-8 py-5 border-b flex flex-col lg:flex-row lg:items-end justify-between gap-4 ${
                  activeTab === 'nepal'
                    ? 'bg-[#FFF8F8] dark:bg-[#221515] border-[#F3DCDC] dark:border-[#3A2323]'
                    : 'bg-[#F6F9FF] dark:bg-[#141B26] border-[#DCE6F5] dark:border-[#243242]'
                }`}
              >
                <div>
                  <p
                    className={`text-xs uppercase tracking-wider font-bold ${
                      activeTab === 'nepal'
                        ? 'text-[#C8102E] dark:text-[#F87171]'
                        : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    }`}
                  >
                    {activeTab === 'nepal'
                      ? 'National Desk · न्यायपालिका, संवैधानिक कानुन, कार्यपालिका, व्यवस्थापिका र राजनीति'
                      : 'International Desk · Geopolitics, International Law, Courts & World Power'}
                  </p>
                  <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-bold text-[#18181B] dark:text-[#F4F1EA]">
                    {activeTab === 'nepal' ? 'नेपाल समाचार (National Desk)' : 'International Desk'}
                  </h1>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search
                    className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === 'nepal' ? 'समाचार खोज्नुहोस्...' : 'Search global headlines...'
                    }
                    aria-label="Search section headlines"
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#191715] text-xs text-[#1C1917] dark:text-[#F4F1EA] placeholder:text-[#78716C] focus:outline-none focus:border-[#2C4A6E]"
                  />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                {/* Desk Category Filter Controls */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {activeCategoryChoices.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? activeTab === 'nepal'
                              ? 'bg-[#C8102E] text-white border-transparent'
                              : 'bg-[#1D4ED8] text-white border-transparent'
                            : 'bg-[#FAFAFA] dark:bg-[#1F1D1A] text-[#3F3F46] dark:text-[#D4D4D8] border-[#E4E4E7] dark:border-[#2E2A26] hover:border-current'
                        }`}
                      >
                        {cat === 'all' ? 'All Desks' : cat}
                      </button>
                    );
                  })}
                </div>

                {loading || isSyncing ? (
                  <div className="my-8 p-8 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
                    {activeTab === 'nepal' ? 'नेपाली समाचार लोड हुँदैछ...' : 'Loading global dispatches...'}
                  </div>
                ) : sectionFilteredArticles.length === 0 ? (
                  <div className="my-8 p-8 rounded-xl border border-dashed border-[#D4D4D8] dark:border-[#3A3530] text-center space-y-3">
                    <p className="font-editorial text-lg font-semibold">
                      {articles.length === 0 ? 'No stories synced yet' : 'No matching stories in this desk'}
                    </p>
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      {articles.length === 0
                        ? 'Tap Sync Live Feeds to pull the latest headlines.'
                        : 'Select All Desks or clear the search query to browse every story.'}
                    </p>
                    {articles.length === 0 && (
                      <button
                        type="button"
                        onClick={handleSyncNow}
                        className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:opacity-90"
                      >
                        Sync Live Feeds
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-x-10">
                    {sectionFilteredArticles.map((art) => (
                      <ArticleCard
                        key={art.id}
                        article={art}
                        isSaved={savedIds.has(art.id)}
                        onOpen={handleOpenArticle}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E3DD] dark:border-[#2A2825] bg-[#FFFFFF] dark:bg-[#171614] py-6 px-4 sm:px-8 lg:px-10 text-xs text-[#52525B] dark:text-[#A1A1AA]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 font-editorial font-semibold text-sm text-[#18181B] dark:text-[#F4F1EA]">
            <img src="/icon.svg" alt="" width={20} height={20} className="w-5 h-5 rounded shrink-0" />
            <span>Hourly News Updater</span>
          </p>
          <p>National Desk &amp; International Desk</p>
        </div>
      </footer>

      {/* Mobile Bottom Thumb-Zone Tab Bar (md:hidden) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-15 bg-[#FFFFFF]/95 dark:bg-[#171614]/95 backdrop-blur-md border-t border-[#E5E3DD] dark:border-[#2A2825] grid grid-cols-5 items-center"
      >
        {(
          [
            ['home', 'Home', Home],
            ['top15', 'Top 15', ListOrdered],
            ['nepal', 'नेपाल', Newspaper],
            ['international', 'World', Globe2],
            ['study', 'Study', BookOpen],
          ] as const
        ).map(([tabKey, label, Icon]) => {
          const active = activeTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => handleSelectTab(tabKey)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#C8102E] dark:text-[#F87171] font-semibold'
                  : 'text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Slide-Over Distraction-Free Reader Pane */}
      <ArticleReaderModal
        article={activeArticle}
        isSaved={activeArticle ? savedIds.has(activeArticle.id) : false}
        existingNote={
          activeArticle ? studyNotes.find((n) => n.articleId === activeArticle.id) : undefined
        }
        onClose={() => setActiveArticle(null)}
        onToggleSave={handleToggleSave}
        onSaveNote={handleSaveNote}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
