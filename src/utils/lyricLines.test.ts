import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chorusStart, lineIndexAt, parseLyrics } from './lyricLines.ts';

test('lit un LRC, même avec plusieurs repères sur une ligne', () => {
  const lines = parseLyrics('[ar:Miva]\n[00:12.50]Le jour se lève\n[00:20.00][01:05.25]Chante avec moi');
  assert.deepEqual(lines, [
    { at: 12.5, text: 'Le jour se lève' },
    { at: 20, text: 'Chante avec moi' },
    { at: 65.25, text: 'Chante avec moi' },
  ]);
  assert.equal(lineIndexAt(lines, 5), -1);
  assert.equal(lineIndexAt(lines, 21), 1);
  assert.equal(chorusStart(lines), 20);
});

test('un texte sans repères ne donne aucune ligne', () => {
  assert.deepEqual(parseLyrics('Le jour se lève\nsur ton jardin'), []);
});
