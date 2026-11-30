import { AlertCircle, CheckCircle2, Languages, RefreshCw, ShieldAlert } from 'lucide-react';
import type { CoachFeedback, HintStep as HintStepNum, KoreanTranslation, SupportLevel } from '../types.ts';
import { countSentences, countWords } from '../utils/wordDiff.ts';
import { HighlightedDraft } from './HighlightedDraft.tsx';

interface RewriteStepProps {
  originalDraft: string;
  rewrittenDraft: string;
  feedback: CoachFeedback | null;
  rewriteFeedback: CoachFeedback | null;
  rewriteAttempts: number;
  fixedOnRewrite: boolean;
  hasCheckedLatestEdit: boolean;
  checking: boolean;
  privacyWarning: string | null;
  languageWarning: string | null;
  currentHintStep: HintStepNum;
  level: SupportLevel;
  recommendedNextLevel: SupportLevel;
  koreanTranslation: KoreanTranslation | null;
  showKorean: boolean;
  translating: boolean;
  onChangeRewrite: (text: string) => void;
  onCheckRewrite: () => void;
  onUnlockHint2: () => void;
  onUnlockHint3: () => void;
  onToggleKorean: () => void;
}

export function RewriteStep({
  originalDraft,
  rewrittenDraft,
  feedback,
  rewriteFeedback,
  rewriteAttempts,
  fixedOnRewrite,
  hasCheckedLatestEdit,
  checking,
  privacyWarning,
  languageWarning,
  currentHintStep,
  level,
  recommendedNextLevel,
  koreanTranslation,
  showKorean,
  translating,
  onChangeRewrite,
  onCheckRewrite,
  onUnlockHint2,
  onUnlockHint3,
  onToggleKorean,
}: RewriteStepProps) {
  const activeFeedback = rewriteFeedback || feedback;
  const words = countWords(rewrittenDraft);
  const sentences = countSentences(rewrittenDraft);
  const hasChangedFromOriginal = rewrittenDraft.trim() !== originalDraft.trim();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left/Main: Rewrite Editor */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-blue-700">Step 4 · Rewrite</p>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">
              Fix Your Writing Yourself
            </h1>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            {words} {words === 1 ? 'word' : 'words'} · {sentences}{' '}
            {sentences === 1 ? 'sentence' : 'sentences'}
          </div>
        </div>

        <p className="text-sm text-slate-600">
          Use Coach Right’s hint to improve the highlighted part in your own words.
        </p>

        {privacyWarning && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3"
          >
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-red-900 leading-relaxed">
              <p className="font-bold">Personal Information Detected</p>
              <p className="mt-0.5">{privacyWarning}</p>
            </div>
          </div>
        )}

        {languageWarning && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3"
          >
            <Languages className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-amber-950 leading-relaxed">
              <p className="font-bold">Write in English (영어로 작성해 주세요)</p>
              <p className="mt-0.5">{languageWarning}</p>
            </div>
          </div>
        )}

        <label className="block">
          <span className="sr-only">Rewrite your English paragraph</span>
          <textarea
            rows={8}
            maxLength={2000}
            value={rewrittenDraft}
            onChange={(e) => onChangeRewrite(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-base text-slate-900 leading-relaxed focus:outline-none focus:bg-white focus:border-blue-600 resize-y"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {!hasChangedFromOriginal
              ? 'Make a real change to fix the highlighted part before checking.'
              : !hasCheckedLatestEdit
                ? 'Tap "Check My Rewrite" so Coach Right can check your change before finishing.'
                : 'Checked! You can revise more or tap Finish.'}
          </span>
          <button
            type="button"
            onClick={onCheckRewrite}
            disabled={checking || !hasChangedFromOriginal}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Check My Rewrite'}</span>
          </button>
        </div>

        {rewriteAttempts > 0 && (
          <div
            className={`p-4 rounded-xl border ${
              fixedOnRewrite
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            {fixedOnRewrite ? (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold">Nice work! You fixed it yourself.</p>
                  <p className="text-xs mt-1">
                    {recommendedNextLevel > level
                      ? `Level Up! Your next topic will start at Level ${recommendedNextLevel}.`
                      : `Your next topic will stay at Level ${recommendedNextLevel}. Tap Finish to compare Before & After.`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-sm">
                <p className="font-bold">Not fixed yet — keep trying!</p>
                <p className="text-xs mt-1">
                  {recommendedNextLevel < level
                    ? `You still need more support on this part. Your next topic will start at Level ${recommendedNextLevel}. You can keep trying or tap Finish.`
                    : 'Check Hint 2 or Hint 3 on the right and revise the highlighted part, then tap Check My Rewrite again.'}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right: Highlight Reference + Coach Right Hint (Model sentence hidden!) */}
      <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Highlighted Part to Check</h2>
          <button
            type="button"
            onClick={onToggleKorean}
            disabled={translating}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Languages className="w-3.5 h-3.5 text-blue-700" />
            <span>{translating ? '번역 중...' : showKorean ? '한국어 닫기' : '한국어 도움'}</span>
          </button>
        </div>

        {activeFeedback && (
          <>
            {activeFeedback.isFallback && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                AI Coach could not reach the server right now, so a basic offline check was used. If you deployed on Vercel, make sure <span className="font-mono font-semibold">GEMINI_API_KEY</span> is added in Vercel Environment Variables.
              </div>
            )}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <HighlightedDraft
                text={rewriteFeedback ? rewrittenDraft : originalDraft}
                targetSpan={activeFeedback.targetSpan}
              />
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <p className="text-xs font-bold text-emerald-800">Praise</p>
                <p className="text-slate-900 mt-0.5">{activeFeedback.praise}</p>
                {showKorean && koreanTranslation?.praiseKo && (
                  <p className="text-xs text-emerald-900 mt-1">{koreanTranslation.praiseKo}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200">
                <p className="text-xs font-bold text-amber-900">Fix</p>
                <p className="text-slate-900 mt-0.5">{activeFeedback.fix}</p>
                {showKorean && koreanTranslation?.fixKo && (
                  <p className="text-xs text-amber-950 mt-1">{koreanTranslation.fixKo}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                <p className="text-xs font-bold text-blue-900">Question</p>
                <p className="text-slate-900 mt-0.5">{activeFeedback.question}</p>
                {showKorean && koreanTranslation?.questionKo && (
                  <p className="text-xs text-blue-950 mt-1">{koreanTranslation.questionKo}</p>
                )}
              </div>

              {currentHintStep >= 2 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-700">Hint 2</p>
                  <p className="text-slate-900 mt-0.5">{activeFeedback.hint2Question}</p>
                  {showKorean && koreanTranslation?.hint2Ko && (
                    <p className="text-xs text-slate-600 mt-1">{koreanTranslation.hint2Ko}</p>
                  )}
                </div>
              )}

              {currentHintStep >= 3 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-700">Hint 3 (Different Example)</p>
                  <p className="text-slate-900 mt-0.5">{activeFeedback.hint3Example}</p>
                  {showKorean && koreanTranslation?.hint3Ko && (
                    <p className="text-xs text-slate-600 mt-1">{koreanTranslation.hint3Ko}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {currentHintStep === 1 && (
                  <button
                    type="button"
                    onClick={onUnlockHint2}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Need Hint 2?
                  </button>
                )}
                {currentHintStep === 2 && (
                  <button
                    type="button"
                    onClick={onUnlockHint3}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Need Hint 3?
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        <div className="flex items-start gap-2 pt-1 text-xs text-slate-500">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>AI can be wrong. Check a dictionary or textbook if you are unsure.</span>
        </div>
      </aside>
    </div>
  );
}
