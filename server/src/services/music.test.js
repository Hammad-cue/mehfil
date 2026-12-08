import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from './music.js';

test('score accepts spelling variants of the same song', () => {
  assert.ok(score('Aaj Jane Ki Zid Na Karo', 'Farida Khanum', 'Aaj Jaane Ki Zid Na Karo', 'Farida Khanum') >= 3);
  assert.ok(score('Kya Mujhe Pyar Hai', 'Pritam & KK', 'Kya Mujhe Pyaar Hai', 'KK') >= 3);
});

test('score rejects a different singer or a different song', () => {
  assert.equal(score('Kya Mujhe Pyaar Hai', 'Pritam & KK', 'Kya Mujhe Pyaar Hai', 'Jal'), 0);
  assert.equal(score('Aaj Bhi', 'Vishal Mishra', 'Aaj Bhi', 'Atif Aslam'), 0);
  assert.equal(score('Tu Jaane Na', 'Atif Aslam', 'Aaj Bhi', 'Atif Aslam'), 0);
  assert.equal(score('Kya Mujhe Pyaar Hai', 'Kailash Kher', 'Kya Mujhe Pyaar Hai', 'KK'), 0);
});

test('score prefers the original over a remix', () => {
  const original = score('Channa Mereya', 'Pritam & Arijit Singh', 'Channa Mereya', 'Arijit Singh');
  const lofi = score('Channa Mereya (Lofi Flip)', 'Arijit Singh', 'Channa Mereya', 'Arijit Singh');
  assert.ok(original > lofi);
});
