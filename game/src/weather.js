// Circuit wind: strength from the circuit, direction slowly veering.
// Storm Race flips the direction every lap.
export function makeWeather(circuit, mode) {
  return { base: circuit.wind, dir: 1, veer: 0, mode, lapSeen: 1 };
}
export function windNow(w, t, lap) {
  if (w.mode === "storm" && lap !== w.lapSeen) { w.lapSeen = lap; w.dir *= -1; }
  const gust = 0.82 + 0.28 * Math.sin(t * 0.23) + 0.12 * Math.sin(t * 0.91 + 2);
  return { strength: Math.max(0.25, w.base * gust), dir: w.dir };
}
export const windLabel = s => s < 0.55 ? "gentle" : s < 0.8 ? "fresh" : s < 1.0 ? "strong" : "gale";
