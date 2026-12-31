import assert from 'node:assert/strict';
import test from 'node:test';

import type { HistoryEntry, Track } from '../types/music.ts';
import { becauseYouListen, dailyDiscovery, readyMixes, weekSummary } from './homeMix.ts';
import { homeFilters, momentAt, sectionOrder, spreadCovers, styleOfFilter } from './homePlan.ts';

const song = (id: string, title: string, genre = 'Rap'): Track => ({
  id,
  title,
  genre,
  artist: { id: 'compte', name: 'Aizen' },
  duration: 200,
  coverUrl: `${id}.jpg`,
});
const catalogue = [song('a', 'Dave_-_Un'), song('b', 'Dave_-_Deux'), song('c', 'Yame_-_Trois'), song('d', 'Fally_-_Quatre', 'Rumba')];
const now = new Date(2026, 11, 31, 12);
const played = (track: Track, day: number): HistoryEntry => ({
  id: `${track.id}${day}`,
  title: track.title,
  artist: 'Aizen',
  durationMs: 0,
  playedAt: new Date(2026, 11, day, 10).toISOString(),
  track,
});

test('chaque moment montre toutes les sections, une fois', () => {
  const orders = (['matin', 'apres-midi', 'soir', 'nuit'] as const).map(sectionOrder);
  for (const order of orders) assert.deepEqual([...order].sort(), [...orders[0]].sort());
  assert.deepEqual([4, 5, 12, 18, 23].map((hour) => momentAt(new Date(2026, 0, 1, hour))), [
    'nuit', 'matin', 'apres-midi', 'soir', 'nuit',
  ]);
});

test('pastilles : un style seulement s’il remplit un mix', () => {
  const filters = homeFilters(readyMixes(catalogue), true).map(({ value }) => value);
  assert.deepEqual(filters, ['tout', 'nouveautes', 'mix', 'radios', 'style-rap']);
  assert.equal(styleOfFilter('style-rap'), 'rap');
  assert.equal(styleOfFilter('mix'), null);
});

test('le vrai chanteur, jamais le compte qui publie', () => {
  const because = becauseYouListen(catalogue, [played(catalogue[0], 30)], now.getTime());
  assert.equal(because?.artist, 'Dave');
  assert.deepEqual(because?.tracks.map(({ id }) => id), ['b', 'a', 'c']);
});

test('découverte jamais écoutée, semaine de sept jours', () => {
  const history = [played(catalogue[0], 31), played(catalogue[1], 25), played(catalogue[2], 24)];
  assert.equal(dailyDiscovery(catalogue, {}, history, now)?.id, 'd');
  const week = weekSummary(history, now);
  assert.deepEqual(week.days.map(({ plays }) => plays), [1, 0, 0, 0, 0, 0, 1]);
  assert.equal(week.singer, 'Dave');
});

test('deux cartes voisines n’ont pas la même pochette', () => {
  const covers = spreadCovers([{ id: 'x', tracks: catalogue }, { id: 'y', tracks: catalogue }], ['a.jpg']);
  assert.deepEqual([...covers.values()], ['b.jpg', 'c.jpg']);
});
