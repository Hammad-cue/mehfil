// Plain functions (no React) so they can be tested with `node --test`.

const DAY = 24 * 60 * 60 * 1000;

/** Local calendar day, e.g. "2026-12-07". */
export const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** 'ramzan', 'eid' or null for a date, by the Umm al-Qura Hijri calendar. */
export function occasionFor(date = new Date()) {
  // Moon sighting in Pakistan can differ from Umm al-Qura by a day; close enough for a nudge.
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' });
  if (fmt.resolvedOptions().calendar !== 'islamic-umalqura') return null;
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, Number(p.value)]));
  const { month, day } = parts;
  if (month === 9) return 'ramzan';
  if (month === 10 && day <= 3) return 'eid';
  if (month === 12 && day >= 10 && day <= 13) return 'eid';
  return null;
}

/** A mood to start on, and why, for this moment. Null when nothing special is going on. */
export function momentDefault(date = new Date(), occasion = occasionFor(date)) {
  const h = date.getHours();
  if (h >= 23 || h < 5) return { mood: 'chill', note: 'Late night, so we started you on Chill.' };
  if (occasion === 'ramzan') return { mood: 'chill', note: 'Ramzan Mubarak. Picks stay light and clean this month.' };
  if (occasion === 'eid') return { mood: 'hype', note: 'Eid Mubarak! Starting you on something festive.' };
  return null;
}

/** Days in a row with a check-in, counting back from today (or yesterday, so a streak lives until midnight). */
export function streak(history, now = Date.now()) {
  const days = new Set(history.map((h) => dayKey(h.at)));
  const checkedToday = days.has(dayKey(now));
  let count = 0;
  for (let t = checkedToday ? now : now - DAY; days.has(dayKey(t)); t -= DAY) count++;
  return { count, checkedToday };
}

/** The last 7 days, oldest first: each day's moods, plus totals and the most common mood. */
export function weekRecap(history, now = Date.now()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = now - (6 - i) * DAY;
    const key = dayKey(t);
    const moods = history.filter((h) => dayKey(h.at) === key).map((h) => h.mood);
    return { key, label: new Date(t).toLocaleDateString('en', { weekday: 'narrow' }), moods };
  });
  const all = days.flatMap((d) => d.moods);
  const counts = all.reduce((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {});
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { days, total: all.length, activeDays: days.filter((d) => d.moods.length).length, top };
}
