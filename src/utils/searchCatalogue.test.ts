import assert from 'node:assert/strict';
import test from 'node:test';

import type { Artist, Track } from '../types/music.ts';
import { fold, searchCatalogue, suggestWords, typedLength } from './searchCatalogue.ts';

const account: Artist = { id: 'a', name: 'Aizen', genres: ['Rap'] };
const track = (id: string, title: string, extra: Partial<Track> = {}): Track => ({
  id,
  title,
  artist: account,
  duration: 200,
  ...extra,
});
const index = {
  tracks: [
    track('lost', 'Fally_Ipupa_-_Lost', { plays: 2 }),
    track('roi', 'Fally_Ipupa_-_Roi_Manitou', { plays: 9 }),
    track('melo', 'Tiakola_-_Mélo_Décalé'),
    track('alpha', 'Damso,_Kalash_-_Alpha'),
    track('renoir', '01. Renoir (feat. Curieux)', { album: { id: 'a:33', title: 'Expedition 33' }, genre: 'R&B' }),
    track('cn', '5000_years__五千年的烟火'),
  ],
  artists: [account],
  playlists: [{ id: 'p', title: 'Soirée Fally', tracks: [] }],
};
const ids = (query: string) => searchCatalogue(index, query).tracks.map(({ id }) => id);

test('les accents, majuscules et tirets bas ne comptent pas', () => {
  assert.equal(fold('Mélo_Décalé'), 'melo decale');
  assert.deepEqual(ids('melo dec'), ['melo']);
  assert.deepEqual(ids('MÉLO'), ['melo']);
  assert.deepEqual(ids('五千'), ['cn']);
});

test('des résultats dès la première lettre, les plus écoutés d’abord', () => {
  assert.deepEqual(ids('f').slice(0, 2), ['roi', 'lost']);
  assert.deepEqual(ids('fally lo'), ['lost']);
  assert.deepEqual(ids('lost fally'), ['lost']);
});

test('album, genre, playlist et artiste se retrouvent', () => {
  assert.equal(searchCatalogue(index, 'exped').albums[0]?.title, 'Expedition 33');
  assert.deepEqual(ids('R&B'), ['renoir']);
  assert.equal(searchCatalogue(index, 'soiree').playlists.length, 1);
  assert.equal(searchCatalogue(index, 'aiz').artists.length, 1);
});

test('une faute de frappe trouve quand même', () => {
  assert.deepEqual(ids('faly'), ['roi', 'lost']);
  assert.deepEqual(ids('tiakloa'), ['melo']);
  assert.deepEqual(ids('dasmo'), ['alpha']);
  assert.deepEqual(ids('zzzz'), []);
  assert.deepEqual(ids('  '), []);
});

test('des mots sont proposés pendant la frappe', () => {
  assert.deepEqual(suggestWords(index, 'fal'), ['fally ipupa', 'fally ipupa roi manitou', 'fally ipupa lost']);
  assert.deepEqual(suggestWords(index, 'ipu')[0], 'fally ipupa');
  assert.deepEqual(suggestWords(index, 'lost'), ['lost fally ipupa']);
  assert.deepEqual(suggestWords(index, 'tiakloa')[0], 'tiakola');
  assert.deepEqual(suggestWords(index, 'zzzz'), []);
  assert.equal(typedLength('mélo décalé', 'melo d'), 6);
  assert.equal(typedLength('fally ipupa', 'ipu'), 0);
});

test('reste immédiat sur un grand catalogue', () => {
  const tracks = Array.from({ length: 10_000 }, (_, i) => track(`t${i}`, `Artiste${i % 700}_-_Chanson_${i}`));
  const big = { ...index, tracks };
  searchCatalogue(big, 'a');
  const start = performance.now();
  searchCatalogue(big, 'chanson 99');
  assert.ok(performance.now() - start < 100);
});
