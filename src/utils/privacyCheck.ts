export interface PrivacyCheckResult {
  hasPersonalInfo: boolean;
  reasons: string[];
  message: string;
}

export const PRIVACY_WARNING_MESSAGE =
  'Please do not share your real name, school, phone number, or address. Remove your personal information before continuing.';

const SCHOOL_PATTERN =
  /\b([A-Za-z가-힣0-9]+\s+)?(elementary|middle|high)\s+school\b|\bmy school is\b|\bi go to\s+[A-Z][a-zA-Z]+(\s+[A-Z][a-zA-Z]+)*\s+school\b|[가-힣]+(초등학교|중학교|고등학교)/i;

const NAME_INTRO_PATTERN =
  /\bmy name is\s+[A-Za-z가-힣]{2,}|\bi am\s+(?!(?:happy|sad|good|fine|great|tired|excited|hungry|ready|thirteen|twelve|fourteen|a\s+student|a\s+boy|a\s+girl|in\s+grade)\b)[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b|\bi'm\s+(?!(?:happy|sad|good|fine|great|tired|excited|hungry|ready|thirteen|twelve|fourteen|a\s+student|a\s+boy|a\s+girl)\b)[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b|내\s*이름은\s*[가-힣]{2,}/i;

const PHONE_PATTERN =
  /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b|\b0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}\b|\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b|\bmy (phone|cell|mobile)( number)? is\b/i;

const ADDRESS_PATTERN =
  /\bmy address is\b|\bi live (in|at|on)\s+\d+\s+[A-Za-z0-9\s]+(street|st|road|rd|avenue|ave|apt|apartment|dong|gu|ro|gil)\b|\b\d{1,5}\s+[A-Za-z]+\s+(street|st|road|rd|avenue|ave|ro|gil)\b|[가-힣0-9\s]+(아파트\s*\d+동|\d+번길|\d+로\s*\d+)/i;

export function checkPersonalInfo(text: string): PrivacyCheckResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { hasPersonalInfo: false, reasons: [], message: '' };
  }

  const reasons: string[] = [];

  if (NAME_INTRO_PATTERN.test(trimmed)) {
    reasons.push('real name');
  }
  if (SCHOOL_PATTERN.test(trimmed)) {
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
