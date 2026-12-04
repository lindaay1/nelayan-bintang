// Nelayan Bintang — konstanta, zona memancing, dan harga upgrade.
// Semua angka penyeimbang game tinggal di sini supaya mudah diubah.

export const W = 1280;
export const H = 720;
export const WATER_Y = 430; // garis permukaan laut angkasa
export const NIGHT_SECONDS = 180; // satu malam memancing
export const SEA_FLOOR = 690;

export const SITES = [
  { id: 'telaga', name: 'Telaga Ungu', x: 210, depthBonus: 0, hue: 275, desc: 'Perairan tenang, cocok untuk pemula.' },
  { id: 'karang', name: 'Karang Kristal', x: 500, depthBonus: 10, hue: 200, desc: 'Karang bercahaya, ikan langka mulai muncul.' },
  { id: 'palung', name: 'Palung Nebula', x: 800, depthBonus: 25, hue: 255, desc: 'Jurang ungu pekat, makhluk epik bersembunyi.' },
  { id: 'galaksi', name: 'Pusat Galaksi', x: 1075, depthBonus: 45, hue: 305, desc: 'Jantung galaksi — rumah para legenda.' },
];

export const DEPTH_BANDS = [
  { id: 'dangkal', name: 'Dangkal', min: 0, max: 15, color: '#7fd4ff' },
  { id: 'menengah', name: 'Menengah', min: 15, max: 35, color: '#9d8cff' },
  { id: 'dalam', name: 'Dalam', min: 35, max: 60, color: '#c86bff' },
  { id: 'palung', name: 'Palung', min: 60, max: 200, color: '#ff7ad9' },
];

export const UPGRADES = [
  {
    id: 'rod', key: '1', name: 'Joran Bintang', icon: '🎣',
    desc: '+15 m kedalaman maks, tarikan lebih stabil',
    base: 60, step: 80, max: 5,
    apply: (lvl) => ({ maxDepth: 20 + 15 * lvl, stability: 1 + 0.12 * lvl }),
  },
  {
    id: 'boat', key: '2', name: 'Perahu Layar', icon: '⛵',
    desc: 'Lebih cepat, bahan bakar lebih hemat',
    base: 70, step: 90, max: 5,
    apply: (lvl) => ({ speed: 150 + 45 * lvl, fuelDrain: Math.max(0.35, 0.9 - 0.11 * lvl) }),
  },
  {
    id: 'lantern', key: '3', name: 'Lentera Nebula', icon: '🏮',
    desc: 'Menarik makhluk langka, cahaya lebih jauh',
    base: 50, step: 70, max: 5,
    apply: (lvl) => ({ rareBoost: 1 + 0.35 * lvl, glowRadius: 90 + 30 * lvl }),
  },
  {
    id: 'bait', key: '4', name: 'Umpan Meteor', icon: '✨',
    desc: 'Sambaran lebih cepat, jendela tarik lebih lama',
    base: 40, step: 60, max: 5,
    apply: (lvl) => ({ biteSpeed: 1 + 0.25 * lvl, biteWindow: 1.4 + 0.18 * lvl }),
  },
];

export const FUEL_REFILL_COST = 30;
export const FUEL_MAX = 100;

export function upgradeCost(up, lvl) {
  return up.base + up.step * lvl;
}

export function depthBandName(depth) {
  for (const b of DEPTH_BANDS) if (depth < b.max) return b;
  return DEPTH_BANDS[DEPTH_BANDS.length - 1];
}

export function nearestSite(x) {
  let best = SITES[0];
  for (const s of SITES) if (Math.abs(s.x - x) < Math.abs(best.x - x)) best = s;
  return best;
}
