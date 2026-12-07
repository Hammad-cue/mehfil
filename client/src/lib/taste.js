import { load, save } from './storage.js';

// 👍/👎 on picks, kept on this device and sent with every request so picks learn the user's taste.
const KEY = 'ratings';
const MAX = 60;

const same = (a, b) => a.title.toLowerCase() === b.title.toLowerCase();

export function ratingOf(title) {
  return load(KEY, []).find((r) => same(r, { title }))?.vote ?? 0;
}

/** vote: 1, -1, or 0 to clear. */
export function rate(title, vote) {
  const rest = load(KEY, []).filter((r) => !same(r, { title }));
  save(KEY, (vote ? [{ title, vote, at: Date.now() }, ...rest] : rest).slice(0, MAX));
}

/** What to tell the server: rated picks plus saved songs and titles count as liked. */
export function tasteForRequest() {
  const ratings = load(KEY, []);
  const saved = load('saved', { watch: [], songs: [] });
  const liked = [
    ...ratings.filter((r) => r.vote > 0).map((r) => r.title),
    ...saved.songs.map((s) => `${s.title} by ${s.artist}`),
    ...saved.watch.map((w) => w.title),
  ];
  const disliked = ratings.filter((r) => r.vote < 0).map((r) => r.title);
  return { liked: [...new Set(liked)].slice(0, 12), disliked: disliked.slice(0, 12) };
}
