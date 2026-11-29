// GRAVITY YARD — main.ts
// Node 22 program (standard library only) that assembles the entry: it copies
// game/ and screenshots/ into the output directory and writes dossier.json
// from vendor/makefun-game.ts. Run it as:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// (or pass the output directory as the first argument). The output directory
// is created fresh each run; nothing is ever deleted outside of it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = resolve(import.meta.dirname);
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR || process.argv[2] || '/output');

function main(): void {
  const gameDir = join(ROOT, 'game');
  const shotsDir = join(ROOT, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository root');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository root');

  // Output directory: create it if needed and copy into it. The output
  // directory itself is never removed (the grader's filesystem is read-only
  // and the bundle must not delete anything).
  mkdirSync(OUT, { recursive: true });

  cpSync(gameDir, join(OUT, 'game'), { recursive: true });
  cpSync(shotsDir, join(OUT, 'screenshots'), { recursive: true });

  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`GRAVITY YARD bundled into ${OUT} (dossier.json: ${dossier.length} bytes)`);
}

main();
