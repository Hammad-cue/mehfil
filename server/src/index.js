import { envHelp } from './env.js';
import app from './app.js';
import { llmEnabled } from './services/llm.js';
import { tmdbEnabled } from './services/tmdb.js';

const PORT = Number(process.env.PORT) || 5050;

app.listen(PORT, () => {
  console.log(`Mehfil API on http://localhost:${PORT}`);
  for (const line of envHelp()) console.log(line);
  console.log(`  AI picks: ${llmEnabled() ? 'on (Groq)' : 'off, using curated picks'}`);
  console.log(`  TMDB:     ${tmdbEnabled() ? 'on' : 'off, no posters or where-to-watch'}`);
});
