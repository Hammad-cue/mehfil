import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWatch } from './validate.js';

test('parseWatch keeps only short taste labels and whole-number TMDB ids', () => {
  const input = parseWatch({
    mood: 'chill',
    profile: { genres: ['Drama', 42, 'x'.repeat(100)], regions: 'Pakistani', people: ['A', 'B', 'C', 'D'] },
    hide: [123, '456', 7.5, -1, 123, 789],
    watched: ['Humsafar', null],
  });
  assert.deepEqual(input.profile.genres, ['Drama', 'x'.repeat(40)]);
  assert.deepEqual(input.profile.regions, []);
  assert.equal(input.profile.people.length, 3);
  assert.deepEqual(input.hide, [123, 789]);
  assert.deepEqual(input.watched, ['Humsafar']);
});
