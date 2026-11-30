import { useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DraftStep } from './components/DraftStep.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FinishStep } from './components/FinishStep.tsx';
import { HintStep } from './components/HintStep.tsx';
import { PlanStep } from './components/PlanStep.tsx';
import { RecordsView } from './components/RecordsView.tsx';
import { RewriteStep } from './components/RewriteStep.tsx';
import { StartScreen } from './components/StartScreen.tsx';
import { TopBar } from './components/TopBar.tsx';
import { isTeacherEmail } from './config/teacher.ts';
import { WRITING_TOPICS } from './data/topics.ts';
import { auth, googleProvider } from './firebase.ts';
import {
  ensureUserProfile,
  saveWritingRecord,
  subscribeAllRecordsForTeacher,
  subscribeMyRecords,
  updateUserLevel,
} from './services/recordsService.ts';
import type {
  AppScreen,
  CoachFeedback,
  HintStep as HintStepNum,
  KoreanTranslation,
  PlanNotes,
  SupportLevel,
  TopicItem,
  WritingRecord,
} from './types.ts';
import { checkEnglishText } from './utils/englishCheck.ts';
import { checkPersonalInfo } from './utils/privacyCheck.ts';
import { buildFallbackFeedback, evaluateFallbackRewrite } from './utils/wordDiff.ts';

const EMPTY_PLAN: PlanNotes = {
  where: '',
  whoWith: '',
  whatDid: '',
  howWas: '',
};

function getAuthErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const match = msg.match(/auth\/[a-z-]+/i);
  return match ? match[0].toLowerCase() : '';
}

function formatAuthError(error: unknown): string | null {
  const code = getAuthErrorCode(error);
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Authentication. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains. (현재 도메인 "${host}"이 Firebase 인증 도메인에 등록되지 않았습니다. Firebase Console → Authentication → Settings → 승인된 도메인에 추가해 주세요.)`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Google login popup was blocked by your browser. Please allow popups for this site and try again. (브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.)';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while signing in. Please check your internet connection and try again.';
  }
  if (code) {
    return `Could not sign in with Google (${code}). Please try again.`;
  }
  const rawMsg = error instanceof Error ? error.message.trim() : String(error ?? '').trim();
  if (rawMsg) {
    return `Could not sign in with Google: ${rawMsg}`;
  }
  return 'Could not sign in with Google right now. Please try again.';
}

function AppContent() {
  // Auth & Profile state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [level, setLevel] = useState<SupportLevel>(2);

  // Navigation & Workflow state
  const [screen, setScreen] = useState<AppScreen>('start');
  const [selectedTopic, setSelectedTopic] = useState<TopicItem>(WRITING_TOPICS[0]);
  const [planNotes, setPlanNotes] = useState<PlanNotes>(EMPTY_PLAN);
  const [draft, setDraft] = useState('');
  const [rewrittenDraft, setRewrittenDraft] = useState('');
  const [reflection, setReflection] = useState('');

  // Feedback & Hint Ladder state
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);
  const [rewriteFeedback, setRewriteFeedback] = useState<CoachFeedback | null>(null);
  const [currentHintStep, setCurrentHintStep] = useState<HintStepNum>(1);
  const [hintLevelsUsed, setHintLevelsUsed] = useState<HintStepNum[]>([]);
  const [loadingHint, setLoadingHint] = useState(false);
  const [checkingRewrite, setCheckingRewrite] = useState(false);
  const [rewriteAttempts, setRewriteAttempts] = useState(0);
  const [fixedOnRewrite, setFixedOnRewrite] = useState(false);
  const [hasCheckedLatestEdit, setHasCheckedLatestEdit] = useState(false);
  const [recommendedNextLevel, setRecommendedNextLevel] = useState<SupportLevel>(2);

  // Privacy, Language & Korean Translation state
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);
  const [languageWarning, setLanguageWarning] = useState<string | null>(null);
  const [koreanTranslation, setKoreanTranslation] = useState<KoreanTranslation | null>(null);
  const [showKorean, setShowKorean] = useState(false);
  const [translating, setTranslating] = useState(false);

  // Save & Records state
  const [saving, setSaving] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [myRecords, setMyRecords] = useState<WritingRecord[]>([]);
  const [myRecordsLoading, setMyRecordsLoading] = useState(false);
  const [myRecordsError, setMyRecordsError] = useState<string | null>(null);

  const [teacherRecords, setTeacherRecords] = useState<WritingRecord[]>([]);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);

  const isTeacher = isTeacherEmail(user?.email);

  const hasEarnedNextLevelRef = useRef(false);

  // Auth listener & redirect fallback result check (for standalone/mobile browsers outside iframes)
  useEffect(() => {
    void getRedirectResult(auth).catch((error) => {
      const formatted = formatAuthError(error);
      if (formatted) {
        setAuthError(formatted);
      }
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAuthError(null);
        try {
          const profile = await ensureUserProfile(nextUser);
          if (!hasEarnedNextLevelRef.current) {
            setLevel(profile.currentLevel);
            setRecommendedNextLevel(profile.currentLevel);
          }
        } catch (err) {
          console.error('Could not load user profile:', err);
        }
      } else {
        setMyRecords([]);
        setTeacherRecords([]);
        setScreen((prev) => (prev === 'teacher' ? 'start' : prev));
      }
    });
    return () => unsub();
  }, []);

  // Student's own records listener
  useEffect(() => {
    if (!authReady || !user) {
      setMyRecords([]);
      return;
    }
    setMyRecordsLoading(true);
    setMyRecordsError(null);
    const unsub = subscribeMyRecords(
      user.uid,
      (records) => {
        setMyRecords(records);
        setMyRecordsLoading(false);
      },
      (err) => {
        setMyRecordsError(err.message);
        setMyRecordsLoading(false);
      }
    );
    return () => unsub();
  }, [authReady, user]);

  // Teacher read-only all-records listener (strictly only for verified teacher email)
  useEffect(() => {
    if (!authReady || !user || !isTeacher) {
      setTeacherRecords([]);
      return;
    }
    setTeacherLoading(true);
    setTeacherError(null);
    const unsub = subscribeAllRecordsForTeacher(
      (records) => {
        setTeacherRecords(records);
        setTeacherLoading(false);
      },
      (err) => {
        setTeacherError(err.message);
        setTeacherLoading(false);
      }
    );
    return () => unsub();
  }, [authReady, user, isTeacher]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = getAuthErrorCode(error);
      if (
        !isInIframe &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const formattedRedirect = formatAuthError(redirectErr);
          if (formattedRedirect) {
            setAuthError(formattedRedirect);
          }
          return;
        }
      }
      const formatted = formatAuthError(error);
      if (formatted) {
        setAuthError(formatted);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setScreen('start');
    } finally {
      setAuthBusy(false);
    }
  };

  const resetSessionForNewTopic = (topicToUse: TopicItem) => {
    setSelectedTopic(topicToUse);
    setPlanNotes(EMPTY_PLAN);
    setDraft('');
    setRewrittenDraft('');
    setReflection('');
    setFeedback(null);
    setRewriteFeedback(null);
    setCurrentHintStep(1);
    setHintLevelsUsed([]);
    setRewriteAttempts(0);
    setFixedOnRewrite(false);
    setHasCheckedLatestEdit(false);
    hasEarnedNextLevelRef.current = false;
    setRecommendedNextLevel(level);
    setPrivacyWarning(null);
    setLanguageWarning(null);
    setKoreanTranslation(null);
    setShowKorean(false);
    setSavedRecordId(null);
    setSaveError(null);
  };

  const handleStartWriting = () => {
    resetSessionForNewTopic(selectedTopic);
    setScreen('plan');
  };

  const handleResumeWriting = () => {
    setScreen('draft');
  };

  const requestCoachHint = async () => {
    const pii = checkPersonalInfo(draft);
    if (pii.hasPersonalInfo) {
      setPrivacyWarning(pii.message);
      return;
    }

    const english = checkEnglishText(draft);
    if (!english.isValidEnglish) {
      setLanguageWarning(english.message);
      return;
    }

    setPrivacyWarning(null);
    setLanguageWarning(null);
    setKoreanTranslation(null);
    setShowKorean(false);
    setScreen('hint');
    setLoadingHint(true);

    try {
      const res = await fetch('/api/coach-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: selectedTopic.title,
          level,
          draft,
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          piiDetected?: boolean;
          nonEnglish?: boolean;
          error?: string;
        };
        if (errPayload.piiDetected) {
          setPrivacyWarning(errPayload.error || pii.message);
          setScreen('draft');
          return;
        }
        if (errPayload.nonEnglish) {
          setLanguageWarning(errPayload.error || english.message);
          setScreen('draft');
          return;
        }
        throw new Error(errPayload.error || 'AI service unavailable');
      }

      const data = (await res.json()) as CoachFeedback;
      setFeedback(data);
    } catch {
      // Prepared fallback hint keeps the student's text safe and lets them keep learning
      const fallback = buildFallbackFeedback(draft, level);
      setFeedback(fallback);
    } finally {
      setLoadingHint(false);
      setCurrentHintStep(1);
      setHintLevelsUsed((prev) => (prev.includes(1) ? prev : [...prev, 1]));
      if (!rewrittenDraft.trim()) {
        setRewrittenDraft(draft);
      }
      setHasCheckedLatestEdit(false);
    }
  };

  const handleUnlockHint2 = () => {
    setCurrentHintStep(2);
    setHintLevelsUsed((prev) => (prev.includes(2) ? prev : [...prev, 2]));
  };

  const handleUnlockHint3 = () => {
    setCurrentHintStep(3);
    setHintLevelsUsed((prev) => (prev.includes(3) ? prev : [...prev, 3]));
  };

  const handleToggleKorean = async () => {
    if (showKorean) {
      setShowKorean(false);
      return;
    }

    const active = screen === 'rewrite' ? rewriteFeedback || feedback : feedback;
    if (!active) return;

    if (
      koreanTranslation &&
      koreanTranslation.hint2Ko !== undefined &&
      koreanTranslation.hint3Ko !== undefined
    ) {
      setShowKorean(true);
      return;
    }

    setTranslating(true);

    try {
      const res = await fetch('/api/translate-ko', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          praise: active.praise,
          fix: active.fix,
          question: active.question,
          hint2Question: active.hint2Question,
          hint3Example: active.hint3Example,
        }),
      });
      if (!res.ok) throw new Error('Translation failed');
      const data = (await res.json()) as KoreanTranslation;
      setKoreanTranslation(data);
      setShowKorean(true);
    } catch {
      setKoreanTranslation({
        praiseKo: '잘했어요! 문장의 핵심 생각을 잘 표현했어요.',
        fixKo: '노란색으로 표시된 부분을 한 번 더 천천히 살펴보세요.',
        questionKo: '주어와 동사, 그리고 연결어(because, and, but)가 자연스러운지 생각해 보세요.',
        hint2Ko: '문장의 주어에 맞게 동사 형태나 빠진 단어가 없는지 확인해 보세요.',
        hint3Ko: '다른 주제의 예시 문장을 참고해서 내 문장을 직접 고쳐 보세요.',
      });
      setShowKorean(true);
    } finally {
      setTranslating(false);
    }
  };

  const handleCheckRewrite = async () => {
    const pii = checkPersonalInfo(rewrittenDraft);
    if (pii.hasPersonalInfo) {
      setPrivacyWarning(pii.message);
      return;
    }

    const english = checkEnglishText(rewrittenDraft);
    if (!english.isValidEnglish) {
      setLanguageWarning(english.message);
      return;
    }

    setPrivacyWarning(null);
    setLanguageWarning(null);
    setCheckingRewrite(true);
    setKoreanTranslation(null);
    setShowKorean(false);

    const priorAttempts = rewriteAttempts;

    const activePrompt = rewriteFeedback || feedback;

    try {
      const res = await fetch('/api/check-rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: selectedTopic.title,
          level,
          previousDraft: draft,
          rewrittenDraft,
          previousTargetSpan: activePrompt?.targetSpan || '',
          previousFix: activePrompt?.fix || '',
          previousQuestion: activePrompt?.question || '',
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          piiDetected?: boolean;
          nonEnglish?: boolean;
          error?: string;
        };
        if (errPayload.piiDetected) {
          setPrivacyWarning(errPayload.error || pii.message);
          return;
        }
        if (errPayload.nonEnglish) {
          setLanguageWarning(errPayload.error || english.message);
          return;
        }
        throw new Error('Check failed');
      }

      const data = (await res.json()) as {
        fixedProblem: boolean;
        feedback: CoachFeedback;
      };

      setRewriteFeedback(data.feedback);
      setRewriteAttempts((prev) => prev + 1);
      setFixedOnRewrite(data.fixedProblem);
      setHasCheckedLatestEdit(true);

      hasEarnedNextLevelRef.current = true;
      if (data.fixedProblem && priorAttempts === 0 && currentHintStep === 1) {
        setRecommendedNextLevel(Math.min(3, level + 1) as SupportLevel);
      } else if (data.fixedProblem) {
        setRecommendedNextLevel(level);
      } else if (!data.fixedProblem && (currentHintStep >= 3 || priorAttempts >= 1)) {
        setRecommendedNextLevel(Math.max(1, level - 1) as SupportLevel);
      }
    } catch {
      const offline = evaluateFallbackRewrite(draft, rewrittenDraft, activePrompt, level);
      setRewriteFeedback(offline.feedback);
      setRewriteAttempts((prev) => prev + 1);
      setFixedOnRewrite(offline.fixedProblem);
      setHasCheckedLatestEdit(true);
      hasEarnedNextLevelRef.current = true;
      if (offline.fixedProblem && priorAttempts === 0 && currentHintStep === 1) {
        setRecommendedNextLevel(Math.min(3, level + 1) as SupportLevel);
      } else if (offline.fixedProblem) {
        setRecommendedNextLevel(level);
      } else if (!offline.fixedProblem && (currentHintStep >= 3 || priorAttempts >= 1)) {
        setRecommendedNextLevel(Math.max(1, level - 1) as SupportLevel);
      }
    } finally {
      setCheckingRewrite(false);
    }
  };

  const handleSaveRecord = async () => {
    if (!user || !reflection.trim()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const id = await saveWritingRecord({
        user,
        topic: selectedTopic.title,
        level,
        nextLevel: recommendedNextLevel,
        hintsUsedCount: hintLevelsUsed.length,
        hintLevelsUsed,
        planNotes,
        originalDraft: draft,
        finalParagraph: rewrittenDraft,
        reflection,
      });
      await updateUserLevel(user, recommendedNextLevel);
      setLevel(recommendedNextLevel);
      hasEarnedNextLevelRef.current = false;
      setSavedRecordId(id);
    } catch (err) {
      console.error('Save failed:', err);
      setSaveError('Could not save your record right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Bottom Bar Back/Next handlers
  const handleBack = () => {
    setPrivacyWarning(null);
    setLanguageWarning(null);
    if (screen === 'plan') setScreen('start');
    else if (screen === 'draft') setScreen('plan');
    else if (screen === 'hint') setScreen('draft');
    else if (screen === 'rewrite') setScreen('hint');
    else if (screen === 'finish') setScreen('rewrite');
  };

  const handleNext = () => {
    if (screen === 'plan') {
      setScreen('draft');
      return;
    }
    if (screen === 'draft') {
      if (!draft.trim()) return;
      void requestCoachHint();
      return;
    }
    if (screen === 'hint') {
      if (!rewrittenDraft.trim()) {
        setRewrittenDraft(draft);
      }
      setKoreanTranslation(null);
      setShowKorean(false);
      setLanguageWarning(null);
      setScreen('rewrite');
      return;
    }
    if (screen === 'rewrite') {
      const pii = checkPersonalInfo(rewrittenDraft);
      if (pii.hasPersonalInfo) {
        setPrivacyWarning(pii.message);
        return;
      }
      const english = checkEnglishText(rewrittenDraft);
      if (!english.isValidEnglish) {
        setLanguageWarning(english.message);
        return;
      }
      if (rewrittenDraft.trim() === draft.trim() || !rewrittenDraft.trim() || !hasCheckedLatestEdit) {
        return;
      }
      if (!fixedOnRewrite) {
        setRecommendedNextLevel(Math.max(1, level - 1) as SupportLevel);
      }
      setPrivacyWarning(null);
      setLanguageWarning(null);
      setScreen('finish');
      return;
    }
    if (screen === 'finish') {
      setLevel(recommendedNextLevel);
      hasEarnedNextLevelRef.current = false;
      setScreen('start');
    }
  };

  const isWorkflowStep =
    screen === 'plan' ||
    screen === 'draft' ||
    screen === 'hint' ||
    screen === 'rewrite' ||
    screen === 'finish';

  const isNextDisabled =
    (screen === 'draft' && !draft.trim()) ||
    (screen === 'hint' && loadingHint) ||
    (screen === 'rewrite' &&
      (!rewrittenDraft.trim() ||
        rewrittenDraft.trim() === draft.trim() ||
        !hasCheckedLatestEdit ||
        checkingRewrite));

  const nextLabel =
    screen === 'draft'
      ? 'Get Hint'
      : screen === 'hint'
        ? 'Rewrite'
        : screen === 'rewrite'
          ? 'Finish'
          : screen === 'finish'
            ? 'Done'
            : 'Next';

  const hasInProgressDraft = Boolean(
    draft.trim() ||
      planNotes.where.trim() ||
      planNotes.whoWith.trim() ||
      planNotes.whatDid.trim() ||
      planNotes.howWas.trim()
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        screen={screen}
        level={level}
        user={user}
        onGoHome={() => {
          if (screen === 'finish') {
            setLevel(recommendedNextLevel);
            hasEarnedNextLevelRef.current = false;
          }
          setScreen('start');
        }}
        onNavigate={(target) => {
          if (target === 'teacher' && !isTeacher) {
            setScreen('start');
            return;
          }
          setScreen(target);
        }}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        authBusy={authBusy}
      />

      {screen === 'start' && (
        <StartScreen
          user={user}
          level={level}
          topics={WRITING_TOPICS}
          selectedTopic={selectedTopic}
          hasInProgressDraft={hasInProgressDraft && !savedRecordId}
          onSelectTopic={(topic) => {
            if (topic.id !== selectedTopic.id) {
              setSelectedTopic(topic);
            }
          }}
          onStartWriting={handleStartWriting}
          onResumeWriting={handleResumeWriting}
          onSignIn={handleSignIn}
          onOpenRecords={() => setScreen('records')}
          authBusy={authBusy}
          authError={authError}
        />
      )}

      {screen === 'records' && (
        <RecordsView
          mode="student"
          user={user}
          records={myRecords}
          loading={myRecordsLoading}
          error={myRecordsError}
          onSignIn={handleSignIn}
          onStartNew={handleStartWriting}
          authBusy={authBusy}
          authError={authError}
        />
      )}

      {screen === 'teacher' && isTeacher && (
        <RecordsView
          mode="teacher"
          user={user}
          records={teacherRecords}
          loading={teacherLoading}
          error={teacherError}
          onSignIn={handleSignIn}
          onStartNew={handleStartWriting}
          authBusy={authBusy}
          authError={authError}
        />
      )}

      {isWorkflowStep && (
        <>
          <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 pb-24">
            {screen === 'plan' && (
              <PlanStep
                topic={selectedTopic}
                planNotes={planNotes}
                onChangePlan={setPlanNotes}
              />
            )}

            {screen === 'draft' && (
              <DraftStep
                topic={selectedTopic}
                level={level}
                planNotes={planNotes}
                draft={draft}
                privacyWarning={privacyWarning}
                languageWarning={languageWarning}
                onChangeDraft={(next) => {
                  setDraft(next);
                  if (privacyWarning) setPrivacyWarning(null);
                  if (languageWarning) setLanguageWarning(null);
                }}
              />
            )}

            {screen === 'hint' && (
              <HintStep
                draft={draft}
                feedback={feedback}
                loading={loadingHint}
                currentHintStep={currentHintStep}
                koreanTranslation={koreanTranslation}
                showKorean={showKorean}
                translating={translating}
                onUnlockHint2={handleUnlockHint2}
                onUnlockHint3={handleUnlockHint3}
                onToggleKorean={handleToggleKorean}
              />
            )}

            {screen === 'rewrite' && (
              <RewriteStep
                originalDraft={draft}
                rewrittenDraft={rewrittenDraft}
                feedback={feedback}
                rewriteFeedback={rewriteFeedback}
                rewriteAttempts={rewriteAttempts}
                fixedOnRewrite={fixedOnRewrite}
                hasCheckedLatestEdit={hasCheckedLatestEdit}
                checking={checkingRewrite}
                privacyWarning={privacyWarning}
                languageWarning={languageWarning}
                currentHintStep={currentHintStep}
                level={level}
                recommendedNextLevel={recommendedNextLevel}
                koreanTranslation={koreanTranslation}
                showKorean={showKorean}
                translating={translating}
                onChangeRewrite={(next) => {
                  setRewrittenDraft(next);
                  setHasCheckedLatestEdit(false);
                  if (privacyWarning) setPrivacyWarning(null);
                  if (languageWarning) setLanguageWarning(null);
                }}
                onCheckRewrite={handleCheckRewrite}
                onUnlockHint2={handleUnlockHint2}
                onUnlockHint3={handleUnlockHint3}
                onToggleKorean={handleToggleKorean}
              />
            )}

            {screen === 'finish' && (
              <FinishStep
                user={user}
                topic={selectedTopic}
                level={level}
                recommendedNextLevel={recommendedNextLevel}
                originalDraft={draft}
                finalParagraph={rewrittenDraft}
                reflection={reflection}
                hintLevelsUsed={hintLevelsUsed}
                saving={saving}
                savedRecordId={savedRecordId}
                saveError={saveError}
                onChangeReflection={setReflection}
                onSave={handleSaveRecord}
                onSignIn={handleSignIn}
                onGoToRecords={() => setScreen('records')}
                authBusy={authBusy}
                authError={authError}
              />
            )}
          </main>

          {/* Bottom Bar: Large rectangular Back (left) and Next (right) buttons */}
          <footer className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[48px] flex-1 sm:flex-none sm:min-w-[140px] px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={isNextDisabled}
                className="min-h-[48px] flex-1 sm:flex-none sm:min-w-[160px] px-6 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span>{nextLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
