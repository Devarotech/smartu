# SmartYou Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Every collection path not explicitly matched is denied for all reads and writes.
2. **PII Isolation**: `/users/{userId}` holds email PII and is strictly readable/writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or a verified admin. Never allow blanket `isSignedIn()` reads or list queries over `/users`.
3. **Master Gate (Relational Sync)**: Subcollections `/users/{userId}/studyNotes/{noteId}` and `/users/{userId}/decisionLogs/{logId}` require the parent `/users/{userId}` document to exist (`exists(...)`) on write operations so orphaned subcollection records cannot be created.
4. **Validation Synchronicity**: Every string field enforces exact `.size()` limits matching `firebase-blueprint.json`; every array (`keyPoints`) enforces `.size() <= 12` and type checks its first element when non-empty.
5. **Temporal & Identity Integrity**: `ownerId` must equal `request.auth.uid` and `userId`, is immutable on update, and `createdAt` / `updatedAt` must equal `request.time`.
6. **Path Variable Hardening**: Single-document operations (`get`, `create`, `update`, `delete`) validate `isValidId()` on `{userId}`, `{noteId}`, and `{logId}` (`list` queries do not apply `isValidId` to the queried doc ID).
7. **Secure List Queries**: `allow list` on subcollections explicitly checks `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid123` with `auth == null`.
2. **Cross-User PII Read**: `GET /users/victimUid` authenticated as `attackerUid`.
3. **Unverified Email Write**: `CREATE /users/uid123` with `email_verified: false`.
4. **Shadow / Ghost Field Injection**: `CREATE /users/uid123` including extra field `isAdmin: true`.
5. **Identity Spoofing**: `CREATE /users/uid123/studyNotes/note1` with `ownerId: "victimUid"`.
6. **Orphaned Subcollection Write**: `CREATE /users/uid123/studyNotes/note1` when `/users/uid123` does not exist.
7. **ID Poisoning**: `CREATE /users/uid123/studyNotes/bad$id..with spaces` violating `^[a-zA-Z0-9_\-]+$`.
8. **Resource Exhaustion (Oversized Summary)**: `CREATE /users/uid123/studyNotes/note1` with `summary.length === 5000` (`> 4000`).
9. **Array Overflow / Type Poisoning**: `CREATE /users/uid123/studyNotes/note1` with `keyPoints: [12345]` or `13` items.
10. **Client Timestamp Forgery**: `CREATE /users/uid123/decisionLogs/log1` with client-forged `createdAt` (`!= request.time`).
11. **Immutable Field Tampering**: `UPDATE /users/uid123/studyNotes/note1` attempting to mutate `createdAt` or `ownerId`.
12. **Out-of-Bounds Metric Injection**: `CREATE /users/uid123/decisionLogs/log1` with `confidence: 2.5` (`> 1.0`) or `score: -0.2`.
