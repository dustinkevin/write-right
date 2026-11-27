import { AlertCircle, HelpCircle, Languages, Lightbulb, Sparkles } from 'lucide-react';
import type { CoachFeedback, HintStep as HintStepNum, KoreanTranslation } from '../types.ts';
import { HighlightedDraft } from './HighlightedDraft.tsx';

interface HintStepProps {
  draft: string;
  feedback: CoachFeedback | null;
  loading: boolean;
  currentHintStep: HintStepNum;
  koreanTranslation: KoreanTranslation | null;
  showKorean: boolean;
  translating: boolean;
  onUnlockHint2: () => void;
  onUnlockHint3: () => void;
  onToggleKorean: () => void;
}

export function HintStep({
  draft,
  feedback,
  loading,
  currentHintStep,
  koreanTranslation,
  showKorean,
  translating,
  onUnlockHint2,
  onUnlockHint3,
  onToggleKorean,
}: HintStepProps) {
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-base font-semibold text-slate-900">Coach Right is reading your draft...</p>
        <p className="text-sm text-slate-600">Finding one helpful point for you to check.</p>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600">
        Go back to Draft and write a few sentences to get a hint from Coach Right.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Student's Draft with One Highlighted Part */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-blue-700">Step 3 · Hint</p>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">Your Paragraph</h1>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
            Focus Here
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <HighlightedDraft text={draft} targetSpan={feedback.targetSpan} />
        </div>

        <p className="text-xs text-slate-500">
          Hint Ladder: Hint {currentHintStep} of 3 · Model paragraphs appear only on Step 5 (Finish).
        </p>
      </section>

      {/* Coach Right Feedback Card */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Coach Right</h2>
            <p className="text-xs text-slate-500">
              One specific praise · One point to fix · One question
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleKorean}
            disabled={translating}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Languages className="w-4 h-4 text-blue-700" />
            <span>{translating ? '번역 중...' : showKorean ? '한국어 닫기' : '한국어 도움'}</span>
          </button>
        </div>

        {feedback.isFallback && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            Coach Right could not reach the server right now, so here is a prepared practice hint. Your writing is kept safe.
          </div>
        )}

        {/* Strict 3-Part Message: Praise -> Fix -> Question */}
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Praise</span>
            </p>
            <p className="text-sm sm:text-base text-slate-900 font-medium">{feedback.praise}</p>
            {showKorean && koreanTranslation?.praiseKo && (
              <p className="text-xs text-emerald-900 pt-1">{koreanTranslation.praiseKo}</p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1">
            <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fix (Hint 1 · Highlighted Part)</span>
            </p>
            <p className="text-sm sm:text-base text-slate-900 font-medium">{feedback.fix}</p>
            {showKorean && koreanTranslation?.fixKo && (
              <p className="text-xs text-amber-950 pt-1">{koreanTranslation.fixKo}</p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
            <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Question</span>
            </p>
            <p className="text-sm sm:text-base text-slate-900 font-medium">{feedback.question}</p>
            {showKorean && koreanTranslation?.questionKo && (
              <p className="text-xs text-blue-950 pt-1">{koreanTranslation.questionKo}</p>
            )}
          </div>
        </div>

        {/* Hint Ladder (Hint 2 & Hint 3) */}
        <div className="pt-2 space-y-3 border-t border-slate-100">
          {currentHintStep >= 2 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-xs font-bold text-slate-700">Hint 2 · Guiding Question</p>
              <p className="text-sm text-slate-900">{feedback.hint2Question}</p>
              {showKorean && koreanTranslation?.hint2Ko && (
                <p className="text-xs text-slate-600 pt-1">{koreanTranslation.hint2Ko}</p>
              )}
            </div>
          )}

          {currentHintStep >= 3 && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-xs font-bold text-slate-700">
                Hint 3 · Similar Example (Different Sentence)
              </p>
              <p className="text-sm font-medium text-slate-900">{feedback.hint3Example}</p>
              {showKorean && koreanTranslation?.hint3Ko && (
                <p className="text-xs text-slate-600 pt-1">{koreanTranslation.hint3Ko}</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {currentHintStep === 1 && (
              <button
                type="button"
                onClick={onUnlockHint2}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                Need Hint 2? (Explain with a question)
              </button>
            )}
            {currentHintStep === 2 && (
              <button
                type="button"
                onClick={onUnlockHint3}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                Need Hint 3? (See a different example)
              </button>
            )}
          </div>
        </div>

        {feedback.uncertainNote && (
          <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
            {feedback.uncertainNote}
          </p>
        )}

        {/* Mandatory "AI can be wrong" Notice */}
        <div className="flex items-start gap-2 pt-1 text-xs text-slate-500">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            AI can be wrong. If you are not sure, check an English dictionary or your textbook.
          </span>
        </div>
      </section>
    </div>
  );
}
