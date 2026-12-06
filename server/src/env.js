// Load API keys before anything else. Looks for server/.env first, then a
// .env in the project root, so it works whichever folder you start from.
import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [path.join(serverDir, '.env'), path.join(serverDir, '..', '.env')];

export const envFile = candidates.find((p) => existsSync(p)) ?? null;
if (envFile) dotenv.config({ path: envFile, quiet: true });

/** Explain what to fix when no .env was found (common on Windows). */
export function envHelp() {
  if (envFile) return [`  Keys from: ${envFile}`];
  const lines = [`  No .env file found. Expected: ${candidates[0]}`];
  const txt = candidates.map((p) => `${p}.txt`).find((p) => existsSync(p));
  if (txt) lines.push(`  Found ${path.basename(txt)} — rename it to ".env" (Windows added .txt).`);
  else lines.push('  Copy server/.env.example to server/.env and add your keys.');
  return lines;
}
