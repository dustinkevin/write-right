export type AppScreen =
  | 'start'
  | 'plan'
  | 'draft'
  | 'hint'
  | 'rewrite'
  | 'finish'
  | 'records'
  | 'teacher';

export type SupportLevel = 1 | 2 | 3;

export type HintStep = 1 | 2 | 3;

export interface PlanNotes {
  where: string;
  whoWith: string;
  whatDid: string;
  howWas: string;
}

export interface TopicItem {
  id: string;
  title: string;
  titleKo: string;
  prompt: string;
  level1Frames: string[];
  level1Questions: string[];
  level2Keywords: string[];
  level2Questions: string[];
  level3Guide: string;
  sampleParagraph: string;
}

export interface CoachFeedback {
  isReady: boolean;
  targetSpan: string;
  praise: string;
  fix: string;
  question: string;
  hint2Question: string;
  hint3Example: string;
  uncertainNote?: string;
  isFallback?: boolean;
}

export interface KoreanTranslation {
  praiseKo: string;
  fixKo: string;
  questionKo: string;
  hint2Ko?: string;
  hint3Ko?: string;
}

export interface WritingRecord {
  id: string;
  studentUid: string;
  studentName: string;
  date: string;
  topic: string;
  level: SupportLevel;
  nextLevel: SupportLevel;
  hintsUsedCount: number;
  hintLevelsUsed: HintStep[];
  planNotes: PlanNotes;
  originalDraft: string;
  finalParagraph: string;
  reflection: string;
  createdAtMs?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  currentLevel: SupportLevel;
}
