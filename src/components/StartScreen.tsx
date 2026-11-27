import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, BookOpen, LogIn, ShieldAlert } from 'lucide-react';
import type { SupportLevel, TopicItem } from '../types.ts';

interface StartScreenProps {
  user: User | null;
  level: SupportLevel;
  topics: TopicItem[];
  selectedTopic: TopicItem;
  hasInProgressDraft: boolean;
  onSelectTopic: (topic: TopicItem) => void;
  onStartWriting: () => void;
  onResumeWriting: () => void;
  onSignIn: () => void;
  onOpenRecords: () => void;
  authBusy: boolean;
  authError: string | null;
}

const LEVEL_DESCRIPTIONS: Record<SupportLevel, { title: string; detail: string }> = {
  1: {
    title: 'Level 1 · Sentence Frames',
    detail: 'Sentence starters and guiding questions help you build each sentence.',
  },
  2: {
    title: 'Level 2 · Keyword Hints',
    detail: 'Useful keywords and guiding questions help you write on your own.',
  },
  3: {
    title: 'Level 3 · Independent Writing',
    detail: 'Write freely without sentence frames and polish with Coach Right.',
  },
};

export function StartScreen({
  user,
  level,
  topics,
  selectedTopic,
  hasInProgressDraft,
  onSelectTopic,
  onStartWriting,
  onResumeWriting,
  onSignIn,
  onOpenRecords,
  authBusy,
  authError,
}: StartScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Hero + Start Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              CEFR A2 English Writing Coach · 5 Steps
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              Write Right!
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Plan your ideas, write a short 5–6 sentence paragraph, get one helpful hint from Coach
              Right, and improve your writing by yourself.
            </p>

            {/* Student Account Status */}
            <div className="pt-2">
              {user ? (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Welcome, {user.displayName || 'Student'}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {LEVEL_DESCRIPTIONS[level].title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenRecords}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    View My Records
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Sign in with Google to save your work
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      You can practice right away or sign in now to keep your records.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authBusy}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4 text-blue-700" />
                    <span>{authBusy ? 'Signing in...' : 'Google Login'}</span>
                  </button>
                </div>
              )}

              {authError && (
                <p className="mt-2 text-xs font-medium text-red-700" role="alert">
                  {authError}
                </p>
              )}
            </div>
          </div>

          {/* Privacy Rule Notice (Required on Start Screen) */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              <span className="font-semibold">Privacy Rule:</span> Do not write your real name,
              school name, phone number, or home address in your paragraph.
            </div>
          </div>
        </div>

        {/* Desk Illustration Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[210px] bg-slate-100">
            {!imgFailed ? (
              <img
                src="/src/assets/images/coach_right_desk_1795741920992.jpg"
                alt="Open English composition notebook, pen, and owl bookmark on a study desk"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-blue-50">
                <BookOpen className="w-10 h-10 text-blue-700 mb-2" />
                <p className="text-sm font-semibold text-slate-800">Coach Right Writing Studio</p>
              </div>
            )}
          </div>
          <div className="p-4 sm:p-5 border-t border-slate-200 bg-white">
            <p className="text-xs font-semibold text-slate-500">5-Step Learning Path</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              1. Plan · 2. Draft · 3. Hint · 4. Rewrite · 5. Finish
            </p>
          </div>
        </div>
      </section>

      {/* Writing Topic Card + Start CTA */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Choose a Writing Topic</h2>
            <p className="text-sm text-slate-600 mt-1">
              Current Level: <span className="font-semibold text-slate-900">Level {level}</span> —{' '}
              {LEVEL_DESCRIPTIONS[level].detail}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topics.map((topic) => {
            const isSelected = topic.id === selectedTopic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onSelectTopic(topic)}
                className={`text-left p-4 rounded-xl border transition-colors min-h-[76px] cursor-pointer ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-slate-900">{topic.title}</span>
                  <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                    {topic.titleKo}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{topic.prompt}</p>
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
          {hasInProgressDraft && (
            <button
              type="button"
              onClick={onResumeWriting}
              className="min-h-[48px] px-6 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Continue Current Draft
            </button>
          )}
          <button
            type="button"
            onClick={onStartWriting}
            className="min-h-[48px] px-8 py-3 rounded-xl bg-blue-700 text-white text-base font-semibold hover:bg-blue-800 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Start</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </main>
  );
}
