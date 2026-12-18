import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Static validation of our Dirty Dozen security invariants against DRAFT_firestore.rules / firestore.rules
const rulesPath = fs.existsSync('./firestore.rules') ? './firestore.rules' : './DRAFT_firestore.rules';
const rules = fs.readFileSync(rulesPath, 'utf8');

test('rules start with rules_version 2 and default-deny catch-all', () => {
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('rules enforce email_verified, isValidId, and server timestamp checks', () => {
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
});

test('rules isolate PII in /users/{userId}/private/{docId} and prohibit blanket list', () => {
  assert.match(rules, /match \/private\/\{docId\}/);
  assert.doesNotMatch(rules, /allow list:\s*if\s*isSignedIn\(\);/);
  assert.match(rules, /existing\(\)\.ownerId\s*==\s*request\.auth\.uid/);
});

test('sharedBoards tasks enforce Master Gate and tiered affectedKeys allowlists', () => {
  assert.match(rules, /match \/sharedBoards\/\{boardId\}/);
  assert.match(rules, /parentBoard\(\)/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['status', 'updatedBy', 'updatedAt'\]\)/);
});
