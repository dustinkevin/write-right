import { useRef } from 'react';
import { Languages, ShieldAlert } from 'lucide-react';
import type { PlanNotes, SupportLevel, TopicItem } from '../types.ts';
import { countSentences, countWords } from '../utils/wordDiff.ts';

interface DraftStepProps {
  topic: TopicItem;
  level: SupportLevel;
  planNotes: PlanNotes;
  draft: string;
  privacyWarning: string | null;
  languageWarning: string | null;
  onChangeDraft: (nextDraft: string) => void;
}

export function DraftStep({
  topic,
  level,
  planNotes,
  draft,
  privacyWarning,
  languageWarning,
  onChangeDraft,
}: DraftStepProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const words = countWords(draft);
  const sentences = countSentences(draft);

  const insertTextAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      const separator = draft && !draft.endsWith(' ') && !draft.endsWith('\n') ? ' ' : '';
      onChangeDraft(`${draft}${separator}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const needsLeadingSpace = before.length > 0 && !/[\s\n]$/.test(before);
    const needsTrailingSpace = after.length > 0 && !/^[\s.,!?]/.test(after);
    const inserted = `${needsLeadingSpace ? ' ' : ''}${snippet}${needsTrailingSpace ? ' ' : ''}`;
    const nextValue = `${before}${inserted}${after}`;
    onChangeDraft(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const hasPlanNotes =
    planNotes.where.trim() ||
    planNotes.whoWith.trim() ||
    planNotes.whatDid.trim() ||
    planNotes.howWas.trim();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Writing Box */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-blue-700">Step 2 · Draft</p>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">{topic.title}</h1>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            {words} {words === 1 ? 'word' : 'words'} · {sentences}{' '}
            {sentences === 1 ? 'sentence' : 'sentences'}
          </div>
        </div>

        <p className="text-sm text-slate-600">{topic.prompt}</p>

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

        {/_{2,}/.test(draft) && (
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs sm:text-sm text-blue-950">
            <span className="font-semibold">Tip:</span> Fill in every{' '}
            <span className="font-mono">________</span> blank with your own English words before
            getting a hint!
          </div>
        )}

        <label className="block">
          <span className="sr-only">Write your English paragraph</span>
          <textarea
            ref={textareaRef}
            rows={8}
            maxLength={2000}
            value={draft}
            onChange={(e) => onChangeDraft(e.target.value)}
            placeholder="Write your 5–6 sentence paragraph here. Try using and, but, because, or so."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-base text-slate-900 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 resize-y"
          />
        </label>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Goal: 5–6 sentences (about 40–70 words)</span>
          <span className="font-mono tabular-nums">{draft.length}/2000</span>
        </div>
      </div>

      {/* Right Support Column: Scaffolding by Level + Plan Notes */}
      <aside className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              {level === 1 && 'Level 1 Help · Sentence Frames'}
              {level === 2 && 'Level 2 Help · Keyword Hints'}
              {level === 3 && 'Level 3 · Independent Writing'}
            </h2>
          </div>

          {level === 1 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Tap a sentence frame to add it to your draft, then fill in the blanks.
              </p>
              <div className="space-y-2">
                {topic.level1Frames.map((frame, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => insertTextAtCursor(frame)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-sm text-slate-800 transition-colors cursor-pointer"
                  >
                    {frame}
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Guiding Questions</p>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {topic.level1Questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {level === 2 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Tap any keyword to insert it into your paragraph.
              </p>
              <div className="flex flex-wrap gap-2">
                {topic.level2Keywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => insertTextAtCursor(kw)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-400 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Guiding Questions</p>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {topic.level2Questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {level === 3 && (
            <div className="space-y-2">
              <p className="text-sm text-slate-700 leading-relaxed">{topic.level3Guide}</p>
              <p className="text-xs text-slate-500">
                Tip: Connect your ideas with <span className="font-semibold">and</span>,{' '}
                <span className="font-semibold">but</span>,{' '}
                <span className="font-semibold">because</span>, and{' '}
                <span className="font-semibold">so</span>.
              </p>
            </div>
          )}
        </div>

        {hasPlanNotes && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Your Step 1 Plan Notes</h2>
            <dl className="space-y-1.5 text-xs">
              {planNotes.where.trim() && (
                <div>
                  <dt className="font-semibold text-slate-500 inline">Where: </dt>
                  <dd className="text-slate-800 inline">{planNotes.where}</dd>
                </div>
              )}
              {planNotes.whoWith.trim() && (
                <div>
                  <dt className="font-semibold text-slate-500 inline">Who with: </dt>
                  <dd className="text-slate-800 inline">{planNotes.whoWith}</dd>
                </div>
              )}
              {planNotes.whatDid.trim() && (
                <div>
                  <dt className="font-semibold text-slate-500 inline">What did you do: </dt>
                  <dd className="text-slate-800 inline">{planNotes.whatDid}</dd>
                </div>
              )}
              {planNotes.howWas.trim() && (
                <div>
                  <dt className="font-semibold text-slate-500 inline">How was it: </dt>
                  <dd className="text-slate-800 inline">{planNotes.howWas}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </aside>
    </div>
  );
}
