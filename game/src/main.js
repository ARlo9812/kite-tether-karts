// KITE-TETHER KARTS — game state machine.
// Scenes: title (live race backdrop) -> grid countdown -> race -> results.
// ?shot=race|grid|bridge|results|title renders a deterministic staged frame
// of the real game for screenshots.
import { CIRCUITS, RIVALS, KITES, SPOOLS, POINTS } from "./data.js";
import { buildTrack, ahead } from "./track.js";
import { makeKart, stepKart, standings } from "./kart.js";
import { rivalControl } from "./rivals.js";
import { tryPickup, useItem } from "./items.js";
import { makeWeather, windNow } from "./weather.js";
import { drawRace, W, H } from "./render.js";
import { drawHUD, drawTitle, drawGridOverlay, drawResults } from "./hud.js";
import { initInput, keys, wasPressed, endFrame, steer, throttle, reel } from "./input.js";
import { initAudio, setWind, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const progress = JSON.parse(localStorage.getItem("kite-tether-progress") || '{"medals":0,"cupsWon":0,"best":{}}');
const state = {
  scene: "title",
  menu: { mode: 0, cup: 0, circuit: 0, kite: 0, spool: 0 },
  mode: "cup", cupRound: 0, cupPoints: {},
  circuit: CIRCUITS[0], track: null, karts: [], player: null,
  weather: null, wind: { strength: 0.6, dir: 1 },
  raceTime: 0, countdown: 0, message: null, cornerName: "", cornerUntil: 0,
  unlockMsg: "", progress, ghost: null, ghostRec: [], finishedAt: 0,
};

function say(text, color = "#ffd93d", secs = 2.2, t = performance.now() / 1000) {
  state.message = { text, color, until: t + secs };
}

function setupRace(circuitIdx, mode) {
  state.circuit = CIRCUITS[circuitIdx];
  state.track = buildTrack(state.circuit);
  state.weather = makeWeather(state.circuit, mode);
  state.mode = mode;
  const kiteStats = KITES[state.menu.kite], spool = SPOOLS[state.menu.spool];
  const player = makeKart({
    name: "You", color: "#ffd93d", kiteShape: kiteStats.id,
    stats: kiteStats, spool, isPlayer: true,
  });
  // 7 of the 12 rivals take the grid, rotating by circuit
  const rivals = [];
  for (let i = 0; i < 7; i++) {
    const r = RIVALS[(circuitIdx * 3 + i * 5) % RIVALS.length];
    if (rivals.some(x => x.rival === r)) continue;
    rivals.push(makeKart({
      name: r.name, color: r.color, kiteShape: r.kite, rival: r,
      stats: { lift: 0.98 + r.skill * 0.14, stability: 1, maxTension: 100 },
      spool: SPOOLS[2],
    }));
  }
  state.karts = [player, ...rivals];
  state.player = player;
  // grid: two columns behind the line, player 5th
  const order = [...rivals.slice(0, 4), player, ...rivals.slice(4)];
  order.forEach((k, i) => {
    k.s = -8 - Math.floor(i / 2) * 11;
    k.lat = i % 2 ? 0.48 : -0.48;
    k.total = k.s;
    k.kite.alt = 15 + (i % 3) * 3;
  });
  state.raceTime = 0; state.countdown = 3.2; state.finishedAt = 0;
  state.ghostRec = [];
  const saved = progress.best[state.circuit.name];
  state.ghost = mode === "trial" && saved ? saved.ghost : null;
}

function stepRace(dt, t, autopilot = false) {
  state.wind = windNow(state.weather, t, Math.floor(state.player.total / state.track.length) + 1);
  if (state.countdown > 0) {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    if (Math.ceil(state.countdown) !== before && state.countdown > 0) sfx.count();
    if (state.countdown <= 0) { sfx.go(); say("GO! LET THE KITE PULL!", "#7ee081", 1.6, t); }
    // kites may climb during the countdown, karts stay put
    for (const k of state.karts) {
      const reelIn = k.isPlayer && !autopilot ? reel() : 0.6;
      k.kite.alt = Math.max(6, Math.min(50, k.kite.alt + reelIn * 10 * dt));
    }
    return;
  }
  state.raceTime += dt;
  const laps = state.circuit.laps, finishTotal = state.track.length * laps;
  for (const kart of state.karts) {
    let control;
    if (kart.isPlayer && !autopilot) {
      control = { steer: steer(), throttle: Math.max(0, throttle()) + 0.55, reel: reel() };
      if (wasPressed("KeyE") && kart.item) {
        const used = useItem(kart, state.karts);
        if (used) say(used.victim ? `Wind scissors cut ${used.victim}'s tether!` : "Item used!", "#ffb340", 2, t);
      }
    } else if (kart.isPlayer) {
      control = rivalControl({ ...kart, rival: RIVALS[0] }, state.track, state.wind, t, state.karts);
      control.pace = 1;
    } else {
      control = rivalControl(kart, state.track, state.wind, t, state.karts);
      if (!kart.item && Math.random() < dt * 0.05) { // rivals use pickups too
        const used = useItem(kart, state.karts);
        if (used && used.victim === "You") say(`${kart.name} cut YOUR tether!`, "#ff5964", 2.4, t);
      }
    }
    const events = stepKart(kart, state.track, dt, control, state.wind);
    for (const ev of events) {
      if (!kart.isPlayer) continue;
      if (ev === "snap") { sfx.snap(); say("TETHER SNAPPED — spare kite climbing…", "#ff5964", 2.4, t); }
      if (ev === "snag") { sfx.snag(); say("KITE SNAGGED ON THE BRIDGE!", "#ff5964", 2.4, t); }
      if (ev === "clear") { sfx.clear(); say("Clean under the bridge!", "#7ee081", 1.4, t); }
    }
    // wind ribbons: fly the kite through the golden ring for lift
    for (const r of state.track.ribbons) {
      const d = ahead(state.track, kart.s % state.track.length, r.s);
      if (Math.abs(d) < 4 && Math.abs(kart.lat - r.lat) < 0.5 && kart.kite.boost <= 0) {
        kart.kite.boost = 3.5;
        kart.kite.alt = Math.min(58, kart.kite.alt + 7);
        if (kart.isPlayer) { sfx.ribbon(); say("WIND RIBBON — kite surging!", "#ffd93d", 1.6, t); }
      }
    }
    const picked = tryPickup(state.track, kart, state.raceTime);
    if (picked && kart.isPlayer) { sfx.pickup(); say(`Picked up ${picked.name} — E to use`, "#ffb340", 2, t); }
    if (!kart.finished && kart.total >= finishTotal) {
      kart.finished = state.raceTime;
      if (kart.isPlayer) finishRace(t);
    }
  }
  // corner name toast
  const s = ((state.player.s % state.track.length) + state.track.length) % state.track.length;
  for (const c of state.track.corners) {
    if (Math.abs(ahead(state.track, s, c.s)) < 26 && state.cornerName !== c.name) {
      state.cornerName = c.name; state.cornerUntil = t + 2.6;
    }
  }
  if (t > state.cornerUntil) state.cornerName = "";
  if (state.mode === "trial" && Math.floor(state.raceTime * 4) !== state.ghostRec.length)
    state.ghostRec.push([Math.round(state.player.total), Math.round(state.player.kite.alt)]);
  setWind(state.player.kite.alt, state.player.speed);
}

function finishRace(t) {
  sfx.finish();
  const order = standings(state.karts);
  order.forEach((k, i) => { state.cupPoints[k.name] = (state.cupPoints[k.name] || 0) + POINTS[i]; });
  const pos = order.findIndex(k => k.isPlayer) + 1;
  state.unlockMsg = "";
  if (pos <= 3) {
    progress.medals++;
    state.unlockMsg = `Medal earned! ${progress.medals} total — new kites unlock in the garage`;
  }
  if (state.mode === "trial") {
    const prev = progress.best[state.circuit.name];
    if (!prev || state.raceTime < prev.time) {
      progress.best[state.circuit.name] = { time: state.raceTime, ghost: state.ghostRec };
      state.unlockMsg = "New personal best — your ghost kite is saved";
    }
  }
  if (state.mode === "cup" && state.cupRound === 3) {
    const cupOrder = Object.entries(state.cupPoints).sort((a, b) => b[1] - a[1]);
    if (cupOrder[0][0] === "You") { progress.cupsWon++; state.unlockMsg = `${state.circuit.name} done — YOU WIN THE CUP!`; }
  }
  localStorage.setItem("kite-tether-progress", JSON.stringify(progress));
  state.finishedAt = t;
  setTimeout(() => { if (state.scene === "race") state.scene = "results"; }, 1600);
}

function menuKeys() {
  const m = state.menu;
  if (wasPressed("ArrowLeft")) { m.cup = (m.cup + 3) % 4; m.circuit = m.cup * 4; }
  if (wasPressed("ArrowRight")) { m.cup = (m.cup + 1) % 4; m.circuit = m.cup * 4; }
  if (wasPressed("ArrowDown")) m.circuit = m.cup * 4 + ((m.circuit % 4) + 1) % 4;
  if (wasPressed("ArrowUp")) m.circuit = m.cup * 4 + ((m.circuit % 4) + 3) % 4;
  for (let i = 0; i < 4; i++) if (wasPressed("Digit" + (i + 1))) m.mode = i;
  if (wasPressed("KeyQ")) m.kite = (m.kite + KITES.length - 1) % KITES.length;
  if (wasPressed("KeyE")) m.kite = (m.kite + 1) % KITES.length;
  if (wasPressed("KeyZ")) m.spool = (m.spool + SPOOLS.length - 1) % SPOOLS.length;
  if (wasPressed("KeyX")) m.spool = (m.spool + 1) % SPOOLS.length;
  if (wasPressed("Enter")) {
    initAudio();
    const mode = ["cup", "single", "trial", "storm"][m.mode];
    state.cupRound = 0; state.cupPoints = {};
    setupRace(mode === "cup" ? m.cup * 4 : m.circuit, mode);
    state.scene = "race";
  }
}

// ------- deterministic staged frames for screenshots -------
function stageShot(kind) {
  state.menu.kite = 3; state.menu.spool = 2;
  if (kind === "title") { setupRace(0, "cup"); state.countdown = 0; advance(26); state.scene = "title"; return; }
  if (kind === "grid") {
    setupRace(0, "cup"); state.countdown = 2.4;
    // staged grid: whole field in two columns, kites already up
    placeField(1460, 26,
      [0, 3, 11, 14, 22, 25, 33, 36],
      [-0.42, 0.42, -0.42, 0.42, -0.42, 0.42, -0.42, 0.42],
      [26, 30, 24, 32, 22, 30, 27, 34]);
    state.scene = "grid"; return;
  }
  if (kind === "bridge") {
    setupRace(5, "cup"); state.countdown = 0;
    const b = state.track.bridges[2];
    placeField(b.s - 70, 17,
      [0, 18, 34, -4, -6, 46, -3, 58],
      [-0.25, -0.55, 0.45, 0.72, -0.8, -0.1, 0.3, 0.6],
      [17, 15, 38, 21, 14, 19, 24, 16]); // pack diving, one rival still high
    state.player.speed = 64;
    state.scene = "race"; return;
  }
  if (kind === "results") {
    setupRace(0, "cup"); state.countdown = 0; advance(40);
    const order = [...state.karts].sort((a, b) => b.total - a.total);
    order.forEach((k, i) => { k.finished = 182.4 + i * 2.7; });
    // make sure the player is on the podium for the shot
    const p = state.player; p.finished = 187.8;
    state.cupPoints = {}; order.forEach((k, i) => state.cupPoints[k.name] = POINTS[i] + 12);
    state.unlockMsg = "Medal earned! Frigate Bird kite unlocked in the garage";
    state.scene = "results"; return;
  }
  // hero frame: dense pack race at sunset. Player 2nd, kite high and
  // pulling hard, rivals shoulder to shoulder with kites filling the sky,
  // low bridge ahead as the second read: dive, or snag.
  setupRace(0, "cup"); state.countdown = 0;
  const bridge = state.track.bridges[0];
  placeField(bridge.s - 84, 46,
    [0, 16, -3, -5, -6, -4, 30, -6.5],
    [-0.42, 0.25, 0.78, -0.85, 0.1, -0.6, 0.55, 0.45],
    [46, 48, 15, 41, 36, 44, 39, 33]); // leader high, neighbour already diving
  state.player.kite.tension = 72;
  state.player.speed = 104; state.player.item = "scissors";
  state.cornerName = "Pack race — every kite is an engine";
  state.scene = "race";
}
function placeField(playerS, playerAlt, offsets, lats, alts) {
  const ordered = [state.player, ...state.karts.filter(k => k !== state.player)];
  ordered.forEach((k, i) => {
    k.s = playerS + offsets[i]; k.total = state.track.length + offsets[i];
    k.lat = lats[i]; k.kite.alt = alts[i]; k.speed = 78 + i * 2;
    k.kite.tension = 20 + i * 6;
  });
  state.raceTime = 96.4;
  state.wind = { strength: 0.72, dir: 1 };
}
function advance(seconds) {
  for (let t = 0; t < seconds; t += 1 / 30) stepRace(1 / 30, t, true);
}

let last = performance.now();
function frame(nowMs) {
  const t = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  if (SHOT) {
    drawScene(SHOT === "title" ? 4.2 : 12.6);
    endFrame();
    return; // one staged frame, then hold still for the camera
  }
  if (state.scene === "title") {
    menuKeys();
    if (state.scene === "title") stepRace(dt, t, true); // living backdrop
  } else if (state.scene === "race") {
    stepRace(dt, t);
    if (wasPressed("Escape")) { state.scene = "title"; setupRace(state.menu.circuit, "single"); state.countdown = 0; advance(20); }
  } else if (state.scene === "results") {
    if (wasPressed("Enter")) {
      if (state.mode === "cup" && state.cupRound < 3) {
        state.cupRound++;
        setupRace(state.menu.cup * 4 + state.cupRound, "cup");
      } else setupRace(state.menu.circuit, state.mode);
      state.scene = "race";
    }
    if (wasPressed("Escape")) { state.scene = "title"; setupRace(0, "single"); state.countdown = 0; advance(20); }
  }
  drawScene(t);
  endFrame();
  requestAnimationFrame(frame);
}
function drawScene(t) {
  ctx.clearRect(0, 0, W, H);
  drawRace(ctx, { ...state, now: state.raceTime }, t);
  if (state.scene === "title") drawTitle(ctx, state, t);
  else if (state.scene === "grid") { drawGridOverlay(ctx, state, t, true); }
  else if (state.scene === "results") drawResults(ctx, state);
  else {
    drawHUD(ctx, state, t);
    if (state.countdown > 0) drawGridOverlay(ctx, state, t, false);
  }
  // title corner tag so every frame names the game
  if (state.scene === "title") return;
  ctx.fillStyle = "rgba(14,12,32,0.55)";
  ctx.fillRect(W - 318, H - 196, 296, 30);
  ctx.fillStyle = "#ffe9b8"; ctx.font = "800 16px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("KITE-TETHER KARTS", W - 170, H - 180);
}

initInput(canvas, () => initAudio());
if (SHOT) stageShot(SHOT);
else { setupRace(0, "single"); state.countdown = 0; advance(24); }
requestAnimationFrame(frame);
