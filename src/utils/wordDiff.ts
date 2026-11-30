import type { CoachFeedback, SupportLevel } from '../types.ts';
import { checkEnglishText } from './englishCheck.ts';

export interface DiffSegment {
  text: string;
  type: 'same' | 'added' | 'removed';
}

export function computeWordDiff(beforeText: string, afterText: string): {
  beforeSegments: DiffSegment[];
  afterSegments: DiffSegment[];
} {
  const a = beforeText.trim().split(/\s+/).filter(Boolean);
  const b = afterText.trim().split(/\s+/).filter(Boolean);

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const beforeRev: DiffSegment[] = [];
  const afterRev: DiffSegment[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      beforeRev.push({ text: a[i - 1], type: 'same' });
      afterRev.push({ text: b[j - 1], type: 'same' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      afterRev.push({ text: b[j - 1], type: 'added' });
      j--;
    } else if (i > 0) {
      beforeRev.push({ text: a[i - 1], type: 'removed' });
      i--;
    }
  }

  return {
    beforeSegments: beforeRev.reverse(),
    afterSegments: afterRev.reverse(),
  };
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

/**
 * Prepared fallback hint used only if the AI endpoint does not respond,
 * ensuring the student's text stays safe and the 3-step feedback format is preserved.
 */
export function buildFallbackFeedback(draft: string, _level: SupportLevel): CoachFeedback {
  const englishCheck = checkEnglishText(draft);
  if (!englishCheck.isValidEnglish) {
    return {
      isReady: false,
      targetSpan: draft.trim().slice(0, 40),
      praise: 'Good start thinking about your ideas!',
      fix: 'Please write your sentences in English.',
      question: 'Can you change this part into simple English words?',
      hint2Question: 'Try using simple English subjects and verbs like "I like..." or "It is...".',
      hint3Example: 'Example: "My favorite hobby is drawing. It makes me happy."',
      isFallback: true,
    };
  }

  const blankMatch = draft.match(/[^\s]*_{2,}[^\s]*/);
  if (blankMatch) {
    const span = blankMatch[0];
    return {
      isReady: false,
      targetSpan: span,
      praise: 'Good start using the sentence frame!',
      fix: `You still have a blank at "${span}".`,
      question: 'What English word or idea can you put in this blank?',
      hint2Question: 'Replace the line "____" with your own word that fits the topic.',
      hint3Example: 'Example: "My favorite hobby is riding bikes."',
      isFallback: true,
    };
  }

  const sentences = draft
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Look for common A2 patterns to highlight meaningfully without rewriting
  const becauseMissingVerb = draft.match(/\bbecause\s+[a-z]+\b(?![\s,]+(?:is|are|was|were|makes?|helps?|gives?|has|have|can|do|does|did))/i);
  const thirdPersonMatch = draft.match(/\b(it|he|she)\s+(make|help|like|play|go|have|want)\b/i);
  const lowercaseStart = sentences.find((s) => /^[a-z]/.test(s));
  const missingPeriod = sentences.find((s) => !/[.!?]$/.test(s));

  if (thirdPersonMatch) {
    const span = thirdPersonMatch[0];
    return {
      isReady: false,
      targetSpan: span,
      praise: 'Great! You wrote a clear sentence about your idea.',
      fix: `Look closely at "${span}".`,
      question: 'What ending does this verb need after he, she, or it?',
      hint2Question: 'When the subject is one thing like "it", what letter do we add to the verb?',
      hint3Example: 'Example: "Music makes me feel happy every day."',
      isFallback: true,
    };
  }

  if (becauseMissingVerb) {
    const span = becauseMissingVerb[0];
    return {
      isReady: false,
      targetSpan: span,
      praise: 'Good job! You shared a reason for your idea.',
      fix: `Look at "${span}".`,
      question: 'What subject and verb can make this reason a full sentence?',
      hint2Question: 'After "because", do you have both a subject (like "it") and a verb?',
      hint3Example: 'Example: "I like music because it is relaxing."',
      isFallback: true,
    };
  }

  if (lowercaseStart) {
    const span = lowercaseStart.split(/\s+/).slice(0, 3).join(' ');
    return {
      isReady: false,
      targetSpan: span,
      praise: 'Nice work sharing your thoughts in English!',
      fix: `Look at the start of "${span}".`,
      question: 'How should the first letter of a sentence look?',
      hint2Question: 'Should every new sentence begin with a big capital letter?',
      hint3Example: 'Example: "Playing games is fun. It helps me rest."',
      isFallback: true,
    };
  }

  if (missingPeriod) {
    const words = missingPeriod.split(/\s+/);
    const span = words.slice(Math.max(0, words.length - 3)).join(' ');
    return {
      isReady: false,
      targetSpan: span,
      praise: 'Good effort! Your ideas are clear and friendly.',
      fix: `Look at the end of "${span}".`,
      question: 'What punctuation mark shows that a sentence is finished?',
      hint2Question: 'Did you put a period (.) at the end of this sentence?',
      hint3Example: 'Example: "I read comic books after school."',
      isFallback: true,
    };
  }

  const hasConnector = /\b(because|and|but|so)\b/i.test(draft);
  const firstSentence = sentences[0] || draft.trim().slice(0, 40);

  if (hasConnector && sentences.length >= 2) {
    return {
      isReady: true,
      targetSpan: firstSentence,
      praise: 'Great job! You connected your ideas clearly in English.',
      fix: `Look at "${firstSentence}" — your sentence structure looks solid.`,
      question: 'Would you like to add one more detail about how you felt?',
      hint2Question: 'Check your periods and capital letters one last time before finishing.',
      hint3Example: 'Example: "I like swimming because it keeps me strong."',
      isFallback: true,
    };
  }

  return {
    isReady: false,
    targetSpan: firstSentence,
    praise: 'Great start! You expressed your thoughts clearly.',
    fix: `Look at "${firstSentence}".`,
    question: 'Can you add one connecting word like "and" or "because"?',
    hint2Question: 'How can you explain why or add one more detail here?',
    hint3Example: 'Example: "I like swimming because it keeps me strong."',
    isFallback: true,
  };
}

export function evaluateFallbackRewrite(
  previousDraft: string,
  rewrittenDraft: string,
  previousFeedback: CoachFeedback | null,
  level: SupportLevel
): { fixedProblem: boolean; feedback: CoachFeedback } {
  const next = buildFallbackFeedback(rewrittenDraft, level);
  const changed = previousDraft.trim() !== rewrittenDraft.trim();
  const prevAskedConnector = Boolean(
    previousFeedback?.question && /because|and|but|so|connect/i.test(previousFeedback.question)
  );
  const nowHasConnector = /\b(because|and|but|so)\b/i.test(rewrittenDraft);
  const stillHasBlank = /_{2,}|\[_{1,}\]|\[\s*\]/.test(rewrittenDraft);
  const becauseMissingVerb = /\bbecause\s+[a-z]+\b(?![\s,]+(?:is|are|was|were|makes?|helps?|gives?|has|have|can|do|does|did))/i.test(
    rewrittenDraft
  );

  const fixedProblem =
    changed &&
    !stillHasBlank &&
    !becauseMissingVerb &&
    (next.isReady || (prevAskedConnector && nowHasConnector));

  return {
    fixedProblem,
    feedback: {
      ...next,
      isReady: fixedProblem,
      isFallback: true,
    },
  };
}
