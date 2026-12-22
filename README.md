# KITE-TETHER KARTS

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ARlo9812/kite-tether-karts/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ARlo9812/kite-tether-karts/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Built for the [Make.fun kart racer bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

**Your kite pulls you — raise it for speed, dive it under bridges.**

A kart racer with no engines. Every kart on the grid is hauled along a
seaside festival circuit by a giant paper kite on a tether line. The kite
is not decoration: it is the throttle, the steering problem, and the
warning system, all at once.

![Race](screenshots/01-race.jpg)

## The mechanic

- **Altitude is speed.** Hold **Shift** to let line out and climb into the
  wind band. The higher the kite, the harder it pulls — past 90 km/h the
  pedals alone could never reach.
- **Altitude is also danger.** A high kite drags the kart sideways with
  the crosswind and strains the tether. The tension gauge climbs; if the
  line snaps you coast on pedals while a spare kite climbs.
- **Dive under bridges.** Low festival bridges cross the track with a
  26 m clearance line. **Ctrl** winds the line in. Cross too high and the
  kite snags, the kart stalls, and the field streams past.
- **Rivals telegraph intent.** A rival kite climbing means an overtake is
  coming on the wind side. A rival kite diving means a bridge is near.
  The whole grid is readable from kite height alone — standings show each
  rival's altitude live.
- **Wind ribbons** are golden rings above the road: fly your kite through
  one for a surge of lift. Festival pickups lie on the asphalt — Spare
  Spool (longer line), Tail Weight (less sideways pull), Wind Scissors
  (cut the tether of the kart ahead), Paper Glue (repair tension).

## Content

- **16 festival circuits** in **4 cups** — Harbor, Terrace, Volcano Coast
  and Night Kite — each with its own layout, prevailing wind, low bridges
  and named corners announced as you pass them.
- **12 rival kite-karts** with named temperaments (sky-hunters,
  bridge-divers, spool-hunters, steady racers); 8 karts on every grid.
- **8 unlockable kite shapes** and **6 spools** with real stats: lift,
  stability, tether strength, maximum altitude and reel speed.
- **4 modes**: Festival Cup (points across 4 circuits), Single Race,
  Time Trial against your own ghost, and Storm Race where the wind flips
  direction every lap.
- Medals, cup points and unlocks persist between sessions.

![Grid](screenshots/02-grid.jpg)
![Low bridge](screenshots/03-bridge.jpg)
![Results](screenshots/04-results.jpg)

## Controls

| Action | Keys |
| --- | --- |
| Steer | A/D or ←/→ |
| Pedals | W/S |
| Let line out — kite climbs | Shift, Space or ↑ |
| Wind line in — kite dives | Ctrl or ↓ |
| Use pickup | E |
| Menus | Arrow keys, 1–4, Q/E, Z/X, Enter |

## Run it

Open `game/index.html` in a desktop browser. Fully offline: no network
requests, no build step, no dependencies. `main.ts` (Node 22+) writes a
deterministic entry manifest into `MAKEFUN_OUTPUT_DIR`.

## Source layout

`game/src/` is modular: `data.js` (circuits, rivals, kites, spools),
`track.js` (circuit geometry), `kite.js` (tether physics), `kart.js`,
`rivals.js` (AI + intent telegraphs), `items.js`, `weather.js`,
`render.js`, `hud.js`, `input.js`, `audio.js`, `main.js`.

MIT licensed. Built for the Make.fun "Make the best kart racer game"
bounty: https://make.fun/bounty/best-kart-racer-game-20261222-1600
