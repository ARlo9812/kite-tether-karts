// Festival pickups lying on the road: spare spool, tail weight,
// wind scissors, paper glue. Drive over one, press E to use it.
import { ITEMS } from "./data.js";
import { ahead } from "./track.js";

export function tryPickup(track, kart, now) {
  if (kart.item) return null;
  for (const it of track.items) {
    if (now - it.taken < 9) continue;
    const d = ahead(track, kart.s, it.s);
    if (Math.abs(d) < 5 && Math.abs(kart.lat - it.lat) < 0.34) {
      it.taken = now;
      kart.item = ITEMS[it.kind].id;
      return ITEMS[it.kind];
    }
  }
  return null;
}
export function useItem(kart, karts) {
  const id = kart.item; if (!id) return null;
  kart.item = null;
  if (id === "spool") kart.kite.spoolBonus = 12;
  if (id === "tail") kart.kite.tailTimer = 10;
  if (id === "glue") kart.kite.tension = 0;
  if (id === "scissors") {
    // cut the tether of the nearest kart ahead within 90 m
    let best = null, bd = 1e9;
    for (const o of karts) {
      if (o === kart) continue;
      const d = o.total - kart.total;
      if (d > 0 && d < bd) { bd = d; best = o; }
    }
    if (best && bd < 90) { best.kite.snapped = 3.2; best.kite.tension = 0; return { id, victim: best.name }; }
    return { id, victim: null };
  }
  return { id };
}
export const itemName = id => (ITEMS.find(i => i.id === id) || {}).name || "";
