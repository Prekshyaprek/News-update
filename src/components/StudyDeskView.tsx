import {useEffect, useState} from 'react';
import {Award, BookOpen, CheckCircle2, RotateCcw, Trash2, XCircle} from 'lucide-react';
import type {DailyQuizQuestion, NewsArticle, StudyNote} from '../types/news';

const STUDY_COVER = '/src/assets/images/study_desk_cover_1796101661549.jpg';

interface StudyDeskViewProps {
  savedArticles: NewsArticle[];
  studyNotes: StudyNote[];
  quizQuestions: DailyQuizQuestion[];
  onOpenArticle: (article: NewsArticle) => void;
  onRemoveSaved: (article: NewsArticle) => void;
  onDeleteNote: (noteId: string) => void;
}

export function StudyDeskView({
  savedArticles,
  studyNotes,
  quizQuestions,
  onOpenArticle,
  onRemoveSaved,
  onDeleteNote,
}: StudyDeskViewProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizScoreSaved, setQuizScoreSaved] = useState(false);
  const [streakCount, setStreakCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('hd_quiz_streak') || '0');
    } catch {
      return 0;
    }
  });
  const [totalPoints, setTotalPoints] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('hd_quiz_points') || '0');
    } catch {
      return 0;
    }
  });

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quizQuestions.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  useEffect(() => {
    if (
      quizQuestions.length > 0 &&
      answeredCount === quizQuestions.length &&
      !quizScoreSaved
    ) {
      const earned = correctCount * 10;
      const nextPoints = totalPoints + earned;
      const nextStreak = correctCount >= Math.ceil(quizQuestions.length / 2) ? streakCount + 1 : 0;
      setTotalPoints(nextPoints);
      setStreakCount(nextStreak);
      setQuizScoreSaved(true);
      try {
        localStorage.setItem('hd_quiz_points', String(nextPoints));
        localStorage.setItem('hd_quiz_streak', String(nextStreak));
      } catch {
        // ignore
      }
    }
  }, [answeredCount, correctCount, quizQuestions.length, quizScoreSaved, streakCount, totalPoints]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (selectedAnswers[questionId] !== undefined) return;
    setSelectedAnswers((prev) => ({...prev, [questionId]: optionIdx}));
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizScoreSaved(false);
  };

  const handleExportNotes = () => {
    const lines = [
      '# The Himalayan Dispatch — Study Notes',
      `Exported: ${new Date().toLocaleString()}`,
      '',
      ...studyNotes.map(
        (n) =>
          `## ${n.articleTitle}\nSection: ${n.section === 'nepal' ? 'Nepal News' : 'International News'} · ${n.category}\nUpdated: ${new Date(n.updatedAt).toLocaleString()}\n\n${n.note}\n`,
      ),
    ];
    const blob = new Blob([lines.join('\n')], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `himalayan-dispatch-notes-${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-8 space-y-12">
      {/* Header Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-8 border-b border-[#E3DDD3] dark:border-[#2E2A26]">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
              Academic &amp; Offline Reading Companion
            </p>
            <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
              Study Desk &amp; Offline Vault
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#44403C] dark:text-[#D6D3D1] max-w-2xl">
              Save Nepal Gazette, parliamentary, and international law dispatches for zero-connectivity
              reading, keep margin annotations in IndexedDB, and sharpen current-affairs recall with
              today&apos;s interactive briefing quiz.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-[#E3DDD3] dark:border-[#2E2A26]">
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Saved Offline</p>
              <p className="mt-1 font-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                {savedArticles.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Study Notes</p>
              <p className="mt-1 font-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                {studyNotes.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Quiz Score / Streak</p>
              <p className="mt-1 font-tabular text-2xl font-bold text-[#991B1B] dark:text-[#F87171]">
                {totalPoints} pts · {streakCount}d
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-lg bg-[#EBE6DF] dark:bg-[#1C1A18]">
          <img
            src={STUDY_COVER}
            alt="Law books and broadsheet newspaper on a walnut study desk"
            className="w-full h-56 lg:h-full object-cover"
          />
        </div>
      </div>

      {/* Daily Academic Pulse Quiz */}
      <section aria-labelledby="quiz-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3DDD3] dark:border-[#2E2A26]">
          <div>
            <h2
              id="quiz-heading"
              className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]"
            >
              Daily Academic Pulse Quiz
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
              Built live from today&apos;s Nepal and International dispatches to test policy, law, and desk awareness.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {answeredCount > 0 && (
              <span className="font-tabular text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                Score: {correctCount} / {quizQuestions.length}
              </span>
            )}
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] hover:border-[#1E3A8A] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retake
            </button>
          </div>
        </div>

        {quizQuestions.length === 0 ? (
          <p className="mt-4 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Quiz questions populate automatically once RSS headlines finish syncing.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {quizQuestions.map((q, idx) => {
              const picked = selectedAnswers[q.id];
              const isAnswered = picked !== undefined;
              return (
                <div
                  key={q.id}
                  className="p-5 rounded-lg border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715]"
                >
                  <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <span className="font-tabular font-semibold text-[#991B1B] dark:text-[#F87171]">
                      Question {String(idx + 1).padStart(2, '0')}
                    </span>
                    {isAnswered && (
                      <span className="inline-flex items-center gap-1 font-medium">
                        {picked === q.correctIndex ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#14532D] dark:text-[#4ADE80]" />
                            Correct (+10 pts)
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-[#991B1B] dark:text-[#F87171]" />
                            Review
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#1C1917] dark:text-[#F4F1EA]">
                    {q.prompt}
                  </p>

                  <div className="mt-4 space-y-2">
                    {q.options.map((option, optIdx) => {
                      let stateStyle =
                        'border-[#E3DDD3] dark:border-[#2E2A26] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA]';
                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          stateStyle =
                            'border-[#14532D] bg-[#14532D]/10 dark:border-[#4ADE80] dark:bg-[#4ADE80]/10 font-semibold';
                        } else if (optIdx === picked) {
                          stateStyle =
                            'border-[#991B1B] bg-[#991B1B]/10 dark:border-[#F87171] dark:bg-[#F87171]/10';
                        } else {
                          stateStyle = 'border-[#E3DDD3] dark:border-[#2E2A26] opacity-60';
                        }
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`w-full text-left px-3.5 py-2.5 min-h-[44px] text-xs rounded-md border transition-colors ${stateStyle}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <p className="mt-3 pt-3 border-t border-[#E3DDD3] dark:border-[#2E2A26] text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                      <Award className="w-3.5 h-3.5 inline mr-1 text-[#1E3A8A] dark:text-[#93C5FD]" />
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Offline Vault & Personal Study Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section aria-labelledby="offline-vault-heading" className="lg:col-span-7">
          <h2
            id="offline-vault-heading"
            className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA] pb-3 border-b border-[#E3DDD3] dark:border-[#2E2A26]"
          >
            Offline Reading Vault
          </h2>

          {savedArticles.length === 0 ? (
            <div className="mt-4 p-6 rounded-lg border border-dashed border-[#D6CEBE] dark:border-[#3A3530] text-sm text-[#57534E] dark:text-[#A8A29E]">
              No articles saved yet. Tap <strong>Save Offline</strong> on any Nepal or International story to store it locally for zero-connectivity reading.
            </div>
          ) : (
            <div className="divide-y divide-[#E3DDD3] dark:divide-[#2E2A26]">
              {savedArticles.map((art) => (
                <div key={art.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <span className="font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                        {art.section === 'nepal' ? 'Nepal' : 'International'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{art.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{art.sourceName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(art)}
                      className="mt-1 text-left font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#F4F1EA] hover:text-[#991B1B] dark:hover:text-[#F87171] transition-colors"
                    >
                      {art.title}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveSaved(art)}
                    aria-label={`Remove ${art.title} from offline vault`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#78716C] hover:text-[#991B1B] transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="study-notes-heading" className="lg:col-span-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E3DDD3] dark:border-[#2E2A26]">
            <h2
              id="study-notes-heading"
              className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA]"
            >
              Margin Notes
            </h2>
            {studyNotes.length > 0 && (
              <button
                type="button"
                onClick={handleExportNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] hover:border-[#1E3A8A] transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Export Markdown
              </button>
            )}
          </div>

          {studyNotes.length === 0 ? (
            <div className="mt-4 p-6 rounded-lg border border-dashed border-[#D6CEBE] dark:border-[#3A3530] text-sm text-[#57534E] dark:text-[#A8A29E]">
              Open any article and add a personal study note or legal citation note. Everything stays available offline.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {studyNotes.map((note) => (
                <div
                  key={note.id}
                  className="p-4 rounded-lg border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FFFFFF] dark:bg-[#191715]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                      {note.articleTitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="Delete study note"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#78716C] hover:text-[#991B1B] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#292524] dark:text-[#E7E5E4] whitespace-pre-wrap">
                    {note.note}
                  </p>
                  <p className="mt-2 text-[11px] font-tabular text-[#78716C]">
                    {note.category} · {new Date(note.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
