import { cached, fetchJSON, normalize } from '../lib/cache.js';

const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

export function tmdbEnabled() {
  return Boolean(process.env.TMDB_API_KEY?.trim() || process.env.TMDB_READ_TOKEN?.trim());
}

function tmdbGet(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, v);
  const headers = { accept: 'application/json' };
  const token = process.env.TMDB_READ_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  else url.searchParams.set('api_key', process.env.TMDB_API_KEY.trim());
  return fetchJSON(url, { headers });
}

function pickBest(results, title, year, type) {
  if (!results?.length) return null;
  const want = normalize(title);
  const yearOf = (r) => Number((type === 'movie' ? r.release_date : r.first_air_date)?.slice(0, 4)) || null;
  const nameOf = (r) => normalize(type === 'movie' ? r.title : r.name);
  const origOf = (r) => normalize(type === 'movie' ? r.original_title : r.original_name);
  const score = (r) => {
    let s = 0;
    if (nameOf(r) === want || origOf(r) === want) s += 3;
    else if (nameOf(r).includes(want) || want.includes(nameOf(r))) s += 1;
    const y = yearOf(r);
    if (year && y && Math.abs(y - year) <= 1) s += 2;
    s += Math.min(r.popularity ?? 0, 50) / 100;
    return s;
  };
  return [...results].sort((a, b) => score(b) - score(a))[0];
}

async function search(title, year, type) {
  const path = type === 'movie' ? '/search/movie' : '/search/tv';
  const yearParam = type === 'movie' ? { year } : { first_air_date_year: year };
  let data = await tmdbGet(path, { query: title, include_adult: 'false', ...yearParam });
  if (!data.results?.length && year) data = await tmdbGet(path, { query: title, include_adult: 'false' });
  return pickBest(data.results, title, year, type);
}

const ENGLISH_HOMES = ['US', 'GB', 'CA', 'AU', 'IE', 'NZ'];

/** Where a title is really from, by TMDB's countries and language. Null when TMDB doesn't say. */
export function regionOf(countries = [], language = '') {
  if (countries.includes('PK')) return 'Pakistani';
  if (countries.includes('IN')) return ['hi', 'ur', 'pa'].includes(language) ? 'Bollywood' : 'World';
  if (language === 'en' && countries.some((c) => ENGLISH_HOMES.includes(c))) return 'Hollywood';
  return countries.length ? 'World' : null;
}

/** Look a title up on TMDB and return display details, or null. */
export async function lookupTitle({ title, year, type }) {
  if (!tmdbEnabled() || !title) return null;
  const mediaType = type === 'movie' ? 'movie' : 'tv';
  const region = process.env.TMDB_REGION || 'PK';
  return cached(`tmdb:${mediaType}:${normalize(title)}:${year ?? ''}:${region}`, async () => {
    try {
      const hit = await search(title, year, mediaType);
      if (!hit) return null;
      const d = await tmdbGet(`/${mediaType}/${hit.id}`, { append_to_response: 'videos,credits,watch/providers' });
      const trailer =
        d.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
        d.videos?.results?.find((v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
      const prov = d['watch/providers']?.results?.[region];
      const KINDS = { flatrate: 'Stream', free: 'Free', ads: 'Free with ads', rent: 'Rent', buy: 'Buy' };
      const providers = Object.entries(KINDS)
        .flatMap(([key, kind]) => (prov?.[key] ?? []).map((p) => ({ id: p.provider_id, name: p.provider_name, kind, logo: p.logo_path ? `${IMG}/w92${p.logo_path}` : null })))
        .filter((p, i, arr) => arr.findIndex((q) => q.id === p.id) === i)
        .slice(0, 8);
      const dateStr = mediaType === 'movie' ? d.release_date : d.first_air_date;
      return {
        tmdbId: d.id,
        title: mediaType === 'movie' ? d.title : d.name,
        year: Number(dateStr?.slice(0, 4)) || year || null,
        overview: d.overview || '',
        poster: d.poster_path ? `${IMG}/w500${d.poster_path}` : null,
        backdrop: d.backdrop_path ? `${IMG}/w780${d.backdrop_path}` : null,
        rating: d.vote_count > 20 ? Math.round(d.vote_average * 10) / 10 : null,
        runtime: mediaType === 'movie' ? d.runtime || null : null,
        episodes: mediaType === 'tv' ? d.number_of_episodes || null : null,
        cast: (d.credits?.cast ?? []).slice(0, 3).map((c) => c.name),
        genres: (d.genres ?? []).map((g) => g.name).slice(0, 4),
        trailerKey: trailer?.key ?? null,
        providers,
        // The channel or app it was made for (Hum TV, ARY Digital, ZEE5…): JustWatch has no Pakistani apps, so for dramas this is often all there is.
        networks: (d.networks ?? []).map((n) => n.name).slice(0, 2),
        providersLink: prov?.link || null,
        tmdbUrl: `https://www.themoviedb.org/${mediaType}/${d.id}`,
        region: regionOf(
          d.origin_country?.length ? d.origin_country : (d.production_countries ?? []).map((c) => c.iso_3166_1),
          d.original_language,
        ),
      };
    } catch (err) {
      console.error(`[tmdb] lookup failed for "${title}":`, err.message);
      return null;
    }
  });
}
