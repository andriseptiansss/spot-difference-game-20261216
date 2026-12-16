// Twin Greenhouses — hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files that
// game/index.html loads offline, no library and no network request. This
// program copies game/ and screenshots/ to /output (or $MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json with buildDossier
// from the vendored make.fun library, which is the summary the judge reads.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Check the hand-in locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest make this program refuse exactly what the scorer would refuse
// (a fifth screenshot, one over 256 KiB, game/ past its file/byte caps).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error('main.ts: ' + message);
  process.exit(1);
}

if (!existsSync(join(here, 'game', 'index.html'))) {
  fail('game/index.html is missing — there is no game to hand in.');
}

const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  fail(
    'screenshots/ holds ' + shots.length + ' file(s) (' +
    (shots.join(', ') || 'none') + '); the entry needs 3 or 4 screenshots ' +
    'of the game, the first by name being the cover.',
  );
}

// Catch an oversized screenshot here, with its name and size, instead of
// leaving buildDossier to refuse the whole entry over one fat PNG.
for (const name of shots) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > caps.screenshots.max_bytes) {
    fail('screenshots/' + name + ' is ' + bytes + ' bytes; the cap is ' +
      caps.screenshots.max_bytes + ' (256 KiB). Re-export it smaller, ' +
      'a JPEG around quality 88 usually fits.');
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

let dossier: string;
try {
  dossier = buildDossier(out, caps);
} catch (err) {
  if (err instanceof DossierError) {
    fail('no dossier.json written: ' + err.message);
  }
  throw err;
}
writeFileSync(join(out, 'dossier.json'), dossier);

console.log('main.ts: game/ and ' + shots.length + ' screenshots (' +
  shots.join(', ') + ') copied to ' + out + '; dossier.json written, ' +
  Buffer.byteLength(dossier) + ' bytes.');
