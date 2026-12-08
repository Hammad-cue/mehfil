import { cached, normalize } from '../lib/cache.js';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

// shortcut: reads video IDs out of YouTube's search page because the Data API allows only ~100 searches a day;
// if YouTube changes its page or blocks the server, switch to the Data API with a key.
async function searchPage(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%3D%3D`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status} from YouTube`);
  return res.text();
}

const seconds = (t = '') => t.split(':').reduce((sum, part) => sum * 60 + Number(part), 0) || 0;

/** The videos on a search page: id, title, channel and length. */
export function parseResults(html) {
  const json = html.match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1];
  if (!json) return [];
  const videos = [];
  JSON.parse(json, (key, v) => {
    if (key === 'videoRenderer' && v?.videoId) {
      videos.push({ id: v.videoId, title: v.title?.runs?.[0]?.text ?? '', channel: v.ownerText?.runs?.[0]?.text ?? '', seconds: seconds(v.lengthText?.simpleText) });
    }
    return v;
  });
  return videos;
}

/** Videos for a search, best first. Never throws. */
async function search(query) {
  return cached(`yts:${normalize(query)}`, async () => {
    try {
      return parseResults(await searchPage(query));
    } catch (err) {
      console.error(`[youtube] search failed for "${query}":`, err.message);
      return null;
    }
  });
}

/** The first video for a search, or null. Never throws. */
export async function youtubeVideoId(query) {
  return (await search(query))?.[0]?.id ?? null;
}

// Pakistani channels that post their own dramas in full. Uploads from anyone else may be pirated.
const OFFICIAL = ['ptv digital', 'ptv home', 'hum tv', 'ary digital', 'ary digital hd', 'ary zindagi', 'har pal geo', 'geo entertainment', 'green tv entertainment', 'express tv', 'tv one', 'hum sitaray', 'aaj entertainment'];

/** Episode 1 of a Pakistani drama from the channel that aired it, or null. */
export async function firstEpisode(title) {
  const videos = (await search(`${title} episode 1`)) ?? [];
  return (
    videos.find(
      (v) => OFFICIAL.includes(v.channel.toLowerCase()) && /\b(episode|ep)\.?\s*0?1\b/i.test(v.title) && v.seconds > 15 * 60,
    )?.id ?? null
  );
}

/** Run `fn` over `items`, `limit` at a time, keeping order. */
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** An unsaved YouTube playlist for these songs (no sign-in needed), plus the same list in YouTube Music. */
export async function youtubePlaylist(songs) {
  const ids = (await mapLimit(songs, 4, (s) => youtubeVideoId(`${s.title} ${s.artist}`))).filter(Boolean);
  if (!ids.length) return null;
  const youtube = `https://www.youtube.com/watch_videos?video_ids=${ids.join(',')}`;
  let youtubeMusic = null;
  try {
    // YouTube answers with a redirect to a temporary list id, which YouTube Music can also play.
    const res = await fetch(youtube, { headers: HEADERS, redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const list = new URL(res.headers.get('location') ?? '', 'https://www.youtube.com').searchParams.get('list');
    if (list) youtubeMusic = `https://music.youtube.com/watch?v=${ids[0]}&list=${list}`;
  } catch (err) {
    console.error('[youtube] playlist redirect failed:', err.message);
  }
  return { youtube, youtubeMusic, found: ids.length };
}
