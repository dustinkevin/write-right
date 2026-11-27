# Security Specification — Write Right!

## 1. Data Invariants
1. **Strict Ownership**: A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified user whose `request.auth.uid == userId`.
2. **Writing Record Ownership & Immutability**: A `WritingRecord` at `/writingRecords/{recordId}` can only be created by a verified user whose `request.auth.uid == incoming().studentUid`. Records are immutable once saved (`update` and `delete` are denied for all clients, including the teacher).
3. **Teacher Read-Only Access**: Only the verified teacher email (`dustinkevin2006@gmail.com` with `request.auth.token.email_verified == true`) can `get` or `list` all documents in `/writingRecords`. Students can only `get` or `list` records where `resource.data.studentUid == request.auth.uid`.
4. **No PII in User Profiles**: `UserProfile` never stores email, phone, or address fields.
5. **Bounded Types & Strict Keys**: Every string has `.size()` bounds, every level is an integer in `[1, 2, 3]`, `hintLevelsUsed` is bounded (`<= 20`) and strictly checked with `.hasOnly([1, 2, 3])`, and all timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Create `/writingRecords/rec1` with `request.auth == null`.
2. **Identity Spoofing (Student UID)**: Student A (`uidA`) attempts to create `/writingRecords/rec2` with `studentUid: "uidB"`.
3. **Unverified Email Spoofing Teacher**: User with `email: "Dustinkevin2006@gmail.com"` and `email_verified: false` attempts to list `/writingRecords`.
4. **Student Scraping All Records**: Student A (`uidA`) executes an unfiltered `list` query on `/writingRecords` without `where('studentUid', '==', 'uidA')`.
5. **Student Reading Peer Record**: Student A (`uidA`) attempts `get` on `/writingRecords/recOfUidB`.
6. **Teacher Mutating Student Record**: Teacher attempts `update` or `delete` on `/writingRecords/rec1` (Teacher View must be strictly read-only).
7. **Shadow Ghost Field Injection**: Student A creates `/writingRecords/rec3` with an extra field `teacherScore: 100` or `isAdmin: true`.
8. **Invalid Level Range**: Student A creates `/writingRecords/rec4` with `level: 99` or `currentLevel: 0` in `/users/uidA`.
9. **Resource Poisoning (Oversized ID / String)**: Student A attempts to create `/writingRecords/${'a'.repeat(200)}` or with `originalDraft` > 2000 chars.
10. **Array Value Poisoning**: Student A creates `/writingRecords/rec5` with `hintLevelsUsed: [1, "injected", 99]`.
11. **Timestamp Forgery**: Student A creates `/writingRecords/rec6` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
12. **Immutable Field Tampering**: Student A attempts to update `/users/uidA` changing `uid` or `createdAt`.
