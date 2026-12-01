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

  return (
    <article className="group flex flex-col justify-between py-5 border-b border-[#E3DDD3] dark:border-[#2E2A26] transition-colors">
      <div>
        {/* Quiet 1-line unboxed metadata kicker */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <span
            className={`font-semibold ${
              article.section === 'nepal'
                ? 'text-[#991B1B] dark:text-[#F87171]'
                : 'text-[#1E3A8A] dark:text-[#93C5FD]'
            }`}
          >
            {article.section === 'nepal' ? 'Nepal' : 'International'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{article.sourceName}</span>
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
          className="mt-2 text-left block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
        >
          <h3 className="font-editorial text-xl sm:text-[22px] font-semibold leading-[1.45] text-[#1C1917] dark:text-[#F4F1EA] group-hover:text-[#991B1B] dark:group-hover:text-[#F87171] transition-colors headline-balance">
            {article.title}
          </h3>
          {article.titleNe && (
            <p className="mt-1 text-base font-medium leading-relaxed text-[#44403C] dark:text-[#D6D3D1]">
              {article.titleNe}
            </p>
          )}
        </button>

        {/* Concise Deck */}
        <p className="mt-3 text-[15px] leading-[1.75] text-[#44403C] dark:text-[#D6D3D1] line-clamp-3">
          {article.summary}
        </p>

        {/* Academic takeaway if present */}
        {article.academicTakeaway && (
          <p className="mt-2.5 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            <span className="font-semibold text-[#1C1917] dark:text-[#E7E5E4]">Study Angle: </span>
            {article.academicTakeaway}
          </p>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpen(article)}
            className="min-h-[40px] px-1 text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] underline decoration-[#D6CEBE] dark:decoration-[#57534E] underline-offset-4 hover:decoration-[#991B1B] transition-colors whitespace-nowrap"
          >
            Read Dispatch ({article.readTimeMinutes} min)
          </button>

          {safeExternalUrl && (
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 min-h-[40px] px-1 text-xs text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F4F1EA] transition-colors whitespace-nowrap"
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#E3DDD3] dark:border-[#2E2A26] text-[#44403C] dark:text-[#D6D3D1] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
        >
          {isSaved ? (
            <>
              <BookmarkCheck className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#60A5FA]" aria-hidden="true" />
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
