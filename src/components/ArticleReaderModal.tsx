import {useEffect, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {Bookmark, BookmarkCheck, Check, Copy, ExternalLink, X} from 'lucide-react';
import type {NewsArticle, StudyNote} from '../types/news';
import {
  formatApaCitation,
  formatBluebookCitation,
  formatOscolaCitation,
  isSafeHttpUrl,
} from '../utils/citations';
import {getDualDateInfo} from '../utils/bikramSambat';

interface ArticleReaderModalProps {
  article: NewsArticle | null;
  isSaved: boolean;
  existingNote?: StudyNote;
  onClose: () => void;
  onToggleSave: (article: NewsArticle) => void;
  onSaveNote: (article: NewsArticle, noteText: string) => Promise<void>;
}

export function ArticleReaderModal({
  article,
  isSaved,
  existingNote,
  onClose,
  onToggleSave,
  onSaveNote,
}: ArticleReaderModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [citationStyle, setCitationStyle] = useState<'bluebook' | 'apa' | 'oscola'>('bluebook');
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    setNoteText(existingNote?.note ?? '');
    setNoteStatus('idle');
    setCopiedCitation(false);
  }, [article?.id, existingNote?.note]);

  useEffect(() => {
    if (!article) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [article, onClose]);

  const dualPubDate = article ? getDualDateInfo(new Date(article.publishedAt)) : null;
  const safeExternalUrl = article && isSafeHttpUrl(article.sourceUrl) ? article.sourceUrl : undefined;
  const paragraphs = article
    ? article.body
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const citationText = article
    ? citationStyle === 'bluebook'
      ? formatBluebookCitation(article)
      : citationStyle === 'apa'
        ? formatApaCitation(article)
        : formatOscolaCitation(article)
    : '';

  const handleCopyCitation = async () => {
    if (!citationText) return;
    try {
      await navigator.clipboard.writeText(citationText);
      setCopiedCitation(true);
      setTimeout(() => setCopiedCitation(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSaveStudyNote = async () => {
    if (!article || !noteText.trim()) return;
    setNoteStatus('saving');
    await onSaveNote(article, noteText.trim());
    setNoteStatus('saved');
    setTimeout(() => setNoteStatus('idle'), 2000);
  };

  return (
    <AnimatePresence>
      {article && dualPubDate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={article.title}
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.2}}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          {/* Right Slide-Over Reader Pane */}
          <motion.aside
            initial={prefersReducedMotion ? {opacity: 0} : {x: '100%'}}
            animate={prefersReducedMotion ? {opacity: 1} : {x: 0}}
            exit={prefersReducedMotion ? {opacity: 0} : {x: '100%'}}
            transition={{duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 w-full sm:max-w-2xl h-full overflow-y-auto border-l border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FAF9F6] dark:bg-[#151412] text-[#1C1917] dark:text-[#F4F1EA] shadow-2xl"
          >
            {/* Sticky Reader Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 border-b border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FAF9F6]/95 dark:bg-[#151412]/95 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] min-w-0">
                <span
                  className={`font-semibold whitespace-nowrap ${
                    article.section === 'nepal'
                      ? 'text-[#991B1B] dark:text-[#F87171]'
                      : 'text-[#2C4A6E] dark:text-[#93C5FD]'
                  }`}
                >
                  {article.section === 'nepal' ? 'नेपाल समाचार' : 'International News'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{article.category}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSave(article)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] hover:border-[#2C4A6E] transition-colors whitespace-nowrap"
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck
                        className="w-3.5 h-3.5 text-[#2C4A6E] dark:text-[#93C5FD]"
                        aria-hidden="true"
                      />
                      Saved Offline
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      Save Offline
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close slide-over reader"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md border border-[#E3DDD3] dark:border-[#2E2A26] hover:bg-[#F3EFE7] dark:hover:bg-[#24211E] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Article Reading Body */}
            <div className="px-6 sm:px-10 py-8 max-w-2xl mx-auto">
              <h1 className="font-editorial text-2xl sm:text-4xl font-bold leading-[1.3] text-[#1C1917] dark:text-[#F4F1EA] headline-balance">
                {article.title}
              </h1>

              {article.titleNe && (
                <p className="mt-2.5 text-lg sm:text-xl font-medium leading-relaxed text-[#44403C] dark:text-[#D6D3D1]">
                  {article.titleNe}
                </p>
              )}

              <div className="mt-5 pb-5 border-b border-[#E3DDD3] dark:border-[#2E2A26] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span className="font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                  {article.sourceName}
                </span>
                {article.author && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>By {article.author}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-tabular">{dualPubDate.bsFormattedEn}</span>
                <span aria-hidden="true">/</span>
                <span className="font-tabular">{dualPubDate.adFormatted}</span>
                <span aria-hidden="true">·</span>
                <span className="font-tabular">{article.readTimeMinutes} min read</span>
              </div>

              {article.legalReference && (
                <div className="mt-5 py-2.5 px-3.5 rounded-md bg-[#F3EFE7] dark:bg-[#1F1D1A] border border-[#E3DDD3] dark:border-[#2E2A26] text-xs">
                  <span className="font-semibold text-[#2C4A6E] dark:text-[#93C5FD]">
                    Gazette / Legal Reference:{' '}
                  </span>
                  <span className="font-tabular text-[#1C1917] dark:text-[#F4F1EA]">
                    {article.legalReference}
                  </span>
                </div>
              )}

              <div className="mt-7 space-y-5 text-[16px] leading-[1.85] text-[#292524] dark:text-[#E7E5E4]">
                {paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0 && article.isManual && !/[\u0900-\u097F]/.test(para[0] || '')
                        ? 'first-letter:text-5xl first-letter:font-editorial first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>

              {article.academicTakeaway && (
                <div className="mt-8 p-4 rounded-lg border border-[#D6CEBE] dark:border-[#3A3530] bg-[#F3EFE7]/70 dark:bg-[#1E1C19]">
                  <p className="text-xs uppercase tracking-wider font-semibold text-[#991B1B] dark:text-[#F87171]">
                    Academic &amp; Policy Takeaway
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#292524] dark:text-[#E7E5E4]">
                    {article.academicTakeaway}
                  </p>
                </div>
              )}

              {safeExternalUrl && (
                <div className="mt-6">
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md border border-[#1C1917] dark:border-[#F4F1EA] text-[#1C1917] dark:text-[#F4F1EA] hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F4F1EA] dark:hover:text-[#121110] transition-colors"
                  >
                    Read Full Original Dispatch at {article.sourceName}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}

              {/* Academic Study Tools */}
              <div className="mt-10 pt-6 border-t border-[#E3DDD3] dark:border-[#2E2A26] space-y-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                      Academic Citation Generator
                    </h2>
                    <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#F3EFE7] dark:bg-[#24211E]">
                      {(['bluebook', 'apa', 'oscola'] as const).map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setCitationStyle(style)}
                          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors uppercase ${
                            citationStyle === style
                              ? 'bg-[#FFFFFF] dark:bg-[#151412] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                              : 'text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-3 p-3 rounded-md border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#1C1A18]">
                    <p className="text-xs font-tabular leading-relaxed text-[#44403C] dark:text-[#D6D3D1] break-words">
                      {citationText}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyCitation}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded border border-[#D6CEBE] dark:border-[#3A3530] hover:border-[#2C4A6E] transition-colors shrink-0"
                    >
                      {copiedCitation ? (
                        <>
                          <Check
                            className="w-3.5 h-3.5 text-[#14532D] dark:text-[#4ADE80]"
                            aria-hidden="true"
                          />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="study-margin-note"
                    className="block text-sm font-semibold text-[#1C1917] dark:text-[#F4F1EA]"
                  >
                    Personal Study Note (Saved Offline)
                  </label>
                  <textarea
                    id="study-margin-note"
                    rows={3}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Write a constitutional analysis, exam takeaway, or case connection..."
                    className="mt-2 w-full rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F4F1EA] placeholder:text-[#78716C] focus:outline-none focus:border-[#2C4A6E]"
                  />
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Stored locally in your browser&apos;s offline vault.
                    </span>
                    <button
                      type="button"
                      onClick={handleSaveStudyNote}
                      disabled={!noteText.trim() || noteStatus === 'saving'}
                      className="px-4 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[#2C4A6E] dark:bg-[#2563EB] text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                    >
                      {noteStatus === 'saved' ? 'Note Saved' : 'Save Note'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
