import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const PRIVACY_WARNING_MESSAGE =
  'Please do not share your real name, school, phone number, or address. Remove your personal information before continuing.';

const SCHOOL_PATTERN =
  /\b([A-Za-z가-힣0-9]+\s+)?(elementary|middle|high)\s+school\b|\bmy school is\b|\bi go to\s+[A-Z][a-zA-Z]+(\s+[A-Z][a-zA-Z]+)*\s+school\b|[가-힣]+(초등학교|중학교|고등학교)/i;
const NAME_INTRO_PATTERN =
  /\bmy name is\s+[A-Za-z가-힣]{2,}|\bi am\s+(?!(?:happy|sad|good|fine|great|tired|excited|hungry|ready|thirteen|twelve|fourteen|a\s+student|a\s+boy|a\s+girl|in\s+grade)\b)[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b|\bi'm\s+(?!(?:happy|sad|good|fine|great|tired|excited|hungry|ready|thirteen|twelve|fourteen|a\s+student|a\s+boy|a\s+girl)\b)[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b|내\s*이름은\s*[가-힣]{2,}/i;
const PHONE_PATTERN =
  /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b|\b0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}\b|\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b|\bmy (phone|cell|mobile)( number)? is\b/i;
const ADDRESS_PATTERN =
  /\bmy address is\b|\bi live (in|at|on)\s+\d+\s+[A-Za-z0-9\s]+(street|st|road|rd|avenue|ave|apt|apartment|dong|gu|ro|gil)\b|\b\d{1,5}\s+[A-Za-z]+\s+(street|st|road|rd|avenue|ave|ro|gil)\b|[가-힣0-9\s]+(아파트\s*\d+동|\d+번길|\d+로\s*\d+)/i;

function hasPersonalInfo(text: string): boolean {
  return (
    NAME_INTRO_PATTERN.test(text) ||
    SCHOOL_PATTERN.test(text) ||
    PHONE_PATTERN.test(text) ||
    ADDRESS_PATTERN.test(text)
  );
}

const HANGUL_REGEX = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const ENGLISH_WORD_REGEX = /[a-zA-Z]+(?:'[a-zA-Z]+)?/g;

function checkEnglishInput(text: string): { ok: boolean; error: string } {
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

function hasUnfilledBlank(text: string): boolean {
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

async function callWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: unknown })?.status;
      if (status === 429) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function generateCoachJson(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const tryModel = async (model: string, thinkingLevel: ThinkingLevel) => {
    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema,
        },
      })
    );
    const raw = (response.text ?? '{}')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    return JSON.parse(raw) as Record<string, unknown>;
  };

  try {
    return await tryModel('gemini-4-hydrogen', ThinkingLevel.LOW);
  } catch (err) {
    const status = (err as { status?: unknown })?.status;
    if (status === 429) {
      return await tryModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/coach-feedback', async (req, res) => {
    const body = (req.body || {}) as {
      topic?: unknown;
      level?: unknown;
      draft?: unknown;
    };

    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : 'My Favorite Hobby';
    const level = body.level === 1 || body.level === 2 || body.level === 3 ? body.level : 2;
    const draft = typeof body.draft === 'string' ? body.draft.trim().slice(0, 2000) : '';

    if (!draft) {
      res.status(400).json({ error: 'Draft text is required.' });
      return;
    }

    if (hasPersonalInfo(draft)) {
      res.status(400).json({ piiDetected: true, error: PRIVACY_WARNING_MESSAGE });
      return;
    }

    const englishCheck = checkEnglishInput(draft);
    if (!englishCheck.ok) {
      res.status(400).json({ nonEnglish: true, error: englishCheck.error });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({ error: 'AI coach service is temporarily unavailable.' });
      return;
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

      res.json({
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
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 502;
      console.error('Coach feedback error:', errMsg);
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: 'Coach Right could not respond right now.',
        detail: errMsg.slice(0, 300),
      });
    }
  });

  app.post('/api/check-rewrite', async (req, res) => {
    const body = (req.body || {}) as {
      topic?: unknown;
      level?: unknown;
      previousDraft?: unknown;
      rewrittenDraft?: unknown;
      previousTargetSpan?: unknown;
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

    if (!rewrittenDraft) {
      res.status(400).json({ error: 'Rewritten draft is required.' });
      return;
    }

    if (hasPersonalInfo(rewrittenDraft)) {
      res.status(400).json({ piiDetected: true, error: PRIVACY_WARNING_MESSAGE });
      return;
    }

    const englishCheck = checkEnglishInput(rewrittenDraft);
    if (!englishCheck.ok) {
      res.status(400).json({ nonEnglish: true, error: englishCheck.error });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({ error: 'AI coach service is temporarily unavailable.' });
      return;
    }

    try {
      const blankFound = hasUnfilledBlank(rewrittenDraft);
      const prompt = [
        `Topic: ${topic} (Level ${level})`,
        `Previous draft:\n"""\n${previousDraft}\n"""`,
        `Previously highlighted part: "${previousTargetSpan}"`,
        `Unfilled blank markers remaining in rewrite: ${blankFound ? 'YES' : 'No'}`,
        `Student's rewritten draft:\n"""\n${rewrittenDraft}\n"""`,
        '',
        'Evaluate the student rewrite carefully with real judgment:',
        '1. If ANY "____" blank still remains anywhere in the rewritten draft, you MUST set fixedProblem=false and highlight the remaining blank.',
        '2. If the student changed a blank or sentence into nonsense, random words, or off-topic text, you MUST set fixedProblem=false and ask them to write a real, meaningful English idea.',
        '3. Set fixedProblem=true ONLY if they genuinely corrected the previous issue in clear, meaningful, on-topic English and left no blanks.',
        '4. Always provide short CEFR A2 feedback (<12 words per sentence) with truthful praise, fix, question, hint2Question, and hint3Example (different topic, NEVER rewriting the student sentence).',
      ].join('\n');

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

      res.json({
        fixedProblem,
        feedback: {
          isReady: fixedProblem,
          targetSpan,
          praise: sanitizeCoachText(
            typeof parsed.praise === 'string'
              ? parsed.praise
              : 'Nice work revising your sentence!'
          ),
          fix: sanitizeCoachText(
            typeof parsed.fix === 'string' ? parsed.fix : `Check "${targetSpan}" one more time.`
          ),
          question: sanitizeCoachText(
            typeof parsed.question === 'string'
              ? parsed.question
              : 'Does every sentence read smoothly now?'
          ),
          hint2Question: sanitizeCoachText(
            typeof parsed.hint2Question === 'string'
              ? parsed.hint2Question
              : 'Read your sentence aloud. Does the verb match the subject?'
          ),
          hint3Example: sanitizeCoachText(
            typeof parsed.hint3Example === 'string'
              ? parsed.hint3Example
              : 'Example: She plays the piano because it makes her happy.'
          ),
        },
      });
    } catch (error) {
      console.error('Check rewrite error:', error);
      res.status(502).json({ error: 'Coach Right could not check your rewrite right now.' });
    }
  });

  app.post('/api/translate-ko', async (req, res) => {
    const body = (req.body || {}) as {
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
      res.status(503).json({ error: 'Translation service is temporarily unavailable.' });
      return;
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
      res.json({
        praiseKo: typeof parsed.praiseKo === 'string' ? parsed.praiseKo : '',
        fixKo: typeof parsed.fixKo === 'string' ? parsed.fixKo : '',
        questionKo: typeof parsed.questionKo === 'string' ? parsed.questionKo : '',
        hint2Ko: typeof parsed.hint2Ko === 'string' ? parsed.hint2Ko : '',
        hint3Ko: typeof parsed.hint3Ko === 'string' ? parsed.hint3Ko : '',
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const status =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : 502;
      console.error('Korean translation error:', errMsg);
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: 'Could not translate feedback right now.',
        detail: errMsg.slice(0, 300),
      });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch {
      if (fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
      }
    }
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Write Right! server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
