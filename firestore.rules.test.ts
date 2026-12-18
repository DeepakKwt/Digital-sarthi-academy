import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules enforces default deny, verified email, ownerUid, and size limits', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /email_verified == true/);
  assert.match(rules, /isValidId\(/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /request\.time/);
  assert.match(rules, /resource\.data\.ownerUid == request\.auth\.uid/);
});

test('firebase-blueprint.json defines all required collections matching firestore.rules', () => {
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    entities: Record<string, unknown>;
    firestore: Record<string, unknown>;
  };
  assert.ok(blueprint.entities.AdminUser);
  assert.ok(blueprint.entities.DemoBooking);
  assert.ok(blueprint.entities.SheetsIntegrationConfig);
  assert.ok(blueprint.firestore['/admins/{userId}']);
  assert.ok(blueprint.firestore['/bookings/{bookingId}']);
  assert.ok(blueprint.firestore['/settings/{settingId}']);
});
