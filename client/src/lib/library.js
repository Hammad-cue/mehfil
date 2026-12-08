// Everything Mehfil knows about the listener's taste, kept on this device:
// films and dramas with a status (watchlist / watched) and a 👍/👎, and liked songs.
import { useSyncExternalStore } from 'react';
import { load, save } from './storage.js';

const KEY = 'library';
const MAX_TITLES = 1500;
const MAX_SONGS = 500;

export const titleKey = (item) => (typeof item === 'string' ? item : item.title).trim().toLowerCase();
export const songKey = (s) => `${s.title}|${s.artist}`.toLowerCase();

// Only what the library needs; picks carry much more (reason, providers…).
const titleFields = ({ title, year, type, region, poster, tmdbId, genres, cast }) => ({ title, year, type, region, poster, tmdbId, genres, cast });
const songFields = ({ id, title, artist, artwork, previewUrl, appleMusicUrl, youtubeUrl, spotifyUrl, language }) => ({
  id, title, artist, artwork, previewUrl, appleMusicUrl, youtubeUrl, spotifyUrl, language,
});

/** One-time move from the old separate "saved" and "ratings" lists. */
export function migrate(saved = { watch: [], songs: [] }, ratings = []) {
  const titles = {};
  const songs = {};
  for (const w of saved.watch ?? []) titles[titleKey(w)] = { ...titleFields(w), status: 'watchlist', rating: 0, at: w.savedAt ?? Date.now() };
  for (const r of ratings) {
    const k = titleKey(r.title);
    titles[k] = { ...(titles[k] ?? { title: r.title, status: null }), rating: r.vote, at: r.at ?? Date.now() };
  }
  for (const s of saved.songs ?? []) songs[songKey(s)] = { ...songFields(s), rating: 1, at: s.savedAt ?? Date.now() };
  return { titles, songs, muted: [] };
}

let state = load(KEY, null);
if (!state) {
  state = migrate(load('saved', undefined), load('ratings', []));
  save(KEY, state);
  try {
    localStorage.removeItem('mehfil:saved');
    localStorage.removeItem('mehfil:ratings');
  } catch {
    // no storage (private mode or tests): nothing to clean up
  }
}

const listeners = new Set();
function commit(next) {
  state = next;
  save(KEY, next);
  listeners.forEach((fn) => fn());
}

/** The library, re-rendering the component whenever it changes. */
export const useLibrary = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );

const newestFirst = (map, max) => Object.fromEntries(Object.entries(map).sort(([, a], [, b]) => b.at - a.at).slice(0, max));

export const titleOf = (item) => state.titles[titleKey(item)];
export const songOf = (song) => state.songs[songKey(song)];
export const ratingOf = (item) => titleOf(item)?.rating ?? 0;
/** Not watched and not turned down: still worth showing. */
export const stillOpen = (item) => ratingOf(item) >= 0 && titleOf(item)?.status !== 'watched';

/** Change a title's status and/or rating. An entry with neither is removed. */
export function updateTitle(item, patch) {
  const k = titleKey(item);
  const prev = state.titles[k];
  const next = { ...prev, ...(typeof item === 'string' ? {} : titleFields(item)), status: prev?.status ?? null, rating: prev?.rating ?? 0, ...patch, at: Date.now() };
  const titles = { ...state.titles };
  if (!next.status && !next.rating) delete titles[k];
  else titles[k] = next;
  commit({ ...state, titles: newestFirst(titles, MAX_TITLES) });
}

/** Put back an earlier copy of a title (for undo). `undefined` removes it. */
export function restoreTitle(item, before) {
  const titles = { ...state.titles };
  if (before) titles[titleKey(item)] = before;
  else delete titles[titleKey(item)];
  commit({ ...state, titles });
}

export const rate = (item, vote) => updateTitle(item, { rating: vote });
export const toggleWatchlist = (item) => updateTitle(item, { status: titleOf(item)?.status === 'watchlist' ? null : 'watchlist' });

export function toggleSongLike(song) {
  const songs = { ...state.songs };
  const k = songKey(song);
  if (songs[k]) delete songs[k];
  else songs[k] = { ...songFields(song), rating: 1, at: Date.now() };
  commit({ ...state, songs: newestFirst(songs, MAX_SONGS) });
}

export function toggleMuted(label) {
  const muted = state.muted.includes(label) ? state.muted.filter((m) => m !== label) : [...state.muted, label];
  commit({ ...state, muted });
}

/** Weight of each title as a taste signal: liked counts most, turned down counts against. */
function weight(t) {
  if (t.rating > 0) return 2;
  if (t.rating < 0) return -2;
  return t.status === 'watchlist' || t.status === 'watched' ? 1 : 0;
}

function top(counts, n, muted) {
  return Object.entries(counts)
    .filter(([label, w]) => w > 0 && !muted.includes(label))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label]) => label);
}

/** "Mehfil thinks you like…": the regions, genres, decades, people and singers that keep coming up. */
export function profileOf({ titles, songs, muted = [] }) {
  const tally = { regions: {}, genres: {}, decades: {}, people: {}, artists: {} };
  const add = (bucket, label, w) => {
    if (label) tally[bucket][label] = (tally[bucket][label] ?? 0) + w;
  };
  for (const t of Object.values(titles)) {
    const w = weight(t);
    if (!w) continue;
    add('regions', t.region, w);
    if (t.year) add('decades', `${Math.floor(t.year / 10) * 10}s`, w);
    for (const g of t.genres ?? []) add('genres', g, w);
    for (const c of t.cast ?? []) add('people', c, w);
  }
  for (const s of Object.values(songs)) for (const a of s.artist.split(/,|&/)) add('artists', a.trim(), s.rating);
  // A person needs two titles (one 👍 alone weighs 2), a singer two liked songs, before it counts as a pattern.
  const atLeast = (bucket, min) => Object.fromEntries(Object.entries(tally[bucket]).filter(([, w]) => w >= min));
  return {
    regions: top(tally.regions, 2, muted),
    genres: top(tally.genres, 4, muted),
    decades: top(tally.decades, 2, muted),
    people: top(atLeast('people', 3), 3, muted),
    artists: top(atLeast('artists', 2), 4, muted),
  };
}

/** Sent with every request: recent likes and dislikes, the taste profile, and what not to suggest again. */
export function tasteForRequest() {
  const titles = Object.values(state.titles).sort((a, b) => b.at - a.at);
  const songs = Object.values(state.songs).sort((a, b) => b.at - a.at);
  const liked = [
    ...titles.filter((t) => t.rating > 0).slice(0, 8).map((t) => t.title),
    ...songs.slice(0, 6).map((s) => `${s.title} by ${s.artist}`),
  ];
  const disliked = titles.filter((t) => t.rating < 0).slice(0, 10).map((t) => t.title);
  const watched = titles.filter((t) => t.status === 'watched');
  return {
    liked: liked.slice(0, 12),
    disliked,
    profile: profileOf(state),
    watched: watched.slice(0, 30).map((t) => t.title), // for the AI, so it doesn't waste picks
    // For the server, which drops these for sure: everything watched or turned down.
    hide: titles.filter((t) => t.status === 'watched' || t.rating < 0).map((t) => t.tmdbId).filter(Boolean),
  };
}

/** Everything Mehfil keeps on this device, as a file to download. */
export function backupText() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('mehfil:')) data[k] = localStorage.getItem(k);
  }
  return JSON.stringify({ app: 'mehfil', version: 1, savedAt: new Date().toISOString(), data }, null, 2);
}

/** Restore a backup file. Only Mehfil's own keys are written. Throws if the file isn't a Mehfil backup. */
export function restoreBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Mehfil backup.");
  }
  if (parsed?.app !== 'mehfil' || typeof parsed.data !== 'object' || !parsed.data) throw new Error("That file isn't a Mehfil backup.");
  const entries = Object.entries(parsed.data).filter(([k, v]) => k.startsWith('mehfil:') && typeof v === 'string');
  if (!entries.length) throw new Error('That backup is empty.');
  for (const [k, v] of entries) JSON.parse(v); // every value must be valid JSON before anything is written
  for (const [k, v] of entries) localStorage.setItem(k, v);
}
