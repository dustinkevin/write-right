import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Eye, LogIn, Search } from 'lucide-react';
import type { WritingRecord } from '../types.ts';

interface RecordsViewProps {
  mode: 'student' | 'teacher';
  user: User | null;
  records: WritingRecord[];
  loading: boolean;
  error: string | null;
  onSignIn: () => void;
  onStartNew: () => void;
  authBusy?: boolean;
  authError?: string | null;
}

export function RecordsView({
  mode,
  user,
  records,
  loading,
  error,
  onSignIn,
  onStartNew,
  authBusy = false,
  authError = null,
}: RecordsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!user) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'teacher' ? 'Teacher View' : 'My Records'}
          </h1>
          <p className="text-sm text-slate-600">
            Please sign in with Google to view your saved writing records.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            <span>{authBusy ? 'Signing in...' : 'Google Login'}</span>
          </button>
          {authError && (
            <p className="text-xs font-medium text-red-700 leading-relaxed max-w-md mx-auto" role="alert">
              {authError}
            </p>
          )}
        </div>
      </main>
    );
  }

  const filtered = records.filter((rec) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      rec.studentName.toLowerCase().includes(q) ||
      rec.topic.toLowerCase().includes(q) ||
      rec.date.toLowerCase().includes(q)
    );
  });

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {mode === 'teacher' ? 'Teacher View · All Student Records' : 'My Records'}
            </h1>
            {mode === 'teacher' && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 border border-slate-200 bg-slate-50 px-2 py-0.5 rounded-md">
                <Eye className="w-3.5 h-3.5" />
                Read-Only
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'teacher'
              ? 'Read-only log of all students’ completed drafts, final revisions, and AI hints used.'
              : 'Your saved paragraphs, before-and-after edits, and reflections.'}
          </p>
        </div>

        {mode === 'student' && (
          <button
            type="button"
            onClick={onStartNew}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Writing
          </button>
        )}
      </div>

      {records.length > 0 && (
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              mode === 'teacher'
                ? 'Filter by student name, topic, or date...'
                : 'Filter by topic or date...'
            }
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          Could not load records right now. Please check your connection or permissions.
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
          Loading records...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">No saved records yet</p>
          <p className="text-sm text-slate-600">
            {mode === 'teacher'
              ? 'Records will appear here once students complete Step 5 and click Save.'
              : 'Complete the 5 writing steps and tap Save on Step 5 to see your record here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => {
            const isOpen = expandedId === rec.id || mode === 'teacher';
            const hintList =
              rec.hintLevelsUsed.length > 0
                ? `${rec.hintsUsedCount} (Hint ${rec.hintLevelsUsed.join(', Hint ')})`
                : `${rec.hintsUsedCount}`;

            return (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">{rec.topic}</h2>
                    <p className="text-xs text-slate-600 mt-1 tabular-nums">
                      {rec.studentName} · {rec.date} · Level {rec.level} · Hints used: {hintList}
                    </p>
                  </div>
                  {mode === 'student' && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {isOpen ? 'Hide Details' : 'View Details'}
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <p className="text-xs font-bold text-slate-600">First Draft</p>
                        <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {rec.originalDraft}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1">
                        <p className="text-xs font-bold text-emerald-800">Final Text</p>
                        <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-wrap">
                          {rec.finalParagraph}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs font-bold text-slate-600">Student Reflection</p>
                      <p className="text-sm text-slate-800 mt-1">{rec.reflection}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
