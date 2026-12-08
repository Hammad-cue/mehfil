# Mehfil

**One mood in — something to watch out.**

Mehfil is a mobile-first web app for picking what to watch based on how you feel. Pick a mood, or drag a dot on the mood pad, or just describe your evening in your own words. Mehfil recolours itself to match, then recommends a film, a drama or a series, with Pakistani, Bollywood, Hollywood and world picks. Trailers, episode 1 of Pakistani dramas and where to watch all open inside the app. Can't decide? Swipe through a deck of picks instead.

No account needed. Your library (watchlist, watched titles with 👍/👎), what Mehfil has learned about your taste, and your mood history stay on your device. Download a backup from the You page to keep them safe.

## Stack

| Part | Tech |
| --- | --- |
| Client | React 19, Vite, React Router, lucide-react |
| Server | Node, Express |
| AI picks | Groq (gpt-oss-120b by default) |
| Film data | TMDB: posters, cast, trailers, where to watch in Pakistan |
| Video | YouTube search (trailer fallback, episode 1 from official channels) |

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

Watch also takes `hide[]` (TMDB ids of titles the user watched or turned down; the server drops them), `watched[]` (recent watched titles, so the AI doesn't waste picks on them), `services[]` and `count` (4, or 8 for the swipe deck). It also takes `profile` (`regions`, `genres`, `decades`, `people`: short labels worked out on the device from the user's library).

Watch also takes optional `hour` (0–23, the user's local time), `occasion` (`ramzan`/`eid`), and `liked[]` and `disliked[]` (the user's ratings and saved items) to steer picks.

The AI is asked for spare picks; the server keeps only the ones it can verify on TMDB, so made-up titles are dropped.

Moods: `romantic`, `heartbreak`, `hype`, `chill`, `nostalgic`. `energy` and `valence` are 0–1 values from the mood pad.

The response includes `source`: `ai`, or `curated` when the AI key is missing or the AI call failed.

## Project layout

```
client/src
  pages/        Mood, Watch, Swipe (deck), You
  components/   mood pad, arch poster, trailer + where-to-watch sheets, nav, jaali background
  context/      mood (theme + history)
  lib/          API hook, library (watchlist, watched, ratings, taste profile), streaks/occasions (insights), share card
  theme/        mood colours and options
server/src
  routes/       /api endpoints
  services/     Groq prompts, TMDB, YouTube, curated fallback picks
  lib/          input validation, caching
```

## Roadmap

- Accounts (MongoDB) to sync saved items and mood history across devices
- Watch-party mode: everyone adds their mood, Mehfil finds one pick for the group
