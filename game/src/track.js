// Circuit geometry: a closed loop built from the circuit seed, so each of
// the 16 circuits is a genuinely different layout. Karts travel by arc
// length `s` plus a lateral offset across the road.
export function seeded(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}

export function buildTrack(circuit) {
  const rnd = seeded(circuit.seed);
  const lobes = 3 + Math.floor(rnd() * 3);           // 3-5 major bends
  const a1 = 0.16 + rnd() * 0.14, a2 = 0.07 + rnd() * 0.08;
  const p1 = rnd() * Math.PI * 2, p2 = rnd() * Math.PI * 2;
  const R = 148 + rnd() * 42;
  const N = 240, pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const r = R * (1 + a1 * Math.sin(lobes * t + p1) + a2 * Math.sin((lobes * 2 + 1) * t + p2));
    pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r * 0.78 });
  }
  // arc lengths + tangents + curvature
  let length = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N], prev = pts[(i - 1 + N) % N];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
    a.s = length; length += a.seg;
    const tx = b.x - prev.x, ty = b.y - prev.y, m = Math.hypot(tx, ty) || 1;
    a.tx = tx / m; a.ty = ty / m; a.nx = -a.ty; a.ny = a.tx;
    a.curve = (b.x - 2 * a.x + prev.x) * a.nx + (b.y - 2 * a.y + prev.y) * a.ny;
  }
  // low bridges and golden wind ribbons placed around the loop
  const bridges = [], ribbons = [], items = [];
  for (let i = 0; i < circuit.bridges; i++)
    bridges.push({ s: length * ((i + 0.55) / circuit.bridges) + (rnd() - 0.5) * 120 });
  for (let i = 0; i < 7; i++)
    ribbons.push({ s: length * ((i + 0.2) / 7) + (rnd() - 0.5) * 80, lat: (rnd() - 0.5) * 0.9 });
  for (let i = 0; i < 10; i++)
    items.push({ s: length * ((i + 0.5) / 10), lat: (rnd() - 0.5) * 1.1, kind: i % 4, taken: 0 });
  const corners = circuit.corners.map((name, i) => ({ name, s: length * (i / circuit.corners.length) }));
  return { pts, N, length, bridges, ribbons, items, corners, roadHalf: 11 };
}

export function pointAt(track, s, lat = 0) {
  const L = track.length;
  s = ((s % L) + L) % L;
  // binary search segment
  let lo = 0, hi = track.N - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (track.pts[mid].s <= s) lo = mid; else hi = mid - 1; }
  const a = track.pts[lo], b = track.pts[(lo + 1) % track.N];
  const f = a.seg ? (s - a.s) / a.seg : 0;
  return {
    x: a.x + (b.x - a.x) * f + a.nx * lat * track.roadHalf,
    y: a.y + (b.y - a.y) * f + a.ny * lat * track.roadHalf,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny, curve: a.curve, idx: lo,
  };
}

// signed shortest distance from s to a feature ahead (metres, + = ahead)
export function ahead(track, s, featureS) {
  const L = track.length;
  let d = ((featureS - s) % L + L) % L;
  if (d > L / 2) d -= L;
  return d;
}
export function nextBridge(track, s) {
  let best = Infinity;
  for (const b of track.bridges) { const d = ahead(track, s, b.s); if (d > -4 && d < best) best = d; }
  return best;
}
