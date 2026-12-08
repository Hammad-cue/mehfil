import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, profileOf } from './library.js';

test('migrate moves saved titles, ratings and saved songs into one library', () => {
  const lib = migrate(
    { watch: [{ title: 'Humsafar', year: 2011, region: 'Pakistani', savedAt: 1 }], songs: [{ title: 'Afreen Afreen', artist: 'Rahat Fateh Ali Khan', savedAt: 2 }] },
    [{ title: 'Humsafar', vote: 1, at: 3 }, { title: 'Deadpool', vote: -1, at: 4 }],
  );
  assert.equal(lib.titles.humsafar.status, 'watchlist');
  assert.equal(lib.titles.humsafar.rating, 1);
  assert.equal(lib.titles.deadpool.rating, -1);
  assert.equal(lib.titles.deadpool.status, null);
  assert.equal(lib.songs['afreen afreen|rahat fateh ali khan'].rating, 1);
});

test('profileOf counts likes, ignores muted labels, and lets dislikes pull a genre down', () => {
  const titles = {
    a: { title: 'A', region: 'Pakistani', year: 2012, genres: ['Drama', 'Romance'], cast: ['Fawad Khan'], rating: 1, status: null },
    b: { title: 'B', region: 'Pakistani', year: 2015, genres: ['Drama'], cast: ['Fawad Khan'], rating: 0, status: 'watched' },
    c: { title: 'C', region: 'Hollywood', year: 2016, genres: ['Action'], cast: [], rating: -1, status: null },
  };
  const songs = { s: { title: 'X', artist: 'Atif Aslam', rating: 1 }, t: { title: 'Y', artist: 'Atif Aslam, Momina Mustehsan', rating: 1 } };
  const p = profileOf({ titles, songs, muted: ['Romance'] });
  assert.deepEqual(p.regions, ['Pakistani']);
  assert.deepEqual(p.genres, ['Drama']);
  assert.deepEqual(p.decades, ['2010s']);
  assert.deepEqual(p.people, ['Fawad Khan']);
  assert.deepEqual(p.artists, ['Atif Aslam']);
});

test('profileOf needs two titles before an actor counts', () => {
  const titles = { a: { title: 'A', cast: ['Fawad Khan', 'Mahira Khan'], rating: 1, status: null } };
  assert.deepEqual(profileOf({ titles, songs: {}, muted: [] }).people, []);
});
