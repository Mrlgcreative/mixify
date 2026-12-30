import assert from 'node:assert/strict';
import { test } from 'node:test';

import { verificationDelay } from './verificationDelay.ts';

test('la confirmation est vue en 3 s, puis la surveillance s’espace', () => {
  assert.equal(verificationDelay(0), 3_000);
  assert.equal(verificationDelay(9 * 60_000), 3_000);
  assert.equal(verificationDelay(10 * 60_000), 15_000);
});
