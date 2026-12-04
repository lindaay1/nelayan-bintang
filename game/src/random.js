// RNG ber-seed (mulberry32) + helper acak.
// Isi dunia (makhluk, posisi bintang, waktu sambaran) selalu memakai RNG ini
// supaya ?seed= di URL menghasilkan dunia yang sama setiap kali dibuka.
// Animasi visual murni (kedip, gelombang) boleh memakai waktu berjalan.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    chance(p) { return next() < p; },
    // pilih satu item berbobot [{item, w}]
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.w;
      let r = next() * total;
      for (const e of entries) { r -= e.w; if (r <= 0) return e.item; }
      return entries[entries.length - 1].item;
    },
  };
}
