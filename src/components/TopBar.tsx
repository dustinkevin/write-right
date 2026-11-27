import type { User } from 'firebase/auth';
import { Home, LogIn, LogOut } from 'lucide-react';
import { isTeacherEmail } from '../config/teacher.ts';
import type { AppScreen, SupportLevel } from '../types.ts';

interface TopBarProps {
  screen: AppScreen;
  level: SupportLevel;
  user: User | null;
  onGoHome: () => void;
  onNavigate: (screen: 'start' | 'records' | 'teacher') => void;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

const STEPS: { id: AppScreen; num: number; label: string }[] = [
  { id: 'plan', num: 1, label: 'Plan' },
  { id: 'draft', num: 2, label: 'Draft' },
  { id: 'hint', num: 3, label: 'Hint' },
  { id: 'rewrite', num: 4, label: 'Rewrite' },
  { id: 'finish', num: 5, label: 'Finish' },
];

export function TopBar({
  screen,
  level,
  user,
  onGoHome,
  onNavigate,
  onSignIn,
  onSignOut,
  authBusy,
}: TopBarProps) {
  const isWorkflowStep =
    screen === 'plan' ||
    screen === 'draft' ||
    screen === 'hint' ||
    screen === 'rewrite' ||
    screen === 'finish';

  const showTeacherTab = isTeacherEmail(user?.email);

  if (isWorkflowStep) {
    const activeStepIndex = STEPS.findIndex((s) => s.id === screen);
    const activeStep = STEPS[activeStepIndex];

    return (
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Upper left: Home button */}
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Go to Home screen"
            className="min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span className="hidden xs:inline sm:inline">Home</span>
          </button>

          {/* Center: Progress bar (Steps 1-5) */}
          <nav aria-label="Writing steps" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {STEPS.map((step, idx) => {
              const isCurrent = step.id === screen;
              const isDone = idx < activeStepIndex;
              return (
                <div key={step.id} className="flex items-center gap-1 sm:gap-2 shrink-0">
                  <div
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-blue-700 text-white'
                        : isDone
                          ? 'bg-slate-100 text-slate-800'
                          : 'text-slate-400'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{step.num}</span>
                    <span className={isCurrent ? 'inline' : 'hidden md:inline'}>
                      {step.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <span className="text-slate-300 text-xs select-none" aria-hidden="true">
                      /
                    </span>
                  )}
                </div>
              );
            })}
            <span className="sr-only">
              Step {activeStep?.num} of 5: {activeStep?.label}
            </span>
          </nav>

          {/* Upper right: Current level badge */}
          <div
            className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 tabular-nums"
            title={`Current support level: Level ${level}`}
          >
            Level {level}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('start')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Write Right!
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('start')}
            className={`min-h-[44px] px-1 inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              screen === 'start'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Practice
          </button>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className={`min-h-[44px] px-1 inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              screen === 'records'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            My Records
          </button>
          {showTeacherTab && (
            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className={`min-h-[44px] px-1 inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'teacher'
                  ? 'border-blue-700 text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Teacher View
            </button>
          )}
        </nav>

        {/* Zone 3: Primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
