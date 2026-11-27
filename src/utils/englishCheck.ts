export interface EnglishCheckResult {
  isValidEnglish: boolean;
  reason?: 'empty' | 'korean' | 'gibberish';
  message: string;
}

const HANGUL_REGEX = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const ENGLISH_WORD_REGEX = /[a-zA-Z]+(?:'[a-zA-Z]+)?/g;

export function checkEnglishText(text: string): EnglishCheckResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      isValidEnglish: false,
      reason: 'empty',
      message: 'Please write your paragraph in English first. (영어로 문장을 작성해 주세요.)',
    };
  }

  if (HANGUL_REGEX.test(trimmed)) {
    return {
      isValidEnglish: false,
      reason: 'korean',
      message:
        'Please write in English! Remove Korean text and try writing simple English sentences. (한글 대신 영어로 문장을 작성해 주세요.)',
    };
  }

  const words = trimmed.match(ENGLISH_WORD_REGEX) || [];
  const meaningfulWords = words.filter((w) => {
    if (w.length === 1) {
      return w === 'I' || w === 'i' || w === 'a' || w === 'A';
    }
    // Reject obvious repeated-character keyboard mash like "aaaa" or "zzzz"
    if (/^(.)\1{2,}$/i.test(w)) {
      return false;
    }
    return true;
  });

  // Require at least 3 English words and at least one vowel in the text
  const hasVowels = /[aeiouyAEIOUY]/.test(trimmed);
  if (meaningfulWords.length < 3 || !hasVowels) {
    return {
      isValidEnglish: false,
      reason: 'gibberish',
      message:
        'Please write a short paragraph using real English words (at least 3 words). (실제 영어 단어로 짧은 문장을 작성해 주세요.)',
    };
  }

  return {
    isValidEnglish: true,
    message: '',
  };
}
