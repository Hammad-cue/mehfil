# Mehfil

**One mood in — a film and a playlist out.**

Mehfil is a mobile-first web app for picking what to watch or listen to based on how you feel. Pick a mood, or drag a dot on the mood pad, or just describe your evening in your own words. Mehfil recolours itself to match, then recommends:

- **Watch**: a film, a drama or a series, with Pakistani, Bollywood, Hollywood and world picks
- **Listen**: a playlist of Urdu, Punjabi and English songs with 30-second previews
- **Mood journey**: a six-song playlist that moves you from one mood to another (say, heartbreak → calm), one song at a time

No account needed. Your library (watchlist, watched titles with 👍/👎, liked songs), what Mehfil has learned about your taste, and your mood history stay on your device. Download a backup from the You page to keep them safe.

## Stack

| Part | Tech |
| --- | --- |
| Client | React 19, Vite, React Router, lucide-react |
| Server | Node, Express |
| AI picks | Groq (gpt-oss-120b by default) |
| Film data | TMDB: posters, cast, trailers, where to watch in Pakistan |
| Music data | iTunes Search API (artwork + 30s previews), Deezer as fallback |

Every API key is optional. Without them, Mehfil serves its own curated picks so the app still works end to end.

## Getting started

```bash
npm install
cp server/.env.example server/.env   # then add your keys (optional)
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5050 (the client proxies `/api` to it)

### Keys

| Variable | Where to get it | What it unlocks |
| --- | --- | --- |
| `GROQ_API_KEY` | https://console.groq.com/keys (free) | AI recommendations that use your mood and your own words |
| `TMDB_API_KEY` or `TMDB_READ_TOKEN` | https://www.themoviedb.org/settings/api (free) | Posters, ratings, cast, trailers, streaming services |

Song previews need no key.

### Spotify export (optional)

"Take this playlist → Spotify" saves the list to the listener's own Spotify as a private playlist, in the same order. It needs a Spotify developer app:

1. Create an app at https://developer.spotify.com/dashboard (choose Web API).
2. Add redirect URIs: `https://<your-site>/spotify`, and `http://127.0.0.1:5173/spotify` for local use (Spotify doesn't accept `localhost`, so open the app at `http://127.0.0.1:5173`).
3. Put the app's Client ID in `client/.env` as `VITE_SPOTIFY_CLIENT_ID=...` (and in Vercel's environment variables), then rebuild.

Spotify's development mode allows 5 listeners, each added under the app's **Users Management**, and the app owner needs Spotify Premium. Without the variable, the Spotify option is hidden.

### Troubleshooting

When the server starts it prints which `.env` file it loaded, and whether AI picks and TMDB are on.

- **"No .env file found"**: the file must be named exactly `.env`, in `server/` (a `.env` in the project root also works). On Windows, Notepad often saves it as `.env.txt`. The server will tell you if it sees one. Rename it in a terminal with `ren server\.env.txt .env`.
- **Keys loaded but still no posters or AI picks**: check the key is correct and has no extra characters. The server logs `[llm]` or `[tmdb]` lines when a request fails.
- **"Terminate batch job (Y/N)?" after Ctrl+C** is normal on Windows. Press `Y`.

### Production

```bash
npm run build   # builds client/dist
npm start       # Express serves the API and the built client on PORT
```

### Vercel

Import the repo with the root directory left as the repo root. `vercel.json` builds the client into `client/dist` and runs the API as one function (`api/index.js`). Add `GROQ_API_KEY` and `TMDB_API_KEY` (or `TMDB_READ_TOKEN`) under Project Settings → Environment Variables, then redeploy. Without them the app serves its curated picks.

## API

All endpoints take and return JSON.

| Endpoint | Body | Returns |
| --- | --- | --- |
| `GET /api/health` | | Whether AI and TMDB are configured |
| `POST /api/watch` | `mood`, `energy`, `valence`, `text`, `kind` (`film`/`drama`/`series`), `regions[]`, `exclude[]` | Up to 4 titles found on TMDB, best first, each with `trailerKey` (a YouTube id the app plays inline) and `providers[]` (`name`, `kind`, `logo`) |
| `POST /api/listen` | `mood`, `energy`, `valence`, `text`, `languages[]`, `exclude[]` | Up to 12 songs, each found on iTunes or Deezer with artwork and a preview |
| `POST /api/journey` | `from`, `to`, `languages[]` | Up to 6 songs in order, each with a step label |
| `POST /api/playlist` | `songs[]` of `{ title, artist }` | `youtube` and `youtubeMusic` links that play the whole list |

Watch also takes `hide[]` (TMDB ids of titles the user watched or turned down; the server drops them), `watched[]` (recent watched titles, so the AI doesn't waste picks on them), `services[]` and `count` (4, or 8 for the swipe deck). All mood endpoints take `profile` (`regions`, `genres`, `decades`, `people`, `artists`: short labels worked out on the device from the user's library).

Watch, listen and journey also take optional `hour` (0–23, the user's local time) and `occasion` (`ramzan`/`eid`). Watch and listen take `liked[]` and `disliked[]` (the user's ratings and saved items) to steer picks.

The AI is asked for spare picks; the server keeps only the ones it can verify on TMDB or iTunes/Deezer, so made-up titles are dropped. A song only counts as found when the title and a singer both match, and remixes or covers lose to the original, so the artwork is the right one.

Moods: `romantic`, `heartbreak`, `hype`, `chill`, `nostalgic`. `energy` and `valence` are 0–1 values from the mood pad.

Each response includes `source`: `ai`, or `curated` when the AI key is missing or the AI call failed.

## Project layout

```
client/src
  pages/        Mood, Tonight (film + playlist), Watch, Listen, Journey, You
  components/   mood pad, arch poster, song row, player bar, nav, jaali background
  context/      mood (theme + history), player (previews + queue), saved items
  lib/          API hook, localStorage, ratings, streaks/occasions (insights), share card
  theme/        mood colours and options
server/src
  routes/       /api endpoints
  services/     Groq prompts, TMDB, iTunes/Deezer, YouTube, curated fallback picks
  lib/          input validation, caching
```

## Roadmap

- Accounts (MongoDB) to sync saved items and mood history across devices
- Watch-party mode: everyone adds their mood, Mehfil finds one pick for the group
