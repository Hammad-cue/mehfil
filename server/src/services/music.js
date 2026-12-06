import { cached, fetchJSON, normalize } from '../lib/cache.js';

function score(candidateTitle, candidateArtist, title, artist) {
  const ct = normalize(candidateTitle);
  const ca = normalize(candidateArtist);
  const t = normalize(title);
  const firstArtist = normalize(artist.split(/,|&| ft\.? | feat\.? | x /i)[0]);
  let s = 0;
  if (ct === t) s += 3;
  else if (ct.startsWith(t) || ct.includes(t)) s += 2;
  if (firstArtist && ca.includes(firstArtist)) s += 2;
  return s;
}

async function fromItunes(title, artist) {
  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', `${title} ${artist}`);
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', '8');
  url.searchParams.set('country', process.env.ITUNES_COUNTRY || 'US');
  const data = await fetchJSON(url);
  const best = (data.results ?? [])
    .map((r) => ({ r, s: score(r.trackName, r.artistName, title, artist) }))
    .filter((x) => x.s >= 3)
    .sort((a, b) => b.s - a.s)[0]?.r;
  if (!best) return null;
  return {
    previewUrl: best.previewUrl || null,
    artwork: best.artworkUrl100?.replace('100x100bb', '600x600bb') || null,
    album: best.collectionName || null,
    durationMs: best.trackTimeMillis || null,
    appleMusicUrl: best.trackViewUrl || null,
  };
}

async function fromDeezer(title, artist) {
  const url = new URL('https://api.deezer.com/search');
  url.searchParams.set('q', `artist:"${artist.split(',')[0]}" track:"${title}"`);
  url.searchParams.set('limit', '5');
  const data = await fetchJSON(url);
  const best = (data.data ?? [])
    .map((r) => ({ r, s: score(r.title, r.artist?.name ?? '', title, artist) }))
    .filter((x) => x.s >= 3)
    .sort((a, b) => b.s - a.s)[0]?.r;
  if (!best) return null;
  return {
    previewUrl: best.preview || null,
    artwork: best.album?.cover_big || null,
    album: best.album?.title || null,
    durationMs: best.duration ? best.duration * 1000 : null,
    deezerUrl: best.link || null,
  };
}

/** Find artwork + a 30s preview for a song. Never throws. */
export async function lookupSong({ title, artist }) {
  const links = {
    youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`,
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`,
  };
  const found = await cached(`song:${normalize(title)}:${normalize(artist)}`, async () => {
    for (const source of [fromItunes, fromDeezer]) {
      try {
        const hit = await source(title, artist);
        if (hit?.previewUrl) return hit;
      } catch (err) {
        console.error(`[music] ${source.name} failed for "${title}":`, err.message);
      }
    }
    return null;
  });
  return { ...links, ...(found ?? {}) };
}
