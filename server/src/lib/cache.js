import NodeCache from 'node-cache';

// Lookups (TMDB, iTunes) rarely change: keep them for a day.
export const lookupCache = new NodeCache({ stdTTL: 60 * 60 * 24, checkperiod: 60 * 60 });

export async function cached(key, fn) {
  const hit = lookupCache.get(key);
  if (hit !== undefined) return hit;
  const value = await fn();
  if (value !== undefined && value !== null) lookupCache.set(key, value);
  return value;
}

export async function fetchJSON(url, options = {}, timeoutMs = 8000) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${new URL(url).host}`);
  return res.json();
}

export function normalize(str = '') {
  return str
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
