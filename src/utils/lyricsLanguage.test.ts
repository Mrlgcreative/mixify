import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isMostlyIn, lineKey, shortLanguage } from './lyricsLanguage.ts';

test('langue de l’appareil', () => {
  assert.equal(shortLanguage('en-GB'), 'en');
  assert.equal(shortLanguage(undefined), 'fr');
});

test('traduction proposée seulement dans une autre langue', () => {
  const fr = 'Je rentre tard et la ville dort\nOn ne dit rien mais je sais que tu es là';
  const ln = 'Nalingi yo mingi\nYaka kozonga na ndako';
  assert.equal(isMostlyIn(fr, 'fr'), true);
  assert.equal(isMostlyIn(fr, 'en'), false);
  assert.equal(isMostlyIn(ln, 'fr'), false);
  assert.equal(lineKey(' La  pluie '), 'La pluie');
});
