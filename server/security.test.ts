import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowLimiter,
  createSessionToken,
  hashPassword,
  verifyEnvPasscode,
  verifyPassword,
  verifySessionToken,
} from './security.ts';

test('scrypt password hashing and verification succeed for matching password and reject mismatch', () => {
  const hash = hashPassword('Sarthi@2026');
  assert.equal(verifyPassword('Sarthi@2026', hash), true);
  assert.equal(verifyPassword('wrong-pass', hash), false);
  assert.equal(verifyPassword('Sarthi@2026', 'invalid-hash'), false);
});

test('verifyEnvPasscode uses timing-safe comparison', () => {
  assert.equal(verifyEnvPasscode('secret-123', 'secret-123'), true);
  assert.equal(verifyEnvPasscode('secret-124', 'secret-123'), false);
  assert.equal(verifyEnvPasscode('short', 'secret-123'), false);
});

test('HMAC session token creates, verifies, and expires cleanly', () => {
  const now = 1_700_000_000_000;
  const token = createSessionToken(now);
  const verified = verifySessionToken(token, now + 1000);
  assert.ok(verified);
  assert.equal(verified?.role, 'admin');

  // Tampered token rejected
  const tampered = token.slice(0, -2) + 'xx';
  assert.equal(verifySessionToken(tampered, now + 1000), null);

  // Expired token rejected (after 8 hours)
  assert.equal(verifySessionToken(token, now + 9 * 60 * 60 * 1000), null);
});

test('SlidingWindowLimiter caps bursts within window and resets after window', () => {
  const limiter = new SlidingWindowLimiter(1000, 2);
  assert.equal(limiter.allow('1.2.3.4', 100), true);
  assert.equal(limiter.allow('1.2.3.4', 200), true);
  assert.equal(limiter.allow('1.2.3.4', 300), false);
  assert.equal(limiter.allow('1.2.3.4', 1500), true);
});
