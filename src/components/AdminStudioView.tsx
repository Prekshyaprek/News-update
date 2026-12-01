import {useEffect, useState} from 'react';
import {Edit3, Lock, Plus, RefreshCw, Rss, Trash2} from 'lucide-react';
import {
  INTERNATIONAL_CATEGORIES,
  NEPAL_CATEGORIES,
  type AuthStatus,
  type NewsArticle,
  type NewsCategory,
  type NewsSection,
  type RssFeedSource,
} from '../types/news';

interface AdminStudioViewProps {
  authToken: string | null;
  onSetAuthToken: (token: string | null) => void;
  articles: NewsArticle[];
  feeds: RssFeedSource[];
  isSyncing: boolean;
  onSyncNow: () => Promise<void>;
  onRefreshData: () => Promise<void>;
}

export function AdminStudioView({
  authToken,
  onSetAuthToken,
  articles,
  feeds,
  isSyncing,
  onSyncNow,
  onRefreshData,
}: AdminStudioViewProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Article Composer State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [section, setSection] = useState<NewsSection>('nepal');
  const [category, setCategory] = useState<NewsCategory>('Law & Gazette');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [legalReference, setLegalReference] = useState('');
  const [academicTakeaway, setAcademicTakeaway] = useState('');
  const [isTopFifteen, setIsTopFifteen] = useState(true);
  const [isBreaking, setIsBreaking] = useState(false);
  const [publishMessage, setPublishMessage] = useState('');
  const [publishError, setPublishError] = useState('');

  // Feed Form State
  const [feedName, setFeedName] = useState('');
  const [feedUrl, setFeedUrl] = useState('');
  const [feedSection, setFeedSection] = useState<NewsSection>('nepal');
  const [feedCategory, setFeedCategory] = useState<NewsCategory>('Politics');
  const [feedLanguage, setFeedLanguage] = useState<'en' | 'ne'>('en');
  const [feedError, setFeedError] = useState('');

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: AuthStatus) => setAuthStatus(data))
      .catch(() => setAuthStatus({configured: false, envManaged: false}));
  }, []);

  const handleSectionChange = (nextSection: NewsSection) => {
    setSection(nextSection);
    setCategory(nextSection === 'nepal' ? NEPAL_CATEGORIES[0] : INTERNATIONAL_CATEGORIES[0]);
  };

  const handleFeedSectionChange = (nextSection: NewsSection) => {
    setFeedSection(nextSection);
    setFeedCategory(nextSection === 'nepal' ? NEPAL_CATEGORIES[0] : INTERNATIONAL_CATEGORIES[0]);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authStatus?.configured ? '/api/auth/login' : '/api/auth/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        onSetAuthToken(data.token);
        setPasscode('');
        setAuthStatus((prev) => (prev ? {...prev, configured: true} : {configured: true, envManaged: false}));
      }
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setTitleNe('');
    setSummary('');
    setBody('');
    setLegalReference('');
    setAcademicTakeaway('');
    setIsTopFifteen(true);
    setIsBreaking(false);
  };

  const handleEditArticle = (art: NewsArticle) => {
    setEditingId(art.id);
    setTitle(art.title);
    setTitleNe(art.titleNe || '');
    setSection(art.section);
    setCategory(art.category);
    setSummary(art.summary);
    setBody(art.body);
    setLegalReference(art.legalReference || '');
    setAcademicTakeaway(art.academicTakeaway || '');
    setIsTopFifteen(art.isTopFifteen);
    setIsBreaking(art.isBreaking);
    setPublishMessage('');
    setPublishError('');
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setPublishError('');
    setPublishMessage('');

    const payload = {
      title,
      titleNe: titleNe || undefined,
      section,
      category,
      summary,
      body,
      legalReference: legalReference || undefined,
      academicTakeaway: academicTakeaway || undefined,
      isTopFifteen,
      isBreaking,
    };

    const url = editingId ? `/api/articles/${editingId}` : '/api/articles';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) onSetAuthToken(null);
      setPublishError(data.error || 'Failed to publish article.');
      return;
    }

    setPublishMessage(editingId ? 'Article updated.' : 'Article published to edition.');
    resetComposer();
    await onRefreshData();
  };

  const handleDeleteArticle = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/articles/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${authToken}`},
    });
    if (res.status === 401) {
      onSetAuthToken(null);
      return;
    }
    if (res.ok) {
      await onRefreshData();
    }
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setFeedError('');
    const res = await fetch('/api/feeds', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: feedName,
        url: feedUrl,
        section: feedSection,
        defaultCategory: feedCategory,
        language: feedLanguage,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) onSetAuthToken(null);
      setFeedError(data.error || 'Could not add feed.');
      return;
    }
    setFeedName('');
    setFeedUrl('');
    await onRefreshData();
  };

  const handleToggleFeed = async (feed: RssFeedSource) => {
    if (!authToken) return;
    const res = await fetch(`/api/feeds/${feed.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({enabled: !feed.enabled}),
    });
    if (res.ok) await onRefreshData();
  };

  const handleDeleteFeed = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/feeds/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${authToken}`},
    });
    if (res.ok) await onRefreshData();
  };

  if (!authToken) {
    const needsSetup = authStatus && !authStatus.configured;
    return (
      <div className="py-12 max-w-md mx-auto">
        <div className="p-6 sm:p-8 rounded-xl border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715]">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Publishing Studio Access
          </div>
          <h1 className="mt-2 font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
            {needsSetup ? 'Claim Your Studio Passcode' : 'Sign In to Publishing Studio'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            {needsSetup
              ? 'Create a personal passcode (6+ characters) to publish original articles, edit daily Top 10 summaries, and manage RSS sources.'
              : 'Enter your personal passcode to write articles, manage Top 10 pins, or configure hourly RSS feeds.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="studio-passcode"
                className="block text-xs font-medium text-[#44403C] dark:text-[#D6D3D1]"
              >
                {needsSetup ? 'New Studio Passcode' : 'Studio Passcode'}
              </label>
              <input
                id="studio-passcode"
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter at least 6 characters"
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3.5 text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#991B1B] dark:text-[#F87171]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[44px] rounded-md bg-[#1C1917] dark:bg-[#F4F1EA] text-[#FBF9F5] dark:text-[#121110] text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {authLoading
                ? 'Verifying...'
                : needsSetup
                  ? 'Save Passcode & Enter Studio'
                  : 'Unlock Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const manualArticles = articles.filter((a) => a.isManual);
  const categoryOptions = section === 'nepal' ? NEPAL_CATEGORIES : INTERNATIONAL_CATEGORIES;
  const feedCategoryOptions =
    feedSection === 'nepal' ? NEPAL_CATEGORIES : INTERNATIONAL_CATEGORIES;

  return (
    <div className="py-8 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E3DDD3] dark:border-[#2E2A26]">
        <div>
          <p className="text-xs uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
            Editorial CMS &amp; Aggregator Controls
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
            Publishing Studio
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onSetAuthToken(null)}
          className="px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] hover:border-[#991B1B] transition-colors self-start sm:self-auto"
        >
          Lock Studio
        </button>
      </div>

      {/* Write / Edit Article Form + Published List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
              {editingId ? 'Edit Published Dispatch' : 'Publish Article or Daily Summary'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetComposer}
                className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] underline"
              >
                New Draft
              </button>
            )}
          </div>

          <form
            onSubmit={handlePublishSubmit}
            className="space-y-4 p-5 sm:p-6 rounded-xl border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715]"
          >
            <div>
              <label htmlFor="pub-title" className="block text-xs font-semibold mb-1">
                Headline (English or नेपाली देवनागरी)
              </label>
              <input
                id="pub-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Nepal Gazette Publishes Amendment on Digital Evidence / नेपाल राजपत्रमा नयाँ सूचना"
                className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3.5 text-sm focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label htmlFor="pub-title-ne" className="block text-xs font-semibold mb-1">
                Optional Devanagari Subtitle (नेपाली शीर्षक)
              </label>
              <input
                id="pub-title-ne"
                type="text"
                value={titleNe}
                onChange={(e) => setTitleNe(e.target.value)}
                placeholder="वैकल्पिक नेपाली उपशीर्षक..."
                className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3.5 text-sm focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pub-section" className="block text-xs font-semibold mb-1">
                  Main Section
                </label>
                <select
                  id="pub-section"
                  value={section}
                  onChange={(e) => handleSectionChange(e.target.value as NewsSection)}
                  className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-sm focus:outline-none focus:border-[#1E3A8A]"
                >
                  <option value="nepal">Nepal News</option>
                  <option value="international">International News</option>
                </select>
              </div>

              <div>
                <label htmlFor="pub-category" className="block text-xs font-semibold mb-1">
                  Desk / Category
                </label>
                <select
                  id="pub-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-sm focus:outline-none focus:border-[#1E3A8A]"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pub-summary" className="block text-xs font-semibold mb-1">
                2-Sentence Summary Deck
              </label>
              <textarea
                id="pub-summary"
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Concise summary for Today's Top 10 and card preview..."
                className="w-full rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] p-3 text-sm focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label htmlFor="pub-body" className="block text-xs font-semibold mb-1">
                Full Dispatch / Daily Analysis Body
              </label>
              <textarea
                id="pub-body"
                rows={6}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write full paragraphs in English or नेपाली..."
                className="w-full rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] p-3 text-sm leading-relaxed focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pub-legal-ref" className="block text-xs font-semibold mb-1">
                  Gazette / Legal Reference (Optional)
                </label>
                <input
                  id="pub-legal-ref"
                  type="text"
                  value={legalReference}
                  onChange={(e) => setLegalReference(e.target.value)}
                  placeholder="e.g., Nepal Gazette Vol. 76 / ICJ Art. 36"
                  className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-sm focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label htmlFor="pub-takeaway" className="block text-xs font-semibold mb-1">
                  Academic Takeaway (Optional)
                </label>
                <input
                  id="pub-takeaway"
                  type="text"
                  value={academicTakeaway}
                  onChange={(e) => setAcademicTakeaway(e.target.value)}
                  placeholder="Key constitutional or policy point..."
                  className="w-full min-h-[44px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-sm focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTopFifteen}
                  onChange={(e) => setIsTopFifteen(e.target.checked)}
                  className="w-4 h-4 accent-[#1E3A8A]"
                />
                Pin to Today&apos;s Top 15
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBreaking}
                  onChange={(e) => setIsBreaking(e.target.checked)}
                  className="w-4 h-4 accent-[#991B1B]"
                />
                Show on Breaking Wire
              </label>
            </div>

            {publishError && <p className="text-xs font-medium text-[#991B1B]">{publishError}</p>}
            {publishMessage && (
              <p className="text-xs font-medium text-[#14532D] dark:text-[#4ADE80]">{publishMessage}</p>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-md bg-[#1C1917] dark:bg-[#F4F1EA] text-[#FBF9F5] dark:text-[#121110] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              {editingId ? 'Save Changes' : 'Publish to Edition'}
            </button>
          </form>
        </section>

        {/* Manual Published Articles */}
        <section className="lg:col-span-5">
          <h2 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA] mb-4">
            Your Published Articles ({manualArticles.length})
          </h2>

          {manualArticles.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-[#D6CEBE] dark:border-[#3A3530] text-sm text-[#57534E] dark:text-[#A8A29E]">
              Articles and daily study summaries you write here appear immediately at the top of your newspaper.
            </div>
          ) : (
            <div className="divide-y divide-[#E3DDD3] dark:divide-[#2E2A26] rounded-xl border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715] px-4">
              {manualArticles.map((art) => (
                <div key={art.id} className="py-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                      {art.section === 'nepal' ? 'Nepal' : 'International'} · {art.category}
                      {art.isTopFifteen ? ' · Top 15' : ''}
                    </p>
                    <p className="mt-1 font-editorial text-base font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                      {art.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditArticle(art)}
                      aria-label={`Edit ${art.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded text-[#57534E] hover:text-[#1E3A8A]"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(art.id)}
                      aria-label={`Delete ${art.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded text-[#57534E] hover:text-[#991B1B]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* RSS Feed Manager */}
      <section className="pt-8 border-t border-[#E3DDD3] dark:border-[#2E2A26]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
              Hourly RSS Feed Aggregator ({feeds.length} Sources)
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
              Automatically refreshes every 60 minutes on the backend. Add any public Nepali or International RSS/Atom feed below.
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncNow}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md bg-[#1E3A8A] dark:bg-[#2563EB] text-white hover:opacity-90 disabled:opacity-60 transition-opacity self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing Feeds...' : 'Sync All Feeds Now'}
          </button>
        </div>

        {/* Add RSS Source Form */}
        <form
          onSubmit={handleAddFeed}
          className="mb-6 p-4 sm:p-5 rounded-xl border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-1">
            <label htmlFor="feed-name" className="block text-xs font-semibold mb-1">
              Source Name
            </label>
            <input
              id="feed-name"
              type="text"
              required
              value={feedName}
              onChange={(e) => setFeedName(e.target.value)}
              placeholder="e.g., Gorkhapatra"
              className="w-full min-h-[40px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="feed-url" className="block text-xs font-semibold mb-1">
              RSS / Atom Feed URL
            </label>
            <input
              id="feed-url"
              type="url"
              required
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              placeholder="https://example.com/feed"
              className="w-full min-h-[40px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-3 text-xs"
            />
          </div>

          <div>
            <label htmlFor="feed-section" className="block text-xs font-semibold mb-1">
              Section
            </label>
            <select
              id="feed-section"
              value={feedSection}
              onChange={(e) => handleFeedSectionChange(e.target.value as NewsSection)}
              className="w-full min-h-[40px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-2.5 text-xs"
            >
              <option value="nepal">Nepal News</option>
              <option value="international">International</option>
            </select>
          </div>

          <div>
            <label htmlFor="feed-category" className="block text-xs font-semibold mb-1">
              Default Desk
            </label>
            <select
              id="feed-category"
              value={feedCategory}
              onChange={(e) => setFeedCategory(e.target.value as NewsCategory)}
              className="w-full min-h-[40px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-2.5 text-xs"
            >
              {feedCategoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Feed language"
              value={feedLanguage}
              onChange={(e) => setFeedLanguage(e.target.value as 'en' | 'ne')}
              className="min-h-[40px] rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FBF9F5] dark:bg-[#121110] px-2 text-xs"
            >
              <option value="en">EN</option>
              <option value="ne">NE</option>
            </select>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-md bg-[#1C1917] dark:bg-[#F4F1EA] text-[#FBF9F5] dark:text-[#121110] text-xs font-semibold hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Feed
            </button>
          </div>
          {feedError && (
            <p className="sm:col-span-2 lg:col-span-6 text-xs text-[#991B1B]">{feedError}</p>
          )}
        </form>

        {/* Registered Feeds Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {feeds.map((feed) => (
            <div
              key={feed.id}
              className="p-4 rounded-lg border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                    <Rss className="w-3.5 h-3.5 text-[#991B1B] dark:text-[#F87171]" aria-hidden="true" />
                    {feed.name}
                  </span>
                  <span className="text-[11px] font-tabular text-[#57534E] dark:text-[#A8A29E]">
                    {feed.lastStatus === 'ok'
                      ? `${feed.lastCount ?? 0} items`
                      : feed.lastStatus === 'error'
                        ? 'Unavailable'
                        : 'Pending'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E] truncate">{feed.url}</p>
                <p className="mt-1 text-[11px] text-[#78716C]">
                  {feed.section === 'nepal' ? 'Nepal' : 'International'} · {feed.defaultCategory} ·{' '}
                  {feed.language === 'ne' ? 'नेपाली' : 'English'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E3DDD3] dark:border-[#2E2A26]">
                <button
                  type="button"
                  onClick={() => handleToggleFeed(feed)}
                  className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] min-h-[36px]"
                >
                  {feed.enabled ? 'Enabled (Pause)' : 'Paused (Enable)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFeed(feed.id)}
                  aria-label={`Remove ${feed.name}`}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#78716C] hover:text-[#991B1B]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
