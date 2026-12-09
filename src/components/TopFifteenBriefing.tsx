import {useState} from 'react';
import {Bookmark, BookmarkCheck, Clock, Eye} from 'lucide-react';
import type {NewsArticle} from '../types/news';
import {isSafeHttpUrl} from '../utils/citations';

const NEPAL_COVER = '/src/assets/images/nepal_dispatch_cover_1796101660230.jpg';
const GLOBAL_COVER = '/src/assets/images/global_diplomacy_cover_1796101660382.jpg';

interface TopFifteenBriefingProps {
  topFifteen: NewsArticle[];
  loading?: boolean;
  isSyncing?: boolean;
  onRetrySync?: () => void;
  savedIds: Set<string>;
  onOpenArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
  onStartQuiz: () => void;
}

function getTwoLineSummary(article: NewsArticle): string {
  const raw = (article.summary || article.body || '').replace(/\s+/g, ' ').trim();
  if (raw && raw.toLowerCase() !== article.title.toLowerCase()) {
    return raw;
  }
  return `${article.sourceName} — ${article.category}: ${article.title}`;
}

export function TopFifteenBriefing({
  topFifteen,
  loading = false,
  isSyncing = false,
  onRetrySync,
  savedIds,
  onOpenArticle,
  onToggleSave,
  onStartQuiz,
}: TopFifteenBriefingProps) {
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  const nepalTopTen = topFifteen.filter((a) => a.section === 'nepal').slice(0, 10);
  const intlTopFive = topFifteen.filter((a) => a.section === 'international').slice(0, 5);
  const totalReadMinutes = topFifteen.reduce((acc, item) => acc + item.readTimeMinutes, 0);

  if (topFifteen.length === 0) {
    return (
      <section aria-labelledby="top-fifteen-heading" className="py-10">
        <div className="pb-6 border-b border-[#18181B] dark:border-[#F4F1EA]">
          <p className="text-xs uppercase tracking-wider font-bold text-[#C8102E] dark:text-[#F87171]">
            Most Viewed Briefing
          </p>
          <h1
            id="top-fifteen-heading"
            className="mt-1.5 font-editorial text-3xl sm:text-4xl font-bold text-[#18181B] dark:text-[#F4F1EA]"
          >
            Top 15 of the Hour
          </h1>
        </div>
        {loading || isSyncing ? (
          <p className="mt-6 text-sm text-[#52525B] dark:text-[#A1A1AA]">
            Ranking the 15 most viewed Nepali &amp; International stories of the hour...
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
              No Top 15 of the Hour stories loaded yet.
            </p>
            {onRetrySync && (
              <button
                type="button"
                onClick={onRetrySync}
                className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:opacity-90"
              >
                Sync Top 15 of the Hour
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  const leadNepal = nepalTopTen[0];
  const restNepal = nepalTopTen.slice(1);
  const leadNepalImg =
    leadNepal && leadNepal.imageUrl && isSafeHttpUrl(leadNepal.imageUrl) && !failedImages.has(leadNepal.id)
      ? leadNepal.imageUrl
      : NEPAL_COVER;

  const leadIntl = intlTopFive[0];
  const leadIntlImg =
    leadIntl && leadIntl.imageUrl && isSafeHttpUrl(leadIntl.imageUrl) && !failedImages.has(leadIntl.id)
      ? leadIntl.imageUrl
      : GLOBAL_COVER;

  return (
    <div className="py-8 sm:py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b-2 border-[#18181B] dark:border-[#F4F1EA]">
        <div>
          <p className="text-xs uppercase tracking-wider font-bold text-[#C8102E] dark:text-[#F87171]">
            Most Viewed News · 10 National (नेपाली) + 5 International
          </p>
          <h1
            id="top-fifteen-heading"
            className="mt-1 font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F1EA] headline-balance"
          >
            Top 15 of the Hour
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-tabular text-[#52525B] dark:text-[#A1A1AA]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Updated hourly · 15 most viewed · {totalReadMinutes}m read
          </span>
          <button
            type="button"
            onClick={onStartQuiz}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[#1D4ED8] dark:bg-[#2563EB] text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Daily Study Quiz
          </button>
        </div>
      </div>

      {/* Part I: Top 10 Most Viewed Nepali News (National Desk — Red Accent) */}
      <section
        aria-labelledby="top-10-nepal-heading"
        className="rounded-xl border border-[#E7E5E4] dark:border-[#2E2A26] border-t-[3px] border-t-[#C8102E] dark:border-t-[#EF4444] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden"
      >
        <div className="px-6 sm:px-8 py-4 bg-[#FFF8F8] dark:bg-[#221515] border-b border-[#F3DCDC] dark:border-[#3A2323] flex items-baseline justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-[#C8102E] dark:text-[#F87171]">
              National Desk · सर्वाधिक पढिएका (०१ – १०)
            </p>
            <h2
              id="top-10-nepal-heading"
              className="mt-0.5 font-editorial text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F1EA]"
            >
              प्रमुख १० नेपाली समाचार
            </h2>
          </div>
          <span className="font-tabular text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
            {nepalTopTen.length} Stories
          </span>
        </div>

        <div className="p-6 sm:p-8">
          {leadNepal && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <article className="lg:col-span-5 flex flex-col justify-between">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <span className="font-tabular font-bold text-[#C8102E] dark:text-[#F87171]">#01</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadNepal.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#27272A] dark:text-[#E4E4E7]">
                    {leadNepal.sourceName}
                  </span>
                  {(leadNepal.viewCount ?? 0) > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-tabular text-[#C8102E] dark:text-[#F87171]">
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        {leadNepal.viewCount} views
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(leadNepal)}
                  className="mt-2 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
                >
                  <h3 className="font-editorial text-2xl font-bold leading-[1.35] text-[#18181B] dark:text-[#F4F1EA] group-hover:text-[#C8102E] dark:group-hover:text-[#F87171] transition-colors">
                    {leadNepal.title}
                  </h3>
                </button>

                <div className="mt-4 aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#F4ECEC] dark:bg-[#271C1C]">
                  <img
                    src={leadNepalImg}
                    alt={leadNepal.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => new Set(prev).add(leadNepal.id))}
                    className="w-full h-full object-cover"
                  />
                </div>

                <p className="mt-4 text-[15px] leading-[1.7] text-[#3F3F46] dark:text-[#D4D4D8] line-clamp-3">
                  {getTwoLineSummary(leadNepal)}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadNepal)}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:opacity-90 transition-opacity"
                  >
                    पूरा समाचार पढ्नुहोस्
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(leadNepal)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#2E2A26]"
                  >
                    {savedIds.has(leadNepal.id) ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#F87171]" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        Save
                      </>
                    )}
                  </button>
                </div>
              </article>

              <div className="lg:col-span-7 divide-y divide-[#EFECE6] dark:divide-[#2A2623]">
                {restNepal.map((item, idx) => {
                  const rank = String(idx + 2).padStart(2, '0');
                  const saved = savedIds.has(item.id);
                  return (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span className="font-tabular text-base font-bold text-[#C8102E] dark:text-[#F87171] w-7 pt-0.5 shrink-0">
                        {rank}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#52525B] dark:text-[#A1A1AA]">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium">{item.sourceName}</span>
                          {(item.viewCount ?? 0) > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-tabular text-[#C8102E] dark:text-[#F87171]">
                                {item.viewCount} views
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenArticle(item)}
                          className="mt-1 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
                        >
                          <h3 className="font-editorial text-[17.5px] font-bold leading-[1.45] text-[#18181B] dark:text-[#F4F1EA] group-hover:text-[#C8102E] dark:group-hover:text-[#F87171] transition-colors">
                            {item.title}
                          </h3>
                        </button>
                        <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                          {getTwoLineSummary(item)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item)}
                        aria-label={saved ? 'Remove from offline vault' : 'Save for offline reading'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#71717A] hover:text-[#C8102E] shrink-0"
                      >
                        {saved ? (
                          <BookmarkCheck className="w-4 h-4 text-[#C8102E] dark:text-[#F87171]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Part II: Top 5 Most Viewed International Stories (International Desk — Blue Accent) */}
      <section
        aria-labelledby="top-5-intl-heading"
        className="rounded-xl border border-[#E7E5E4] dark:border-[#2E2A26] border-t-[3px] border-t-[#1D4ED8] dark:border-t-[#60A5FA] bg-[#FFFFFF] dark:bg-[#181715] overflow-hidden"
      >
        <div className="px-6 sm:px-8 py-4 bg-[#F6F9FF] dark:bg-[#141B26] border-b border-[#DCE6F5] dark:border-[#243242] flex items-baseline justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
              International Desk · Most Viewed Global &amp; Geopolitics (11 – 15)
            </p>
            <h2
              id="top-5-intl-heading"
              className="mt-0.5 font-editorial text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F1EA]"
            >
              5 Most Viewed International Dispatches
            </h2>
          </div>
          <span className="font-tabular text-xs font-medium text-[#52525B] dark:text-[#A1A1AA]">
            {intlTopFive.length} Stories
          </span>
        </div>

        <div className="p-6 sm:p-8">
          {leadIntl && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <article className="lg:col-span-5 flex flex-col justify-between">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <span className="font-tabular font-bold text-[#1D4ED8] dark:text-[#60A5FA]">#11</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadIntl.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#27272A] dark:text-[#E4E4E7]">
                    {leadIntl.sourceName}
                  </span>
                  {(leadIntl.viewCount ?? 0) > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        {leadIntl.viewCount} views
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(leadIntl)}
                  className="mt-2 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <h3 className="font-editorial text-2xl font-bold leading-snug text-[#18181B] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                    {leadIntl.title}
                  </h3>
                </button>

                <div className="mt-4 aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#E8EFF8] dark:bg-[#1B2430]">
                  <img
                    src={leadIntlImg}
                    alt={leadIntl.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => new Set(prev).add(leadIntl.id))}
                    className="w-full h-full object-cover"
                  />
                </div>

                <p className="mt-4 text-[15px] leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8] line-clamp-3">
                  {getTwoLineSummary(leadIntl)}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadIntl)}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-md bg-[#1D4ED8] dark:bg-[#2563EB] text-white hover:opacity-90 transition-opacity"
                  >
                    Read Briefing
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(leadIntl)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#2E2A26]"
                  >
                    {savedIds.has(leadIntl.id) ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        Save
                      </>
                    )}
                  </button>
                </div>
              </article>

              <div className="lg:col-span-7 divide-y divide-[#EFECE6] dark:divide-[#2A2623]">
                {intlTopFive.slice(1).map((item, idx) => {
                  const rank = String(idx + 12).padStart(2, '0');
                  const saved = savedIds.has(item.id);
                  return (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span className="font-tabular text-base font-bold text-[#1D4ED8] dark:text-[#60A5FA] w-7 pt-0.5 shrink-0">
                        {rank}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#52525B] dark:text-[#A1A1AA]">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium">{item.sourceName}</span>
                          {(item.viewCount ?? 0) > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-tabular text-[#1D4ED8] dark:text-[#60A5FA]">
                                {item.viewCount} views
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenArticle(item)}
                          className="mt-1 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          <h3 className="font-editorial text-[17.5px] font-bold leading-snug text-[#18181B] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                            {item.title}
                          </h3>
                        </button>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                          {getTwoLineSummary(item)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item)}
                        aria-label={saved ? 'Remove from offline vault' : 'Save for offline reading'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#71717A] hover:text-[#1D4ED8] shrink-0"
                      >
                        {saved ? (
                          <BookmarkCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
