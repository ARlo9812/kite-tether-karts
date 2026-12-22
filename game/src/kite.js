// The kite is the engine. Altitude makes pull; pull makes speed; the same
// altitude makes sideways drag and tether tension. Dive to clear bridges.
import { BRIDGE_CLEARANCE } from "./data.js";
import { nextBridge, ahead } from "./track.js";

export function makeKite(stats, spool) {
  return {
    alt: 18,            // metres of line out / kite height
    tension: 0,         // 0..maxTension, snap at the top
    snapped: 0,         // seconds until the spare kite climbs
    snagged: 0,         // seconds of bridge-snag slowdown
    boost: 0,           // wind-ribbon lift timer
    spoolBonus: 0, tailTimer: 0,
    stats, spool,
  };
}
export const maxAlt = k => k.spool.maxAlt + (k.spoolBonus > 0 ? 12 : 0);

// pull in km/h of target speed contributed by the kite right now
export function pull(k, wind) {
  if (k.snapped > 0) return 0;
  return k.alt * 1.15 * k.stats.lift * (0.75 + wind * 0.45) + (k.boost > 0 ? 14 : 0);
}
export function targetSpeed(k, wind, throttle) {
  const base = 26 + throttle * 16;              // pedals alone are slow
  return base + pull(k, wind) - (k.snagged > 0 ? 38 : 0);
}
// sideways drag per second, in lateral units; the price of altitude
export function sideDrag(k, wind, windDir) {
  if (k.snapped > 0) return 0;
  const tail = k.tailTimer > 0 ? 0.45 : 1;
  return windDir * wind * (k.alt / 55) * 0.55 * tail / k.stats.stability;
}

export function stepKite(k, dt, reel, wind) {
  // reel: +1 let line out (climb), -1 wind in (dive)
  if (k.snapped > 0) { k.snapped -= dt; k.alt = Math.max(4, k.alt - 30 * dt); if (k.snapped <= 0) k.alt = 16; }
  else k.alt = Math.max(6, Math.min(maxAlt(k), k.alt + reel * k.spool.reel * dt));
  k.boost = Math.max(0, k.boost - dt);
  k.snagged = Math.max(0, k.snagged - dt);
  k.spoolBonus = Math.max(0, k.spoolBonus - dt);
  k.tailTimer = Math.max(0, k.tailTimer - dt);
  // tension: high kite + strong wind strains the line; low kite rests it
  const strain = Math.max(0, k.alt - 34) * wind * 1.5 - (k.alt < 30 ? 14 : 2);
  k.tension = Math.max(0, Math.min(k.stats.maxTension, k.tension + strain * dt));
  if (k.tension >= k.stats.maxTension && k.snapped <= 0) {
    k.snapped = 3.2; k.tension = 0; return "snap";
  }
  return null;
}

// Crossing a bridge line: returns "snag" if the kite was too high.
export function checkBridge(k, track, prevS, s) {
  for (const b of track.bridges) {
    const was = ahead(track, prevS, b.s), now = ahead(track, s, b.s);
    if (was > 0 && now <= 0 && was < 60) {
      if (k.alt > BRIDGE_CLEARANCE && k.snapped <= 0) {
        k.snagged = 2.4; k.alt = 14; k.tension = Math.min(k.stats.maxTension, k.tension + 34);
        return "snag";
      }
      return "clear";
    }
  }
  return null;
}
export { nextBridge };
