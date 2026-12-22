// HUD and screens. The HUD's job: altitude, pull and tether tension are
// always readable, because managing them is the game.
import { W, H, roundRect } from "./render.js";
import { CUPS, CIRCUITS, MODES, KITES, SPOOLS, POINTS, BRIDGE_CLEARANCE } from "./data.js";
import { pull } from "./kite.js";
import { itemName } from "./items.js";
import { windLabel } from "./weather.js";
import { standings } from "./kart.js";

const FONT = "system-ui, 'Segoe UI', sans-serif";
function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = `rgba(14,12,32,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,248,230,0.25)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = "#fff8e6", weight = 700, align = "left") {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}
function bar(ctx, x, y, w, h, frac, color, danger) {
  ctx.fillStyle = "rgba(255,255,255,0.16)"; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = danger ? "#ff5964" : color;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill(); }
}

export function drawHUD(ctx, state, t) {
  const { player, karts, circuit, wind, raceTime, message, cornerName } = state;
  const order = standings(karts);
  const pos = order.indexOf(player) + 1;
  const laps = circuit.laps;
  const lap = Math.max(1, Math.min(laps, Math.floor(player.total / state.track.length) + 1));

  // top-left: position + lap
  panel(ctx, 22, 20, 218, 96);
  text(ctx, `${pos}`, 48, 58, 54, "#ffd93d", 900);
  text(ctx, `/ ${karts.length}`, 92, 66, 26, "#cfd8ff", 700);
  text(ctx, `LAP ${lap}/${laps}`, 48, 98, 21, "#fff8e6", 800);
  text(ctx, fmtTime(raceTime), 150, 98, 19, "#9fb7ff", 700);

  // top-right: live standings with kite-altitude pips (intent at a glance)
  panel(ctx, W - 252, 20, 230, 34 + karts.length * 27);
  text(ctx, "STANDINGS · KITE HEIGHT", W - 232, 40, 14, "#9fb7ff", 800);
  order.forEach((k, i) => {
    const y = 68 + i * 27;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W - 224, y, 7, 0, 7); ctx.fill();
    text(ctx, `${i + 1}. ${k.name}`, W - 208, y, 17, k.isPlayer ? "#ffd93d" : "#fff8e6", k.isPlayer ? 900 : 600);
    // altitude pip: high kite = attacking, low kite = diving
    const frac = Math.min(1, k.kite.alt / 55);
    bar(ctx, W - 116, y - 5, 48, 10, frac, k.kite.alt > 42 ? "#ff9a5a" : "#39c2d7");
    text(ctx, `${Math.round(k.kite.alt)}m`, W - 34, y, 13, "#cfd8ff", 700, "right");
  });

  // bottom-left: the kite instruments
  const k = player.kite;
  panel(ctx, 22, H - 168, 330, 146);
  text(ctx, "YOUR KITE = ENGINE", 42, H - 142, 14, "#9fb7ff", 800);
  text(ctx, `Altitude ${Math.round(k.alt)} m`, 42, H - 114, 20, "#fff8e6", 800);
  bar(ctx, 196, H - 122, 136, 14, k.alt / 62, "#39c2d7");
  // bridge-clearance tick on the altitude bar
  const tickX = 196 + 136 * (BRIDGE_CLEARANCE / 62);
  ctx.fillStyle = "#ff5964"; ctx.fillRect(tickX - 1.5, H - 128, 3, 26);
  text(ctx, "bridge", tickX, H - 138, 11, "#ff8fab", 700, "center");
  const strain = k.tension / k.stats.maxTension;
  text(ctx, `Tether tension`, 42, H - 84, 18, strain > 0.72 ? "#ff8fab" : "#fff8e6", 700);
  bar(ctx, 196, H - 92, 136, 14, strain, "#ffd166", strain > 0.72);
  text(ctx, `Pull +${Math.round(pull(k, wind.strength))} km/h`, 42, H - 54, 18, "#7ee081", 800);
  text(ctx, `Wind ${windLabel(wind.strength)} ${wind.dir > 0 ? "→" : "←"}`, 196, H - 54, 17, "#cfd8ff", 700);

  // bottom-right: speed + item
  panel(ctx, W - 252, H - 168, 230, 146);
  text(ctx, `${Math.round(player.speed)}`, W - 196, H - 112, 58, "#fff8e6", 900, "center");
  text(ctx, "km/h", W - 196, H - 76, 18, "#9fb7ff", 700, "center");
  if (player.item) {
    ctx.fillStyle = "#ffb340"; roundRect(ctx, W - 232, H - 62, 190, 38, 10); ctx.fill();
    text(ctx, `E · ${itemName(player.item)}`, W - 137, H - 43, 18, "#263238", 900, "center");
  } else {
    text(ctx, "drive over a festival pickup", W - 137, H - 43, 14, "#8fa3d9", 600, "center");
  }

  // minimap with wind shadow
  drawMinimap(ctx, state);

  // corner name toast + centre message
  if (cornerName) {
    ctx.font = `800 22px ${FONT}`;
    const toastW = Math.min(640, ctx.measureText(cornerName).width + 48);
    panel(ctx, W / 2 - toastW / 2, 24, toastW, 44, 0.55);
    text(ctx, cornerName, W / 2, 47, 22, "#ffe9b8", 800, "center");
  }
  if (message && message.until > t) {
    ctx.font = `900 40px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(14,12,32,0.55)";
    const w = ctx.measureText(message.text).width + 56;
    roundRect(ctx, W / 2 - w / 2, 128, w, 64, 16); ctx.fill();
    text(ctx, message.text, W / 2, 161, 40, message.color || "#ffd93d", 900, "center");
  }
  // controls strip on its own pill, clear of both bottom panels
  panel(ctx, W / 2 - 268, H - 34, 536, 28, 0.55);
  text(ctx, "A/D steer · SHIFT climb · CTRL dive · E item",
    W / 2, H - 20, 15, "rgba(255,248,230,0.9)", 700, "center");
}

function drawMinimap(ctx, state) {
  const { track, karts, player } = state;
  const x0 = 22, y0 = 132, w = 218, h = 150;
  panel(ctx, x0, y0, w, h, 0.5);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of track.pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const sx = (w - 28) / (maxX - minX), sy = (h - 40) / (maxY - minY), sc = Math.min(sx, sy);
  const px = p => x0 + w / 2 + (p.x - (minX + maxX) / 2) * sc;
  const py = p => y0 + h / 2 + 8 + (p.y - (minY + maxY) / 2) * sc;
  ctx.strokeStyle = "rgba(255,248,230,0.85)"; ctx.lineWidth = 3; ctx.beginPath();
  track.pts.forEach((p, i) => i ? ctx.lineTo(px(p), py(p)) : ctx.moveTo(px(p), py(p)));
  ctx.closePath(); ctx.stroke();
  // bridges as red ticks
  for (const b of track.bridges) {
    const p = track.pts[Math.floor(b.s / track.length * track.N) % track.N];
    ctx.fillStyle = "#ff5964"; ctx.fillRect(px(p) - 3, py(p) - 3, 6, 6);
  }
  for (const k of karts) {
    const frac = ((k.s % track.length) + track.length) % track.length / track.length;
    const p = track.pts[Math.floor(frac * track.N) % track.N];
    ctx.fillStyle = k.isPlayer ? "#ffd93d" : k.color;
    ctx.beginPath(); ctx.arc(px(p), py(p), k.isPlayer ? 5.5 : 4, 0, 7); ctx.fill();
    if (k.isPlayer) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); }
  }
  text(ctx, state.circuit.name.toUpperCase(), x0 + w / 2, y0 + 16, 13, "#9fb7ff", 800, "center");
}

export const fmtTime = s => {
  s = Math.max(0, s);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}.${Math.floor((s % 1) * 10)}`;
};

// ---------------- screens ----------------
export function drawTitle(ctx, state, t) {
  const { menu } = state;
  // translucent veil over the live race backdrop
  ctx.fillStyle = "rgba(10,8,28,0.42)"; ctx.fillRect(0, 0, W, H);
  text(ctx, "KITE-TETHER KARTS", W / 2, 92, 72, "#ffd93d", 900, "center");
  text(ctx, "Your kite pulls you — raise it for speed, dive it under bridges",
    W / 2, 142, 27, "#fff8e6", 700, "center");
  text(ctx, "16 festival circuits · 12 rival kite-karts · 4 cups · 8 kites · 6 spools",
    W / 2, 178, 19, "#cfd8ff", 600, "center");

  // mode cards
  MODES.forEach((m, i) => {
    const x = 120 + i * 268, y = 216;
    panel(ctx, x, y, 248, 104, menu.mode === i ? 0.88 : 0.6);
    if (menu.mode === i) { ctx.strokeStyle = "#ffd93d"; ctx.lineWidth = 3; roundRect(ctx, x, y, 248, 104, 14); ctx.stroke(); }
    text(ctx, m.name, x + 124, y + 34, 24, menu.mode === i ? "#ffd93d" : "#fff8e6", 900, "center");
    text(ctx, m.blurb, x + 124, y + 68, 16, "#cfd8ff", 600, "center");
    text(ctx, `${i + 1}`, x + 24, y + 26, 18, "#8fa3d9", 800, "center");
  });

  // circuit list for the chosen cup
  const cup = CUPS[menu.cup];
  panel(ctx, 120, 348, 640, 288, 0.72);
  text(ctx, `${cup.name} — ${cup.blurb}`, 148, 380, 22, "#ffd93d", 900);
  CIRCUITS.forEach((c, i) => {
    if (c.cup !== menu.cup) return;
    const row = i % 4, y = 424 + row * 50;
    const sel = menu.circuit === i;
    if (sel) { ctx.fillStyle = "rgba(255,217,61,0.18)"; roundRect(ctx, 138, y - 21, 604, 42, 10); ctx.fill(); }
    text(ctx, c.name, 156, y, 21, sel ? "#ffd93d" : "#fff8e6", sel ? 900 : 600);
    text(ctx, `wind ${c.wind.toFixed(2)} · ${c.bridges} low bridges · ${c.laps} laps`,
      724, y, 16, "#9fb7ff", 600, "right");
  });
  text(ctx, "←/→ cup · ↑/↓ circuit · 1-4 mode · ENTER race", 440, 612, 16, "#8fa3d9", 600, "center");

  // kite + spool garage
  panel(ctx, 792, 348, 368, 288, 0.72);
  text(ctx, "YOUR RIG", 820, 380, 20, "#ffd93d", 900);
  const kite = KITES[menu.kite], spool = SPOOLS[menu.spool];
  text(ctx, `Kite: ${kite.name}`, 820, 420, 21, "#fff8e6", 800);
  text(ctx, `lift ×${kite.lift} · stability ×${kite.stability} · line ${kite.maxTension}`,
    820, 450, 16, "#cfd8ff", 600);
  text(ctx, `Spool: ${spool.name}`, 820, 492, 21, "#fff8e6", 800);
  text(ctx, `max altitude ${spool.maxAlt} m · reel ${spool.reel} m/s`, 820, 522, 16, "#cfd8ff", 600);
  text(ctx, "Q/E kite · Z/X spool", 820, 560, 16, "#8fa3d9", 600);
  text(ctx, `Unlocks: ${state.progress.medals} medals · ${state.progress.cupsWon} cups won`,
    820, 596, 16, "#7ee081", 700);

  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  text(ctx, "PRESS ENTER — LET THE KITE PULL YOU", W / 2, 678, 28, "#ffd93d", 900, "center");
  ctx.globalAlpha = 1;
}

export function drawGridOverlay(ctx, state, t, showRoster = true) {
  const { karts, circuit, countdown } = state;
  panel(ctx, W / 2 - 330, 30, 660, 118, 0.72);
  text(ctx, circuit.name.toUpperCase(), W / 2, 66, 36, "#ffd93d", 900, "center");
  text(ctx, `${CUPS[circuit.cup].name} · ${circuit.laps} laps · ${circuit.bridges} low bridges · dive below ${BRIDGE_CLEARANCE} m`,
    W / 2, 108, 19, "#fff8e6", 700, "center");
  if (countdown > 0) {
    const n = Math.ceil(countdown);
    text(ctx, countdown > 0.15 ? String(n) : "GO!", W / 2, 300, 130, "#ffd93d", 900, "center");
    text(ctx, "Hold SHIFT to let line out — a high kite pulls hardest",
      W / 2, 392, 24, "#fff8e6", 700, "center");
  }
  // roster strip
  if (!showRoster) return;
  panel(ctx, 120, H - 128, W - 240, 96, 0.72);
  karts.forEach((k, i) => {
    const x = 170 + i * 122;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(x, H - 96, 13, 0, 7); ctx.fill();
    text(ctx, k.name, x, H - 64, 17, k.isPlayer ? "#ffd93d" : "#fff8e6", k.isPlayer ? 900 : 600, "center");
    text(ctx, k.isPlayer ? "YOU" : k.rival.temperament, x, H - 44, 12, "#9fb7ff", 600, "center");
  });
}

export function drawResults(ctx, state) {
  const { karts, circuit, cupPoints, cupRound, mode } = state;
  ctx.fillStyle = "rgba(10,8,28,0.5)"; ctx.fillRect(0, 0, W, H);
  const order = standings(karts);
  const playerPos = order.findIndex(k => k.isPlayer) + 1;
  text(ctx, playerPos === 1 ? "YOU CROSSED FIRST!" : `FINISHED ${playerPos}${["st", "nd", "rd"][playerPos - 1] || "th"}`,
    W / 2, 84, 56, "#ffd93d", 900, "center");
  text(ctx, `${circuit.name} · ${CUPS[circuit.cup].name}${mode === "cup" ? ` · race ${cupRound + 1} of 4` : ""}`,
    W / 2, 132, 22, "#fff8e6", 700, "center");
  panel(ctx, W / 2 - 360, 168, 720, 392, 0.8);
  order.forEach((k, i) => {
    const y = 208 + i * 44;
    if (k.isPlayer) { ctx.fillStyle = "rgba(255,217,61,0.16)"; roundRect(ctx, W / 2 - 340, y - 20, 680, 40, 10); ctx.fill(); }
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W / 2 - 308, y, 11, 0, 7); ctx.fill();
    text(ctx, `${i + 1}. ${k.name}${k.isPlayer ? " (you)" : ""}`, W / 2 - 282, y, 23,
      k.isPlayer ? "#ffd93d" : "#fff8e6", k.isPlayer ? 900 : 600);
    text(ctx, k.finished ? fmtTime(k.finished) : `+${Math.round(order[0].total - k.total)} m`,
      W / 2 + 60, y, 20, "#cfd8ff", 600);
    text(ctx, `+${POINTS[i]} pts`, W / 2 + 200, y, 20, "#7ee081", 800, "right");
    if (mode === "cup") text(ctx, `cup ${cupPoints[k.name] || 0}`, W / 2 + 322, y, 20, "#ffd93d", 800, "right");
  });
  if (state.unlockMsg) text(ctx, state.unlockMsg, W / 2, 592, 24, "#7ee081", 900, "center");
  text(ctx, mode === "cup" && cupRound < 3 ? "ENTER — next circuit · ESC — festival menu"
    : "ENTER — race again · ESC — festival menu", W / 2, 640, 22, "#fff8e6", 700, "center");
}
