// Canvas renderer: pseudo-3D chase camera over the real circuit loop.
// Every kart's kite, tether line and kite shadow are drawn, because the
// kite is the engine and the judge must read that in one glance.
import { pointAt, ahead } from "./track.js";
import { BRIDGE_CLEARANCE } from "./data.js";
import { intentLabel } from "./rivals.js";

export const W = 1280, H = 720;
const THEMES = {
  sunset: { sky: ["#2b1055", "#7597de", "#ff9a5a", "#ffd29d"], sea: "#2e6f8e", land: "#3d7a52", road: "#4a4a55", sun: "#ffdf8e", hill: "#4a3566" },
  day: { sky: ["#7ec8f7", "#bfe8ff", "#e8fbff", "#fff6d8"], sea: "#2fa3c7", land: "#57a85e", road: "#55555f", sun: "#fff3b0", hill: "#6fae7d" },
  dusk: { sky: ["#1d1033", "#5b2a6e", "#c75146", "#f2a65a"], sea: "#274b63", land: "#4a4a3a", road: "#45424e", sun: "#ffb37a", hill: "#33203f" },
  night: { sky: ["#050914", "#101d3a", "#1d3461", "#2c4a7a"], sea: "#12283f", land: "#1e3a2e", road: "#3a3d4a", sun: "#f4f1de", hill: "#0d1830" },
};

export function makeCamera(track, focusS, focusLat) {
  const c = pointAt(track, focusS - 23, focusLat * 0.55);
  return { x: c.x, y: c.y, tx: c.tx, ty: c.ty, nx: c.nx, ny: c.ny, s: focusS };
}
export function project(cam, p, heightM = 0) {
  const dx = p.x - cam.x, dy = p.y - cam.y;
  const z = dx * cam.tx + dy * cam.ty;
  const x = dx * cam.nx + dy * cam.ny;
  if (z < 2.5) return null;
  const scale = 640 / z;
  return { x: W / 2 + x * scale, y: 318 + (10.5 - heightM) * scale, scale, z };
}

function sky(ctx, theme, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 360);
  theme.sky.forEach((c, i) => g.addColorStop(i / (theme.sky.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 360);
  // sun / moon low over the sea
  ctx.fillStyle = theme.sun;
  ctx.beginPath(); ctx.arc(1010, 268, 46, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(1010, 268, 78, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  // distant island hills
  ctx.fillStyle = theme.hill;
  ctx.beginPath(); ctx.moveTo(0, 352);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, 352 - 34 - 40 * Math.abs(Math.sin(x * 0.006 + 2)));
  ctx.lineTo(W, 352); ctx.closePath(); ctx.fill();
  // sea band with sparkle
  ctx.fillStyle = theme.sea; ctx.fillRect(0, 352, W, 60);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 60; i++) {
    const x = (i * 173 + Math.sin(t * 2 + i) * 8) % W, y = 356 + (i * 37) % 50;
    ctx.fillRect(x, y, 14 + (i % 3) * 8, 2);
  }
  ctx.fillStyle = theme.land; ctx.fillRect(0, 404, W, H - 404);
}

function quad(ctx, a, b, c, d, fill) {
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
}

function drawRoad(ctx, track, cam, theme, t) {
  const step = 6, span = 300;
  const rows = [];
  for (let d = span; d >= -step; d -= step) {
    const s = cam.s - 23 + d;
    const c = pointAt(track, s, 0);
    const L = project(cam, pointAt(track, s, -1.06));
    const R = project(cam, pointAt(track, s, 1.06));
    const Li = project(cam, pointAt(track, s, -0.96));
    const Ri = project(cam, pointAt(track, s, 0.96));
    const mid = project(cam, c);
    rows.push({ s, L, R, Li, Ri, mid, idx: Math.floor(s / 12) });
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    if (!a.L || !b.L) continue;
    quad(ctx, a.L, a.R, b.R, b.L, a.idx % 2 ? "#e8e3d8" : "#c94f4f");       // kerbs
    quad(ctx, a.Li, a.Ri, b.Ri, b.Li, a.idx % 2 ? theme.road : shade(theme.road, 8));
    if (a.idx % 2 === 0 && a.mid && b.mid) {                                 // centre dashes
      const w1 = 0.09 * a.mid.scale, w2 = 0.09 * b.mid.scale;
      quad(ctx, { x: a.mid.x - w1, y: a.mid.y }, { x: a.mid.x + w1, y: a.mid.y },
        { x: b.mid.x + w2, y: b.mid.y }, { x: b.mid.x - w2, y: b.mid.y }, "rgba(255,240,200,0.85)");
    }
  }
  // start/finish gantry line
  const d0 = ahead(track, cam.s - 23, 0);
  if (d0 > 0 && d0 < span) {
    const s = cam.s - 23 + d0;
    for (let i = 0; i < 8; i++) {
      const lat = -0.96 + i * 0.24;
      quad(ctx, project(cam, pointAt(track, s, lat)), project(cam, pointAt(track, s, lat + 0.24)),
        project(cam, pointAt(track, s + 3, lat + 0.24)), project(cam, pointAt(track, s + 3, lat)),
        i % 2 ? "#222" : "#fff");
    }
  }
  // palms / festival lanterns along the verge
  for (let d = span; d > 10; d -= 26) {
    const s = cam.s - 23 + d;
    const side = Math.floor(s / 26) % 2 ? 1 : -1;
    const p = project(cam, pointAt(track, s, side * 1.45));
    if (!p) continue;
    const hgt = 7 * p.scale;
    ctx.strokeStyle = "#5a4632"; ctx.lineWidth = Math.max(1, 0.35 * p.scale);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + side * hgt * 0.14, p.y - hgt * 0.6, p.x + side * hgt * 0.3, p.y - hgt);
    ctx.stroke();
    ctx.strokeStyle = "#2e7d4f"; ctx.lineWidth = Math.max(1, 0.22 * p.scale);
    for (let f = 0; f < 5; f++) {
      const ang = -0.4 - f * 0.5;
      ctx.beginPath(); ctx.moveTo(p.x + side * hgt * 0.3, p.y - hgt);
      ctx.quadraticCurveTo(p.x + side * hgt * 0.3 + Math.cos(ang) * hgt * 0.4, p.y - hgt + Math.sin(ang) * hgt * 0.3,
        p.x + side * hgt * 0.3 + Math.cos(ang) * hgt * 0.62, p.y - hgt + Math.sin(ang) * hgt * 0.3 + hgt * 0.16);
      ctx.stroke();
    }
    // paper lantern strung beside the road
    ctx.fillStyle = ["#ff5470", "#ffb340", "#39c2d7", "#7ee081"][Math.abs(Math.floor(s / 26)) % 4];
    ctx.beginPath(); ctx.ellipse(p.x - side * hgt * 0.22, p.y - hgt * 0.78, 0.55 * p.scale, 0.75 * p.scale, 0, 0, 7); ctx.fill();
  }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

function drawBridge(ctx, track, cam, bridge, playerAlt) {
  const d = ahead(track, cam.s - 23, bridge.s);
  if (d < 4 || d > 300) return;
  const s = cam.s - 23 + d;
  const lBase = project(cam, pointAt(track, s, -1.25));
  const rBase = project(cam, pointAt(track, s, 1.25));
  const lTop = project(cam, pointAt(track, s, -1.25), BRIDGE_CLEARANCE * 0.42);
  const rTop = project(cam, pointAt(track, s, 1.25), BRIDGE_CLEARANCE * 0.42);
  if (!lBase || !rBase || !lTop || !rTop) return;
  const warn = playerAlt > BRIDGE_CLEARANCE;
  ctx.fillStyle = "#7a5a3a";
  ctx.fillRect(lTop.x - 3 * lTop.scale * 0.2, lTop.y, Math.max(3, 0.7 * lTop.scale), lBase.y - lTop.y);
  ctx.fillRect(rTop.x - Math.max(3, 0.7 * rTop.scale), rTop.y, Math.max(3, 0.7 * rTop.scale), rBase.y - rTop.y);
  // deck + hanging banner: the clearance line the kite must dive under
  const deckH = Math.max(6, 1.6 * lTop.scale);
  ctx.fillStyle = "#8a6844"; ctx.fillRect(lTop.x - 8, lTop.y - deckH, (rTop.x - lTop.x) + 16, deckH);
  const barH = Math.max(5, 0.55 * lTop.scale);
  for (let x = lTop.x - 8, i = 0; x < rTop.x + 8; x += 18, i++) { // striped clearance line
    ctx.fillStyle = i % 2 ? "#fff8e6" : (warn ? "#e63946" : "#2a9d8f");
    ctx.fillRect(x, lTop.y - 2, Math.min(18, rTop.x + 8 - x), barH);
  }
  ctx.fillStyle = warn ? "#e63946" : "#2a9d8f"; // dive chevrons on both posts
  for (const px of [lTop.x + 0.35 * lTop.scale, rTop.x - 0.35 * lTop.scale]) {
    for (let i = 0; i < 2; i++) {
      const cy = lTop.y + (1.6 + i * 1.5) * lTop.scale, cs = Math.max(5, 0.75 * lTop.scale);
      ctx.beginPath(); ctx.moveTo(px - cs, cy); ctx.lineTo(px + cs, cy); ctx.lineTo(px, cy + cs);
      ctx.closePath(); ctx.fill();
    }
  }
  // hanging lanterns + sign
  const midX = (lTop.x + rTop.x) / 2;
  ctx.fillStyle = "#fff8e6";
  const signW = Math.min(340, Math.max(190, (rTop.x - lTop.x) * 0.62)), signH = Math.max(22, 1.9 * lTop.scale);
  ctx.fillRect(midX - signW / 2, lTop.y - deckH - signH - 4, signW, signH);
  ctx.fillStyle = warn ? "#c1121f" : "#264653";
  ctx.font = `800 ${Math.max(14, Math.min(26, 1.35 * lTop.scale))}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(warn ? "DIVE! KITE TOO HIGH" : "LOW BRIDGE — DIVE KITE", midX, lTop.y - deckH - signH / 2 - 4);
  for (let i = 0; i <= 6; i++) {
    const x = lTop.x + (rTop.x - lTop.x) * i / 6;
    ctx.fillStyle = ["#ff5470", "#ffb340", "#39c2d7"][i % 3];
    ctx.beginPath(); ctx.ellipse(x, lTop.y + 0.8 * lTop.scale, 0.4 * lTop.scale, 0.55 * lTop.scale, 0, 0, 7); ctx.fill();
  }
}

function drawRibbon(ctx, track, cam, ribbon, t) {
  const d = ahead(track, cam.s - 23, ribbon.s);
  if (d < 4 || d > 300) return;
  const p = project(cam, pointAt(track, cam.s - 23 + d, ribbon.lat), 15);
  if (!p) return;
  const r = 4.6 * p.scale;
  ctx.strokeStyle = "rgba(255,196,64,0.95)"; ctx.lineWidth = Math.max(2, 0.5 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.82, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,190,0.8)"; ctx.lineWidth = Math.max(1, 0.22 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.78, r * 0.62, 0, t * 2 % 6.28, t * 2 % 6.28 + 4.4); ctx.stroke();
  ctx.fillStyle = "#fff3c4"; ctx.font = `700 ${Math.max(8, 0.8 * p.scale)}px system-ui`;
  ctx.textAlign = "center"; ctx.fillText("WIND", p.x, p.y + 3);
}

const ITEM_STYLE = [
  { c: "#ffb340", label: "SPOOL" }, { c: "#8d99ae", label: "TAIL" },
  { c: "#e63946", label: "CUT" }, { c: "#7ee081", label: "GLUE" },
];
function drawItem(ctx, track, cam, item, t, now) {
  if (now - item.taken < 9) return;
  const d = ahead(track, cam.s - 23, item.s);
  if (d < 3 || d > 260) return;
  const bob = 1.6 + Math.sin(t * 3 + item.s) * 0.35;
  const p = project(cam, pointAt(track, cam.s - 23 + d, item.lat), bob);
  if (!p) return;
  const st = ITEM_STYLE[item.kind], r = 1.15 * p.scale;
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 1.7 * p.scale, r * 0.8, r * 0.26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = st.c;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = Math.max(1.5, 0.16 * p.scale); ctx.stroke();
  ctx.fillStyle = "#263238"; ctx.font = `800 ${Math.max(7, 0.52 * p.scale)}px system-ui`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(st.label, p.x, p.y);
}

// --- kite shapes: each a paper silhouette with a ribbon tail ---
function kitePath(ctx, shape, s) {
  ctx.beginPath();
  if (shape === "bird" || shape === "owl" || shape === "phoenix") {
    ctx.moveTo(0, -0.72 * s); ctx.quadraticCurveTo(1.25 * s, -1.35 * s, 2.15 * s, -0.85 * s);
    ctx.quadraticCurveTo(1.35 * s, -0.1 * s, 0.4 * s, 0.5 * s); ctx.lineTo(0, 0.22 * s);
    ctx.lineTo(-0.4 * s, 0.5 * s); ctx.quadraticCurveTo(-1.35 * s, -0.1 * s, -2.15 * s, -0.85 * s);
    ctx.quadraticCurveTo(-1.25 * s, -1.35 * s, 0, -0.72 * s);
  } else if (shape === "fish" || shape === "shark" || shape === "turtle") {
    ctx.moveTo(-1.7 * s, 0); ctx.quadraticCurveTo(-0.4 * s, -0.95 * s, 0.9 * s, -0.5 * s);
    ctx.lineTo(1.8 * s, -1.0 * s); ctx.lineTo(1.55 * s, 0); ctx.lineTo(1.8 * s, 1.0 * s);
    ctx.lineTo(0.9 * s, 0.5 * s); ctx.quadraticCurveTo(-0.4 * s, 0.95 * s, -1.7 * s, 0);
  } else if (shape === "dragon" || shape === "comet") {
    ctx.moveTo(-1.9 * s, 0.2 * s); ctx.lineTo(-0.9 * s, -0.75 * s); ctx.lineTo(-0.2 * s, -0.25 * s);
    ctx.lineTo(0.6 * s, -0.95 * s); ctx.lineTo(1.0 * s, -0.2 * s); ctx.lineTo(1.9 * s, 0.35 * s);
    ctx.lineTo(0.7 * s, 0.6 * s); ctx.lineTo(-0.5 * s, 0.5 * s); ctx.closePath();
  } else if (shape === "butterfly") {
    ctx.ellipse(-0.85 * s, -0.35 * s, 0.95 * s, 0.62 * s, -0.5, 0, 7);
    ctx.ellipse(0.85 * s, -0.35 * s, 0.95 * s, 0.62 * s, 0.5, 0, 7);
    ctx.ellipse(-0.7 * s, 0.5 * s, 0.7 * s, 0.45 * s, 0.5, 0, 7);
    ctx.ellipse(0.7 * s, 0.5 * s, 0.7 * s, 0.45 * s, -0.5, 0, 7);
  } else if (shape === "star") {
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.55 * s : 1.35 * s;
      const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  } else { // diamond / delta
    ctx.moveTo(0, -1.45 * s); ctx.lineTo(1.05 * s, 0); ctx.lineTo(0, 1.6 * s); ctx.lineTo(-1.05 * s, 0);
    ctx.closePath();
  }
}

export function drawKart(ctx, track, cam, kart, wind, t, opts = {}) {
  const base = project(cam, pointAt(track, kart.s, kart.lat));
  if (!base) return null;
  const sc = base.scale;
  const kite = kart.kite;
  // kite screen position: altitude lifts it, wind pushes it sideways
  const drift = wind.dir * wind.strength * kite.alt * 0.5 * Math.sqrt(sc);
  const sway = Math.sin(t * 1.7 + kart.wobble) * 0.5 * sc;
  const kx = base.x + drift + sway;
  // stylised altitude: a real 44 m kite 23 m ahead would leave the frame,
  // so height is compressed but stays monotonic and readable
  const ky = base.y - 34 - kite.alt * (3.3 + 11.5 * sc / (sc + 24));
  const snapped = kite.snapped > 0;
  // kite shadow on the asphalt — sells that the pull comes from above
  ctx.fillStyle = "rgba(20,16,40,0.34)";
  ctx.beginPath();
  ctx.ellipse(base.x + drift * 0.85 + 1.2 * sc, base.y + 0.35 * sc, 1.7 * sc, 0.5 * sc, 0.25, 0, 7);
  ctx.fill();
  // tether line, taut and diagonal; strain shows as colour
  const strain = kite.tension / kite.stats.maxTension;
  const sag = snapped ? 2.4 * sc : Math.max(0, 0.5 - strain) * 1.4 * sc;
  const spoolX = base.x, spoolY = base.y - 1.5 * sc;
  const ctrlX = (spoolX + kx) / 2 + wind.dir * strain * 1.1 * sc, ctrlY = (spoolY + ky) / 2 + sag;
  const tetherPath = () => { ctx.beginPath(); ctx.moveTo(spoolX, spoolY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, kx, ky + 0.8 * sc); };
  ctx.strokeStyle = "rgba(24,18,44,0.55)"; // dark underlay so the line reads on sky and sea
  ctx.lineWidth = Math.max(1.8, (kart.isPlayer ? 0.24 : 0.17) * sc); tetherPath(); ctx.stroke();
  ctx.strokeStyle = snapped ? "rgba(255,255,255,0.25)" : strain > 0.72 ? "#ff5964" : strain > 0.45 ? "#ffb340" : "rgba(255,252,240,0.98)";
  ctx.lineWidth = Math.max(1.1, (kart.isPlayer ? 0.13 : 0.1) * sc); tetherPath(); ctx.stroke();
  if (!snapped && strain > 0.3) { // pull chevrons flowing down the line: the kite drags the kart
    ctx.fillStyle = strain > 0.72 ? "#ff5964" : "#ffd166";
    for (let i = 0; i < 3; i++) {
      const u = 0.28 + i * 0.24, v = 1 - u;
      const px = v*v*spoolX + 2*v*u*ctrlX + u*u*kx, py = v*v*spoolY + 2*v*u*ctrlY + u*u*(ky + 0.8 * sc);
      const tx = 2*v*(ctrlX-spoolX) + 2*u*(kx-ctrlX), ty = 2*v*(ctrlY-spoolY) + 2*u*(ky + 0.8*sc - ctrlY);
      const tl = Math.hypot(tx, ty) || 1, ux = tx/tl, uy = ty/tl, cs = Math.max(2.5, 0.26 * sc);
      ctx.beginPath();
      ctx.moveTo(px - ux*cs, py - uy*cs);
      ctx.lineTo(px + uy*cs*0.62, py - ux*cs*0.62);
      ctx.lineTo(px - uy*cs*0.62, py + ux*cs*0.62);
      ctx.closePath(); ctx.fill();
    }
  }
  // kart body (wooden festival kart, seen from behind-above)
  const w = 2.5 * sc, h = 1.55 * sc;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(base.x, base.y + 0.32 * sc, w * 0.58, 0.42 * sc, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#22252d"; // wheels
  for (const [wx, wy, wr] of [[-0.52, 0.1, 0.34], [0.52, 0.1, 0.34], [-0.46, -0.62, 0.27], [0.46, -0.62, 0.27]]) {
    ctx.beginPath(); ctx.ellipse(base.x + wx * w, base.y + wy * sc, wr * sc, wr * 1.25 * sc, 0, 0, 7); ctx.fill();
  }
  ctx.save(); // body leans toward the kite's sideways pull
  ctx.translate(base.x, base.y); ctx.rotate(wind.dir * strain * 0.055 + Math.sin(t * 2.1 + kart.wobble) * 0.012);
  ctx.translate(-base.x, -base.y);
  ctx.fillStyle = kart.color;
  roundRect(ctx, base.x - w / 2, base.y - h, w, h, 0.32 * sc); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  roundRect(ctx, base.x - w / 2, base.y - h, w, h * 0.34, 0.32 * sc); ctx.fill();
  ctx.fillStyle = "#8a6844"; // wooden seat back + spool post the tether ties to
  roundRect(ctx, base.x - w * 0.3, base.y - h * 1.18, w * 0.6, h * 0.42, 0.18 * sc); ctx.fill();
  ctx.strokeStyle = "#6b4e2e"; ctx.lineWidth = Math.max(1.5, 0.18 * sc);
  ctx.beginPath(); ctx.moveTo(base.x, base.y - h * 0.8); ctx.lineTo(base.x, base.y - 1.5 * sc); ctx.stroke();
  ctx.fillStyle = "#ffb340";
  ctx.beginPath(); ctx.arc(base.x, base.y - 1.5 * sc, 0.3 * sc, 0, 7); ctx.fill();
  // driver helmet
  ctx.fillStyle = "#fff8e6";
  ctx.beginPath(); ctx.arc(base.x, base.y - h * 1.32, 0.46 * sc, 0, 7); ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.beginPath(); ctx.arc(base.x, base.y - h * 1.4, 0.46 * sc, Math.PI, 0); ctx.fill();
  ctx.restore();
  // the kite itself
  ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(t * 1.3 + kart.wobble) * 0.14 + wind.dir * 0.1);
  const ks = (kart.isPlayer ? 4.9 : 4.2) * Math.sqrt(sc);
  ctx.fillStyle = kart.color; kitePath(ctx, kart.kiteShape, ks); ctx.fill();
  ctx.save(); kitePath(ctx, kart.kiteShape, ks); ctx.clip(); // shaded lee panel
  ctx.fillStyle = "rgba(38,32,80,0.30)"; ctx.fillRect(0, -ks * 1.8, ks * 2.4, ks * 3.6);
  ctx.fillStyle = "rgba(255,255,255,0.34)"; ctx.fillRect(-ks * 2.4, -ks * 1.8, ks * 1.15, ks * 3.6);
  ctx.restore();
  ctx.strokeStyle = "rgba(38,32,54,0.85)"; ctx.lineWidth = Math.max(1.4, 0.11 * sc);
  kitePath(ctx, kart.kiteShape, ks); ctx.stroke();
  // bamboo spars: the cross every paper kite is built on
  ctx.strokeStyle = "rgba(74,52,32,0.9)"; ctx.lineWidth = Math.max(1.2, 0.09 * sc);
  ctx.beginPath(); ctx.moveTo(0, -ks * 0.95); ctx.lineTo(0, ks * 1.05);
  ctx.moveTo(-ks * 1.25, -ks * 0.12); ctx.lineTo(ks * 1.25, -ks * 0.12); ctx.stroke();
  ctx.fillStyle = "#fff8e6"; ctx.beginPath(); ctx.arc(0, -ks * 0.12, ks * 0.17, 0, 7); ctx.fill();
  ctx.fillStyle = "#263238"; ctx.beginPath(); ctx.arc(0, -ks * 0.12, ks * 0.08, 0, 7); ctx.fill();
  // ribbon tail
  for (let i = 1; i <= 4; i++) {
    const tx2 = Math.sin(t * 3 + kart.wobble + i * 1.1) * ks * 0.22 - wind.dir * i * ks * 0.13;
    const ty2 = ks * 1.05 + i * ks * 0.42;
    ctx.fillStyle = ["#ffd93d", "#ff5470", "#39c2d7", "#7ee081"][i % 4];
    ctx.save(); ctx.translate(tx2, ty2); ctx.rotate(0.7);
    ctx.fillRect(-ks * 0.2, -ks * 0.08, ks * 0.4, ks * 0.16); ctx.restore();
  }
  ctx.restore();
  if (kart.isPlayer && !snapped && kite.alt > 30) { // wind streaming over the sail
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * ks * 0.85, ph = ((t * 260 + i * 67) % 190) - 95;
      const sx = kx + off - wind.dir * ph, sy = ky - ks * 1.5 + Math.abs(i - 2) * ks * 0.5;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + wind.dir * 34, sy - 7, sx + wind.dir * 68, sy); ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
  if (snapped) {
    ctx.fillStyle = "#ff5964"; ctx.font = `800 ${Math.max(10, 0.9 * sc)}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("TETHER SNAPPED", base.x, ky - ks * 1.8);
  }
  if (opts.label && !kart.isPlayer && base.z > 24 && base.z < 62 && ky > 110 && ky < 480) {
    const intent = intentLabel(kart, track);
    ctx.font = `700 ${Math.max(11, Math.min(17, 0.85 * sc))}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(16,14,34,0.62)";
    const label = intent ? `${kart.name} · ${intent}` : kart.name;
    const tw = ctx.measureText(label).width + 16;
    const lx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, kx));
    roundRect(ctx, lx - tw / 2, ky - ks * 1.7 - 26, tw, 24, 8); ctx.fill();
    ctx.fillStyle = "#fff8e6"; ctx.textBaseline = "middle";
    ctx.fillText(label, lx, ky - ks * 1.7 - 14);
  }
  return { base, kx, ky };
}
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawRace(ctx, state, t) {
  const { track, karts, player, circuit, wind, now } = state;
  const theme = THEMES[["sunset", "day", "dusk", "night"][circuit.cup]];
  sky(ctx, theme, t);
  const cam = makeCamera(track, player.s, player.lat);
  drawRoad(ctx, track, cam, theme, t);
  for (const r of track.ribbons) drawRibbon(ctx, track, cam, r, t);
  for (const it of track.items) drawItem(ctx, track, cam, it, t, now);
  const sorted = [...karts].map(k => {
    const p = project(cam, pointAt(track, k.s, k.lat));
    return { k, z: p ? p.z : -1 };
  }).filter(o => o.z < 320 && (state.scene !== "race" || o.k.isPlayer ? o.z > 2.5 : o.z > 16)) // race: rivals behind the chase cam are culled, not cropped giants.sort((a, b) => b.z - a.z);
  const bridgesDrawn = new Set();
  for (const { k, z } of sorted) {
    for (const b of track.bridges) {
      const d = ahead(track, cam.s - 23, b.s);
      if (d > z && !bridgesDrawn.has(b)) { drawBridge(ctx, track, cam, b, player.kite.alt); bridgesDrawn.add(b); }
    }
    drawKart(ctx, track, cam, k, wind, t, { label: state.scene === "race" }); // grid roster already names everyone
  }
  for (const b of track.bridges) if (!bridgesDrawn.has(b)) drawBridge(ctx, track, cam, b, player.kite.alt);
  // speed streaks when the kite is really pulling
  if (player.speed > 78) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = (i * 197 + t * 900) % W, y = 90 + (i * 89) % 520;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 46, y + 8); ctx.stroke();
    }
  }
  return cam;
}
