import { Router } from 'express';
import { askJSON, llmEnabled } from '../services/llm.js';
import { lookupTitle, tmdbEnabled } from '../services/tmdb.js';
import { lookupSong } from '../services/music.js';
import { curatedWatch, curatedSongs, curatedJourney } from '../services/curated.js';
import { watchPrompt, listenPrompt, journeyPrompt } from '../services/prompts.js';
import { parseWatch, parseListen, parseJourney } from '../lib/validate.js';
import { LANGUAGES, REGIONS } from '../config/moods.js';

const router = Router();

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function cleanWatchItems(raw, regions) {
  if (!Array.isArray(raw?.results)) return [];
  return raw.results
    .map((r) => ({
      title: str(r.title),
      year: Number(r.year) || null,
      type: r.type === 'tv' ? 'tv' : 'movie',
      region: REGIONS.includes(r.region) ? r.region : 'World',
      reason: str(r.reason).slice(0, 280),
    }))
    .filter((r) => r.title && regions.includes(r.region))
    .slice(0, 4);
}

function cleanSongs(raw, languages, withStep = false) {
  if (!Array.isArray(raw?.songs)) return [];
  const seen = new Set();
  return raw.songs
    .map((s) => ({
      title: str(s.title),
      artist: str(s.artist),
      language: LANGUAGES.includes(s.language) ? s.language : 'Urdu',
      ...(withStep ? { step: str(s.step).slice(0, 20) || 'Next' } : {}),
    }))
    .filter((s) => {
      const key = `${s.title}|${s.artist}`.toLowerCase();
      if (!s.title || !s.artist || seen.has(key) || !languages.includes(s.language)) return false;
      seen.add(key);
      return true;
    });
}

const enrichSongs = (songs) =>
  Promise.all(
    songs.map(async (s) => ({ id: `${s.title}|${s.artist}`.toLowerCase(), ...s, ...(await lookupSong(s)) })),
  );

router.get('/health', (_req, res) => {
  res.json({ ok: true, ai: llmEnabled(), tmdb: tmdbEnabled() });
});

router.post('/watch', async (req, res, next) => {
  try {
    const input = parseWatch(req.body);
    const { system, user } = watchPrompt(input);
    let items = cleanWatchItems(await askJSON(system, user), input.regions);
    let source = 'ai';
    if (items.length < 2) {
      items = curatedWatch(input);
      source = 'curated';
    }
    const results = await Promise.all(
      items.map(async (item) => {
        const details = await lookupTitle(item);
        return { ...item, ...(details ?? {}), reason: item.reason, region: item.region };
      }),
    );
    res.json({ source, results });
  } catch (err) {
    next(err);
  }
});

router.post('/listen', async (req, res, next) => {
  try {
    const input = parseListen(req.body);
    const { system, user } = listenPrompt(input);
    const raw = await askJSON(system, user);
    let songs = cleanSongs(raw, input.languages);
    let source = 'ai';
    let title = input.text ? str(raw?.title).slice(0, 40) || null : null;
    if (songs.length < 4) {
      songs = curatedSongs(input);
      source = 'curated';
      title = null;
    }
    res.json({ source, title, songs: await enrichSongs(songs) });
  } catch (err) {
    next(err);
  }
});

router.post('/journey', async (req, res, next) => {
  try {
    const input = parseJourney(req.body);
    const { system, user } = journeyPrompt(input);
    let songs = cleanSongs(await askJSON(system, user, { temperature: 0.7 }), input.languages, true).slice(0, 6);
    let source = 'ai';
    if (songs.length < 4) {
      songs = curatedJourney(input);
      source = 'curated';
    }
    res.json({ source, songs: await enrichSongs(songs) });
  } catch (err) {
    next(err);
  }
});

export default router;
