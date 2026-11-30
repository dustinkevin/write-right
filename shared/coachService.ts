import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export const PRIVACY_WARNING_MESSAGE =
  'Please do not share your real name, school, phone number, or address. Remove your personal information before continuing.';

const NON_NAME_WORDS = new Set([
  'a', 'an', 'the', 'in', 'at', 'on', 'to', 'for', 'with', 'from', 'by', 'of',
  'very', 'so', 'really', 'too', 'not', 'now', 'always', 'usually', 'often',
  'here', 'there', 'home', 'back', 'ready', 'fine', 'good', 'great', 'happy',
  'sad', 'tired', 'excited', 'hungry', 'busy', 'sorry', 'sure', 'okay', 'ok',
  'going', 'playing', 'eating', 'watching', 'reading', 'studying', 'feeling',
  'living', 'working', 'writing', 'trying', 'having', 'making', 'getting',
  'korean', 'english', 'student', 'grade', 'twelve', 'thirteen', 'fourteen',
  'boy', 'girl', 'friends', 'friend', 'school', 'class',
]);

const GENERIC_SCHOOL_PREFIXES = new Set([
  'a', 'an', 'the', 'my', 'our', 'your', 'his', 'her', 'their', 'this', 'that',
  'in', 'at', 'to', 'from', 'for', 'after', 'before', 'during', 'since', 'until',
  'new', 'old', 'big', 'small', 'good', 'great', 'best', 'first', 'local',
  'public', 'private', 'korean', 'junior', 'senior', 'every', 'each', 'some',
  'another', 'other', 'same', 'next', 'last', 'starting', 'start', 'finish',
  'finished', 'love', 'like', 'fun', 'nice', 'cool', 'near', 'far', 'pretty',
  'clean', 'very', 'so', 'really',
]);

function hasNameIntro(text: string): boolean {
  if (/\bmy\s+name\s+is\s+[A-Za-z가-힣]{2,}/i.test(text) || /내\s*이름은\s*[가-힣]{2,}/.test(text)) {
    return true;
  }
  const fullNameMatches = text.matchAll(/\b(?:I\s+am|I'm)\s+([A-Z][a-z]{1,15}(?:\s+[A-Z][a-z]{1,15})+)\b/g);
  for (const match of fullNameMatches) {
    const words = match[1].split(/\s+/);
    if (words.every((w) => !NON_NAME_WORDS.has(w.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

function hasSchoolName(text: string): boolean {
  if (/[가-힣]{2,}(초등학교|중학교|고등학교)/.test(text)) {
    return true;
  }
  const namedSchoolMatches = text.matchAll(
    /\b([A-Z][a-zA-Z0-9-]{1,20})\s+(?:Elementary|Middle|High|elementary|middle|high)\s+(?:School|school)\b/g
  );
  for (const match of namedSchoolMatches) {
    if (!GENERIC_SCHOOL_PREFIXES.has(match[1].toLowerCase())) {
      return true;
    }
  }
  const goToMatches = text.matchAll(
    /\b(?:I\s+go\s+to|i\s+go\s+to|[Mm]y\s+school\s+is)\s+([A-Z][a-zA-Z0-9-]{1,20}(?:\s+[A-Z][a-zA-Z0-9-]{1,20})*)(?:\s+[Ss]chool)?\b/g
  );
  for (const match of goToMatches) {
    const words = match[1].split(/\s+/);
    if (words.some((w) => !GENERIC_SCHOOL_PREFIXES.has(w.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

const PHONE_PATTERN =
  /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b|\b0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}\b|\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b|\bmy\s+(?:phone|cell|mobile)\s+number\s+is\b|\bmy\s+(?:phone|cell|mobile)\s+is\s+\d{3,}/i;
const ADDRESS_PATTERN =
  /\bmy\s+address\s+is\b|\bi\s+live\s+(?:in|at|on)\s+\d{1,5}[ \t]+(?:[A-Za-z0-9-]+[ \t]+){1,4}(?:street|st|road|rd|avenue|ave|apt|apartment|dong|gu|ro|gil)\b|\b\d{1,5}[ \t]+[A-Za-z-]{2,20}[ \t]+(?:street|st|road|rd|avenue|ave|ro|gil)\b|[가-힣0-9 ]+(?:아파트[ \t]*\d+동|\d+번길|\d+로[ \t]*\d+)/i;

export function hasPersonalInfo(text: string): boolean {
  return (
    hasNameIntro(text) ||
    hasSchoolName(text) ||
    PHONE_PATTERN.test(text) ||
    ADDRESS_PATTERN.test(text)
  );
}

const HANGUL_REGEX = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const ENGLISH_WORD_REGEX = /[a-zA-Z]+(?:'[a-zA-Z]+)?/g;

export function checkEnglishInput(text: string): { ok: boolean; error: string } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please write your paragraph in English first. (영어로 문장을 작성해 주세요.)' };
  }
  if (HANGUL_REGEX.test(trimmed)) {
    return {
      ok: false,
      error:
        'Please write in English! Remove Korean text and try writing simple English sentences. (한글 대신 영어로 문장을 작성해 주세요.)',
    };
  }
  const words = trimmed.match(ENGLISH_WORD_REGEX) || [];
  const meaningfulWords = words.filter((w) => {
    if (w.length === 1) return w === 'I' || w === 'i' || w === 'a' || w === 'A';
    if (/^(.)\1{2,}$/i.test(w)) return false;
    return true;
  });
  const hasVowels = /[aeiouyAEIOUY]/.test(trimmed);
  if (meaningfulWords.length < 3 || !hasVowels) {
    return {
      ok: false,
      error:
        'Please write a short paragraph using real English words (at least 3 words). (실제 영어 단어로 짧은 문장을 작성해 주세요.)',
    };
  }
  return { ok: true, error: '' };
}

const UNFILLED_BLANK_REGEX = /_{2,}|\[_{1,}\]|\[\s*\]/;

export function hasUnfilledBlank(text: string): boolean {
  return UNFILLED_BLANK_REGEX.test(text);
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function alignTargetSpan(draft: string, candidateSpan: string): string {
  const cleaned = candidateSpan.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) {
    const firstSentence = draft.split(/(?<=[.!?])\s+/)[0] || draft;
    return firstSentence.trim().slice(0, 60);
  }
  if (draft.includes(cleaned)) {
    return cleaned;
  }
  const lowerDraft = draft.toLowerCase();
  const idx = lowerDraft.indexOf(cleaned.toLowerCase());
  if (idx !== -1) {
    return draft.slice(idx, idx + cleaned.length);
  }
  const firstSentence = draft.split(/(?<=[.!?])\s+/)[0] || draft;
  return firstSentence.trim().slice(0, 60);
}

function sanitizeCoachText(text: string): string {
  return text
    .replace(/\bwrong\b/gi, 'needs a small change')
    .replace(/\bbad\b/gi, 'tricky')
    .replace(/\bstupid\b/gi, 'confusing')
    .trim();
}

function isTransientOrOverloadError(err: unknown): boolean {
  const status = (err as { status?: unknown })?.status;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /\b(429|500|502|503|504)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(
    msg
  );
}

async function callWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (isTransientOrOverloadError(err)) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('504 Request timeout')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateCoachJson(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const tryModel = async (model: string, thinkingLevel: ThinkingLevel, retries = 1) => {
    const response = await callWithRetry(
      () =>
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel },
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      retries
    );
    const raw = (response.text ?? '{}')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    return JSON.parse(raw) as Record<string, unknown>;
  };

  try {
    return await withTimeout(tryModel('gemini-4-hydrogen', ThinkingLevel.LOW, 0), 5500);
  } catch (err) {
    if (isTransientOrOverloadError(err)) {
      return await tryModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL, 1);
    }
    throw err;
  }
}

const COACH_SYSTEM_INSTRUCTION =
  'You are "Coach Right", a friendly, thoughtful, and honest English writing coach for Korean middle school students in Grade 1 (CEFR A2). ' +
  'Evaluate the student writing carefully using your own judgment across these priorities in order: ' +
  '(A) Unfilled blanks or copied sentence frames (e.g., "________", "___", empty brackets): NEVER mark ready or fixed if ANY blank remains. Highlight the blank and guide the student to fill it in with their own words. ' +
  '(B) Meaning, logic, and topic relevance: If a sentence makes no sense, uses random/nonsense words, or is completely off-topic, NEVER praise it as clear or well-written. Praise their effort to start, highlight the confusing part, and ask a guiding question to make real meaning. ' +
  '(C) Sentence completeness & A2 grammar: missing subject/verb (e.g., "because fun"), verb agreement ("it make"), tense, connectors (and/but/because/so), spelling, punctuation. ' +
  'CRITICAL RULES: ' +
  '1. NEVER rewrite the student\'s text, NEVER give direct answers, and NEVER show a corrected version of the student\'s sentence. ' +
  '2. Focus on ONLY ONE problem at a time. ' +
  '3. Use simple CEFR A2 English. Keep EACH sentence under 12 words. ' +
  '4. Never use the words "wrong", "bad", or "stupid". Never give scores or grades. ' +
  '5. Follow the exact order: one specific, truthful praise (about effort or a valid part) -> one real point to improve (fix) -> one guiding question. ' +
  '6. For hint3Example, write an example sentence about a COMPLETELY DIFFERENT topic/subject so it illustrates the rule without solving the student\'s sentence. ' +
  '7. If you are not completely sure about something, start uncertainNote with "I think..." and encourage checking a dictionary or textbook.';

export interface ServiceResult {
  status: number;
  payload: Record<string, unknown>;
}

export async function handleCoachFeedback(rawBody: unknown): Promise<ServiceResult> {
  const body = (rawBody || {}) as {
    topic?: unknown;
    level?: unknown;
    draft?: unknown;
  };

  const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : 'My Favorite Hobby';
  const level = body.level === 1 || body.level === 2 || body.level === 3 ? body.level : 2;
  const draft = typeof body.draft === 'string' ? body.draft.trim().slice(0, 2000) : '';

  if (!draft) {
    return { status: 400, payload: { error: 'Draft text is required.' } };
  }

  if (hasPersonalInfo(draft)) {
    return { status: 400, payload: { piiDetected: true, error: PRIVACY_WARNING_MESSAGE } };
  }

  const englishCheck = checkEnglishInput(draft);
  if (!englishCheck.ok) {
    return { status: 400, payload: { nonEnglish: true, error: englishCheck.error } };
  }

  const ai = getGenAIClient();
  if (!ai) {
    return { status: 503, payload: { error: 'AI coach service is temporarily unavailable.' } };
  }

  try {
    const blankFound = hasUnfilledBlank(draft);
    const prompt = [
      `Topic: ${topic}`,
      `Student scaffolding level: Level ${level} (1=sentence frames with "________" blanks, 2=keyword hints, 3=independent)`,
      `Unfilled blank markers detected: ${blankFound ? 'YES (student left blank "____" placeholders!)' : 'No'}`,
      `Student paragraph:\n"""\n${draft}\n"""`,
      '',
      'Evaluate the paragraph with real judgment:',
      '- If ANY "____" blank remains, set isReady=false, highlight the blank or phrase with "____", and ask what real word/idea fits there.',
      '- If any sentence is off-topic, nonsensical, or random words, set isReady=false, highlight that part, and guide them to express a real idea for the topic.',
      '- Otherwise pick the ONE most helpful grammar, completeness, or connector issue and set isReady=false.',
      '- Set isReady=true ONLY when there are NO blanks, 4+ clear on-topic sentences, and no grammar/spelling issues.',
      '- Set targetSpan to the EXACT substring from the student paragraph where that one issue appears.',
      '- Keep praise, fix, question, and hint2Question each under 12 words per sentence, and NEVER show a corrected sentence.',
    ].join('\n');

    const parsed = await generateCoachJson(ai, prompt, COACH_SYSTEM_INSTRUCTION, {
      type: Type.OBJECT,
      properties: {
        isReady: { type: Type.BOOLEAN },
        targetSpan: { type: Type.STRING },
        praise: { type: Type.STRING },
        fix: { type: Type.STRING },
        question: { type: Type.STRING },
        hint2Question: { type: Type.STRING },
        hint3Example: { type: Type.STRING },
        uncertainNote: { type: Type.STRING },
      },
      required: [
        'isReady',
        'targetSpan',
        'praise',
        'fix',
        'question',
        'hint2Question',
        'hint3Example',
      ],
    });

    const targetSpan = alignTargetSpan(
      draft,
      typeof parsed.targetSpan === 'string' ? parsed.targetSpan : ''
    );
    const isReady = blankFound ? false : Boolean(parsed.isReady);

    return {
      status: 200,
      payload: {
        isReady,
        targetSpan,
        praise: sanitizeCoachText(
          typeof parsed.praise === 'string' ? parsed.praise : 'Good job sharing your ideas!'
        ),
        fix: sanitizeCoachText(
          typeof parsed.fix === 'string' ? parsed.fix : `Look closely at "${targetSpan}".`
        ),
        question: sanitizeCoachText(
          typeof parsed.question === 'string'
            ? parsed.question
            : 'How can you make this part clearer?'
        ),
        hint2Question: sanitizeCoachText(
          typeof parsed.hint2Question === 'string'
            ? parsed.hint2Question
            : 'Check the subject and verb in this sentence. What needs to change?'
        ),
        hint3Example: sanitizeCoachText(
          typeof parsed.hint3Example === 'string'
            ? parsed.hint3Example
            : 'Example: I like music because it is relaxing.'
        ),
        uncertainNote:
          typeof parsed.uncertainNote === 'string' && parsed.uncertainNote.trim()
            ? sanitizeCoachText(parsed.uncertainNote)
            : undefined,
      },
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const status =
      typeof (error as { status?: unknown })?.status === 'number'
        ? (error as { status: number }).status
        : 502;
    console.error('Coach feedback error:', errMsg);
    return {
      status: status >= 400 && status < 600 ? status : 502,
      payload: {
        error: 'Coach Right could not respond right now.',
        detail: errMsg.slice(0, 300),
      },
    };
  }
}

export async function handleCheckRewrite(rawBody: unknown): Promise<ServiceResult> {
  const body = (rawBody || {}) as {
    topic?: unknown;
    level?: unknown;
    previousDraft?: unknown;
    rewrittenDraft?: unknown;
    previousTargetSpan?: unknown;
    previousFix?: unknown;
    previousQuestion?: unknown;
  };

  const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : 'My Favorite Hobby';
  const level = body.level === 1 || body.level === 2 || body.level === 3 ? body.level : 2;
  const previousDraft =
    typeof body.previousDraft === 'string' ? body.previousDraft.trim().slice(0, 2000) : '';
  const rewrittenDraft =
    typeof body.rewrittenDraft === 'string' ? body.rewrittenDraft.trim().slice(0, 2000) : '';
  const previousTargetSpan =
    typeof body.previousTargetSpan === 'string'
      ? body.previousTargetSpan.trim().slice(0, 200)
      : '';
  const previousFix =
    typeof body.previousFix === 'string' ? body.previousFix.trim().slice(0, 300) : '';
  const previousQuestion =
    typeof body.previousQuestion === 'string' ? body.previousQuestion.trim().slice(0, 300) : '';

  if (!rewrittenDraft) {
    return { status: 400, payload: { error: 'Rewritten draft is required.' } };
  }

  if (hasPersonalInfo(rewrittenDraft)) {
    return { status: 400, payload: { piiDetected: true, error: PRIVACY_WARNING_MESSAGE } };
  }

  const englishCheck = checkEnglishInput(rewrittenDraft);
  if (!englishCheck.ok) {
    return { status: 400, payload: { nonEnglish: true, error: englishCheck.error } };
  }

  const ai = getGenAIClient();
  if (!ai) {
    return { status: 503, payload: { error: 'AI coach service is temporarily unavailable.' } };
  }

  try {
    const blankFound = hasUnfilledBlank(rewrittenDraft);
    const prompt = [
      `Topic: ${topic} (Level ${level})`,
      `Previous draft:\n"""\n${previousDraft}\n"""`,
      `Previously highlighted part: "${previousTargetSpan}"`,
      previousFix ? `Previous point to fix: "${previousFix}"` : '',
      previousQuestion ? `Previous guiding question asked to student: "${previousQuestion}"` : '',
      `Unfilled blank markers remaining in rewrite: ${blankFound ? 'YES' : 'No'}`,
      `Student's rewritten draft:\n"""\n${rewrittenDraft}\n"""`,
      '',
      'Evaluate the student rewrite carefully with real judgment:',
      '1. If ANY "____" blank still remains anywhere in the rewritten draft, you MUST set fixedProblem=false and highlight the remaining blank.',
      '2. If the student changed a blank or sentence into nonsense, random words, or off-topic text, you MUST set fixedProblem=false and ask them to write a real, meaningful English idea.',
      '3. If the student genuinely addressed what Coach Right asked in the previous point/question (for example: added a connector like "because"/"and"/"but"/"so" with a valid reason/clause, fixed verb agreement, filled blanks meaningfully, or fixed capitalization/punctuation) in clear, meaningful, on-topic CEFR A2 English with no blanks, you MUST set fixedProblem=true. Do NOT deny fixedProblem=true by switching to a brand new minor suggestion!',
      '4. Always provide short CEFR A2 feedback (<12 words per sentence) with truthful praise, fix, question, hint2Question, and hint3Example (different topic, NEVER rewriting the student sentence).',
    ]
      .filter(Boolean)
      .join('\n');

    const parsed = await generateCoachJson(ai, prompt, COACH_SYSTEM_INSTRUCTION, {
      type: Type.OBJECT,
      properties: {
        fixedProblem: { type: Type.BOOLEAN },
        targetSpan: { type: Type.STRING },
        praise: { type: Type.STRING },
        fix: { type: Type.STRING },
        question: { type: Type.STRING },
        hint2Question: { type: Type.STRING },
        hint3Example: { type: Type.STRING },
      },
      required: [
        'fixedProblem',
        'targetSpan',
        'praise',
        'fix',
        'question',
        'hint2Question',
        'hint3Example',
      ],
    });

    const targetSpan = alignTargetSpan(
      rewrittenDraft,
      typeof parsed.targetSpan === 'string' ? parsed.targetSpan : ''
    );
    const isUnchanged = previousDraft.trim() === rewrittenDraft.trim();
    const fixedProblem = isUnchanged || blankFound ? false : Boolean(parsed.fixedProblem);

    return {
      status: 200,
      payload: {
        fixedProblem,
        feedback: {
          isReady: fixedProblem,
          targetSpan,
          praise: sanitizeCoachText(
            typeof parsed.praise === 'string' ? parsed.praise : 'Nice try revising your sentence!'
          ),
          fix: sanitizeCoachText(
            typeof parsed.fix === 'string' ? parsed.fix : `Check "${targetSpan}" one more time.`
          ),
          question: sanitizeCoachText(
            typeof parsed.question === 'string'
              ? parsed.question
              : 'Does this sentence now have a clear subject and verb?'
          ),
          hint2Question: sanitizeCoachText(
            typeof parsed.hint2Question === 'string'
              ? parsed.hint2Question
              : 'Read this sentence out loud. Is every word in the right form?'
          ),
          hint3Example: sanitizeCoachText(
            typeof parsed.hint3Example === 'string'
              ? parsed.hint3Example
              : 'Example: I enjoy reading because it helps me relax.'
          ),
        },
      },
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const status =
      typeof (error as { status?: unknown })?.status === 'number'
        ? (error as { status: number }).status
        : 502;
    console.error('Check rewrite error:', errMsg);
    return {
      status: status >= 400 && status < 600 ? status : 502,
      payload: {
        error: 'Could not check your rewrite right now.',
        detail: errMsg.slice(0, 300),
      },
    };
  }
}

export async function handleTranslateKo(rawBody: unknown): Promise<ServiceResult> {
  const body = (rawBody || {}) as {
    praise?: unknown;
    fix?: unknown;
    question?: unknown;
    hint2Question?: unknown;
    hint3Example?: unknown;
  };

  const praise = typeof body.praise === 'string' ? body.praise.slice(0, 400) : '';
  const fix = typeof body.fix === 'string' ? body.fix.slice(0, 400) : '';
  const question = typeof body.question === 'string' ? body.question.slice(0, 400) : '';
  const hint2Question =
    typeof body.hint2Question === 'string' ? body.hint2Question.slice(0, 400) : '';
  const hint3Example =
    typeof body.hint3Example === 'string' ? body.hint3Example.slice(0, 400) : '';

  const ai = getGenAIClient();
  if (!ai) {
    return { status: 503, payload: { error: 'Translation service is temporarily unavailable.' } };
  }

  try {
    const parsed = await generateCoachJson(
      ai,
      JSON.stringify({ praise, fix, question, hint2Question, hint3Example }),
      'Translate each field of the English writing coach feedback into warm, natural Korean for a Korean middle school Grade 1 student (age 13). Keep any quoted English phrases inside quotation marks untranslated so the student knows which part of their English text to look at. For hint3Example, translate the explanation naturally while keeping the English example sentence clear (or giving the Korean meaning right beside it). Never add a corrected version of the student sentence.',
      {
        type: Type.OBJECT,
        properties: {
          praiseKo: { type: Type.STRING },
          fixKo: { type: Type.STRING },
          questionKo: { type: Type.STRING },
          hint2Ko: { type: Type.STRING },
          hint3Ko: { type: Type.STRING },
        },
        required: ['praiseKo', 'fixKo', 'questionKo', 'hint2Ko', 'hint3Ko'],
      }
    );

    return {
      status: 200,
      payload: {
        praiseKo: typeof parsed.praiseKo === 'string' ? parsed.praiseKo : '',
        fixKo: typeof parsed.fixKo === 'string' ? parsed.fixKo : '',
        questionKo: typeof parsed.questionKo === 'string' ? parsed.questionKo : '',
        hint2Ko: typeof parsed.hint2Ko === 'string' ? parsed.hint2Ko : '',
        hint3Ko: typeof parsed.hint3Ko === 'string' ? parsed.hint3Ko : '',
      },
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const status =
      typeof (error as { status?: unknown })?.status === 'number'
        ? (error as { status: number }).status
        : 502;
    console.error('Korean translation error:', errMsg);
    return {
      status: status >= 400 && status < 600 ? status : 502,
      payload: {
        error: 'Could not translate feedback right now.',
        detail: errMsg.slice(0, 300),
      },
    };
  }
}

export async function serveVercelPost(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
  handler: (body: unknown) => Promise<ServiceResult>
): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body: unknown = req.body;
  if (body === undefined) {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      body = raw ? JSON.parse(raw) : {};
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
      return;
    }
  } else if (typeof body === 'string') {
    try {
      body = body ? JSON.parse(body) : {};
    } catch {
      body = {};
    }
  }

  const result = await handler(body);
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(result.payload));
}
