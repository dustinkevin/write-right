export interface PrivacyCheckResult {
  hasPersonalInfo: boolean;
  reasons: string[];
  message: string;
}

export const PRIVACY_WARNING_MESSAGE =
  'Please do not share your real name, school, phone number, or address. Remove your personal information before continuing.';

const NON_NAME_WORDS = new Set([
  'a',
  'an',
  'the',
  'in',
  'at',
  'on',
  'to',
  'for',
  'with',
  'from',
  'by',
  'of',
  'very',
  'so',
  'really',
  'too',
  'not',
  'now',
  'always',
  'usually',
  'often',
  'here',
  'there',
  'home',
  'back',
  'ready',
  'fine',
  'good',
  'great',
  'happy',
  'sad',
  'tired',
  'excited',
  'hungry',
  'busy',
  'sorry',
  'sure',
  'okay',
  'ok',
  'going',
  'playing',
  'eating',
  'watching',
  'reading',
  'studying',
  'feeling',
  'living',
  'working',
  'writing',
  'trying',
  'having',
  'making',
  'getting',
  'korean',
  'english',
  'student',
  'grade',
  'twelve',
  'thirteen',
  'fourteen',
  'boy',
  'girl',
  'friends',
  'friend',
  'school',
  'class',
]);

const GENERIC_SCHOOL_PREFIXES = new Set([
  'a',
  'an',
  'the',
  'my',
  'our',
  'your',
  'his',
  'her',
  'their',
  'this',
  'that',
  'in',
  'at',
  'to',
  'from',
  'for',
  'after',
  'before',
  'during',
  'since',
  'until',
  'new',
  'old',
  'big',
  'small',
  'good',
  'great',
  'best',
  'first',
  'local',
  'public',
  'private',
  'korean',
  'junior',
  'senior',
  'every',
  'each',
  'some',
  'another',
  'other',
  'same',
  'next',
  'last',
  'starting',
  'start',
  'finish',
  'finished',
  'love',
  'like',
  'fun',
  'nice',
  'cool',
  'near',
  'far',
  'pretty',
  'clean',
  'very',
  'so',
  'really',
]);

function hasNameIntro(text: string): boolean {
  if (/\bmy\s+name\s+is\s+[A-Za-z가-힣]{2,}/i.test(text) || /내\s*이름은\s*[가-힣]{2,}/.test(text)) {
    return true;
  }

  // Case-sensitive check for full proper-noun names after "I am" / "I'm" (e.g. "I am Kim Minjun")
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

  // Case-sensitive proper noun before Elementary/Middle/High School (e.g. "Daechi Middle School")
  const namedSchoolMatches = text.matchAll(
    /\b([A-Z][a-zA-Z0-9-]{1,20})\s+(?:Elementary|Middle|High|elementary|middle|high)\s+(?:School|school)\b/g
  );
  for (const match of namedSchoolMatches) {
    if (!GENERIC_SCHOOL_PREFIXES.has(match[1].toLowerCase())) {
      return true;
    }
  }

  // "I go to <ProperName> [School]" or "My school is <ProperName>"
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

export function checkPersonalInfo(text: string): PrivacyCheckResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { hasPersonalInfo: false, reasons: [], message: '' };
  }

  const reasons: string[] = [];

  if (hasNameIntro(trimmed)) {
    reasons.push('real name');
  }
  if (hasSchoolName(trimmed)) {
    reasons.push('school name');
  }
  if (PHONE_PATTERN.test(trimmed)) {
    reasons.push('phone number');
  }
  if (ADDRESS_PATTERN.test(trimmed)) {
    reasons.push('address');
  }

  return {
    hasPersonalInfo: reasons.length > 0,
    reasons,
    message: reasons.length > 0 ? PRIVACY_WARNING_MESSAGE : '',
  };
}
