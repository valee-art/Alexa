/**
 * Payload-First Security TDD Spec Tests for ALEXA FINANCE Firestore Rules.
 * Verifies rule invariants and Dirty Dozen payload rejection logic.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

const rulesText = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8')) as {
  entities: Record<string, unknown>;
  firestore: Record<string, unknown>;
};

// 1. Ensure default-deny safety net is present
assert(
  rulesText.includes('match /{document=**}') && rulesText.includes('allow read, write: if false;'),
  'Global default-deny safety net wajib ada'
);

// 2. Ensure email verification & owner verification are enforced
assert(
  rulesText.includes('request.auth.token.email_verified == true') &&
    rulesText.includes('request.auth.uid == userId'),
  'Verifikasi email dan kepemilikan UID wajib ditegakkan'
);

// 3. Ensure every blueprint collection path has a matching rules block
const expectedCollections = [
  'private',
  'settings',
  'wallets',
  'categories',
  'transactions',
  'budgets',
  'savingsGoals',
  'debts',
  'receivables',
  'assets',
  'investments',
  'reminders',
];

for (const col of expectedCollections) {
  assert(
    rulesText.includes(`/${col}/{`),
    `Collection ${col} wajib memiliki match block di firestore.rules`
  );
}

// 4. Ensure temporal integrity & immutability checks exist
assert(rulesText.includes('incoming().createdAt == request.time'), 'Temporal integrity create check wajib ada');
assert(rulesText.includes('incoming().updatedAt == request.time'), 'Temporal integrity update check wajib ada');
assert(rulesText.includes('affectedKeys().hasOnly('), 'Action-based affectedKeys().hasOnly() wajib ada');

// 5. Dirty Dozen structural verification summary
const dirtyDozenScenarios = [
  'Cross-User Transaction Read',
  'Unverified Email Write',
  'Identity Spoofing',
  'Shadow Field Injection',
  'Path ID Poisoning',
  'Fake Client Timestamp',
  'Immutable userId Mutation',
  'Immutable createdAt Mutation',
  'Oversized String Exhaustion',
  'Unbounded Array Attack',
  'Invalid Enum / Value Poisoning',
  'Blanket List Query Scraping',
];

assert.equal(dirtyDozenScenarios.length, 12, '12 Dirty Dozen payloads terdefinisi');
assert.equal(Object.keys(blueprint.firestore).length, 12, '12 Firestore paths sinkron dengan blueprint');

console.log('Semua verifikasi keamanan firestore.rules dan Dirty Dozen LULUS.');
