// Rival AI. Their kite altitude IS the telegraph the player reads:
// sky-hunters climb before overtaking on the wind side, bridge-divers
// drop early and low, spool-hunters steer for pickups, steady racers
// hold a safe mid altitude. Everyone dives for a low bridge.
import { nextBridge } from "./track.js";
import { BRIDGE_CLEARANCE } from "./data.js";

export function rivalControl(kart, track, wind, t, karts) {
  const r = kart.rival, kite = kart.kite;
  const bridgeIn = nextBridge(track, kart.s % track.length);
  let wantAlt = 30, wantLat = Math.sin(t * 0.35 + kart.wobble) * 0.45;

  if (r.temperament === "sky-hunter") {
    // climb in pulses; the climb itself warns the player
    const phase = (t * 0.11 + kart.wobble) % 1;
    wantAlt = phase < 0.55 ? 46 : 30;
    wantLat = wind.dir * 0.55; // overtake on the wind side
  } else if (r.temperament === "bridge-diver") {
    wantAlt = bridgeIn < 260 ? 15 : 36;
  } else if (r.temperament === "spool-hunter") {
    wantAlt = 34;
    let bd = 1e9;
    for (const it of track.items) {
      let d = ((it.s - kart.s) % track.length + track.length) % track.length;
      if (d < bd) { bd = d; wantLat = it.lat; }
    }
  } else { // steady
    wantAlt = 31 + Math.sin(t * 0.2 + kart.wobble) * 4;
  }
  // tension management: back off before the line snaps
  if (kite.tension > kite.stats.maxTension * 0.72) wantAlt = Math.min(wantAlt, 26);
  // the bridge always wins
  if (bridgeIn < 150) wantAlt = Math.min(wantAlt, BRIDGE_CLEARANCE - 9);
  if (kite.snapped > 0) wantAlt = 16;

  const reel = Math.max(-1, Math.min(1, (wantAlt - kite.alt) / 6));
  // avoid the kart directly ahead by shifting lane
  for (const o of karts) {
    if (o === kart) continue;
    const gap = o.total - kart.total;
    if (gap > 0 && gap < 14 && Math.abs(o.lat - kart.lat) < 0.4)
      wantLat = o.lat + (kart.lat >= o.lat ? 0.62 : -0.62);
  }
  const steer = Math.max(-1, Math.min(1, (wantLat - kart.lat) * 1.6));
  return { steer, throttle: 0.85, reel, pace: r.skill };
}

// one-line intent label shown over a rival when close: readable telegraph
export function intentLabel(kart, track) {
  if (kart.kite.snapped > 0) return "tether snapped!";
  const bridgeIn = nextBridge(track, kart.s % track.length);
  if (bridgeIn < 150 && kart.kite.alt < BRIDGE_CLEARANCE) return "diving for the bridge";
  if (kart.kite.alt > 42) return "kite high — overtaking";
  if (kart.kite.tension > kart.kite.stats.maxTension * 0.75) return "line straining";
  return "";
}
