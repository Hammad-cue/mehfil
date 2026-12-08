import { Router } from 'express';
import { askJSON, llmEnabled } from '../services/llm.js';
import { lookupTitle, tmdbEnabled } from '../services/tmdb.js';
import { lookupSong } from '../services/music.js';
import { firstEpisode, youtubePlaylist, youtubeVideoId } from '../services/youtube.js';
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
 * Check each pick on TMDB and keep only the ones it knows, with their real region.
 * Titles TMDB doesn't know are usually made up, and YouTube stills make bad posters.
 * Picks on the listener's own streaming apps come first.
 */
async function groundWatch(items, { regions, services, count, hide }) {
  const hidden = new Set(hide);
  const looked = await Promise.all(items.map(async (item) => ({ item, d: await lookupTitle(item) })));
  const picks = looked
    // Watched or turned down: dropped here for sure, even if the AI suggests it anyway.
    .filter(({ d }) => d && !hidden.has(d.tmdbId) && regions.includes(d.region ?? 'World'))
    .map(({ item, d }) => ({ ...item, ...d, reason: item.reason, region: d.region ?? item.region }));
  const withVideo = await withVideos(picks.slice(0, count + 2));
  // Stable sort: the AI's order holds within each group.
  return withVideo.sort((a, b) => onMyApps(b, services) - onMyApps(a, services)).slice(0, count);
}

/** True when the title is on one of the listener's apps (YouTube counts when a full episode is there). */
const onMyApps = (pick, services) =>
  services.some((s) => (s === 'youtube' ? Boolean(pick.episodeKey) : (pick.providers ?? []).some((p) => p.name.toLowerCase().includes(s))));

/** A trailer for every pick (from YouTube when TMDB has none), and episode 1 for Pakistani dramas, all playable in the app. */
const withVideos = (picks) =>
  Promise.all(
    picks.map(async (p) => {
      const [trailerKey, episodeKey] = await Promise.all([
        p.trailerKey ?? youtubeVideoId(`${p.title} ${p.year ?? ''} ${p.type === 'tv' ? 'drama' : 'movie'} official trailer`),
        p.type === 'tv' && p.region === 'Pakistani' ? firstEpisode(p.title) : null,
      ]);
      return { ...p, trailerKey, episodeKey };
    }),
  );

/** Only songs found on iTunes/Deezer: they're real, playable and have the right artwork. */
const playable = (songs, want) => songs.filter((s) => s.previewUrl).slice(0, want);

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
    let results = await groundWatch(cleanWatchItems(await askJSON(system, user)), input);
    let source = 'ai';
    if (results.length < 2) {
      results = await withVideos(
        await Promise.all(
          curatedWatch(input).map(async (item) => ({ ...item, ...((await lookupTitle(item)) ?? {}), reason: item.reason, region: item.region })),
        ).then((list) => list.filter((r) => !input.hide.includes(r.tmdbId))),
      );
      source = 'curated';
    }
    res.json({ source, results });
  } catch (err) {
    next(err);
  }
});

/**
 * Look songs up all at once, but hand them to `onSong` in playlist order as soon as each is confirmed.
 * Returns how many were playable.
 */
async function streamPlayable(songs, want, onSong) {
  const lookups = songs.map(async (s) => ({ id: `${s.title}|${s.artist}`.toLowerCase(), ...s, ...(await lookupSong(s)) }));
  let sent = 0;
  const seen = new Set(); // two spellings can lead to the same track
  for (const lookup of lookups) {
    const song = await lookup;
    if (!song.previewUrl || seen.has(song.previewUrl)) continue;
    seen.add(song.previewUrl);
    onSong(song);
    if (++sent === want) break;
  }
  return sent;
}

// Streams NDJSON so the list fills in while songs are checked:
// a {source, title} line (which starts a fresh list), then one {song} line per song, or an {error} line.
router.post('/listen', async (req, res, next) => {
  let input;
  try {
    input = parseListen(req.body);
  } catch (err) {
    return next(err);
  }
  res.type('application/x-ndjson');
  res.setHeader('Cache-Control', 'no-store');
  const send = (line) => res.write(`${JSON.stringify(line)}\n`);
  try {
    const { system, user } = listenPrompt(input);
    const raw = await askJSON(system, user);
    send({ source: 'ai', title: input.text ? str(raw?.title).slice(0, 40) || null : null });
    const found = await streamPlayable(cleanSongs(raw, input.languages), 12, (song) => send({ song }));
    if (found < 4) {
      send({ source: 'curated', title: null });
      await streamPlayable(curatedSongs(input), 12, (song) => send({ song }));
    }
  } catch (err) {
    console.error('[listen]', err);
    send({ error: 'Something went wrong. Please try again.' });
  }
  res.end();
});

router.post('/journey', async (req, res, next) => {
  try {
    const input = parseJourney(req.body);
    const { system, user } = journeyPrompt(input);
    let songs = playable(await enrichSongs(cleanSongs(await askJSON(system, user, { temperature: 0.7 }), input.languages, true)), 6);
    let source = 'ai';
    if (songs.length < 4) {
      songs = playable(await enrichSongs(curatedJourney(input)), 6);
      source = 'curated';
    }
    res.json({ source, songs });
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
