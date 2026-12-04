import {useState} from 'react';
import {Bookmark, BookmarkCheck, Clock} from 'lucide-react';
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
        <div className="pb-6 border-b border-[#1C1917] dark:border-[#F4F1EA]">
          <p className="text-xs uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
            Daily Executive Briefing
          </p>
          <h1
            id="top-fifteen-heading"
            className="mt-1.5 font-editorial text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#F4F1EA]"
          >
            Today&apos;s Top 15 Dispatches
          </h1>
        </div>
        {loading || isSyncing ? (
          <p className="mt-6 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Syncing 10 Nepali headlines and 5 international geopolitical dispatches...
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              No Top 15 dispatches synced yet.
            </p>
            {onRetrySync && (
              <button
                type="button"
                onClick={onRetrySync}
                className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[#991B1B] text-white hover:opacity-90"
              >
                Sync Top 15 Now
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
    <div className="py-8 sm:py-10 space-y-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b-2 border-[#1C1917] dark:border-[#F4F1EA]">
        <div>
          <p className="text-xs uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
            10 National (नेपाली) + 5 Geopolitics &amp; World Essentials
          </p>
          <h1
            id="top-fifteen-heading"
            className="mt-1.5 font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F4F1EA] headline-balance"
          >
            Today&apos;s Top 15 Dispatches
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-tabular text-[#57534E] dark:text-[#A8A29E]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            15 curated dispatches · {totalReadMinutes}m total read
          </span>
          <button
            type="button"
            onClick={onStartQuiz}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[#2C4A6E] dark:bg-[#2563EB] text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Daily Study Quiz
          </button>
        </div>
      </div>

      {/* Part I: Top 10 Nepali National Dispatches (Crimson Tinted Column) */}
      <section
        aria-labelledby="top-10-nepal-heading"
        className="rounded-2xl border border-[#EAD4D0] dark:border-[#392222] bg-[#FCF5F4] dark:bg-[#1B1313] p-6 sm:p-8"
      >
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E3C8C3] dark:border-[#3E2727]">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-[#991B1B] dark:text-[#F87171]">
              Part I · राष्ट्रिय प्राथमिकता (०१ – १०)
            </p>
            <h2
              id="top-10-nepal-heading"
              className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F4F1EA]"
            >
              प्रमुख १० नेपाली समाचार
            </h2>
          </div>
          <span className="font-tabular text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
            {nepalTopTen.length} Dispatches
          </span>
        </div>

        {leadNepal && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <article className="lg:col-span-5 flex flex-col justify-between">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#EFE4E2] dark:bg-[#271C1C]">
                <img
                  src={leadNepalImg}
                  alt={leadNepal.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => new Set(prev).add(leadNepal.id))}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span className="font-tabular font-bold text-[#991B1B] dark:text-[#F87171]">01</span>
                <span aria-hidden="true">·</span>
                <span>{leadNepal.category}</span>
                <span aria-hidden="true">·</span>
                <span>{leadNepal.sourceName}</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenArticle(leadNepal)}
                className="mt-2 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
              >
                <h3 className="font-editorial text-2xl font-bold leading-[1.35] text-[#1C1917] dark:text-[#F4F1EA] group-hover:text-[#991B1B] dark:group-hover:text-[#F87171] transition-colors">
                  {leadNepal.title}
                </h3>
              </button>

              <p className="mt-3 text-[15px] leading-[1.75] text-[#44403C] dark:text-[#D6D3D1]">
                {leadNepal.summary}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenArticle(leadNepal)}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-md bg-[#991B1B] text-white hover:opacity-90 transition-opacity"
                >
                  पूरा समाचार पढ्नुहोस्
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(leadNepal)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-[#E3C8C3] dark:border-[#3E2727]"
                >
                  {savedIds.has(leadNepal.id) ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#991B1B] dark:text-[#F87171]" />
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

            <div className="lg:col-span-7 divide-y divide-[#E8D5D2] dark:divide-[#362222]">
              {restNepal.map((item, idx) => {
                const rank = String(idx + 2).padStart(2, '0');
                const saved = savedIds.has(item.id);
                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <span className="font-tabular text-base font-bold text-[#991B1B] dark:text-[#F87171] w-7 pt-0.5 shrink-0">
                      {rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.sourceName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item)}
                        className="mt-1 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
                      >
                        <h3 className="font-editorial text-lg font-semibold leading-[1.45] text-[#1C1917] dark:text-[#F4F1EA] group-hover:text-[#991B1B] dark:group-hover:text-[#F87171] transition-colors">
                          {item.title}
                        </h3>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(item)}
                      aria-label={saved ? 'Remove from offline vault' : 'Save for offline reading'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#78716C] hover:text-[#991B1B] shrink-0"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 text-[#991B1B] dark:text-[#F87171]" />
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
      </section>

      {/* Part II: Top 5 International Geopolitics & Essential Dispatches (Slate Tinted Column) */}
      <section
        aria-labelledby="top-5-intl-heading"
        className="rounded-2xl border border-[#D3DEE9] dark:border-[#243242] bg-[#F1F5F8] dark:bg-[#131820] p-6 sm:p-8"
      >
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#CBD7E3] dark:border-[#283749]">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-[#2C4A6E] dark:text-[#93C5FD]">
              Part II · Geopolitics, World Power &amp; International Law (11 – 15)
            </p>
            <h2
              id="top-5-intl-heading"
              className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F4F1EA]"
            >
              5 Essential International Geopolitics Dispatches
            </h2>
          </div>
          <span className="font-tabular text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {intlTopFive.length} Dispatches
          </span>
        </div>

        {leadIntl && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <article className="lg:col-span-5 flex flex-col justify-between">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#DFE7EF] dark:bg-[#1B2430]">
                <img
                  src={leadIntlImg}
                  alt={leadIntl.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => new Set(prev).add(leadIntl.id))}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span className="font-tabular font-bold text-[#2C4A6E] dark:text-[#93C5FD]">11</span>
                <span aria-hidden="true">·</span>
                <span>{leadIntl.category}</span>
                <span aria-hidden="true">·</span>
                <span>{leadIntl.sourceName}</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenArticle(leadIntl)}
                className="mt-2 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
              >
                <h3 className="font-editorial text-2xl font-bold leading-snug text-[#1C1917] dark:text-[#F4F1EA] group-hover:text-[#2C4A6E] dark:group-hover:text-[#93C5FD] transition-colors">
                  {leadIntl.title}
                </h3>
              </button>

              <p className="mt-3 text-[15px] leading-relaxed text-[#44403C] dark:text-[#D6D3D1]">
                {leadIntl.summary}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenArticle(leadIntl)}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-md bg-[#2C4A6E] dark:bg-[#2563EB] text-white hover:opacity-90 transition-opacity"
                >
                  Read Briefing
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(leadIntl)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-[#CBD7E3] dark:border-[#283749]"
                >
                  {savedIds.has(leadIntl.id) ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#2C4A6E] dark:text-[#93C5FD]" />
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

            <div className="lg:col-span-7 divide-y divide-[#D3DEE9] dark:divide-[#243242]">
              {intlTopFive.slice(1).map((item, idx) => {
                const rank = String(idx + 12).padStart(2, '0');
                const saved = savedIds.has(item.id);
                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <span className="font-tabular text-base font-bold text-[#2C4A6E] dark:text-[#93C5FD] w-7 pt-0.5 shrink-0">
                      {rank}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.sourceName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(item)}
                        className="mt-1 text-left block w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2C4A6E]"
                      >
                        <h3 className="font-editorial text-lg font-semibold leading-snug text-[#1C1917] dark:text-[#F4F1EA] group-hover:text-[#2C4A6E] dark:group-hover:text-[#93C5FD] transition-colors">
                          {item.title}
                        </h3>
                      </button>
                      <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E] line-clamp-2">
                        {item.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(item)}
                      aria-label={saved ? 'Remove from offline vault' : 'Save for offline reading'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#78716C] hover:text-[#2C4A6E] shrink-0"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 text-[#2C4A6E] dark:text-[#93C5FD]" />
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
      </section>
    </div>
  );
}
