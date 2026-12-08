import { MOOD_IDS, WATCH_KINDS, REGIONS, LANGUAGES, SERVICES } from '../config/moods.js';

export class BadRequest extends Error {}

const clamp01 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : undefined);

function pickList(value, allowed, fallback) {
  if (!Array.isArray(value)) return fallback;
  const list = value.filter((v) => allowed.includes(v));
  return list.length ? [...new Set(list)] : fallback;
}

function cleanText(value, max = 200) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function cleanExclude(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === 'string').map((v) => cleanText(v, 80)).filter(Boolean).slice(0, 40);
}

function cleanList(value, max, len = 40) {
  return cleanExclude(value).map((v) => v.slice(0, len)).slice(0, max);
}

/** The taste profile worked out on the device: short labels only, so it can't carry instructions. */
function profile(value = {}) {
  const p = typeof value === 'object' && value ? value : {};
  return {
    regions: cleanList(p.regions, 2),
    genres: cleanList(p.genres, 4),
    decades: cleanList(p.decades, 2, 6),
    people: cleanList(p.people, 3),
    artists: cleanList(p.artists, 4),
  };
}

/** TMDB ids of titles the user has watched or turned down. */
function hide(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((v) => Number.isInteger(v) && v > 0))].slice(0, 3000);
}

const OCCASIONS = ['ramzan', 'eid'];

/** When and what's going on for the user: local hour and a festival, if any. */
function context(body) {
  const hour = Number.isInteger(body.hour) && body.hour >= 0 && body.hour <= 23 ? body.hour : undefined;
  return { hour, occasion: OCCASIONS.includes(body.occasion) ? body.occasion : undefined };
}

function mood(id, field = 'mood') {
  if (!MOOD_IDS.includes(id)) throw new BadRequest(`${field} must be one of: ${MOOD_IDS.join(', ')}`);
  return id;
}

export function parseMoodInput(body = {}) {
  return {
    mood: mood(body.mood),
    energy: clamp01(body.energy),
    valence: clamp01(body.valence),
    text: cleanText(body.text),
    exclude: cleanExclude(body.exclude),
    liked: cleanExclude(body.liked).slice(0, 12),
    disliked: cleanExclude(body.disliked).slice(0, 12),
    watched: cleanExclude(body.watched).slice(0, 30),
    profile: profile(body.profile),
    hide: hide(body.hide),
    ...context(body),
  };
}

export function parseWatch(body = {}) {
  const kind = Object.hasOwn(WATCH_KINDS, body.kind) ? body.kind : 'film';
  return { ...parseMoodInput(body), kind, regions: pickList(body.regions, REGIONS, REGIONS), services: pickList(body.services, SERVICES, []), count: body.count === 8 ? 8 : 4 };
}

export function parseListen(body = {}) {
  return { ...parseMoodInput(body), languages: pickList(body.languages, LANGUAGES, LANGUAGES) };
}

export function parseJourney(body = {}) {
  const from = mood(body.from, 'from');
  const to = mood(body.to, 'to');
  if (from === to) throw new BadRequest('from and to must be different moods');
  return { from, to, languages: pickList(body.languages, LANGUAGES, LANGUAGES), ...context(body) };
}

export function parsePlaylist(body = {}) {
  if (!Array.isArray(body.songs) || !body.songs.length) throw new BadRequest('songs must be a non-empty list');
  const songs = body.songs
    .slice(0, 30)
    .map((s) => ({ title: cleanText(s?.title, 120), artist: cleanText(s?.artist, 120) }))
    .filter((s) => s.title);
  if (!songs.length) throw new BadRequest('songs need a title');
  return { songs };
}
