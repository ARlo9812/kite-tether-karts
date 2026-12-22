// A kart: arc-length position, lateral offset, speed driven by its kite.
import { makeKite, targetSpeed, sideDrag, stepKite, checkBridge } from "./kite.js";
import { pointAt } from "./track.js";

export function makeKart({ name, color, kiteShape, stats, spool, isPlayer = false, rival = null }) {
  return {
    name, color, kiteShape, isPlayer, rival,
    s: 0, lat: 0, total: 0, speed: 0, // km/h
    kite: makeKite(stats, spool),
    item: null, finished: 0, lap: 1, bestLap: 0, lapStart: 0,
    wobble: Math.random() * 10, events: [],
  };
}

export function stepKart(kart, track, dt, control, wind) {
  const ev = stepKite(kart.kite, dt, control.reel, wind.strength);
  if (ev) kart.events.push(ev);
  const target = targetSpeed(kart.kite, wind.strength, control.throttle) * (control.pace || 1);
  const accel = target > kart.speed ? 16 : 34;
  kart.speed += Math.max(-accel * dt, Math.min(accel * dt, target - kart.speed));
  // steering vs the kite's sideways drag: the core fight of the game
  const drag = sideDrag(kart.kite, wind.strength, wind.dir);
  kart.lat += (control.steer * 1.5 + drag) * dt * Math.min(1, kart.speed / 40 + 0.25);
  // road edge: grass / sand slows you and shakes the line
  if (Math.abs(kart.lat) > 1) {
    kart.speed = Math.max(18, kart.speed - 26 * dt);
    kart.kite.tension = Math.min(kart.kite.stats.maxTension, kart.kite.tension + 6 * dt);
    kart.lat = Math.max(-1.35, Math.min(1.35, kart.lat));
  }
  const prevS = kart.s;
  const dist = kart.speed / 3.6 * dt;
  kart.s += dist; kart.total += dist;
  const bridge = checkBridge(kart.kite, track, prevS % track.length, kart.s % track.length);
  if (bridge) kart.events.push(bridge);
  return kart.events.splice(0);
}

export const worldPos = (track, kart) => pointAt(track, kart.s, kart.lat);
export function standings(karts) {
  return [...karts].sort((a, b) =>
    (b.finished ? 1e9 - b.finished : b.total) - (a.finished ? 1e9 - a.finished : a.total));
}
