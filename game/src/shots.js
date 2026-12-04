// Mode screenshot (?shot=title|cast|catch|deep&seed=7).
// Mengatur state game secara deterministik supaya tiap scene selalu sama.
// main.js memanggil applyShot() sekali di awal, lalu menandai
// window.__shotReady = true setelah render pertama + 600 ms.

import { creatureById, catchValue, spawnSparkle } from './world.js';
import { nearestSite, WATER_Y } from './config.js';

function addLog(game, creatureId, depth) {
  const c = creatureById(creatureId);
  const coins = catchValue(c, depth);
  game.log.push({ name: c.name, rarity: c.rarity, depth: Math.round(depth), coins });
  return coins;
}

export function applyShot(game, shotId) {
  game.shotMode = true;
  const rng = game.rng;
  void rng;
  if (shotId === 'title') {
    game.state = 'title';
    game.boat.x = 1060; // di kanan panel instruksi supaya perahu tetap terlihat
    return;
  }
  if (shotId === 'cast') {
    game.state = 'playing';
    game.boat.x = nearestSite(500).x; // Karang Kristal
    game.coins = 320;
    game.score = 540;
    game.fuel = 78;
    game.timeLeft = 132;
    addLog(game, 'kunang', 8);
    addLog(game, 'koi', 22);
    game.fishing.state = 'waiting';
    game.fishing.depth = 21;
    game.fishing.maxDepth = 35;
    game.fishing.biteAt = Infinity; // tidak menggigit selama shot
    game.fishing.target = creatureById('komet');
    // seekor Ikan Kunang berenang dekat perahu
    game.world.swimmers = [{
      creature: creatureById('kunang'), x: 620, depth: 14,
      speed: 12, phase: 0.5, scale: 1.0,
    }];
    return;
  }
  if (shotId === 'catch') {
    game.state = 'playing';
    game.boat.x = 800; // Palung Nebula
    game.coins = 570;
    game.score = 1240;
    game.fuel = 64;
    game.timeLeft = 96;
    addLog(game, 'kunang', 8);
    addLog(game, 'koi', 22);
    addLog(game, 'gurita', 38);
    const c = creatureById('koi');
    game.fishing.state = 'caught';
    game.fishing.creature = c;
    game.fishing.depth = 24;
    game.fishing.lastCoins = catchValue(c, 24);
    game.fishing.caughtAt = 0;
    game.fishing.caughtTimer = 99; // banner tetap tampil
    spawnSparkle(game.world, 880, WATER_Y - 40, c.color, 44, game.rng);
    spawnSparkle(game.world, 880, WATER_Y - 40, '#ffffff', 18, game.rng);
    return;
  }
  if (shotId === 'deep') {
    game.state = 'playing';
    game.boat.x = 1075; // Pusat Galaksi
    game.coins = 1480;
    game.score = 3120;
    game.fuel = 52;
    game.timeLeft = 58;
    game.upgrades = { rod: 3, boat: 2, lantern: 3, bait: 2 };
    addLog(game, 'kunang', 8);
    addLog(game, 'koi', 22);
    addLog(game, 'gurita', 38);
    addLog(game, 'paus', 48);
    const c = creatureById('naga');
    game.fishing.state = 'reeling';
    game.fishing.creature = c;
    game.fishing.depth = 68;
    game.fishing.tension = 0.52;
    game.fishing.progress = 0.55;
    game.fishing.struggle = 0.3;
    game.fishing.snapTimer = 0;
    game.world.swimmers = [{
      creature: c, x: 880, depth: 70, speed: 8, phase: 1.2, scale: 1.1,
    }];
    spawnSparkle(game.world, 1000, WATER_Y + 120, c.color, 30, game.rng);
    spawnSparkle(game.world, 1000, WATER_Y + 120, '#ffffff', 12, game.rng);
    return;
  }
  // shot tak dikenal: kembali ke title
  game.state = 'title';
}
