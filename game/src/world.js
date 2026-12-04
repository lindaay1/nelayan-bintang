// Dunia Nelayan Bintang — makhluk, zona kedalaman, spawn, dan logika tangkapan.
// Semua nama makhluk orisinal. Makin langka makin cantik: glow, warna, dan
// efek partikel di render.js diskalakan dari field `glow` dan `rarity` di sini.

export const RARITY = {
  Biasa:     { rank: 0, color: '#9fd8ff', glow: 6,  mult: 1.0, label: 'Biasa' },
  Langka:    { rank: 1, color: '#7dffd4', glow: 14, mult: 1.6, label: 'Langka' },
  Epik:      { rank: 2, color: '#c98cff', glow: 24, mult: 2.6, label: 'Epik' },
  Legendaris:{ rank: 3, color: '#ffd76a', glow: 40, mult: 4.5, label: 'Legendaris' },
};

// shape: fish | jelly | octopus | whale | dragon | turtle | seahorse | ray | snail | phoenix
export const CREATURES = [
  { id: 'kunang',   name: 'Ikan Kunang',       rarity: 'Biasa', shape: 'fish',     color: '#ffe9a3', color2: '#ffb347', size: 26, value: 20,  depthMin: 0,  desc: 'Ekornya berkedip seperti kunang-kunang.' },
  { id: 'sutra',    name: 'Ubur Sutra',        rarity: 'Biasa', shape: 'jelly',    color: '#cfe8ff', color2: '#8fb8ff', size: 30, value: 25,  depthMin: 0,  desc: 'Payungnya selembut sutra, tentakelnya berkilau.' },
  { id: 'bintang',  name: 'Ikan Bintang Kecil',rarity: 'Biasa', shape: 'fish',     color: '#ffd1ec', color2: '#ff8fd0', size: 24, value: 15,  depthMin: 0,  desc: 'Sisiknya membentuk pola bintang lima.' },
  { id: 'koi',      name: 'Koi Galaksi',       rarity: 'Langka', shape: 'fish',    color: '#ffb347', color2: '#ff5e8a', size: 46, value: 80,  depthMin: 12, desc: 'Siripnya mengalir seperti pita nebula.' },
  { id: 'komet',    name: 'Ikan Komet',        rarity: 'Langka', shape: 'fish',    color: '#a5f3ff', color2: '#5e8cff', size: 38, value: 70,  depthMin: 15, desc: 'Meninggalkan jejak cahaya saat berenang.' },
  { id: 'bulan',    name: 'Siput Bulan',       rarity: 'Langka', shape: 'snail',   color: '#e8e6ff', color2: '#b9a7ff', size: 34, value: 60,  depthMin: 10, desc: 'Cangkangnya memantulkan cahaya bulan.' },
  { id: 'gurita',   name: 'Gurita Nebula',     rarity: 'Epik', shape: 'octopus',  color: '#c98cff', color2: '#7a3cff', size: 58, value: 150, depthMin: 30, desc: 'Delapan lengan ungu bertabur bintang.' },
  { id: 'aurora',   name: 'Kuda Laut Aurora',  rarity: 'Epik', shape: 'seahorse', color: '#7dffd4', color2: '#2fd4a7', size: 44, value: 140, depthMin: 32, desc: 'Tubuhnya bergelombang warna aurora.' },
  { id: 'pari',     name: 'Ikan Pari Cahaya',  rarity: 'Epik', shape: 'ray',      color: '#8fd0ff', color2: '#4a6cff', size: 64, value: 130, depthMin: 35, desc: 'Sayapnya membentang seperti langit malam.' },
  { id: 'paus',     name: 'Paus Komet',        rarity: 'Epik', shape: 'whale',    color: '#b9c8ff', color2: '#6a7dff', size: 96, value: 300, depthMin: 40, desc: 'Raksasa lembut yang menelan debu bintang.' },
  { id: 'hiu',      name: 'Hiu Galaksi',       rarity: 'Epik', shape: 'fish',     color: '#d0b3ff', color2: '#8a5cff', size: 78, value: 280, depthMin: 45, desc: 'Siripnya tajam, matanya dua bintang.' },
  { id: 'penyu',    name: 'Penyu Nebula',      rarity: 'Epik', shape: 'turtle',   color: '#9dffc8', color2: '#3fae7a', size: 70, value: 260, depthMin: 38, desc: 'Tempurungnya peta rasi bintang kuno.' },
  { id: 'naga',     name: 'Naga Bintang',      rarity: 'Legendaris', shape: 'dragon', color: '#ffd76a', color2: '#ff5e3a', size: 120, value: 800, depthMin: 60, desc: 'Sang penjaga galaksi — mahkota cahaya menyala.' },
  { id: 'phoenix',  name: 'Phoenix Laut',      rarity: 'Legendaris', shape: 'phoenix', color: '#ff9d5c', color2: '#ff3d7e', size: 104, value: 700, depthMin: 55, desc: 'Sayap apinya tak pernah padam di palung.' },
];

export function creatureById(id) {
  return CREATURES.find((c) => c.id === id) || CREATURES[0];
}

// Bobot kemunculan per pita kedalaman (makin dalam makin langka).
function rarityWeights(depth, lanternLvl) {
  const boost = 1 + 0.35 * lanternLvl;
  if (depth < 15) return [{ item: 'Biasa', w: 70 }, { item: 'Langka', w: 25 }, { item: 'Epik', w: 5 }, { item: 'Legendaris', w: 0 }];
  if (depth < 35) return [{ item: 'Biasa', w: 30 }, { item: 'Langka', w: 45 * boost }, { item: 'Epik', w: 22 * boost }, { item: 'Legendaris', w: 3 * boost }];
  if (depth < 60) return [{ item: 'Biasa', w: 8 }, { item: 'Langka', w: 30 * boost }, { item: 'Epik', w: 50 * boost }, { item: 'Legendaris', w: 12 * boost }];
  return [{ item: 'Biasa', w: 2 }, { item: 'Langka', w: 13 * boost }, { item: 'Epik', w: 45 * boost }, { item: 'Legendaris', w: 40 * boost }];
}

// Pilih makhluk yang pantas untuk kedalaman efektif (kedalaman kail + bonus situs).
export function rollCreature(rng, depth, lanternLvl) {
  const rarity = rng.weighted(rarityWeights(depth, lanternLvl));
  const pool = CREATURES.filter((c) => c.rarity === rarity && c.depthMin <= depth + 8);
  const list = pool.length > 0 ? pool : CREATURES.filter((c) => c.rarity === 'Biasa');
  return rng.pick(list);
}

// Nilai tangkapan: nilai dasar + bonus kedalaman kecil.
export function catchValue(creature, depth) {
  return creature.value + Math.floor(depth / 10) * 5;
}

export function createWorld(seed) {
  return {
    seed,
    // ikan hias yang berenang di latar (bukan target pancing)
    swimmers: [],
    // bintang jatuh sesekali
    meteors: [],
    particles: [],
    bubbles: [],
  };
}

// Isi perairan dengan ikan hias ambient (seeded, jadi stabil per seed).
export function seedSwimmers(world, rng) {
  world.swimmers = [];
  for (let i = 0; i < 16; i++) {
    const c = rng.pick(CREATURES);
    world.swimmers.push({
      creature: c,
      x: rng.range(40, 1240),
      depth: rng.range(8, 85), // meter, dipetakan ke posisi y saat render
      speed: rng.range(8, 30) * (rng.chance(0.5) ? 1 : -1),
      phase: rng.range(0, Math.PI * 2),
      scale: rng.range(0.5, 0.9),
    });
  }
}

export function spawnSparkle(world, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const sp = rng.range(30, 160);
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: rng.range(0.6, 1.4), maxLife: 1.4,
      size: rng.range(2, 6), color, kind: 'spark',
    });
  }
}

export function spawnBubbles(world, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    world.bubbles.push({
      x: x + rng.range(-8, 8), y: y + rng.range(0, 20),
      vy: rng.range(-40, -18), life: rng.range(0.8, 2.0), maxLife: 2.0,
      size: rng.range(2, 5),
    });
  }
}
