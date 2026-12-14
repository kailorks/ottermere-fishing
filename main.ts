// Ottermere hands itself in: copy the static game and its screenshots to the output folder and write the dossier
// the judge reads with the kit's unchanged library. Node 22, standard library only, no network.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 160 KiB of source text, 3-4 screenshots of at most 256 KiB, and game/ inside its file limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): void {
  const from = join(repo, name);
  mkdirSync(join(outDir, name), { recursive: true });
  if (existsSync(from)) cpSync(from, join(outDir, name), { recursive: true });
}

/** Lists the screenshots with their sizes, so a refused run says which image is the problem. */
function describeShots(): string {
  const dir = join(outDir, 'screenshots');
  if (!existsSync(dir)) return 'screenshots/: missing';
  return readdirSync(dir)
    .filter((n) => !n.startsWith('.'))
    .sort()
    .map((n) => `screenshots/${n} ${statSync(join(dir, n)).size} bytes`)
    .join('\n');
}

mkdirSync(outDir, { recursive: true });
copyInto('game');
copyInto('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier refused the entry: ${err.message}\n${describeShots()}`);
  process.exitCode = 1;
}
