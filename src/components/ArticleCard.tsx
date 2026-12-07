import {Bookmark, BookmarkCheck, ExternalLink} from 'lucide-react';
import type {NewsArticle} from '../types/news';
import {isSafeHttpUrl} from '../utils/citations';

interface ArticleCardProps {
  article: NewsArticle;
  isSaved: boolean;
  onOpen: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function ArticleCard({article, isSaved, onOpen, onToggleSave}: ArticleCardProps) {
  const safeExternalUrl = isSafeHttpUrl(article.sourceUrl) ? article.sourceUrl : undefined;
  const safeImage = isSafeHttpUrl(article.imageUrl) ? article.imageUrl : undefined;

  return (
    <article className="group flex flex-col justify-between py-5 border-b border-[#EFECE6] dark:border-[#2A2623] transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {/* Quiet 1-line unboxed metadata kicker */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <span
              className={`font-bold ${
                article.section === 'nepal'
                  ? 'text-[#C8102E] dark:text-[#F87171]'
                  : 'text-[#1D4ED8] dark:text-[#60A5FA]'
              }`}
            >
              {article.section === 'nepal' ? 'National Desk' : 'International Desk'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#3F3F46] dark:text-[#D4D4D8]">{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{formatRelativeTime(article.publishedAt)}</span>
            {article.isManual && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#78350F] dark:text-[#FBBF24]">Personal Desk</span>
              </>
            )}
          </div>

          {/* Headline */}
          <button
            type="button"
            onClick={() => onOpen(article)}
            className="mt-2 text-left block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <h3
              className={`font-editorial text-[19px] sm:text-[21px] font-bold leading-[1.4] text-[#18181B] dark:text-[#F4F1EA] ${
                article.section === 'nepal'
                  ? 'group-hover:text-[#C8102E] dark:group-hover:text-[#F87171]'
                  : 'group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]'
              } transition-colors headline-balance`}
            >
              {article.title}
            </h3>
            {article.titleNe && (
              <p className="mt-1 text-base font-medium leading-relaxed text-[#3F3F46] dark:text-[#D4D4D8]">
                {article.titleNe}
              </p>
            )}
          </button>

          {/* 2+ line summary */}
          <p className="mt-2.5 text-[14px] leading-[1.65] text-[#52525B] dark:text-[#A1A1AA] line-clamp-3">
            {article.summary}
          </p>
        </div>

        {safeImage && (
          <button
            type="button"
            onClick={() => onOpen(article)}
            aria-label={`Open ${article.title}`}
            className="mt-1 w-24 h-[68px] sm:w-28 sm:h-[78px] rounded-md overflow-hidden shrink-0 bg-[#F4F4F5] dark:bg-[#27272A]"
          >
            <img
              src={safeImage}
              alt={article.title}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement | null)?.classList.add('hidden');
              }}
              className="w-full h-full object-cover"
            />
          </button>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpen(article)}
            className="min-h-[38px] px-1 text-xs font-semibold text-[#18181B] dark:text-[#F4F1EA] underline decoration-[#D4D4D8] dark:decoration-[#52525B] underline-offset-4 hover:decoration-[#C8102E] transition-colors whitespace-nowrap"
          >
            Read Dispatch ({article.readTimeMinutes} min)
          </button>

          {safeExternalUrl && (
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 min-h-[38px] px-1 text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F1EA] transition-colors whitespace-nowrap"
            >
              Source
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(article)}
          aria-label={isSaved ? 'Remove from offline reading vault' : 'Save for offline reading'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#2E2A26] text-[#3F3F46] dark:text-[#D4D4D8] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
        >
          {isSaved ? (
            <>
              <BookmarkCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              Saved Offline
            </>
          ) : (
            <>
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              Save Offline
            </>
          )}
        </button>
      </div>
    </article>
  );
}
