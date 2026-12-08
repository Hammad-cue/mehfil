// Save a Mehfil playlist to the user's own Spotify account (Authorization Code with PKCE, no server secret).
// Needs VITE_SPOTIFY_CLIENT_ID from a Spotify developer app whose redirect URI is <site>/spotify.

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const API = 'https://api.spotify.com/v1';
const TOKEN_KEY = 'mehfil:spotifyToken';
const PENDING_KEY = 'mehfil:spotifyPending';
const VERIFIER_KEY = 'mehfil:spotifyVerifier';

export const spotifyEnabled = Boolean(CLIENT_ID);
const redirectUri = () => `${window.location.origin}/spotify`;

const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function savedToken() {
  try {
    const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY));
    return t && t.expires > Date.now() + 60_000 ? t.token : null;
  } catch {
    return null;
  }
}

/** Remember the playlist, then sign in to Spotify (it comes back to /spotify). Returns false when no sign-in is needed. */
export async function startSpotifyExport(playlist) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(playlist));
  if (savedToken()) return false;
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const url = new URL('https://accounts.spotify.com/authorize');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    scope: 'playlist-modify-private playlist-modify-public',
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  window.location.assign(url);
  return true;
}

/** On /spotify: swap the sign-in code for a token. */
export async function finishSpotifySignIn(code) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: CLIENT_ID,
      code_verifier: sessionStorage.getItem(VERIFIER_KEY) ?? '',
    }),
  });
  if (!res.ok) throw new Error("Spotify sign-in didn't go through. Try again.");
  const data = await res.json();
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: data.access_token, expires: Date.now() + data.expires_in * 1000 }));
}

export const pendingPlaylist = () => {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY));
  } catch {
    return null;
  }
};

async function call(token, path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options.headers },
  });
  if (res.status === 403) throw new Error('Spotify refused. This app is in development mode, so your Spotify account must be added to it under Users Management.');
  if (!res.ok) throw new Error(`Spotify answered ${res.status}. Try again in a moment.`);
  return res.json();
}

const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** The Spotify track for a song, or null. The artist must match, so a different song with the same name isn't added. */
async function findTrack(token, { title, artist }) {
  const lead = artist.split(/,|&| and | ft\.? | feat\.? /i)[0].trim();
  const wanted = artist.split(/,|&| and | ft\.? | feat\.? /i).map(plain).filter(Boolean);
  for (const q of [`track:${title} artist:${lead}`, `${title} ${lead}`]) {
    const data = await call(token, `/search?${new URLSearchParams({ q, type: 'track', limit: '10' })}`);
    const hit = data.tracks?.items?.find((t) => t.artists.some((a) => wanted.some((w) => plain(a.name).includes(w) || w.includes(plain(a.name)))));
    if (hit) return hit.uri;
  }
  return null;
}

/** Create a private playlist with the songs in the same order. Returns its link and the songs Spotify doesn't have. */
export async function saveToSpotify({ title, songs }) {
  const token = savedToken();
  if (!token) throw new Error('Spotify sign-in expired. Try again.');
  const uris = [];
  const missing = [];
  // Searched in order, one at a time, so the playlist keeps Mehfil's order and stays within Spotify's rate limit.
  for (const song of songs) {
    const uri = await findTrack(token, song);
    if (uri) uris.push(uri);
    else missing.push(song);
  }
  if (!uris.length) throw new Error("Spotify doesn't have any of these songs.");
  const playlist = await call(token, '/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name: title, description: 'Made with Mehfil', public: false }),
  });
  await call(token, `/playlists/${playlist.id}/items`, { method: 'POST', body: JSON.stringify({ uris: uris.slice(0, 100) }) });
  sessionStorage.removeItem(PENDING_KEY);
  return { url: playlist.external_urls?.spotify, added: uris.length, missing };
}
