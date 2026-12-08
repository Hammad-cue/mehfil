import { Router } from 'express';
import { askJSON, llmEnabled } from '../services/llm.js';
import { lookupTitle, tmdbEnabled } from '../services/tmdb.js';
import { embeddable, firstEpisode, youtubeVideoId } from '../services/youtube.js';
import { curatedWatch } from '../services/curated.js';
import { watchPrompt } from '../services/prompts.js';
import { parseWatch } from '../lib/validate.js';
import { REGIONS } from '../config/moods.js';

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
 * Picks on the user's own streaming apps come first.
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

/** True when the title is on one of the user's apps (YouTube counts when a full episode is there). */
const onMyApps = (pick, services) =>
  services.some((s) => (s === 'youtube' ? Boolean(pick.episodeKey) : (pick.providers ?? []).some((p) => p.name.toLowerCase().includes(s))));

/** The first video id that can really play inside the app (TMDB still lists some deleted trailers). */
async function firstPlayable(...sources) {
  for (const source of sources) {
    const id = await source();
    if (id && (await embeddable(id))) return id;
  }
  return null;
}

/** A trailer for every pick (from YouTube when TMDB has none), and episode 1 for Pakistani dramas, all playable in the app. */
const withVideos = (picks) =>
  Promise.all(
    picks.map(async (p) => {
      const [trailerKey, episodeKey] = await Promise.all([
        firstPlayable(
          () => p.trailerKey,
          () => youtubeVideoId(`${p.title} ${p.year ?? ''} ${p.type === 'tv' ? 'drama' : 'movie'} official trailer`),
        ),
        p.type === 'tv' && p.region === 'Pakistani' ? firstPlayable(() => firstEpisode(p.title, p.networks?.[0])) : null,
      ]);
      return { ...p, trailerKey, episodeKey };
    }),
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

export default router;
