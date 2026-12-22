// KITE-TETHER KARTS — entry program for the make.fun kart racer bounty.
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser; it plays fully offline). This program hands the entry in:
// it copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit's vendored buildDossier, which is the summary
// the judge reads.
//
// The grader runs this from a read-only repository with a writable output
// directory, named by MAKEFUN_OUTPUT_DIR. Locally it falls back to ./out:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Output depends only on the repository files — no clock, no randomness —
// so two runs are byte-identical.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(root, 'out');

const TITLE = 'KITE-TETHER KARTS: your kite pulls you — raise it for speed, dive it under bridges';

// Caps exactly as the kit prescribes; the scorer rebuilds dossier.json with
// the same library and requires the bytes to match.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireEntryFiles(): void {
  if (!existsSync(join(root, 'game', 'index.html'))) {
    console.error('game/index.html is missing — nothing to hand in.');
    process.exit(1);
  }
  const shots = existsSync(join(root, 'screenshots'))
    ? readdirSync(join(root, 'screenshots')).filter((f) => !f.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) {
    console.error(`screenshots/ must hold 3 or 4 renders; found ${shots.length}.`);
    process.exit(1);
  }
}

// The output is read back as another user; make files 0644 and directories
// 0755 whatever the umask was, best effort.
function relaxPermissions(dir: string): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    try {
      const st = statSync(p);
      if (st.isDirectory()) {
        chmodSync(p, 0o755);
        relaxPermissions(p);
      } else if (st.isFile()) {
        chmodSync(p, 0o644);
      }
    } catch {
      // Leave the file as it is.
    }
  }
}

function main(): void {
  requireEntryFiles();
  mkdirSync(outDir, { recursive: true });
  cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));

  const manifest = {
    title: TITLE,
    tagline: 'Kart racers with no engines: every kart is pulled by a giant festival kite on a tether.',
    mechanic: [
      'Kite altitude is the throttle: let line out to climb into the wind band for pull',
      'Altitude also drags the kart sideways and strains the tether until it snaps',
      'Dive below 26 m to clear low bridges or the kite snags and the kart stalls',
      'Rival kite height telegraphs intent: climbing means overtaking, diving means a bridge',
    ],
    content: {
      circuits: 16,
      cups: ['Harbor Cup', 'Terrace Cup', 'Volcano Coast Cup', 'Night Kite Cup'],
      rivalKiteKarts: 12,
      kartsOnGrid: 8,
      laps: 3,
      kiteShapes: 8,
      spools: 6,
      pickups: ['Spare Spool', 'Tail Weight', 'Wind Scissors', 'Paper Glue'],
      modes: ['Festival Cup', 'Single Race', 'Time Trial', 'Storm Race'],
    },
    controls: {
      steer: 'A/D or Left/Right',
      pedals: 'W/S',
      letLineOutClimb: 'Shift, Space or ArrowUp',
      windInDive: 'Ctrl or ArrowDown',
      useItem: 'E',
      menu: 'Mouse and arrow keys, Enter to race',
    },
    offline: true,
    networkRequests: 0,
    entryPoint: 'game/index.html',
  };
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  relaxPermissions(outDir);
  console.log(TITLE);
  console.log(`entry written to ${outDir}: dossier.json, manifest.json, game/, screenshots/`);
}

main();
