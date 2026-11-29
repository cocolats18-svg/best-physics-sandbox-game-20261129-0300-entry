// Tumbleworks entry program (Node 22, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request) — and
// the program hands it in. It copies game/ and screenshots/ from beside this
// file to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalSummary(out));
  process.exitCode = 1;
}

/** A short human-readable summary of what buildDossier refused, for local runs. */
function refusalSummary(dir: string): string {
  const lines: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  try {
    for (const name of readdirSync(shotsDir).sort()) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) lines.push(`  screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  } catch {
    lines.push('  screenshots/ cannot be read');
  }
  const gameDir = join(dir, 'game');
  let entries = 0;
  let total = 0;
  const walk = (path: string): void => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      entries++;
      const p = join(path, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) total += lstatSync(p).size;
      else lines.push(`  game/${p.slice(gameDir.length + 1)} is not a plain file`);
    }
  };
  try {
    walk(gameDir);
  } catch {
    lines.push('  game/ cannot be read');
  }
  if (entries > 993) lines.push(`  game/ has ${entries} files and directories (max 993)`);
  if (total > 50331648) lines.push(`  game/ files come to ${total} bytes (max 50331648)`);
  return lines.length > 0 ? lines.join('\n') : '  (no further detail found locally)';
}
