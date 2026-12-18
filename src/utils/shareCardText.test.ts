import assert from 'node:assert/strict';
import test from 'node:test';

import { ellipsizeText, wrapTextLines } from './shareCardText.ts';

/** Faux contexte de mesure : 10 px par caractère (identique à un canvas). */
const measure = (text: string) => text.length * 10;

test('wrapTextLines coupe aux mots entiers', () => {
  assert.deepEqual(wrapTextLines(measure, 'un deux trois quatre', 90), [
    'un deux',
    'trois',
    'quatre',
  ]);
});

test('wrapTextLines garde un mot trop long sur sa propre ligne', () => {
  assert.deepEqual(wrapTextLines(measure, 'anticonstitutionnellement x', 50), [
    'anticonstitutionnellement',
    'x',
  ]);
});

test('wrapTextLines gère un texte vide', () => {
  assert.deepEqual(wrapTextLines(measure, '   ', 100), []);
});

test('ellipsizeText garde le texte quand il tient', () => {
  assert.equal(ellipsizeText(measure, 'court', 100), 'court');
});

test('ellipsizeText termine par … quand ça dépasse', () => {
  assert.equal(ellipsizeText(measure, 'beaucoup trop long', 90), 'beaucoup…');
});

test('ellipsizeText ne boucle pas sur un texte plus fin qu’un « … »', () => {
  assert.equal(ellipsizeText(measure, 'long', 10), '…');
});
