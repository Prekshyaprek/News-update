import {useState} from 'react';
import {ArrowRight, Bookmark, BookmarkCheck, ChevronDown, ChevronUp} from 'lucide-react';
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

function getTwoLineSummary(article: NewsArticle): string {
  const raw = (article.summary || article.body || '').replace(/\s+/g, ' ').trim();
  if (raw && raw.toLowerCase() !== article.title.toLowerCase()) {
    return raw;
  }
  return `${article.sourceName} — ${article.category}: ${article.title}`;
}

function orderWithVisualLead(list: NewsArticle[]): NewsArticle[] {
  if (list.length <= 1) return list;
  const leadWithPhotoIdx = list.slice(0, 6).findIndex((a) => isSafeHttpUrl(a.imageUrl));
  if (leadWithPhotoIdx > 0) {
    const lead = list[leadWithPhotoIdx];
    return [lead, ...list.slice(0, leadWithPhotoIdx), ...list.slice(leadWithPhotoIdx + 1)];
  }
  return list;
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

  const orderedNepal = orderWithVisualLead(nepalArticles);
  const nepalHero = orderedNepal[0];
  const nepalSupporting = orderedNepal.slice(1, 5);
  const nepalRest = orderedNepal.slice(5, 30);

  const orderedIntl = orderWithVisualLead(intlArticles);
  const intlHero = orderedIntl[0];
  const intlSupporting = orderedIntl.slice(1, 5);
  const intlRest = orderedIntl.slice(5, 30);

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
    const summaryText = getTwoLineSummary(article);

    return (
      <article className="pb-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <span className={`font-bold ${accentClass}`}>प्रमुख समाचार</span>
          <span aria-hidden="true">·</span>
          <span>{article.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-[#27272A] dark:text-[#E4E4E7]">{article.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-tabular">{formatShortTime(article.publishedAt)}</span>
          {(article.viewCount ?? 0) > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">{article.viewCount} views</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenArticle(article)}
          className="mt-2.5 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <h3
            className={`font-editorial text-[24px] sm:text-[28px] font-bold leading-[1.35] text-[#18181B] dark:text-[#F4F1EA] ${hoverClass} transition-colors headline-balance`}
          >
            {article.title}
          </h3>
        </button>

        <button
          type="button"
          onClick={() => onOpenArticle(article)}
          className={`mt-4 block w-full aspect-[16/9] overflow-hidden rounded-lg ${bgPlaceholderClass} focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]`}
        >
          <img
            src={imgSrc}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => new Set(prev).add(article.id))}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.01]"
          />
        </button>

        <p className="mt-4 text-[15px] leading-[1.7] text-[#3F3F46] dark:text-[#D4D4D8] line-clamp-3">
          {summaryText}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className={`min-h-[38px] text-xs font-semibold ${accentClass} hover:underline underline-offset-4`}
          >
            Read Full Story ({article.readTimeMinutes} min)
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(article)}
            aria-label={isSaved ? 'Remove from offline vault' : 'Save for offline reading'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#2E2A26] hover:border-current transition-colors"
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
    thumbBgClass: string,
    indexLabel?: string,
  ) => {
    const isSaved = savedIds.has(article.id);
    const hasRealPhoto =
      Boolean(article.imageUrl) &&
      isSafeHttpUrl(article.imageUrl) &&
      !failedImages.has(article.id);
    const summaryText = getTwoLineSummary(article);

    return (
      <article key={article.id} className="py-5 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#52525B] dark:text-[#A1A1AA]">
            {indexLabel && <span className={`font-tabular font-bold ${accentClass}`}>{indexLabel}</span>}
            {indexLabel && <span aria-hidden="true">·</span>}
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#3F3F46] dark:text-[#D4D4D8]">{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{formatShortTime(article.publishedAt)}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            className="mt-1.5 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <h4
              className={`font-editorial text-[17.5px] sm:text-[18.5px] font-bold leading-[1.45] text-[#18181B] dark:text-[#F4F1EA] ${hoverClass} transition-colors`}
            >
              {article.title}
            </h4>
          </button>

          <p className="mt-2 text-[13.5px] sm:text-[14px] leading-[1.65] text-[#52525B] dark:text-[#A1A1AA] line-clamp-3">
            {summaryText}
          </p>

          <div className="mt-2.5 flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => onOpenArticle(article)}
              className={`font-semibold ${accentClass} hover:underline underline-offset-4`}
            >
              Read more
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(article)}
              aria-label={isSaved ? 'Remove from offline vault' : 'Save for offline reading'}
              className="inline-flex items-center gap-1 text-[#71717A] hover:text-[#18181B] dark:hover:text-[#F4F1EA]"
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
        </div>

        {hasRealPhoto && article.imageUrl && (
          <button
            type="button"
            onClick={() => onOpenArticle(article)}
            aria-label={`Open ${article.title}`}
            className={`mt-1 w-24 h-[68px] sm:w-28 sm:h-[78px] rounded-md overflow-hidden shrink-0 ${thumbBgClass}`}
          >
            <img
              src={article.imageUrl}
              alt={article.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedImages((prev) => new Set(prev).add(article.id))}
              className="w-full h-full object-cover"
            />
          </button>
        )}
      </article>
    );
  };

  return (
    <section aria-label="National and International News Desks" className="py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT COLUMN: NATIONAL DESK (NEPAL — Crisp Red Identity) */}
        <div className="lg:col-span-6 rounded-xl border border-[#E7E5E4] dark:border-[#2E2A26] border-t-[3px] border-t-[#C8102E] dark:border-t-[#EF4444] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden">
          <div className="px-6 sm:px-7 py-4 bg-[#FFF8F8] dark:bg-[#221515] border-b border-[#F3DCDC] dark:border-[#3A2323] flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#C8102E] dark:text-[#F87171]">
                National Desk · न्यायपालिका, कानुन, सरकार र राजनीति
              </p>
              <h2 className="mt-0.5 font-editorial text-2xl sm:text-[28px] font-bold text-[#18181B] dark:text-[#F4F1EA]">
                नेपाल समाचार
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection('nepal')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] dark:text-[#F87171] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              All Nepal News
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-6 sm:p-7">
            {nepalHero ? (
              <>
                {renderLeadCard(
                  nepalHero,
                  NEPAL_COVER,
                  'text-[#C8102E] dark:text-[#F87171]',
                  'group-hover:text-[#C8102E] dark:group-hover:text-[#F87171]',
                  'bg-[#F4ECEC] dark:bg-[#271C1C]',
                )}

                <div className="divide-y divide-[#EFECE6] dark:divide-[#2A2623] border-t border-[#EFECE6] dark:border-[#2A2623]">
                  {nepalSupporting.map((art, i) =>
                    renderSupportingRow(
                      art,
                      'text-[#C8102E] dark:text-[#F87171]',
                      'group-hover:text-[#C8102E] dark:group-hover:text-[#F87171]',
                      'bg-[#F4ECEC] dark:bg-[#271C1C]',
                      `०${i + 2}`,
                    ),
                  )}
                </div>

                {nepalRest.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[#EFECE6] dark:border-[#2A2623]">
                    <button
                      type="button"
                      onClick={() => setExpandNepal((v) => !v)}
                      className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#E7CECE] dark:border-[#3E2727] bg-[#FFF8F8] dark:bg-[#1E1414] text-xs font-semibold text-[#C8102E] dark:text-[#F87171] flex items-center justify-center gap-2 hover:bg-[#FEEFEF] dark:hover:bg-[#281A1A] transition-colors"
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
                      <div className="mt-4 max-h-[560px] overflow-y-auto pr-1 divide-y divide-[#EFECE6] dark:divide-[#2A2623]">
                        {nepalRest.map((art) =>
                          renderSupportingRow(
                            art,
                            'text-[#C8102E] dark:text-[#F87171]',
                            'group-hover:text-[#C8102E] dark:group-hover:text-[#F87171]',
                            'bg-[#F4ECEC] dark:bg-[#271C1C]',
                          ),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : loading || isSyncing ? (
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                नेपाली समाचार लोड हुँदैछ...
              </p>
            ) : (
              <div className="py-6 space-y-3">
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  नेपाली समाचार अहिले उपलब्ध हुन सकेन।
                </p>
                {onRetrySync && (
                  <button
                    type="button"
                    onClick={onRetrySync}
                    className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:opacity-90"
                  >
                    Sync Nepali Feeds
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: INTERNATIONAL DESK (Crisp Blue Identity) */}
        <div className="lg:col-span-6 rounded-xl border border-[#E7E5E4] dark:border-[#2E2A26] border-t-[3px] border-t-[#1D4ED8] dark:border-t-[#60A5FA] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden">
          <div className="px-6 sm:px-7 py-4 bg-[#F6F9FF] dark:bg-[#141B26] border-b border-[#DCE6F5] dark:border-[#243242] flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                International Desk · Geopolitics &amp; Law
              </p>
              <h2 className="mt-0.5 font-editorial text-2xl sm:text-[28px] font-bold text-[#18181B] dark:text-[#F4F1EA]">
                International News
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection('international')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            >
              All Global News
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-6 sm:p-7">
            {intlHero ? (
              <>
                {renderLeadCard(
                  intlHero,
                  GLOBAL_COVER,
                  'text-[#1D4ED8] dark:text-[#60A5FA]',
                  'group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]',
                  'bg-[#E8EFF8] dark:bg-[#1B2430]',
                )}

                <div className="divide-y divide-[#EFECE6] dark:divide-[#2A2623] border-t border-[#EFECE6] dark:border-[#2A2623]">
                  {intlSupporting.map((art, i) =>
                    renderSupportingRow(
                      art,
                      'text-[#1D4ED8] dark:text-[#60A5FA]',
                      'group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]',
                      'bg-[#E8EFF8] dark:bg-[#1B2430]',
                      `0${i + 2}`,
                    ),
                  )}
                </div>

                {intlRest.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[#EFECE6] dark:border-[#2A2623]">
                    <button
                      type="button"
                      onClick={() => setExpandIntl((v) => !v)}
                      className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#C7D8F2] dark:border-[#283749] bg-[#F6F9FF] dark:bg-[#131B26] text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center gap-2 hover:bg-[#ECF3FE] dark:hover:bg-[#1A2433] transition-colors"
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
                      <div className="mt-4 max-h-[560px] overflow-y-auto pr-1 divide-y divide-[#EFECE6] dark:divide-[#2A2623]">
                        {intlRest.map((art) =>
                          renderSupportingRow(
                            art,
                            'text-[#1D4ED8] dark:text-[#60A5FA]',
                            'group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]',
                            'bg-[#E8EFF8] dark:bg-[#1B2430]',
                          ),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : loading || isSyncing ? (
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Loading international dispatches...
              </p>
            ) : (
              <div className="py-6 space-y-3">
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  No international dispatches loaded yet.
                </p>
                {onRetrySync && (
                  <button
                    type="button"
                    onClick={onRetrySync}
                    className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md bg-[#1D4ED8] text-white hover:opacity-90"
                  >
                    Sync Global Feeds
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
