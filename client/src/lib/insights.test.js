import test from 'node:test';
import assert from 'node:assert/strict';
import { streak, weekRecap, occasionFor, momentDefault } from './insights.js';

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();

test('streak counts consecutive days and survives until midnight', () => {
  const now = at(2026, 12, 7, 20);
  const h = [at(2026, 12, 7), at(2026, 12, 6), at(2026, 12, 6, 9), at(2026, 12, 5), at(2026, 12, 3)];
  assert.deepEqual(streak(h.map((t) => ({ at: t })), now), { count: 3, checkedToday: true });
  // Nothing today yet: yesterday's run still counts.
  assert.deepEqual(streak(h.slice(1).map((t) => ({ at: t })), now), { count: 2, checkedToday: false });
  // A gap of a full day breaks it.
  assert.equal(streak([{ at: at(2026, 12, 5) }], now).count, 0);
  assert.equal(streak([], now).count, 0);
});

test('week recap groups the last 7 days and finds the top mood', () => {
  const now = at(2026, 12, 7);
  const h = [
    { mood: 'chill', at: at(2026, 12, 7) },
    { mood: 'chill', at: at(2026, 12, 5) },
    { mood: 'hype', at: at(2026, 12, 5, 18) },
    { mood: 'romantic', at: at(2026, 11, 30) }, // 7 days back: outside the window
  ];
  const r = weekRecap(h, now);
  assert.equal(r.days.length, 7);
  assert.equal(r.total, 3);
  assert.equal(r.activeDays, 2);
  assert.equal(r.top, 'chill');
  assert.deepEqual(r.days[4].moods, ['chill', 'hype']);
});

test('occasions follow the Hijri calendar', () => {
  assert.equal(occasionFor(new Date(2026, 1, 25)), 'ramzan'); // Ramadan 1447 began ~18 Feb 2026
  assert.equal(occasionFor(new Date(2026, 2, 20)), 'eid'); // Eid ul-Fitr ~20 Mar 2026
  assert.equal(occasionFor(new Date(2026, 4, 27)), 'eid'); // Eid ul-Adha ~27 May 2026
  assert.equal(occasionFor(new Date(2026, 11, 7)), null);
});

test('late night beats the occasion; plain afternoons get no default', () => {
  assert.equal(momentDefault(new Date(2026, 11, 7, 1), 'eid').mood, 'chill');
  assert.equal(momentDefault(new Date(2026, 11, 7, 15), 'eid').mood, 'hype');
  assert.equal(momentDefault(new Date(2026, 11, 7, 15), 'ramzan').mood, 'chill');
  assert.equal(momentDefault(new Date(2026, 11, 7, 15), null), null);
});
