import { Router } from 'express';
import { askJSON, llmEnabled } from '../services/llm.js';
import { lookupTitle, tmdbEnabled } from '../services/tmdb.js';
import { lookupSong } from '../services/music.js';
import { youtubePlaylist, youtubeVideoId } from '../services/youtube.js';
import { curatedWatch, curatedSongs, curatedJourney } from '../services/curated.js';
import { watchPrompt, listenPrompt, journeyPrompt } from '../services/prompts.js';
import { parseWatch, parseListen, parseJourney, parsePlaylist } from '../lib/validate.js';
import { LANGUAGES, REGIONS } from '../config/moods.js';

const router = Router();

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function cleanWatchItems(raw) {
  if (!Array.isArray(raw?.results)) return [];
  return raw.results
    .map((r) => ({
      title: str(r.title),
      year: Number(r.year) || null,
      type: r.type === 'tv' ? 'tv' : 'movie',
      region: REGIONS.includes(r.region) ? r.region : 'World',
      reason: str(r.reason).slice(0, 280),
    }))
    .filter((r) => r.title);
}

/**
 * Check each pick on TMDB: use its real region, keep the ones it knows first, and give
 * the rest a YouTube poster and trailer. The AI is asked for spares, so 4 usually survive.
 */
async function groundWatch(items, regions) {
  const looked = await Promise.all(
    items.map(async (item) => {
      const d = await lookupTitle(item);
      return { ...item, ...(d ?? {}), reason: item.reason, region: d?.region ?? item.region, verified: Boolean(d) };
    }),
  );
  const fits = looked.filter((r) => regions.includes(r.region));
  const picks = [...fits.filter((r) => r.verified), ...fits.filter((r) => !r.verified)].slice(0, 4);
  return Promise.all(
    picks.map(async (p) => {
      if (p.poster) return p;
      const id = await youtubeVideoId(`${p.title} ${p.year ?? ''} ${p.type === 'tv' ? 'drama' : 'film'} trailer`);
      if (!id) return p;
      return { ...p, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, trailerUrl: p.trailerUrl ?? `https://www.youtube.com/watch?v=${id}` };
    }),
  );
}

/** Songs we found on iTunes/Deezer are real and playable: keep those, topping up only if too few. */
function groundSongs(songs, want, min, { keepOrder = false } = {}) {
  const found = songs.filter((s) => s.previewUrl);
  if (found.length >= min) return found.slice(0, want);
  // Too few found: keep them all, playable first, unless the order is the point (a journey).
  return (keepOrder ? songs : [...found, ...songs.filter((s) => !s.previewUrl)]).slice(0, want);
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
    let results = await groundWatch(cleanWatchItems(await askJSON(system, user)), input.regions);
    let source = 'ai';
    if (results.length < 2) {
      results = await Promise.all(
        curatedWatch(input).map(async (item) => ({ ...item, ...((await lookupTitle(item)) ?? {}), reason: item.reason, region: item.region })),
      );
      source = 'curated';
    }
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
    res.json({ source, title, songs: groundSongs(await enrichSongs(songs), 12, 8) });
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
    res.json({ source, songs: groundSongs(await enrichSongs(songs), 6, 4, { keepOrder: true }) });
  } catch (err) {
    next(err);
  }
});

router.post('/playlist', async (req, res, next) => {
  try {
    const { songs } = parsePlaylist(req.body);
    const links = await youtubePlaylist(songs);
    if (!links) return res.status(502).json({ error: "Couldn't reach YouTube right now. Try again in a moment." });
    res.json(links);
  } catch (err) {
    next(err);
  }
});

export default router;
