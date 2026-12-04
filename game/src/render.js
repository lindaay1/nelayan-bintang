// Render — semua visual Nelayan Bintang digambar di canvas 2D.
// Langit nebula, laut bergelombang, perahu + nelayan, makhluk bercahaya,
// partikel, HUD, panel log, toko, layar judul & fajar. Tanpa aset luar.

import { W, H, WATER_Y, SITES, DEPTH_BANDS, depthBandName, nearestSite, FUEL_MAX } from './config.js';
import { RARITY } from './world.js';

const FONT = (size, bold = true) => `${bold ? '700' : '400'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

export function depthToY(depth) {
  return Math.min(WATER_Y + 10 + depth * 2.3, 638);
}
export function yToDepth(y) {
  return Math.max(0, (y - WATER_Y - 10) / 2.3);
}

// ---- tombol toko (dipakai render & main.js untuk hit-test klik) ----
export function shopRects() {
  const rects = [];
  const ids = ['rod', 'boat', 'lantern', 'bait', 'fuel'];
  for (let i = 0; i < ids.length; i++) {
    rects.push({ id: ids[i], x: 12 + i * 206, y: 650, w: 198, h: 56 });
  }
  return rects;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.35;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ================= LANGIT =================
export function drawSky(ctx, game, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  g.addColorStop(0, '#1a0b3d');
  g.addColorStop(0.45, '#3b1d6e');
  g.addColorStop(0.8, '#7a2d8f');
  g.addColorStop(1, '#c65b9e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 40);

  // awan nebula lembut
  for (const n of game.nebulae) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + 0.12 * Math.sin(t * 0.4 + n.phase);
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  ctx.globalAlpha = 1;

  // bulan sabit bercahaya
  const mx = 1120, my = 90;
  ctx.save();
  ctx.shadowColor = '#ffe9b0'; ctx.shadowBlur = 45;
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath(); ctx.arc(mx, my, 42, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8c98a';
  ctx.beginPath(); ctx.arc(mx - 12, my - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 10, my + 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // bintang berkelip
  for (const s of game.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * s.twinkle + s.phase));
    ctx.save();
    ctx.globalAlpha = tw;
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = s.glow ? 8 : 0;
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (s.glow) star(ctx, s.x, s.y, s.r * 3.2, '#ffffff', tw * 0.5);
  }

  // bintang jatuh
  for (const m of game.world.meteors) {
    const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.35, m.y - m.vy * 0.35);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 0.35, m.y - m.vy * 0.35); ctx.stroke();
  }
}

// ================= LAUT =================
export function drawSea(ctx, game, t) {
  const site = nearestSite(game.boat.x);
  const deep = site.id === 'palung' || site.id === 'galaksi';
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  if (deep) {
    g.addColorStop(0, '#2a1150'); g.addColorStop(0.5, '#180a38'); g.addColorStop(1, '#0a0424');
  } else {
    g.addColorStop(0, '#2c4a8f'); g.addColorStop(0.45, '#1d2f66'); g.addColorStop(1, '#120b3d');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // pantulan cahaya bintang di permukaan
  ctx.save();
  for (const s of game.stars.slice(0, 24)) {
    const tw = 0.25 + 0.3 * Math.abs(Math.sin(t * 1.2 + s.phase));
    ctx.globalAlpha = tw * 0.5;
    ctx.fillStyle = '#cfe4ff';
    const wob = Math.sin(t * 1.5 + s.x) * 6;
    ctx.fillRect(s.x + wob - 8, WATER_Y + 4 + (s.y % 10), 16, 2);
  }
  ctx.restore();

  // gelombang berlapis
  const waves = [
    { amp: 7, len: 0.012, speed: 1.1, color: 'rgba(140,190,255,0.35)', y: WATER_Y + 2 },
    { amp: 5, len: 0.02, speed: 1.7, color: 'rgba(190,140,255,0.22)', y: WATER_Y + 26 },
    { amp: 9, len: 0.008, speed: 0.7, color: 'rgba(255,150,220,0.14)', y: WATER_Y + 60 },
  ];
  for (const wv of waves) {
    ctx.strokeStyle = wv.color; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = wv.y + Math.sin(x * wv.len + t * wv.speed) * wv.amp;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // plankton bercahaya di kedalaman
  for (const p of game.plankton) {
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * p.tw + p.phase));
    ctx.save();
    ctx.globalAlpha = tw * p.alpha;
    ctx.shadowColor = p.color; ctx.shadowBlur = 8;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ikan hias ambient
  for (const s of game.world.swimmers) {
    const y = depthToY(s.depth);
    const x = ((s.x + s.speed * t) % 1340 + 1340) % 1340 - 30;
    const bob = Math.sin(t * 1.3 + s.phase) * 4;
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawCreature(ctx, s.creature, x, y + bob, s.scale, t, s.speed > 0);
    ctx.restore();
  }

  // gelembung
  for (const b of game.world.bubbles) {
    ctx.save();
    ctx.globalAlpha = 0.5 * (b.life / b.maxLife);
    ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// ================= MAKHLUK =================
export function drawCreature(ctx, c, x, y, scale, t, flip = true) {
  const r = RARITY[c.rarity];
  const s = c.size * scale;
  ctx.save();
  ctx.translate(x, y);
  if (!flip) ctx.scale(-1, 1);
  ctx.shadowColor = c.color;
  ctx.shadowBlur = r.glow * scale + 4;
  const grad = ctx.createLinearGradient(-s / 2, 0, s / 2, 0);
  grad.addColorStop(0, c.color2);
  grad.addColorStop(1, c.color);
  ctx.fillStyle = grad;
  ctx.strokeStyle = c.color;
  const wig = Math.sin(t * 3 + x * 0.01) * 0.12;

  switch (c.shape) {
    case 'fish': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.55, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, 0);
      ctx.lineTo(-s * 0.85, -s * 0.3 + wig * s);
      ctx.lineTo(-s * 0.85, s * 0.3 + wig * s);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.28);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.55, s * 0.35, -s * 0.3);
      ctx.lineTo(0, -s * 0.1);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'jelly': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, Math.PI, 0);
      ctx.quadraticCurveTo(s * 0.45, s * 0.25, s * 0.2, s * 0.2);
      ctx.quadraticCurveTo(0, s * 0.35, -s * 0.2, s * 0.2);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.25, -s * 0.45, 0);
      ctx.fill();
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.14, s * 0.18);
        ctx.quadraticCurveTo(i * s * 0.14 + Math.sin(t * 2 + i) * 8, s * 0.6, i * s * 0.16, s * 0.85);
        ctx.stroke();
      }
      break;
    }
    case 'octopus': {
      ctx.beginPath(); ctx.arc(0, -s * 0.15, s * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = s * 0.11; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.1, s * 0.1);
        ctx.quadraticCurveTo(i * s * 0.16 + Math.sin(t * 2.5 + i * 1.3) * 10, s * 0.5, i * s * 0.2, s * 0.75);
        ctx.stroke();
      }
      break;
    }
    case 'whale': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.7, s * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, 0);
      ctx.lineTo(-s * 0.95, -s * 0.35);
      ctx.lineTo(-s * 0.95, s * 0.2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.3);
      ctx.quadraticCurveTo(0, -s * 0.62, s * 0.15, -s * 0.3);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'dragon': {
      ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const px = -s * 0.6 + (i * s * 1.2) / 6;
        const py = Math.sin(t * 2 + i * 0.9) * s * 0.18;
        i === 0 ? ctx.moveTo(px, py) : ctx.quadraticCurveTo(px - s * 0.1, py, px, py);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.62, Math.sin(t * 2 + 5.4) * s * 0.18, s * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.55, -s * 0.28);
      ctx.lineTo(s * 0.62, -s * 0.5);
      ctx.lineTo(s * 0.72, -s * 0.26);
      ctx.closePath(); ctx.fill();
      // mahkota cahaya
      ctx.shadowBlur = 30;
      star(ctx, s * 0.62, -s * 0.42, s * 0.16, '#fff3b0', 0.9);
      break;
    }
    case 'turtle': {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.5, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.55, -s * 0.05, s * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = s * 0.07;
      for (const [fx, fy] of [[-s * 0.4, s * 0.25], [s * 0.35, s * 0.28], [-s * 0.55, -s * 0.1], [s * 0.5, -s * 0.2]]) {
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + s * 0.18, fy + s * 0.1); ctx.stroke();
      }
      break;
    }
    case 'seahorse': {
      ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.4);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.1, s * 0.15, s * 0.25);
      ctx.quadraticCurveTo(s * 0.05, s * 0.45, -s * 0.15, s * 0.4);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.42, s * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.2, -s * 0.55); ctx.lineTo(s * 0.34, -s * 0.72); ctx.lineTo(s * 0.3, -s * 0.45);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'ray': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.15);
      ctx.quadraticCurveTo(s * 0.55, -s * 0.5, s * 0.75, 0);
      ctx.quadraticCurveTo(s * 0.4, s * 0.25, 0, s * 0.2);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.25, -s * 0.75, 0);
      ctx.quadraticCurveTo(-s * 0.55, -s * 0.5, 0, -s * 0.15);
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, s * 0.15); ctx.lineTo(-s * 0.5, s * 0.7 + wig * s); ctx.stroke();
      break;
    }
    case 'snail': {
      ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.22, 0, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s * 0.35, s * 0.28, s * 0.4, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.color2; ctx.fill();
      break;
    }
    case 'phoenix': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.4, s * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.1, -s * 0.05);
        ctx.quadraticCurveTo(dir * s * 0.7, -s * 0.7, dir * s * 0.9, -s * 0.2 + wig * s);
        ctx.quadraticCurveTo(dir * s * 0.5, -s * 0.05, dir * s * 0.1, s * 0.1);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.12, s * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // mata bercahaya
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s * 0.28, -s * 0.06, Math.max(2, s * 0.05), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101020';
  ctx.beginPath(); ctx.arc(s * 0.29, -s * 0.06, Math.max(1, s * 0.025), 0, Math.PI * 2); ctx.fill();
  // aura ekstra untuk Epik & Legendaris
  if (r.rank >= 2) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2.5);
    ctx.strokeStyle = c.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// ================= PERAHU & NELAYAN =================
export function drawBoat(ctx, game, t) {
  const bx = game.boat.x;
  const bob = Math.sin(t * 1.4) * 3;
  const tilt = Math.sin(t * 1.1) * 0.02;
  const by = WATER_Y + bob;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(tilt);
  // bayangan cahaya lentera di air
  ctx.save();
  ctx.globalAlpha = 0.25;
  const lg = ctx.createRadialGradient(0, 10, 0, 0, 10, game.stats().glowRadius);
  lg.addColorStop(0, '#ffd76a'); lg.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.ellipse(0, 26, 110, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // lambung kayu
  const hull = ctx.createLinearGradient(0, -14, 0, 16);
  hull.addColorStop(0, '#8a5a2e'); hull.addColorStop(0.5, '#6b4423'); hull.addColorStop(1, '#4a2c14');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-52, -12);
  ctx.quadraticCurveTo(-58, 6, -40, 14);
  ctx.lineTo(40, 14);
  ctx.quadraticCurveTo(58, 6, 52, -12);
  ctx.quadraticCurveTo(0, -4, -52, -12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 2; ctx.stroke();
  // garis papan kayu
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
  for (const yy of [-4, 4]) {
    ctx.beginPath(); ctx.moveTo(-48, yy); ctx.lineTo(48, yy); ctx.stroke();
  }
  // nelayan: siluet duduk bertopi caping
  ctx.fillStyle = '#1c1233';
  ctx.beginPath(); ctx.arc(-6, -34, 10, 0, Math.PI * 2); ctx.fill(); // kepala
  ctx.beginPath();
  ctx.moveTo(-16, -26); ctx.quadraticCurveTo(-6, -44, 4, -26); ctx.lineTo(2, -12); ctx.lineTo(-14, -12);
  ctx.closePath(); ctx.fill(); // badan
  // topi caping
  ctx.fillStyle = '#d9b96a';
  ctx.beginPath();
  ctx.moveTo(-24, -40); ctx.quadraticCurveTo(-6, -58, 12, -40); ctx.quadraticCurveTo(-6, -34, -24, -40);
  ctx.closePath(); ctx.fill();
  // lengan memegang joran
  ctx.strokeStyle = '#1c1233'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, -34); ctx.stroke();
  // joran melengkung
  const rodBend = game.fishing.state === 'reeling' ? 14 : 6;
  ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, -34);
  ctx.quadraticCurveTo(48, -62, 78, -58 - rodBend);
  ctx.stroke();
  // lentera di ujung perahu
  ctx.save();
  ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(44, -22, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(44, -16); ctx.lineTo(44, -8); ctx.stroke();
  ctx.restore();

  // tali pancing + kail (di luar rotasi perahu supaya lurus ke bawah)
  const rodTipX = bx + 78;
  const rodTipY = by - 58 - rodBend;
  const f = game.fishing;
  if (f.state !== 'idle') {
    const hookY = depthToY(f.depth);
    const sway = Math.sin(t * 2) * 4;
    ctx.strokeStyle = 'rgba(230,240,255,0.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(rodTipX, rodTipY);
    ctx.quadraticCurveTo(rodTipX + sway, (rodTipY + hookY) / 2, rodTipX + sway * 0.5, hookY);
    ctx.stroke();
    // kail
    ctx.strokeStyle = '#e8ecff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rodTipX + sway * 0.5, hookY + 4, 5, 0.3, Math.PI * 1.2); ctx.stroke();
    // umpan bercahaya
    ctx.save();
    ctx.shadowColor = '#7dffd4'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#7dffd4';
    ctx.beginPath(); ctx.arc(rodTipX + sway * 0.5, hookY, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // makhluk yang sedang ditarik
    if ((f.state === 'reeling' || f.state === 'caught') && f.creature) {
      const cy = f.state === 'caught' ? Math.max(hookY - 30, WATER_Y - 40) : hookY;
      const sc = f.state === 'caught' ? 1.25 : 0.9;
      drawCreature(ctx, f.creature, rodTipX + sway * 0.5, cy, sc, t, true);
    }
  }
}

// ================= PARTIKEL =================
export function drawParticles(ctx, game) {
  for (const p of game.world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      star(ctx, p.x, p.y, p.size * (0.6 + a * 0.6), p.color, a);
    } else {
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// ================= HUD =================
function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,32,0.72)';
  ctx.strokeStyle = 'rgba(180,160,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.shadowColor = 'rgba(150,110,255,0.5)'; ctx.shadowBlur = 12;
  rr(ctx, x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, game) {
  // bar atas
  panel(ctx, 8, 8, W - 16, 46);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a3';
  ctx.font = FONT(19);
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${game.coins} Koin Bintang`, 24, 32);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = FONT(16);
  ctx.fillText(`Skor ${game.score}`, 300, 32);
  const site = nearestSite(game.boat.x);
  const band = depthBandName(game.fishing.depth);
  ctx.fillStyle = band.color;
  ctx.fillText(`⌖ ${site.name}  ·  ${band.name}`, 470, 32);
  ctx.fillStyle = '#cfe4ff';
  ctx.fillText(`Kail ${Math.round(game.fishing.depth)} m`, 760, 32);
  // bahan bakar
  ctx.fillStyle = '#cfe4ff';
  ctx.fillText('⛽', 880, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 906, 22, 120, 16, 8); ctx.fill();
  const fuelW = 120 * Math.max(0, game.fuel / FUEL_MAX);
  ctx.fillStyle = game.fuel < 25 ? '#ff6b6b' : '#ffd76a';
  rr(ctx, 906, 22, fuelW, 16, 8); ctx.fill();
  // timer malam
  const left = Math.max(0, game.timeLeft);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 30 ? '#ff9d9d' : '#cfe4ff';
  ctx.font = FONT(19);
  ctx.textAlign = 'right';
  ctx.fillText(`🌙 ${mm}:${ss}`, W - 24, 32);
  ctx.textAlign = 'left';

  drawLog(ctx, game);
  drawShop(ctx, game);
  drawFishingUI(ctx, game);
}

function drawLog(ctx, game) {
  const x = 1004, y = 64, w = 268, h = 216;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#e8dcff';
  ctx.font = FONT(15);
  ctx.fillText('✦ LOG PENEMUAN', x + 14, y + 20);
  ctx.strokeStyle = 'rgba(180,160,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x + 12, y + 34); ctx.lineTo(x + w - 12, y + 34); ctx.stroke();
  ctx.font = '400 13px system-ui, sans-serif';
  if (game.log.length === 0) {
    ctx.fillStyle = 'rgba(207,228,255,0.6)';
    ctx.fillText('Belum ada tangkapan.', x + 14, y + 60);
    ctx.fillText('Lempar joranmu, sayang!', x + 14, y + 80);
  } else {
    const entries = game.log.slice(-6).reverse();
    entries.forEach((e, i) => {
      const yy = y + 56 + i * 26;
      const r = RARITY[e.rarity];
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(x + 20, yy - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eef2ff';
      ctx.fillText(e.name, x + 32, yy);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe9a3';
      ctx.fillText(`+${e.coins}`, x + w - 14, yy);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(207,228,255,0.65)';
      ctx.font = '400 11px system-ui, sans-serif';
      ctx.fillText(`${e.depth} m · ${e.rarity}`, x + 32, yy + 11);
      ctx.font = '400 13px system-ui, sans-serif';
    });
  }
  ctx.fillStyle = 'rgba(207,228,255,0.6)';
  ctx.font = '400 12px system-ui, sans-serif';
  ctx.fillText(`Total tangkapan: ${game.log.length}`, x + 14, y + h - 12);
}

function drawShop(ctx, game) {
  const rects = shopRects();
  const labels = [
    { id: 'rod', icon: '🎣', name: 'Joran Bintang' },
    { id: 'boat', icon: '⛵', name: 'Perahu Layar' },
    { id: 'lantern', icon: '🏮', name: 'Lentera Nebula' },
    { id: 'bait', icon: '✨', name: 'Umpan Meteor' },
    { id: 'fuel', icon: '⛽', name: 'Isi Bahan Bakar' },
  ];
  rects.forEach((r, i) => {
    const lab = labels[i];
    const lvl = lab.id === 'fuel' ? null : game.upgrades[lab.id];
    const maxed = lvl !== null && lvl >= 5;
    const price = lab.id === 'fuel' ? 30 : null;
    const afford = lab.id === 'fuel' ? game.coins >= 30 && game.fuel < FUEL_MAX : !maxed && game.coins >= game.upgradePrice(lab.id);
    ctx.save();
    ctx.globalAlpha = afford ? 1 : 0.55;
    panel(ctx, r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(15);
    ctx.fillText(`${lab.icon} ${lab.name}`, r.x + 10, r.y + 16);
    ctx.font = '400 12px system-ui, sans-serif';
    ctx.fillStyle = '#cfe4ff';
    if (lab.id === 'fuel') {
      ctx.fillText(`30 koin · penuh kembali`, r.x + 10, r.y + 38);
    } else if (maxed) {
      ctx.fillText('★ MAKS', r.x + 10, r.y + 38);
    } else {
      const p = game.upgradePrice(lab.id);
      ctx.fillText(`Lv ${lvl} → ${lvl + 1}  ·  ${p} koin  [${i + 1}]`, r.x + 10, r.y + 38);
    }
    ctx.restore();
  });
}

function drawFishingUI(ctx, game) {
  const f = game.fishing;
  const cx = game.boat.x;
  // indikator sambaran
  if (f.state === 'bite') {
    const pulse = 1 + 0.15 * Math.sin(performance.now() / 90);
    ctx.save();
    ctx.translate(cx + 60, WATER_Y - 90);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffdf6b';
    ctx.font = FONT(64);
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(17);
    ctx.textAlign = 'center';
    ctx.fillText('TARIK! (Spasi / Klik)', cx + 60, WATER_Y - 130);
    ctx.textAlign = 'left';
  }
  // meter ketegangan saat menarik (pindah ke kiri bila perahu di kanan,
  // supaya tidak menutupi makhluk yang sedang ditarik)
  if (f.state === 'reeling' && f.creature) {
    const bx = game.boat.x > 700 ? 300 : Math.max(300, Math.min(900, cx - 130));
    const by = 580;
    panel(ctx, bx, by - 26, 260, 74);
    ctx.fillStyle = '#e8dcff';
    ctx.font = FONT(13);
    ctx.fillText(`Menarik: ${f.creature.name}`, bx + 12, by - 10);
    // bar ketegangan
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, bx + 12, by + 6, 236, 14, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,255,170,0.45)';
    rr(ctx, bx + 12 + 236 * 0.35, by + 6, 236 * 0.35, 14, 7); ctx.fill();
    const mx = bx + 12 + 236 * f.tension;
    ctx.fillStyle = f.tension > 0.9 ? '#ff6b6b' : '#ffffff';
    ctx.fillRect(mx - 2, by + 2, 4, 22);
    // progres
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, bx + 12, by + 26, 236, 8, 4); ctx.fill();
    ctx.fillStyle = '#7dffd4';
    rr(ctx, bx + 12, by + 26, 236 * f.progress, 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(207,228,255,0.8)';
    ctx.font = '400 11px system-ui, sans-serif';
    ctx.fillText('Tahan Spasi/klik di zona hijau!', bx + 12, by + 46);
  }
  // banner tangkapan
  if (f.state === 'caught' && f.creature) {
    const r = RARITY[f.creature.rarity];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = r.color; ctx.shadowBlur = 28;
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(30);
    ctx.fillText(`${f.creature.name} tertangkap!`, W / 2, 150);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe9a3';
    ctx.font = FONT(24);
    ctx.fillText(`+${f.lastCoins} Koin Bintang  ·  ${f.creature.rarity}`, W / 2, 186);
    ctx.restore();
    ctx.textAlign = 'left';
  }
  // petunjuk lempar
  if (f.state === 'idle' && game.state === 'playing') {
    ctx.save();
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(performance.now() / 400);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillText('Spasi / klik di air untuk melempar joran', cx, WATER_Y - 70);
    ctx.restore();
    ctx.textAlign = 'left';
  }
}

// ================= LAYAR =================
export function drawTitle(ctx, game, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,6,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#b46bff'; ctx.shadowBlur = 40;
  ctx.fillStyle = '#f3e9ff';
  ctx.font = '700 76px system-ui, sans-serif';
  ctx.fillText('NELAYAN BINTANG', W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd76a';
  ctx.font = '400 24px system-ui, sans-serif';
  ctx.fillText('Memancing bintang & makhluk nebula di lautan angkasa', W / 2, 232);
  ctx.restore();

  panel(ctx, W / 2 - 330, 280, 660, 190);
  ctx.fillStyle = '#eef2ff';
  ctx.font = FONT(16);
  ctx.textAlign = 'left';
  const lines = [
    '← → / A D — gerakkan perahu  ·  klik di air untuk berlayar',
    'Spasi / klik — lempar joran, tarik saat muncul “!”',
    'Tahan Spasi saat menarik — jaga kail di zona hijau',
    'Makin dalam kailmu, makin langka & cantik tangkapanmu',
    'Koin Bintang untuk upgrade: joran, perahu, lentera, umpan [1–4]',
    'Satu malam = 180 detik. P — jeda · M — bisu',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2 - 310, 312 + i * 26));
  ctx.textAlign = 'center';
  ctx.save();
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2.5);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(22);
  ctx.fillText('Klik / tekan Enter untuk mulai', W / 2, 520);
  ctx.restore();
  ctx.textAlign = 'left';
  void game;
}

export function drawDawn(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  panel(ctx, W / 2 - 300, 130, 600, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText('☀️ FAJAR TIBA', W / 2, 190);
  ctx.fillStyle = '#eef2ff';
  ctx.font = FONT(20);
  ctx.fillText('Malam memancingmu selesai!', W / 2, 228);
  const rows = [
    ['Tangkapan', `${game.log.length} makhluk`],
    ['Koin Bintang', `${game.coins}`],
    ['Skor', `${game.score}`],
    ['Tangkapan terbaik', game.bestCatch ? `${game.bestCatch.name} (+${game.bestCatch.coins})` : '—'],
    ['Rekor skor', `${game.bestScore}`],
  ];
  ctx.font = FONT(18);
  rows.forEach(([k, v], i) => {
    const y = 280 + i * 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe4ff';
    ctx.fillText(k, W / 2 - 260, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(v, W / 2 + 260, y);
  });
  ctx.textAlign = 'center';
  ctx.save();
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(performance.now() / 400);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(20);
  ctx.fillText('Tekan R untuk memancing lagi', W / 2, 496);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,26,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 52px system-ui, sans-serif';
  ctx.fillText('⏸ JEDA', W / 2, H / 2 - 10);
  ctx.font = FONT(20);
  ctx.fillText('Tekan P untuk lanjut', W / 2, H / 2 + 34);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawDepthMarkers(ctx, game) {
  // penanda kedalaman di sisi kiri air
  const depths = [15, 35, 60];
  ctx.save();
  ctx.font = '400 12px system-ui, sans-serif';
  for (const d of depths) {
    const y = depthToY(d);
    const band = DEPTH_BANDS.find((b) => b.min === d) || DEPTH_BANDS[1];
    ctx.strokeStyle = band.color + '55';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = band.color;
    ctx.fillText(`${d} m — ${band.name}`, 12, y - 6);
  }
  ctx.restore();
  void game;
}
