import assert from 'node:assert/strict';
import test from 'node:test';

import type { ArtistStats } from '../types/music';
import { instagramOf, joinLinks, metricView, otherLinks, signedTitle, toInstagram, toUrl } from './artistStudio.ts';

test('le chanteur passe devant le titre, sauf si le compte chante', () => {
  assert.equal(signedTitle(' Kumbele ', 'Pson', 'Aizen'), 'Pson_-_Kumbele');
  assert.equal(signedTitle('Kumbele', 'aizen', 'Aizen'), 'Kumbele');
  assert.equal(signedTitle('Kumbele', '', 'Aizen'), 'Kumbele');
});

test('les liens saisis deviennent des adresses complètes', () => {
  assert.equal(toUrl('monsite.com/page'), 'https://monsite.com/page');
  assert.equal(toUrl(''), '');
  assert.equal(toUrl('pas un lien'), null);
  assert.equal(toUrl('javascript:alert(1)'), null);
  assert.equal(toInstagram('@samba.moke'), 'https://www.instagram.com/samba.moke');
  assert.equal(toInstagram(''), '');
  assert.equal(toInstagram('https://exemple.com/samba'), null);
});

test('Instagram est séparé des autres liens puis remis avec eux', () => {
  const links = 'https://youtube.com/@a\nhttps://instagram.com/a';
  assert.equal(instagramOf(links), 'https://instagram.com/a');
  assert.equal(otherLinks(links), 'https://youtube.com/@a');
  assert.equal(joinLinks('', otherLinks(links)), 'https://youtube.com/@a');
});

test('sans détail du serveur, seules les écoutes sont connues', () => {
  const stats = { daily: [1, 2, 3].map((plays) => ({ date: '', plays })) } as ArtistStats;
  assert.deepEqual(metricView(stats, 'plays', 'week'), { value: 6, series: [1, 2, 3], change: null });
  assert.equal(metricView(stats, 'listeners', 'week'), null);
});
