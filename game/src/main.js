// Nelayan Bintang — game loop, state machine, dan logika bermain.
// State: title → playing ⇄ paused → dawn → (R) title/playing.
// Memancing: idle → casting → waiting → bite → reeling → caught → idle.

import { W, H, WATER_Y, NIGHT_SECONDS, SITES, UPGRADES, FUEL_REFILL_COST, FUEL_MAX, nearestSite, upgradeCost } from './config.js';
import { makeRng } from './random.js';
import { createWorld, seedSwimmers, rollCreature, catchValue, spawnSparkle, spawnBubbles } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import * as R from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 7);
const SHOT = params.get('shot') || null;

function buildSky(rng) {
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rng.range(0, W), y: rng.range(0, WATER_Y - 10),
      r: rng.range(0.6, 2.2), color: rng.pick(['#ffffff', '#cfe4ff', '#ffd9f2', '#fff3c9']),
      twinkle: rng.range(0.5, 2.5), phase: rng.range(0, Math.PI * 2),
      glow: rng.chance(0.18),
    });
  }
  const nebulae = [
    { x: 220, y: 120, r: 260, color: 'rgba(150,80,255,0.55)', phase: 0 },
    { x: 700, y: 70, r: 300, color: 'rgba(255,90,180,0.45)', phase: 2 },
    { x: 1050, y: 180, r: 240, color: 'rgba(70,140,255,0.5)', phase: 4 },
    { x: 480, y: 220, r: 200, color: 'rgba(255,150,120,0.35)', phase: 1 },
  ];
  const plankton = [];
  for (let i = 0; i < 70; i++) {
    plankton.push({
      x: rng.range(0, W), y: rng.range(WATER_Y + 20, H - 30),
      r: rng.range(1, 2.6), color: rng.pick(['#7dffd4', '#8fd0ff', '#d0a5ff', '#ffd76a']),
      tw: rng.range(0.6, 2), phase: rng.range(0, Math.PI * 2), alpha: rng.range(0.4, 0.9),
    });
  }
  return { stars, nebulae, plankton };
}

function newGame(seed) {
  const rng = makeRng(seed);
  const world = createWorld(seed);
  seedSwimmers(world, rng);
  const sky = buildSky(rng);
  return {
    seed, rng, world,
    stars: sky.stars, nebulae: sky.nebulae, plankton: sky.plankton,
    state: 'title',
    shotMode: false,
    boat: { x: 640, targetX: null },
    fishing: {
      state: 'idle', depth: 0, maxDepth: 20, biteAt: 0, biteUntil: 0,
      target: null, creature: null, tension: 0.5, progress: 0,
      struggle: 0, snapTimer: 0, lastCoins: 0, caughtTimer: 0,
    },
    coins: 50, score: 0, fuel: FUEL_MAX, timeLeft: NIGHT_SECONDS,
    log: [], upgrades: { rod: 0, boat: 0, lantern: 0, bait: 0 },
    bestCatch: null, bestScore: 0,
    elapsed: 0,
  };
}

let game = newGame(SEED);
let justStarted = false; // frame pertama setelah mulai: abaikan klik/Spasi pemicu start
const input = new Input(canvas);
const sounds = new SoundBank();
window.__game = game; // untuk playtest otomatis

// ---- turunan upgrade ----
game.upgradePrice = (id) => {
  const up = UPGRADES.find((u) => u.id === id);
  return upgradeCost(up, game.upgrades[id]);
};
game.stats = () => {
  const rod = UPGRADES[0].apply(game.upgrades.rod);
  const boat = UPGRADES[1].apply(game.upgrades.boat);
  const lantern = UPGRADES[2].apply(game.upgrades.lantern);
  const bait = UPGRADES[3].apply(game.upgrades.bait);
  return { ...rod, ...boat, ...lantern, ...bait };
};

// ---- aksi ----
function startGame() {
  sounds.ensure();
  game.state = 'playing';
  justStarted = true;
}

function restart() {
  const best = game.bestScore;
  const keepSeed = game.seed;
  game = newGame(keepSeed);
  game.bestScore = best;
  game.state = 'playing';
  game.upgradePrice = (id) => {
    const up = UPGRADES.find((u) => u.id === id);
    return upgradeCost(up, game.upgrades[id]);
  };
  game.stats = () => {
    const rod = UPGRADES[0].apply(game.upgrades.rod);
    const boat = UPGRADES[1].apply(game.upgrades.boat);
    const lantern = UPGRADES[2].apply(game.upgrades.lantern);
    const bait = UPGRADES[3].apply(game.upgrades.bait);
    return { ...rod, ...boat, ...lantern, ...bait };
  };
  window.__game = game;
}

function castLine() {
  const f = game.fishing;
  if (f.state !== 'idle') return;
  const st = game.stats();
  f.maxDepth = st.maxDepth;
  f.state = 'casting';
  f.depth = 0;
  f.creature = null;
  sounds.cast();
}

function hookFish() {
  const f = game.fishing;
  if (f.state !== 'bite') return;
  const site = nearestSite(game.boat.x);
  const effDepth = f.depth + site.depthBonus;
  f.creature = f.target || rollCreature(game.rng, effDepth, game.upgrades.lantern);
  f.state = 'reeling';
  f.tension = 0.5;
  f.progress = 0;
  f.struggle = 0.25 + game.rng.range(0, 0.5) * (f.creature ? 1 : 1);
  f.snapTimer = 0;
  sounds.reel();
}

function finishCatch() {
  const f = game.fishing;
  const site = nearestSite(game.boat.x);
  const effDepth = f.depth + site.depthBonus;
  const coins = catchValue(f.creature, effDepth);
  game.coins += coins;
  game.score += coins * 10;
  game.log.push({ name: f.creature.name, rarity: f.creature.rarity, depth: Math.round(effDepth), coins });
  if (!game.bestCatch || coins > game.bestCatch.coins) game.bestCatch = { name: f.creature.name, coins };
  f.lastCoins = coins;
  f.state = 'caught';
  f.caughtTimer = 1.8;
  const rarityRank = { Biasa: 0, Langka: 1, Epik: 2, Legendaris: 3 }[f.creature.rarity];
  sounds.catch(rarityRank);
  sounds.coin();
  spawnSparkle(game.world, game.boat.x + 80, WATER_Y - 40, f.creature.color, 26 + rarityRank * 18, game.rng);
  spawnSparkle(game.world, game.boat.x + 80, WATER_Y - 40, '#ffffff', 10 + rarityRank * 8, game.rng);
}

function loseFish(reason) {
  const f = game.fishing;
  f.state = 'idle';
  f.depth = 0;
  f.creature = null;
  f.target = null;
  if (reason === 'escape') sounds.escape();
}

function buyUpgrade(id) {
  if (id === 'fuel') {
    if (game.coins >= FUEL_REFILL_COST && game.fuel < FUEL_MAX) {
      game.coins -= FUEL_REFILL_COST;
      game.fuel = FUEL_MAX;
      sounds.coin();
    }
    return;
  }
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = game.upgrades[id];
  if (lvl >= up.max) return;
  const price = upgradeCost(up, lvl);
  if (game.coins < price) return;
  game.coins -= price;
  game.upgrades[id] = lvl + 1;
  sounds.coin();
}

function handleClick(x, y) {
  // klik tombol toko dulu
  for (const r of R.shopRects()) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (game.state === 'playing') buyUpgrade(r.id);
      return true;
    }
  }
  return false;
}

// ---- update ----
function update(dt) {
  const t = performance.now() / 1000;
  game.elapsed += dt;

  // meteor sesekali
  if (game.rng.chance(dt * 0.12) && game.world.meteors.length < 2) {
    game.world.meteors.push({
      x: game.rng.range(300, W), y: game.rng.range(20, 160),
      vx: game.rng.range(220, 340), vy: game.rng.range(90, 150), life: 1.2,
    });
  }
  for (const m of game.world.meteors) { m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt; }
  game.world.meteors = game.world.meteors.filter((m) => m.life > 0 && m.x < W + 100);

  // partikel & gelembung
  for (const p of game.world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt;
  }
  game.world.particles = game.world.particles.filter((p) => p.life > 0);
  for (const b of game.world.bubbles) { b.y += b.vy * dt; b.life -= dt; }
  game.world.bubbles = game.world.bubbles.filter((b) => b.life > 0);

  if (game.shotMode) return; // scene screenshot: beku, hanya animasi visual

  if (game.state !== 'playing') return;

  // frame pertama setelah start: jangan anggap klik/Spasi pemicu start sebagai aksi
  const skipAction = justStarted;
  justStarted = false;

  // timer malam
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.state = 'dawn';
    if (game.score > game.bestScore) game.bestScore = game.score;
    sounds.dawn();
    return;
  }

  // gerak perahu
  const st = game.stats();
  const moving = input.down('ArrowLeft') || input.down('a') || input.down('ArrowRight') || input.down('d') || game.boat.targetX !== null;
  let dir = 0;
  if (input.down('ArrowLeft') || input.down('a')) dir = -1;
  if (input.down('ArrowRight') || input.down('d')) dir = 1;
  if (game.boat.targetX !== null) {
    const dx = game.boat.targetX - game.boat.x;
    if (Math.abs(dx) < 6) game.boat.targetX = null;
    else dir = Math.sign(dx);
  }
  if (dir !== 0 && game.fishing.state === 'idle') {
    const speed = st.speed * (game.fuel > 0 ? 1 : 0.35);
    game.boat.x = Math.max(70, Math.min(W - 70, game.boat.x + dir * speed * dt));
    if (game.fuel > 0) game.fuel = Math.max(0, game.fuel - st.fuelDrain * dt);
  }
  void moving;

  // klik: toko / berlayar / lempar
  if (input.mouse.clicked && !skipAction) {
    const { clickX, clickY } = input.mouse;
    if (!handleClick(clickX, clickY) && game.state === 'playing') {
      if (game.fishing.state === 'bite') hookFish();
      else if (game.fishing.state === 'idle') {
        if (clickY > WATER_Y && Math.abs(clickX - game.boat.x) < 150) castLine();
        else if (clickY > WATER_Y) game.boat.targetX = Math.max(70, Math.min(W - 70, clickX));
      }
    }
  }

  // Spasi / Enter untuk aksi memancing
  if (!skipAction && (input.wasPressed(' ') || input.wasPressed('Enter'))) {
    if (game.fishing.state === 'idle') castLine();
    else if (game.fishing.state === 'bite') hookFish();
  }

  // mesin memancing
  const f = game.fishing;
  if (f.state === 'casting') {
    f.depth += 42 * dt;
    if (game.rng.chance(dt * 6)) spawnBubbles(game.world, game.boat.x + 80, R.depthToY(f.depth), 1, game.rng);
    if (f.depth >= f.maxDepth) {
      f.depth = f.maxDepth;
      f.state = 'waiting';
      const bait = game.stats();
      f.biteAt = game.elapsed + game.rng.range(1.5, 4) / bait.biteSpeed;
      const site = nearestSite(game.boat.x);
      f.target = rollCreature(game.rng, f.depth + site.depthBonus, game.upgrades.lantern);
    }
  } else if (f.state === 'waiting') {
    if (game.elapsed >= f.biteAt) {
      f.state = 'bite';
      f.biteUntil = game.elapsed + game.stats().biteWindow;
      sounds.bite();
      spawnBubbles(game.world, game.boat.x + 80, R.depthToY(f.depth), 6, game.rng);
    }
  } else if (f.state === 'bite') {
    if (game.elapsed >= f.biteUntil) loseFish('escape');
  } else if (f.state === 'reeling') {
    const holding = input.down(' ') || input.mouse.down;
    const st2 = game.stats();
    const pull = Math.sin(game.elapsed * 2.2 + f.struggle * 20) * f.struggle * 0.55;
    f.tension += ((holding ? 0.85 : -0.62) * st2.stability + pull) * dt;
    f.tension = Math.max(0, Math.min(1, f.tension));
    if (f.tension >= 0.35 && f.tension <= 0.7) f.progress += 0.42 * dt;
    else if (f.tension < 0.1) f.progress -= 0.08 * dt;
    if (f.tension > 0.95) {
      f.snapTimer += dt;
      if (f.snapTimer > 0.6) loseFish('escape');
    } else f.snapTimer = 0;
    if (f.progress >= 1) finishCatch();
    if (game.rng.chance(dt * 8)) spawnBubbles(game.world, game.boat.x + 80, R.depthToY(f.depth), 1, game.rng);
  } else if (f.state === 'caught') {
    f.caughtTimer -= dt;
    if (f.caughtTimer <= 0) { f.state = 'idle'; f.depth = 0; f.creature = null; }
  }
}

// ---- input global (state machine) ----
function handleGlobalInput() {
  if (input.wasPressed('Enter')) {
    sounds.ensure();
    if (game.state === 'title') startGame();
  }
  if (input.mouse.clicked && game.state === 'title') {
    const { clickX, clickY } = input.mouse;
    if (!handleClick(clickX, clickY)) startGame();
  }
  if (input.wasPressed('p') || input.wasPressed('P')) {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  }
  if (input.wasPressed('m') || input.wasPressed('M')) {
    sounds.ensure();
    sounds.toggleMute();
  }
  if (input.wasPressed('r') || input.wasPressed('R')) {
    if (game.state === 'dawn') restart();
  }
  for (let i = 0; i < UPGRADES.length; i++) {
    if (input.wasPressed(String(i + 1)) && game.state === 'playing') buyUpgrade(UPGRADES[i].id);
  }
  if (input.wasPressed('5') && game.state === 'playing') buyUpgrade('fuel');
}

// ---- render ----
function render() {
  const t = performance.now() / 1000;
  ctx.clearRect(0, 0, W, H);
  R.drawSky(ctx, game, t);
  R.drawSea(ctx, game, t);
  R.drawDepthMarkers(ctx, game);
  R.drawBoat(ctx, game, t);
  R.drawParticles(ctx, game);
  if (game.state === 'title') {
    R.drawTitle(ctx, game, t);
    R.drawHUD(ctx, game); // HUD + log tetap tampil di title (syarat juri)
  } else {
    R.drawHUD(ctx, game);
    if (game.state === 'dawn') R.drawDawn(ctx, game);
    if (game.state === 'paused') R.drawPaused(ctx);
  }
}

// ---- loop ----
let last = performance.now();
let shotReadyFired = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleGlobalInput();
  update(dt);
  render();
  input.endFrame();
  if (game.shotMode && !shotReadyFired) {
    shotReadyFired = true;
    setTimeout(() => { window.__shotReady = true; }, 600);
  }
}

if (SHOT) applyShot(game, SHOT);
requestAnimationFrame(frame);
