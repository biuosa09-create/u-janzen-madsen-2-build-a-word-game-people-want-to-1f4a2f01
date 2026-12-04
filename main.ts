// Vowel Heist's hand-in program (Node 22, standard library only): it copies this
// repository's game/ and screenshots/ into /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// The grader's /output is a mount point, so this program never removes /output itself:
// it only removes the named entries it is about to replace inside it (game/,
// screenshots/ and dossier.json), then copies fresh. A second run into the same
// output therefore works even when the first run's copies are read-only.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the house gate scorer enforces (reference/gate.json): only text_max_bytes
// shapes the dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Count the plain files under `dir`, for the hand-in summary line. */
function countFiles(dir: string): number {
  let total = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) total += 1;
    }
  }
  return total;
}

function handIn() {
  // Pre-flight: refuse early, before touching /output, when the entry is incomplete.
  if (!existsSync(join(here, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`screenshots/ holds ${shots.length} images (the gate wants 3 or 4)`);
  }
  mkdirSync(out, { recursive: true });
  // Replace only the named entries inside the output dir, never the dir itself.
  rmSync(join(out, 'game'), { recursive: true, force: true });
  rmSync(join(out, 'screenshots'), { recursive: true, force: true });
  rmSync(join(out, 'dossier.json'), { force: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(`handed in: ${countFiles(join(out, 'game'))} game files, ${shots.length} screenshots, dossier.json ${dossierBytes} bytes -> ${out}`);
}

try {
  handIn();
  console.log(`handed in: game/ + screenshots/ + dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    console.error('main.ts: check the caps — at most 4 screenshots of 256 KiB, game/ at most 993 files and 48 MiB, index.html at most 1 MiB, every game/ path at most 1000 bytes.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
