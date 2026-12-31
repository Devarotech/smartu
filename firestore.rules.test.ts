import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf-8')
);
const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf-8');

test('Phase 0 Security Rules & Blueprint Synchronicity Checks (Dirty Dozen)', () => {
  // 1. Default-deny safety net is first rule block
  const catchAllIdx = rules.indexOf('match /{document=**}');
  const firstCollectionIdx = rules.indexOf('match /admins/{adminId}');
  assert.ok(catchAllIdx > 0 && catchAllIdx < firstCollectionIdx, 'Catch-all deny must precede all collection rules');
  assert.ok(rules.includes('allow read, write: if false;'), 'Global default deny must exist');

  // 2. Every collection in firebase-blueprint.json has an explicit match block
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/studyNotes/{noteId}']);
  assert.ok(blueprint.firestore['/users/{userId}/decisionLogs/{logId}']);
  assert.ok(rules.includes('match /users/{userId}'));
  assert.ok(rules.includes('match /studyNotes/{noteId}'));
  assert.ok(rules.includes('match /decisionLogs/{logId}'));

  // 3. PII isolation: /users list is forbidden
  assert.ok(rules.includes('allow list: if false;'), 'Listing /users PII must be denied');

  // 4. Email verification & identity integrity
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('incoming().ownerId == request.auth.uid'));

  // 5. Shadow-field prevention via hasOnly + affectedKeys().hasOnly()
  assert.ok(rules.includes("data.keys().hasOnly(["));
  assert.ok(rules.includes("affectedKeys().hasOnly(['displayName', 'preferredExam', 'updatedAt'])"));
  assert.ok(rules.includes("affectedKeys().hasOnly(['title', 'subject', 'summary', 'keyPoints', 'updatedAt'])"));

  // 6. Orphaned subcollection prevention (Master Gate)
  assert.ok(rules.includes('parentUserExists(userId)'));

  // 7. Path variable ID poisoning guard
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));

  // 8. Blueprint maxLength synchronicity checks
  assert.ok(rules.includes(`data.displayName.size() <= ${blueprint.entities.UserCloudProfile.properties.displayName.maxLength}`));
  assert.ok(rules.includes(`data.summary.size() <= ${blueprint.entities.CloudStudyNote.properties.summary.maxLength}`));
  assert.ok(rules.includes(`data.promptExcerpt.size() <= ${blueprint.entities.DecisionCheckLog.properties.promptExcerpt.maxLength}`));

  // 9. Array bounding & element type guard
  assert.ok(rules.includes('data.keyPoints.size() <= 12'));
  assert.ok(rules.includes('data.keyPoints[0] is string'));

  // 10. Server timestamp enforcement
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));

  // 11. Immutable fields on update
  assert.ok(rules.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rules.includes('incoming().createdAt == existing().createdAt'));

  // 12. Secure list query enforcement (resource.data check)
  assert.ok(rules.includes('resource.data.ownerId == userId'));
});
