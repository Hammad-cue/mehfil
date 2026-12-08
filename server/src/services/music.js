import { cached, fetchJSON, normalize } from '../lib/cache.js';

// Remixes, lofi flips and covers have their own (wrong) artwork; only take them when asked for.
const VERSION = /remix|lofi|lo-fi|flip|cover|slowed|reverb|karaoke|instrumental|mashup|non stop|nonstop/i;

// Urdu and Punjabi are spelled many ways in English letters ("Aaj Jaane" / "Aaj Jane", "Pyaar" / "Pyar").
// Compare consonants only: drop vowels, h and spaces, and squash doubled letters.
// Very short names ("KK", "Aaj") would shrink to a letter or two and match anything, so they keep their vowels.
export const skeleton = (s) => {
  const bare = normalize(s).replace(/[aeiouyh\s]/g, '').replace(/(.)\1+/g, '$1');
  return bare.length >= 3 ? bare : ` ${normalize(s)} `;
};

/** 0 = not this song. A match needs the title and at least one of the artists. */
export function score(candidateTitle, candidateArtist, title, artist) {
  const ct = skeleton(cleanTitle(candidateTitle));
  const ca = `${skeleton(candidateArtist)} ${normalize(candidateArtist)} `;
  const t = skeleton(cleanTitle(title));
  if (!t.trim() || !artists(artist).some((a) => a && ca.includes(skeleton(a)))) return 0;
  let s = 0;
  if (ct === t) s += 3;
  else if (ct.includes(t)) s += 2;
  else return 0;
  if (VERSION.test(candidateTitle) && !VERSION.test(title)) s -= 1.5;
  return s;
}

// "Tere Bina (Coke Studio)" by "A, B & C" → search "Tere Bina A".
const cleanTitle = (t) => t.replace(/\(.*?\)|\[.*?\]/g, '').trim();
const splitArtists = (a) => a.replace(/\(.*?\)/g, '').split(/,|&| and | ft\.? | feat\.? | x /i).map((x) => x.trim()).filter(Boolean);
const leadArtist = (a) => splitArtists(a)[0] ?? a;
const artists = (a) => splitArtists(a).map(normalize);

async function fromItunes(title, artist) {
  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', `${cleanTitle(title)} ${leadArtist(artist)}`);
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', '8');
  url.searchParams.set('country', process.env.ITUNES_COUNTRY || 'US');
  const data = await fetchJSON(url);
  const best = (data.results ?? [])
    .map((r) => ({ r, s: score(r.trackName, r.artistName, title, artist) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)[0]?.r;
  if (!best) return null;
  return {
    // The store's own spelling, so the list matches what Spotify or YouTube will find.
    title: best.trackName,
    artist: best.artistName,
    previewUrl: best.previewUrl || null,
    artwork: best.artworkUrl100?.replace('100x100bb', '600x600bb') || null,
    album: best.collectionName || null,
    durationMs: best.trackTimeMillis || null,
    appleMusicUrl: best.trackViewUrl || null,
  };
}

async function fromDeezer(title, artist) {
  const url = new URL('https://api.deezer.com/search');
  url.searchParams.set('q', `${cleanTitle(title)} ${leadArtist(artist)}`);
  url.searchParams.set('limit', '5');
  const data = await fetchJSON(url);
  const best = (data.data ?? [])
    .map((r) => ({ r, s: score(r.title, r.artist?.name ?? '', title, artist) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)[0]?.r;
  if (!best) return null;
  return {
    title: best.title,
    artist: best.artist?.name,
    previewUrl: best.preview || null,
    artwork: best.album?.cover_big || null,
    album: best.album?.title || null,
    durationMs: best.duration ? best.duration * 1000 : null,
    deezerUrl: best.link || null,
    expires: true,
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
    // Deezer preview links stop working after ~15 minutes, so don't keep them longer.
  }, (hit) => (hit.expires ? 10 * 60 : 0));
  return { ...links, ...(found ?? {}) };
}
