import { envHelp } from './env.js';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import recommend from './routes/recommend.js';
import { BadRequest } from './lib/validate.js';
import { llmEnabled } from './services/llm.js';
import { tmdbEnabled } from './services/tmdb.js';

const app = express();
const PORT = Number(process.env.PORT) || 5050;

app.disable('x-powered-by');
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') ?? true }));
app.use(express.json({ limit: '20kb' }));

app.use('/api', recommend);

// In production, serve the built client from the same server.
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof BadRequest || err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`Mehfil API on http://localhost:${PORT}`);
  for (const line of envHelp()) console.log(line);
  console.log(`  AI picks: ${llmEnabled() ? 'on (Groq)' : 'off, using curated picks'}`);
  console.log(`  TMDB:     ${tmdbEnabled() ? 'on' : 'off, no posters or where-to-watch'}`);
});
