/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Validates that every adversarial payload in security_spec.md is rejected
 * with PERMISSION_DENIED and legitimate student/teacher operations succeed.
 *
 * Run against Firebase Emulator when available:
 *   @firebase/rules-unit-testing
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated write to writingRecords',
    auth: null,
    operation: 'create',
    path: 'writingRecords/rec_unauth',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing: Student A writes record with studentUid=uidB',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: 'writingRecords/rec_spoof',
    payload: { studentUid: 'uidB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email spoofing: unverified email matching teacher attempts list',
    auth: { uid: 'attacker', email: 'Dustinkevin2006@gmail.com', email_verified: false },
    operation: 'list',
    path: 'writingRecords',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Student scraping all writingRecords without owner filter',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'list',
    path: 'writingRecords',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Student reading peer record via get',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'get',
    path: 'writingRecords/recOfUidB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Teacher mutating or deleting student record (read-only enforcement)',
    auth: { uid: 'teacherUid', email: 'Dustinkevin2006@gmail.com', email_verified: true },
    operation: 'update',
    path: 'writingRecords/rec1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow ghost field injection (isAdmin / teacherScore)',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: 'writingRecords/rec_ghost',
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid scaffolding level out of [1, 2, 3]',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: 'users/uidA',
    payload: { currentLevel: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Resource poisoning: oversized document ID (> 128 chars)',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: `writingRecords/${'a'.repeat(160)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array value poisoning in hintLevelsUsed',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: 'writingRecords/rec_array',
    payload: { hintLevelsUsed: [1, 99] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Timestamp forgery (client clock instead of request.time)',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'create',
    path: 'writingRecords/rec_ts',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable uid or createdAt tampering on UserProfile update',
    auth: { uid: 'uidA', email: 'studentA@example.com', email_verified: true },
    operation: 'update',
    path: 'users/uidA',
    payload: { uid: 'uidB' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
