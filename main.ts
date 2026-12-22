// KITE-TETHER KARTS — deterministic entry manifest.
// Writes only into MAKEFUN_OUTPUT_DIR (falling back to ./out for local runs).
// No timestamps, no randomness: two runs are byte-identical.
import { mkdirSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";

const manifest = {
  title: "KITE-TETHER KARTS: your kite pulls you — raise it for speed, dive it under bridges",
  tagline: "Kart racers with no engines: every kart is pulled by a giant festival kite on a tether.",
  mechanic: [
    "Kite altitude is the throttle: let line out to climb into the wind band for pull",
    "Altitude also drags the kart sideways and strains the tether until it snaps",
    "Dive below 26 m to clear low bridges or the kite snags and the kart stalls",
    "Rival kite height telegraphs intent: climbing means overtaking, diving means a bridge",
  ],
  content: {
    circuits: 16,
    cups: ["Harbor Cup", "Terrace Cup", "Volcano Coast Cup", "Night Kite Cup"],
    rivalKiteKarts: 12,
    kartsOnGrid: 8,
    laps: 3,
    kiteShapes: 8,
    spools: 6,
    pickups: ["Spare Spool", "Tail Weight", "Wind Scissors", "Paper Glue"],
    modes: ["Festival Cup", "Single Race", "Time Trial", "Storm Race"],
  },
  controls: {
    steer: "A/D or Left/Right",
    pedals: "W/S",
    letLineOutClimb: "Shift, Space or ArrowUp",
    windInDive: "Ctrl or ArrowDown",
    useItem: "E",
    menu: "Mouse and arrow keys, Enter to race",
  },
  offline: true,
  networkRequests: 0,
  entryPoint: "game/index.html",
  screenshots: [
    "screenshots/01-race.jpg",
    "screenshots/02-grid.jpg",
    "screenshots/03-bridge.jpg",
    "screenshots/04-results.jpg",
  ],
};

function listFiles(dir: string, base: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p, base));
    else out.push(relative(base, p).split("\\").join("/"));
  }
  return out;
}

const files = ["game", "screenshots"]
  .flatMap((d) => { try { return listFiles(d, "."); } catch { return []; } })
  .sort();

mkdirSync(outDir, { recursive: true });
const payload = JSON.stringify({ ...manifest, files }, null, 2) + "\n";
writeFileSync(join(outDir, "manifest.json"), payload);
console.log(`KITE-TETHER KARTS manifest written to ${join(outDir, "manifest.json")} (${payload.length} bytes, ${files.length} files)`);
