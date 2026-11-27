import { useState } from 'react';
import type { User } from 'firebase/auth';
import { BookOpenCheck, Check, LogIn, Save } from 'lucide-react';
import type { HintStep, SupportLevel, TopicItem } from '../types.ts';
import { computeWordDiff } from '../utils/wordDiff.ts';

interface FinishStepProps {
  user: User | null;
  topic: TopicItem;
  level: SupportLevel;
  recommendedNextLevel: SupportLevel;
  originalDraft: string;
  finalParagraph: string;
  reflection: string;
  hintLevelsUsed: HintStep[];
  saving: boolean;
  savedRecordId: string | null;
  saveError: string | null;
  onChangeReflection: (text: string) => void;
  onSave: () => void;
  onSignIn: () => void;
  onGoToRecords: () => void;
  authBusy?: boolean;
  authError?: string | null;
}

export function FinishStep({
  user,
  topic,
  level,
  recommendedNextLevel,
  originalDraft,
  finalParagraph,
  reflection,
  hintLevelsUsed,
  saving,
  savedRecordId,
  saveError,
  onChangeReflection,
  onSave,
  onSignIn,
  onGoToRecords,
  authBusy = false,
  authError = null,
}: FinishStepProps) {
  const [showSample, setShowSample] = useState(false);
  const { beforeSegments, afterSegments } = computeWordDiff(originalDraft, finalParagraph);

  const hintSummaryText =
    hintLevelsUsed.length === 0
      ? '0 hints used'
      : `${hintLevelsUsed.length} ${hintLevelsUsed.length === 1 ? 'hint' : 'hints'} used (Hint ${hintLevelsUsed.join(', Hint ')})`;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700">Step 5 · Finish</p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Compare Before &amp; After
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Topic: <span className="font-semibold text-slate-800">{topic.title}</span> · Level{' '}
            <span className="font-mono tabular-nums">{level}</span> → Next Topic Level{' '}
            <span className="font-mono tabular-nums font-semibold text-blue-700">
              {recommendedNextLevel}
            </span>
          </p>
        </div>

        {/* "See a sample" appears ONLY on Step 5 */}
        <button
          type="button"
          onClick={() => setShowSample((prev) => !prev)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpenCheck className="w-4 h-4 text-blue-700" />
          <span>{showSample ? 'Hide sample' : 'See a sample'}</span>
        </button>
      </section>

      {/* Optional Sample Paragraph (Revealed only on Step 5) */}
      {showSample && (
        <section className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 sm:p-6 space-y-2">
          <p className="text-xs font-bold text-blue-900">Sample Paragraph ({topic.title})</p>
          <p className="text-base text-slate-900 leading-relaxed">{topic.sampleParagraph}</p>
        </section>
      )}

      {/* Before / After Side-by-Side Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">Before (First Draft)</h2>
            <span className="text-xs text-slate-500">Removed words marked</span>
          </div>
          <p className="text-base text-slate-800 leading-relaxed">
            {beforeSegments.map((seg, idx) => (
              <span key={idx}>
                {seg.type === 'removed' ? (
                  <span className="bg-red-100 text-red-900 line-through px-1 rounded">
                    {seg.text}
                  </span>
                ) : (
                  seg.text
                )}{' '}
              </span>
            ))}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-emerald-800">After (My Final Writing)</h2>
            <span className="text-xs text-emerald-700 font-medium">New changes highlighted</span>
          </div>
          <p className="text-base text-slate-900 leading-relaxed">
            {afterSegments.map((seg, idx) => (
              <span key={idx}>
                {seg.type === 'added' ? (
                  <mark className="bg-emerald-100 text-emerald-950 font-semibold px-1 rounded">
                    {seg.text}
                  </mark>
                ) : (
                  seg.text
                )}{' '}
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* AI Helped Me With + What I Changed Reflection */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">AI helped me with</h2>
          <p className="text-base font-semibold text-slate-800 tabular-nums">{hintSummaryText}</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Coach Right gave hints only. You revised the sentences by yourself!
          </p>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <label className="block space-y-2">
            <span className="text-sm font-bold text-slate-900 block">
              What I changed (내가 고친 점)
            </span>
            <textarea
              rows={3}
              maxLength={500}
              value={reflection}
              onChange={(e) => onChangeReflection(e.target.value)}
              placeholder='e.g., I changed "make" to "makes" after "it" and added a full reason after "because".'
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
            />
          </label>
        </div>
      </section>

      {/* Save Action */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {!user ? (
          <div className="w-full space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-700">
                Sign in with your Google account to save this writing record to{' '}
                <span className="font-semibold">My Records</span>.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>{authBusy ? 'Signing in...' : 'Google Login to Save'}</span>
              </button>
            </div>
            {authError && (
              <p className="text-xs font-medium text-red-700 leading-relaxed" role="alert">
                {authError}
              </p>
            )}
          </div>
        ) : savedRecordId ? (
          <>
            <div className="flex items-center gap-2 text-emerald-800 text-sm font-semibold">
              <Check className="w-5 h-5" />
              <span>Saved to My Records!</span>
            </div>
            <button
              type="button"
              onClick={onGoToRecords}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open My Records
            </button>
          </>
        ) : (
          <>
            <div className="text-sm text-slate-600">
              {saveError ? (
                <span className="text-red-700 font-medium">{saveError}</span>
              ) : (
                <span>Write a short reflection above, then tap Save.</span>
              )}
            </div>
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !reflection.trim()}
              className="min-h-[48px] px-7 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </>
        )}
      </section>
    </div>
  );
}
