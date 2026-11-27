import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type { HintStep, PlanNotes, SupportLevel, UserProfile, WritingRecord } from '../types.ts';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function clampLevel(val: unknown): SupportLevel {
  if (val === 1 || val === 2 || val === 3) return val;
  return 2;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const safeUid = sanitizeId(user.uid);
  const userPath = `users/${safeUid}`;
  const userRef = doc(db, 'users', safeUid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: safeUid,
        displayName: typeof data.displayName === 'string' ? data.displayName : user.displayName || 'Student',
        currentLevel: clampLevel(data.currentLevel),
      };
    }

    const displayName = (user.displayName || 'Student').trim().slice(0, 100) || 'Student';
    await setDoc(userRef, {
      uid: safeUid,
      displayName,
      currentLevel: 2,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: safeUid,
      displayName,
      currentLevel: 2,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserLevel(user: User, nextLevel: SupportLevel): Promise<void> {
  const safeUid = sanitizeId(user.uid);
  const userPath = `users/${safeUid}`;
  const userRef = doc(db, 'users', safeUid);
  const displayName = (user.displayName || 'Student').trim().slice(0, 100) || 'Student';

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: safeUid,
        displayName,
        currentLevel: clampLevel(nextLevel),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        currentLevel: clampLevel(nextLevel),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export interface CreateRecordInput {
  user: User;
  topic: string;
  level: SupportLevel;
  nextLevel: SupportLevel;
  hintsUsedCount: number;
  hintLevelsUsed: HintStep[];
  planNotes: PlanNotes;
  originalDraft: string;
  finalParagraph: string;
  reflection: string;
}

export async function saveWritingRecord(input: CreateRecordInput): Promise<string> {
  const recordId = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const recordPath = `writingRecords/${recordId}`;
  const safeUid = sanitizeId(input.user.uid);
  const studentName = (input.user.displayName || 'Student').trim().slice(0, 100) || 'Student';
  const today = new Date().toISOString().slice(0, 10);

  const boundedHintLevels = input.hintLevelsUsed
    .filter((lvl): lvl is HintStep => lvl === 1 || lvl === 2 || lvl === 3)
    .slice(0, 20);

  const boundedHintsCount = Math.max(0, Math.min(20, Math.round(input.hintsUsedCount)));

  const sanitizedPlan: PlanNotes = {
    where: input.planNotes.where.trim().slice(0, 300),
    whoWith: input.planNotes.whoWith.trim().slice(0, 300),
    whatDid: input.planNotes.whatDid.trim().slice(0, 300),
    howWas: input.planNotes.howWas.trim().slice(0, 300),
  };

  try {
    await setDoc(doc(db, 'writingRecords', recordId), {
      id: recordId,
      studentUid: safeUid,
      studentName,
      date: today,
      topic: input.topic.trim().slice(0, 120),
      level: clampLevel(input.level),
      nextLevel: clampLevel(input.nextLevel),
      hintsUsedCount: boundedHintsCount,
      hintLevelsUsed: boundedHintLevels,
      planNotes: sanitizedPlan,
      originalDraft: input.originalDraft.trim().slice(0, 2000),
      finalParagraph: input.finalParagraph.trim().slice(0, 2000),
      reflection: input.reflection.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    return recordId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, recordPath);
  }
}

function mapDocToRecord(docId: string, data: Record<string, unknown>): WritingRecord {
  const createdAtRaw = data.createdAt;
  const createdAtMs =
    createdAtRaw instanceof Timestamp ? createdAtRaw.toMillis() : Date.now();

  const rawHints = Array.isArray(data.hintLevelsUsed)
    ? data.hintLevelsUsed.filter((v): v is HintStep => v === 1 || v === 2 || v === 3)
    : [];

  const rawPlan =
    data.planNotes && typeof data.planNotes === 'object'
      ? (data.planNotes as Record<string, unknown>)
      : {};

  return {
    id: typeof data.id === 'string' ? data.id : docId,
    studentUid: typeof data.studentUid === 'string' ? data.studentUid : '',
    studentName: typeof data.studentName === 'string' ? data.studentName : 'Student',
    date: typeof data.date === 'string' ? data.date : '',
    topic: typeof data.topic === 'string' ? data.topic : '',
    level: clampLevel(data.level),
    nextLevel: clampLevel(data.nextLevel),
    hintsUsedCount: typeof data.hintsUsedCount === 'number' ? data.hintsUsedCount : 0,
    hintLevelsUsed: rawHints,
    planNotes: {
      where: typeof rawPlan.where === 'string' ? rawPlan.where : '',
      whoWith: typeof rawPlan.whoWith === 'string' ? rawPlan.whoWith : '',
      whatDid: typeof rawPlan.whatDid === 'string' ? rawPlan.whatDid : '',
      howWas: typeof rawPlan.howWas === 'string' ? rawPlan.howWas : '',
    },
    originalDraft: typeof data.originalDraft === 'string' ? data.originalDraft : '',
    finalParagraph: typeof data.finalParagraph === 'string' ? data.finalParagraph : '',
    reflection: typeof data.reflection === 'string' ? data.reflection : '',
    createdAtMs,
  };
}

export function subscribeMyRecords(
  uid: string,
  onData: (records: WritingRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const q = query(collection(db, 'writingRecords'), where('studentUid', '==', safeUid));
  const path = `writingRecords?studentUid=${safeUid}`;

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapDocToRecord(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAllRecordsForTeacher(
  onData: (records: WritingRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const colRef = collection(db, 'writingRecords');
  const path = 'writingRecords';

  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapDocToRecord(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
