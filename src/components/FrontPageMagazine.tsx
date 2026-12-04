import {useState} from 'react';
import {Bookmark, BookmarkCheck, ChevronDown, ChevronUp, ArrowRight} from 'lucide-react';
import type {NewsArticle} from '../types/news';
import {isSafeHttpUrl} from '../utils/citations';

const NEPAL_COVER = '/src/assets/images/nepal_dispatch_cover_1796101660230.jpg';
const GLOBAL_COVER = '/src/assets/images/global_diplomacy_cover_1796101660382.jpg';

interface FrontPageMagazineProps {
  nepalArticles: NewsArticle[];
  intlArticles: NewsArticle[];
  loading?: boolean;
  isSyncing?: boolean;
  onRetrySync?: () => void;
  savedIds: Set<string>;
  onOpenArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
  onNavigateSection: (section: 'nepal' | 'international') => void;
}

function formatShortTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function FrontPageMagazine({
  nepalArticles,
  intlArticles,
  loading = false,
  isSyncing = false,
  onRetrySync,
  savedIds,
  onOpenArticle,
  onToggleSave,
  onNavigateSection,
}: FrontPageMagazineProps) {
  const [expandNepal, setExpandNepal] = useState(false);
  const [expandIntl, setExpandIntl] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  const nepalHero = nepalArticles[0];
  const nepalSupporting = nepalArticles.slice(1, 5);
  const nepalRest = nepalArticles.slice(5, 30);

  const intlHero = intlArticles[0];
  const intlSupporting = intlArticles.slice(1, 5);
  const intlRest = intlArticles.slice(5, 30);

  const renderLeadCard = (
    article: NewsArticle,
    fallbackCover: string,
    accentClass: string,
    hoverClass: string,
    bgPlaceholderClass: string,
  ) => {
    const imgSrc =
      article.imageUrl && isSafeHttpUrl(article.imageUrl) && !failedImages.has(article.id)
        ? article.imageUrl
        : fallbackCover;
    const isSaved = savedIds.has(article.id);

    return (
      <article className="pb-6">
        <div className={`aspect-[16/9] w-full overflow-hidden rounded-xl ${bgPlaceholderClass}`}>
          <img
            src={imgSrc}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => new Set(prev).add(article.id))}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <span className={`font-semibold ${accentClass}`}>Lead Story</span>
          <span aria-hidden="true">·</span>
          <span>{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{article.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-tabular">{formatShortTime(article.publishedAt)}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenArticle(article)}
          className="mt-2.5 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
        >
          <h3
            className={`font-editorial text-2xl sm:text-[26px] font-bold leading-[1.35] text-[#1C1917] dark:text-[#F4F1EA] ${hoverClass} transition-colors headline-balance`}
          >
            {article.title}
          </h3>
        </button>

        <p className="mt-3 text-[15px] leading-[1.75] text-[#44403C] dark:text-[#D6D3D1] line-clamp-3">
          {article.summary}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className="min-h-[40px] text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] underline decoration-[#D6CEBE] dark:decoration-[#57534E] underline-offset-4 hover:decoration-current"
          >
            Read Full Story ({article.readTimeMinutes} min)
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(article)}
            aria-label={isSaved ? 'Remove from offline vault' : 'Save for offline reading'}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md border border-black/10 dark:border-white/15 hover:border-current transition-colors"
          >
            {isSaved ? (
              <>
                <BookmarkCheck className={`w-3.5 h-3.5 ${accentClass}`} aria-hidden="true" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                Save
              </>
            )}
          </button>
        </div>
      </article>
    );
  };

  const renderSupportingRow = (
    article: NewsArticle,
    accentClass: string,
    hoverClass: string,
    indexLabel?: string,
  ) => {
    const isSaved = savedIds.has(article.id);
    return (
      <article key={article.id} className="py-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#57534E] dark:text-[#A8A29E]">
            {indexLabel && <span className={`font-tabular font-bold ${accentClass}`}>{indexLabel}</span>}
            {indexLabel && <span aria-hidden="true">·</span>}
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{formatShortTime(article.publishedAt)}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className="mt-1.5 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
          >
            <h4
              className={`font-editorial text-[18px] sm:text-[19px] font-semibold leading-[1.45] text-[#1C1917] dark:text-[#F4F1EA] ${hoverClass} transition-colors`}
            >
              {article.title}
            </h4>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(article)}
          aria-label={isSaved ? 'Remove from offline vault' : 'Save for offline reading'}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F4F1EA] shrink-0"
        >
          {isSaved ? (
            <BookmarkCheck className={`w-4 h-4 ${accentClass}`} aria-hidden="true" />
          ) : (
            <Bookmark className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </article>
    );
  };

  return (
    <section aria-label="National and International Magazine Columns" className="py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: NATIONAL NEWS (NEPAL — Warm Muted Crimson Surface) */}
        <div className="lg:col-span-6 rounded-2xl border border-[#EAD4D0] dark:border-[#392222] bg-[#FCF5F4] dark:bg-[#1B1313] p-6 sm:p-8">
          <div className="flex items-end justify-between gap-4 pb-4 mb-6 border-b-2 border-[#991B1B] dark:border-[#F87171]">
            <div>
              <p className="text-[11px] uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
                National Edition · नेपाल डेस्क
              </p>
              <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                नेपाल समाचार
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection('nepal')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              Explore Desks
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {nepalHero ? (
            <>
              {renderLeadCard(
                nepalHero,
                NEPAL_COVER,
                'text-[#991B1B] dark:text-[#F87171]',
                'group-hover:text-[#991B1B] dark:group-hover:text-[#F87171]',
                'bg-[#EFE4E2] dark:bg-[#271C1C]',
              )}

              <div className="divide-y divide-[#E8D5D2] dark:divide-[#362222] border-t border-[#E8D5D2] dark:border-[#362222]">
                {nepalSupporting.map((art, i) =>
                  renderSupportingRow(
                    art,
                    'text-[#991B1B] dark:text-[#F87171]',
                    'group-hover:text-[#991B1B] dark:group-hover:text-[#F87171]',
                    `0${i + 2}`,
                  ),
                )}
              </div>

              {nepalRest.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[#E8D5D2] dark:border-[#362222]">
                  <button
                    type="button"
                    onClick={() => setExpandNepal((v) => !v)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#E3C8C3] dark:border-[#3E2727] bg-[#FFFFFF]/70 dark:bg-[#140E0E]/60 text-xs font-semibold text-[#991B1B] dark:text-[#F87171] flex items-center justify-center gap-2 hover:bg-[#FFFFFF] dark:hover:bg-[#221818] transition-colors"
                  >
                    {expandNepal ? (
                      <>
                        Collapse Secondary Stories
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        View All नेपाल समाचार ({nepalArticles.length})
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>

                  {expandNepal && (
                    <div className="mt-4 max-h-[540px] overflow-y-auto pr-1 divide-y divide-[#E8D5D2] dark:divide-[#362222]">
                      {nepalRest.map((art) =>
                        renderSupportingRow(
                          art,
                          'text-[#991B1B] dark:text-[#F87171]',
                          'group-hover:text-[#991B1B] dark:group-hover:text-[#F87171]',
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : loading || isSyncing ? (
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              नेपाली समाचार लोड हुँदैछ...
            </p>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                नेपाली समाचार अहिले उपलब्ध हुन सकेन।
              </p>
              {onRetrySync && (
                <button
                  type="button"
                  onClick={onRetrySync}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#991B1B] text-white hover:opacity-90"
                >
                  Sync Nepali Feeds
                </button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: INTERNATIONAL NEWS (Himalayan Slate Surface) */}
        <div className="lg:col-span-6 rounded-2xl border border-[#D3DEE9] dark:border-[#243242] bg-[#F1F5F8] dark:bg-[#131820] p-6 sm:p-8">
          <div className="flex items-end justify-between gap-4 pb-4 mb-6 border-b-2 border-[#2C4A6E] dark:border-[#93C5FD]">
            <div>
              <p className="text-[11px] uppercase tracking-widest font-semibold text-[#2C4A6E] dark:text-[#93C5FD]">
                Global Edition · Geopolitics &amp; Law
              </p>
              <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                International News
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection('international')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2C4A6E] dark:text-[#93C5FD] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              Explore Desks
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {intlHero ? (
            <>
              {renderLeadCard(
                intlHero,
                GLOBAL_COVER,
                'text-[#2C4A6E] dark:text-[#93C5FD]',
                'group-hover:text-[#2C4A6E] dark:group-hover:text-[#93C5FD]',
                'bg-[#DFE7EF] dark:bg-[#1B2430]',
              )}

              <div className="divide-y divide-[#D3DEE9] dark:divide-[#243242] border-t border-[#D3DEE9] dark:border-[#243242]">
                {intlSupporting.map((art, i) =>
                  renderSupportingRow(
                    art,
                    'text-[#2C4A6E] dark:text-[#93C5FD]',
                    'group-hover:text-[#2C4A6E] dark:group-hover:text-[#93C5FD]',
                    `0${i + 2}`,
                  ),
                )}
              </div>

              {intlRest.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[#D3DEE9] dark:border-[#243242]">
                  <button
                    type="button"
                    onClick={() => setExpandIntl((v) => !v)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#CBD7E3] dark:border-[#283749] bg-[#FFFFFF]/70 dark:bg-[#0F141B]/60 text-xs font-semibold text-[#2C4A6E] dark:text-[#93C5FD] flex items-center justify-center gap-2 hover:bg-[#FFFFFF] dark:hover:bg-[#1A222D] transition-colors"
                  >
                    {expandIntl ? (
                      <>
                        Collapse Secondary Stories
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        View All International Stories ({intlArticles.length})
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>

                  {expandIntl && (
                    <div className="mt-4 max-h-[540px] overflow-y-auto pr-1 divide-y divide-[#D3DEE9] dark:divide-[#243242]">
                      {intlRest.map((art) =>
                        renderSupportingRow(
                          art,
                          'text-[#2C4A6E] dark:text-[#93C5FD]',
                          'group-hover:text-[#2C4A6E] dark:group-hover:text-[#93C5FD]',
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : loading || isSyncing ? (
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              Loading international dispatches...
            </p>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                No international dispatches loaded yet.
              </p>
              {onRetrySync && (
                <button
                  type="button"
                  onClick={onRetrySync}
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#2C4A6E] text-white hover:opacity-90"
                >
                  Sync Global Feeds
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
