// render.js — every pixel of the table, drawn procedurally on canvas.
// The cover frame is the game: two bridges of cards growing across a gorge,
// the rival's hand and portrait above, your seven big readable cards below,
// life / spans / score / rope for both sides, and the charm tray at the edge.

import { suitById, finishById, specialById } from './cards.js';
import { cardVerdict, effectiveCost, lastSpan } from './engine.js';
import { charmById } from './charms.js';

export const W = 1280;
export const H = 800;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function seededRand(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---- suit glyphs: eight shapes told apart by silhouette and colour ----
export function drawSuitGlyph(ctx, shape, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (shape === 'key') {
    ctx.lineWidth = s * 0.16;
    ctx.beginPath(); ctx.arc(-s * 0.22, -s * 0.22, s * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.45, s * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.28, s * 0.28); ctx.lineTo(s * 0.5, s * 0.14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.42, s * 0.42); ctx.lineTo(s * 0.62, s * 0.28); ctx.stroke();
  } else if (shape === 'bell') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.42, s * 0.4, s * 0.18);
    ctx.lineTo(s * 0.52, s * 0.38); ctx.lineTo(-s * 0.52, s * 0.38); ctx.lineTo(-s * 0.4, s * 0.18);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.42, 0, -s * 0.5);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, s * 0.52, s * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'hook') {
    ctx.lineWidth = s * 0.18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.1, -s * 0.55);
    ctx.lineTo(s * 0.1, s * 0.15);
    ctx.arc(-s * 0.12, s * 0.15, s * 0.34, 0, Math.PI * 0.95, false);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.62, s * 0.13, 0, Math.PI * 2); ctx.stroke();
  } else if (shape === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.42);
    ctx.lineTo(-s * 0.55, -s * 0.3); ctx.lineTo(-s * 0.2, s * 0.02);
    ctx.lineTo(0, -s * 0.52); ctx.lineTo(s * 0.2, s * 0.02);
    ctx.lineTo(s * 0.55, -s * 0.3); ctx.lineTo(s * 0.55, s * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-s * 0.55, s * 0.42, s * 1.1, s * 0.16);
  } else if (shape === 'moon') {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.52, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.quadraticCurveTo(s * 0.42, 0, s * 0.3, s * 0.48);
    ctx.closePath(); ctx.fill();
    drawStar(ctx, s * 0.42, -s * 0.36, s * 0.2);
  } else if (shape === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62);
    ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.42, s * 0.55);
    ctx.lineTo(-s * 0.42, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.1, 0, -s * 0.62);
    ctx.fill();
    ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(0, s * 0.55); ctx.stroke();
  } else if (shape === 'coin') {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fill();
  } else {
    drawStar(ctx, 0, 0, s * 0.58);
  }
  ctx.restore();
}

function drawStar(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- one card, face up: rank, suit shape, suit name and rope cost ----
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const { selected = false, verdict = null, dim = false, tilt = 0, costOverride = null } = opts;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (tilt) ctx.rotate(tilt);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = selected ? 18 : 8;
  ctx.shadowOffsetY = selected ? 8 : 4;
  const finish = card.finish || 'plain';
  const face = finish === 'gilt' ? '#fdf3d0' : finish === 'cracked' ? '#e8e2d4' : '#fffaf0';
  roundRect(ctx, 0, 0, w, h, w * 0.09);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const suit = card.suit ? suitById(card.suit) : null;
  const accent = suit ? suit.color : '#7c4a21';
  ctx.lineWidth = Math.max(2, w * 0.035);
  ctx.strokeStyle = verdict === 'holds' ? '#37d67a' : verdict === 'mismatch' ? '#e63946' : accent;
  roundRect(ctx, 1.5, 1.5, w - 3, h - 3, w * 0.09);
  ctx.stroke();
  if (finish === 'gilt') {
    ctx.strokeStyle = '#e8b23a';
    ctx.lineWidth = 2;
    roundRect(ctx, w * 0.07, h * 0.05, w * 0.86, h * 0.9, w * 0.07);
    ctx.stroke();
  }
  if (finish === 'cracked') {
    ctx.strokeStyle = 'rgba(60,50,40,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, 0); ctx.lineTo(w * 0.42, h * 0.34); ctx.lineTo(w * 0.3, h * 0.58); ctx.lineTo(w * 0.55, h);
    ctx.moveTo(w * 0.42, h * 0.34); ctx.lineTo(w * 0.78, h * 0.46);
    ctx.stroke();
  }
  const big = w >= 100;
  if (card.kind === 'special') {
    const sp = specialById(card.special);
    text(ctx, sp.name.toUpperCase(), w * 0.42, h * 0.16, big ? 16 : 11, '#7c4a21', 'center');
    drawSpecialGlyph(ctx, card.special, w / 2, h * 0.48, w * 0.3, '#7c4a21');
    if (big) {
      ctx.font = '600 10.5px Georgia, serif';
      ctx.fillStyle = '#5b4632';
      ctx.textAlign = 'center';
      wrapText(ctx, sp.blurb, w / 2, h * 0.74, w * 0.86, 13);
    }
  } else {
    text(ctx, card.rankLabel, w * 0.16, h * 0.13, big ? 30 : 21, suit.dark, 'center');
    drawSuitGlyph(ctx, suit.shape, w * 0.16, h * 0.27, big ? 15 : 11, suit.color);
    drawSuitGlyph(ctx, suit.shape, w / 2, h * 0.52, w * 0.3, suit.color);
    text(ctx, suit.name.toUpperCase(), w / 2, h * 0.82, big ? 15 : 11, suit.dark, 'center');
    if (finish !== 'plain') {
      text(ctx, finish.toUpperCase(), w / 2, h * 0.92, big ? 11 : 8, finish === 'gilt' ? '#a97b12' : '#6b5d4f', 'center');
    }
    // corner pips echo the rank for thumbnail legibility
    text(ctx, card.rankLabel, w * 0.85, h * 0.9, big ? 18 : 13, suit.dark, 'center');
  }
  // rope cost badge, top right — the price of the span, always visible
  const cost = costOverride ?? card.cost;
  ctx.beginPath();
  ctx.arc(w * 0.84, h * 0.12, big ? 16 : 12, 0, Math.PI * 2);
  ctx.fillStyle = '#7c4a21';
  ctx.fill();
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(cost), w * 0.84, h * 0.125, big ? 17 : 13, '#fff3d6', 'center');
  if (big) text(ctx, 'ROPE', w * 0.84, h * 0.12 + 24, 8, '#7c4a21', 'center');
  if (dim) {
    roundRect(ctx, 0, 0, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(20,16,30,0.45)';
    ctx.fill();
  }
  if (verdict === 'holds' && big) {
    roundRect(ctx, w * 0.18, -13, w * 0.64, 22, 11);
    ctx.fillStyle = '#1d7a44';
    ctx.fill();
    text(ctx, '✓ HOLDS', w / 2, -2, 13, '#eafff1', 'center');
  }
  if (verdict === 'mismatch' && big) {
    roundRect(ctx, w * 0.1, -13, w * 0.8, 22, 11);
    ctx.fillStyle = '#b4232f';
    ctx.fill();
    text(ctx, '✗ DROPS', w / 2, -2, 13, '#ffecec', 'center');
  }
  ctx.restore();
}

function drawSpecialGlyph(ctx, id, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = 'round';
  if (id === 'anchor') {
    ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, s * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.1); ctx.lineTo(s * 0.4, -s * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.55, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else if (id === 'plank') {
    ctx.fillRect(-s * 0.75, -s * 0.22, s * 1.5, s * 0.44);
    ctx.strokeStyle = 'rgba(255,250,240,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s * 0.75, 0); ctx.lineTo(s * 0.75, 0); ctx.stroke();
  } else if (id === 'shears') {
    ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.6); ctx.lineTo(s * 0.45, s * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.6); ctx.lineTo(-s * 0.45, s * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(-s * 0.55, s * 0.55, s * 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.55, s * 0.55, s * 0.2, 0, Math.PI * 2); ctx.stroke();
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const yy = -s * 0.4 + i * s * 0.4;
      ctx.moveTo(-s * 0.7, yy);
      ctx.quadraticCurveTo(0, yy - s * 0.3, s * 0.55, yy);
      ctx.quadraticCurveTo(s * 0.8, yy + s * 0.05, s * 0.6, yy + s * 0.22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, tilt = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, 0, 0, w, h, w * 0.09);
  ctx.fillStyle = '#31456e';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 2;
  roundRect(ctx, 4, 4, w - 8, h - 8, w * 0.07);
  ctx.stroke();
  // a little bridge of three cards woven into the back pattern
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.18);
  roundRect(ctx, -w * 0.3, -h * 0.16, w * 0.34, h * 0.32, 4);
  ctx.fillStyle = '#e8b23a'; ctx.fill();
  ctx.rotate(0.36);
  roundRect(ctx, -w * 0.05, -h * 0.16, w * 0.34, h * 0.32, 4);
  ctx.fillStyle = '#e4572e'; ctx.fill();
  ctx.restore();
  drawSuitGlyph(ctx, 'star', w / 2, h * 0.2, w * 0.14, '#ffd9a0');
  text(ctx, 'BRIDGE', w / 2, h * 0.82, Math.max(8, w * 0.13), '#ffd9a0', 'center');
  ctx.restore();
}

// ---- rival portrait, procedural from the archetype's parameters ----
export function drawPortrait(ctx, rival, x, y, size) {
  const p = rival.portrait;
  ctx.save();
  roundRect(ctx, x, y, size, size, 12);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + size);
  grad.addColorStop(0, '#3d4a7a');
  grad.addColorStop(1, '#1d2440');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, size, size);
  const cx = x + size / 2;
  // coat and shoulders
  ctx.fillStyle = p.coat;
  ctx.beginPath();
  ctx.moveTo(x + size * 0.12, y + size);
  ctx.quadraticCurveTo(cx, y + size * 0.58, x + size * 0.88, y + size);
  ctx.closePath(); ctx.fill();
  // face
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(cx, y + size * 0.44, size * 0.21, 0, Math.PI * 2); ctx.fill();
  // eyes and mouth
  ctx.fillStyle = '#26221f';
  ctx.beginPath(); ctx.arc(cx - size * 0.08, y + size * 0.43, size * 0.022, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + size * 0.08, y + size * 0.43, size * 0.022, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26221f';
  ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath(); ctx.arc(cx, y + size * 0.52, size * 0.07, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  if (p.scar) {
    ctx.strokeStyle = 'rgba(160,60,50,0.8)';
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.12, y + size * 0.34);
    ctx.lineTo(cx + size * 0.05, y + size * 0.52);
    ctx.stroke();
  }
  // hats, one silhouette per archetype
  ctx.fillStyle = p.coat;
  if (p.hat === 'cap') {
    ctx.beginPath(); ctx.arc(cx, y + size * 0.34, size * 0.22, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx, y + size * 0.31, size * 0.3, size * 0.05);
  } else if (p.hat === 'wide') {
    ctx.fillRect(cx - size * 0.36, y + size * 0.3, size * 0.72, size * 0.06);
    ctx.beginPath(); ctx.arc(cx, y + size * 0.3, size * 0.19, Math.PI, 0); ctx.fill();
  } else if (p.hat === 'hood') {
    ctx.beginPath(); ctx.arc(cx, y + size * 0.42, size * 0.3, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(cx - size * 0.3, y + size * 0.4, size * 0.1, size * 0.34);
    ctx.fillRect(cx + size * 0.2, y + size * 0.4, size * 0.1, size * 0.34);
  } else if (p.hat === 'crown') {
    drawSuitGlyph(ctx, 'crown', cx, y + size * 0.2, size * 0.24, '#e8b23a');
  } else if (p.hat === 'leaf') {
    drawSuitGlyph(ctx, 'thorn', cx, y + size * 0.18, size * 0.22, '#2a9d5c');
  } else if (p.hat === 'scarf') {
    ctx.beginPath(); ctx.arc(cx, y + size * 0.36, size * 0.24, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx + size * 0.16, y + size * 0.34, size * 0.12, size * 0.4);
  } else if (p.hat === 'mask') {
    ctx.fillStyle = '#e8e2d4';
    roundRect(ctx, cx - size * 0.2, y + size * 0.32, size * 0.4, size * 0.2, size * 0.08);
    ctx.fill();
    ctx.fillStyle = '#26221f';
    ctx.beginPath(); ctx.arc(cx - size * 0.08, y + size * 0.42, size * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + size * 0.08, y + size * 0.42, size * 0.03, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillRect(cx - size * 0.24, y + size * 0.24, size * 0.48, size * 0.1);
  }
  // lantern glow at the shoulder
  const glow = ctx.createRadialGradient(x + size * 0.84, y + size * 0.78, 2, x + size * 0.84, y + size * 0.78, size * 0.34);
  glow.addColorStop(0, p.lantern);
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = p.lantern;
  roundRect(ctx, x + size * 0.79, y + size * 0.7, size * 0.1, size * 0.16, 3);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, size, size, 12);
  ctx.stroke();
}

// ---- the gorge itself: sky, cliffs, river, pines, lanterns ----
export function drawGorge(ctx, crossing, t, riverStep = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, crossing.sky[0]);
  sky.addColorStop(0.55, crossing.sky[1]);
  sky.addColorStop(1, crossing.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // low sun and far mountains
  const sun = ctx.createRadialGradient(640, 300, 10, 640, 300, 260);
  sun.addColorStop(0, 'rgba(255,236,190,0.95)');
  sun.addColorStop(0.25, 'rgba(255,205,130,0.55)');
  sun.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(300, 40, 680, 520);
  ctx.fillStyle = 'rgba(255,240,205,0.95)';
  ctx.beginPath(); ctx.arc(640, 300, 44, 0, Math.PI * 2); ctx.fill();
  const rng = seededRand(1234);
  ctx.fillStyle = 'rgba(43,45,74,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 250 + rng() * 90);
  ctx.lineTo(W, 420); ctx.lineTo(0, 420);
  ctx.closePath(); ctx.fill();
  // birds
  ctx.strokeStyle = 'rgba(30,30,50,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const bx = 180 + i * 140 + Math.sin(t * 0.4 + i) * 14;
    const by = 120 + (i % 3) * 36 + Math.cos(t * 0.6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by);
    ctx.stroke();
  }
  // the gorge interior: a deep shadowed cut between the cliffs, so the two
  // card bridges read against darkness and the river glints far below
  const gorge = ctx.createLinearGradient(0, 230, 0, H);
  gorge.addColorStop(0, 'rgba(38,32,64,0.25)');
  gorge.addColorStop(0.22, 'rgba(34,33,65,0.9)');
  gorge.addColorStop(0.55, 'rgba(30,34,66,0.94)');
  gorge.addColorStop(1, 'rgba(14,44,66,0.97)');
  ctx.fillStyle = gorge;
  ctx.beginPath();
  ctx.moveTo(238, 262);
  ctx.quadraticCurveTo(640, 226, W - 238, 262);
  ctx.lineTo(W - 140, H);
  ctx.lineTo(140, H);
  ctx.closePath();
  ctx.fill();
  // inner rock walls catching the last light
  ctx.fillStyle = 'rgba(122,84,58,0.5)';
  ctx.beginPath();
  ctx.moveTo(238, 252); ctx.lineTo(320, 300); ctx.lineTo(280, 620); ctx.lineTo(170, H); ctx.lineTo(140, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W - 238, 252); ctx.lineTo(W - 320, 300); ctx.lineTo(W - 280, 620); ctx.lineTo(W - 170, H); ctx.lineTo(W - 140, H);
  ctx.closePath(); ctx.fill();
  // cliffs
  drawCliff(ctx, 0, 1, t);
  drawCliff(ctx, W, -1, t);
  // river far below, with moving foam
  const riverY = 560 - riverStep * 14;
  const river = ctx.createLinearGradient(0, riverY, 0, H);
  river.addColorStop(0, crossing.river);
  river.addColorStop(1, '#123a52');
  ctx.fillStyle = river;
  ctx.beginPath();
  ctx.moveTo(150, H);
  ctx.quadraticCurveTo(420, riverY, 640, riverY + 16);
  ctx.quadraticCurveTo(880, riverY, 1130, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const fx = 300 + ((i * 173 + t * 60) % 680);
    const fy = riverY + 30 + (i % 5) * 34;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + 22, fy - 6, fx + 46, fy);
    ctx.stroke();
  }
  // mist banks drifting through the gorge
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 5; i++) {
    const mx = ((i * 331 + t * 22) % 1400) - 80;
    const my = 400 + i * 42;
    ctx.beginPath(); ctx.ellipse(mx, my, 190, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCliff(ctx, edgeX, dir, t) {
  const topY = 238;
  const grad = ctx.createLinearGradient(edgeX, topY, edgeX + dir * 260, H);
  grad.addColorStop(0, '#5d4a36');
  grad.addColorStop(0.4, '#4a3828');
  grad.addColorStop(1, '#2e2118');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(edgeX, topY);
  ctx.lineTo(edgeX + dir * 252, topY + 26);
  ctx.lineTo(edgeX + dir * 206, 470);
  ctx.lineTo(edgeX + dir * 238, 640);
  ctx.lineTo(edgeX + dir * 150, H);
  ctx.lineTo(edgeX, H);
  ctx.closePath(); ctx.fill();
  // rock strata
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const yy = topY + 70 + i * 78;
    ctx.beginPath();
    ctx.moveTo(edgeX + dir * 6, yy);
    ctx.quadraticCurveTo(edgeX + dir * 130, yy + 16, edgeX + dir * (225 - i * 8), yy + 30);
    ctx.stroke();
  }
  // grassy lip, pines, tent, crates, lantern string
  ctx.fillStyle = '#3f7a44';
  ctx.beginPath();
  ctx.moveTo(edgeX, topY - 8);
  ctx.lineTo(edgeX + dir * 256, topY + 20);
  ctx.lineTo(edgeX + dir * 252, topY + 40);
  ctx.lineTo(edgeX, topY + 16);
  ctx.closePath(); ctx.fill();
  const rng = seededRand(dir > 0 ? 77 : 99);
  for (let i = 0; i < 6; i++) {
    const px = edgeX + dir * (24 + rng() * 190);
    const py = topY + 6 + rng() * 22;
    drawPine(ctx, px, py, 34 + rng() * 30);
  }
  const tentX = edgeX + dir * 78;
  ctx.fillStyle = dir > 0 ? '#b5542c' : '#2e6f8e';
  ctx.beginPath();
  ctx.moveTo(tentX - 34, topY + 14);
  ctx.lineTo(tentX, topY - 34);
  ctx.lineTo(tentX + 34, topY + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(tentX - 11, topY + 14); ctx.lineTo(tentX, topY - 12); ctx.lineTo(tentX + 11, topY + 14);
  ctx.closePath(); ctx.fill();
  // crates and rope coils at the bridgehead
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(edgeX + dir * 196 - 16, topY + 34, 32, 26);
  ctx.fillRect(edgeX + dir * 196 - 12, topY + 10, 24, 24);
  ctx.strokeStyle = '#d9b380';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(edgeX + dir * 222, topY + 66, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(edgeX + dir * 222, topY + 66, 7, 0, Math.PI * 2); ctx.stroke();
  // lanterns strung toward the gorge
  for (let i = 0; i < 4; i++) {
    const lx = edgeX + dir * (236 + i * 4);
    const ly = topY + 66 + i * 58 + Math.sin(t * 1.6 + i * 1.7) * 3;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30);
    glow.addColorStop(0, 'rgba(255,209,102,0.9)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 30, ly - 30, 60, 60);
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, lx - 5, ly - 8, 10, 16, 4);
    ctx.fill();
  }
}

function drawPine(ctx, x, y, h) {
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 3, y - h * 0.24, 6, h * 0.24);
  ctx.fillStyle = '#265c3a';
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13);
    const yy = y - h * 0.2 - i * h * 0.26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.lineTo(x, yy - h * 0.42);
    ctx.lineTo(x + w / 2, yy);
    ctx.closePath(); ctx.fill();
  }
}

// ---- geometry shared with input ----
export function handCardRect(index, count) {
  const w = 118;
  const h = 164;
  const gap = 10;
  const total = count * w + (count - 1) * gap;
  const x = (W - total) / 2 + index * (w + gap);
  return { x, y: H - h - 14, w, h };
}

export const BUTTONS = [
  { id: 'lay', label: 'LAY SPAN', hint: 'Enter', x: 1104, y: 452, w: 160, h: 52 },
  { id: 'discard', label: 'DISCARD +2', hint: 'D', x: 1104, y: 514, w: 160, h: 52 },
  { id: 'force', label: 'FORCE IT', hint: 'F · −3 life', x: 1104, y: 576, w: 160, h: 52 },
  { id: 'menu', label: 'MENU', hint: 'Esc', x: 1104, y: 638, w: 160, h: 44 },
];

function drawBridge(ctx, state, side, laneY, fromLeft, t) {
  const width = state.crossing.width;
  const x0 = 246;
  const x1 = W - 246;
  const step = (x1 - x0) / width;
  // guide rope sagging across the whole gorge, with span ticks
  ctx.strokeStyle = 'rgba(255,243,214,0.75)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (let i = 0; i <= width; i++) {
    const fx = fromLeft ? x0 + i * step : x1 - i * step;
    const fy = laneY + Math.sin((i / width) * Math.PI) * 26;
    if (i === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // goal flag on the far cliff
  const flagX = fromLeft ? x1 + 8 : x0 - 8;
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(flagX, laneY - 58); ctx.lineTo(flagX, laneY + 14); ctx.stroke();
  ctx.fillStyle = fromLeft ? '#37d67a' : '#e63946';
  ctx.beginPath();
  ctx.moveTo(flagX, laneY - 58);
  ctx.lineTo(flagX + (fromLeft ? 38 : -38), laneY - 44);
  ctx.lineTo(flagX, laneY - 30);
  ctx.closePath(); ctx.fill();
  // the span cards themselves, overlapping like laid planks
  side.bridge.forEach((card, i) => {
    const fx = fromLeft ? x0 + (i + 0.5) * step : x1 - (i + 0.5) * step;
    const fy = laneY + Math.sin(((i + 0.5) / width) * Math.PI) * 26;
    const sway = Math.sin(t * 1.3 + i * 0.8) * 0.02;
    drawCard(ctx, card, fx - 38, fy - 54, 76, 108, { tilt: (i % 2 ? 0.045 : -0.045) + sway });
  });
  // next-span slot, pulsing, where the selected card would land
  if (side.bridge.length < width) {
    const i = side.bridge.length;
    const fx = fromLeft ? x0 + (i + 0.5) * step : x1 - (i + 0.5) * step;
    const fy = laneY + Math.sin(((i + 0.5) / width) * Math.PI) * 26;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + Math.sin(t * 4) * 0.3})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, fx - 38, fy - 54, 76, 108, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '?', fx, fy, 34, 'rgba(255,255,255,0.85)', 'center');
  }
}

function hudPill(ctx, x, y, label, value, color) {
  roundRect(ctx, x, y, 118, 40, 10);
  ctx.fillStyle = 'rgba(18,20,38,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + 10, y + 13, 10, '#cbb8ff', 'left');
  text(ctx, value, x + 10, y + 29, 17, color, 'left');
}

function lifeBar(ctx, x, y, w, life, maxLife) {
  roundRect(ctx, x, y, w, 14, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, life / maxLife));
  roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 10, 5);
  ctx.fillStyle = frac > 0.45 ? '#37d67a' : frac > 0.22 ? '#ffb703' : '#e63946';
  ctx.fill();
  text(ctx, `♥ ${Math.max(0, life)}`, x + w / 2, y + 7, 11, '#ffffff', 'center');
}

// ---- the full table frame ----
export function drawTable(ctx, view) {
  const { state, selected, t, banner, falling } = view;
  drawGorge(ctx, state.crossing, t, state.riverStep);
  // top ribbon: title, crossing, mode, turn
  roundRect(ctx, 0, 0, W, 58, 0);
  ctx.fillStyle = 'rgba(16,18,36,0.88)';
  ctx.fill();
  text(ctx, 'BRIDGE OF CARDS', 18, 29, 25, '#ffd9a0', 'left');
  text(ctx, `${state.crossing.name} · ${state.crossing.width} spans · ${state.mode.toUpperCase()}`, 640, 20, 17, '#ffffff', 'center');
  text(ctx, state.over ? (state.over === 'win' ? 'YOU CROSSED' : 'THE GORGE WINS')
    : state.turn === 'player' ? 'YOUR TURN — lay a span that matches suit or rank'
      : `${state.rival.name} is laying a span…`, 640, 42, 14, '#ffd166', 'center');
  text(ctx, `TURN ${state.turnCount}`, 1262, 29, 16, '#cbb8ff', 'right');

  // rival portrait, name and hand across the top
  drawPortrait(ctx, state.rival, 16, 68, 104);
  text(ctx, state.rival.name, 132, 84, 21, '#ffffff', 'left');
  text(ctx, `${state.rival.title} ${state.rival.tier} · hoards ${state.rival.favouriteSuit}s`, 132, 108, 13, '#ffd9a0', 'left');
  lifeBar(ctx, 132, 122, 190, state.foe.life, state.foe.maxLife);
  hudPill(ctx, 132, 144, 'RIVAL SPANS', `${state.foe.bridge.length} / ${state.crossing.width}`, '#ffffff');
  hudPill(ctx, 258, 144, 'RIVAL SCORE', String(state.foe.score), '#ffd166');
  hudPill(ctx, 384, 144, 'RIVAL ROPE', `◎ ${state.foe.rope}`, '#a8dadc');
  const fog = state.crossing.hazard === 'fog';
  state.foe.hand.forEach((card, i) => {
    const x = 560 + i * 72;
    if (fog || i < state.foe.hand.length - 1) drawCardBack(ctx, x, 70, 64, 90, (i - 3) * 0.03);
    else drawCard(ctx, card, x, 70, 64, 90, {});
  });
  text(ctx, fog ? 'RIVAL HAND — LOST IN FOG' : 'RIVAL HAND', 560 + state.foe.hand.length * 36, 176, 12, '#ffffff', 'center');

  // the two bridges: rival above, yours below
  drawBridge(ctx, state, state.foe, 286, false, t);
  drawBridge(ctx, state, state.player, 468, true, t);
  text(ctx, 'RIVAL BRIDGE →', 250, 222, 13, '#ffb3ba', 'left');
  text(ctx, '← YOUR BRIDGE', 1030, 404, 13, '#b7f4cd', 'right');

  // a mismatch in mid-air, tilted and marked — the hook, visible
  if (falling) {
    drawCard(ctx, falling.card, falling.x - 44, falling.y - 62, 88, 124, { tilt: falling.tilt, verdict: 'mismatch' });
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(falling.x - 26, falling.y - 30); ctx.lineTo(falling.x + 26, falling.y + 30);
    ctx.moveTo(falling.x + 26, falling.y - 30); ctx.lineTo(falling.x - 26, falling.y + 30);
    ctx.stroke();
    roundRect(ctx, falling.x - 118, falling.y - 108, 236, 34, 17);
    ctx.fillStyle = '#b4232f';
    ctx.fill();
    text(ctx, 'MISMATCH — IT DROPS!', falling.x, falling.y - 91, 17, '#ffffff', 'center');
  }

  // banner for the last play
  if (banner) {
    ctx.font = '700 19px Georgia, serif';
    const w = ctx.measureText(banner).width + 44;
    roundRect(ctx, 640 - w / 2, 192, w, 40, 20);
    ctx.fillStyle = 'rgba(16,18,36,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, banner, 640, 213, 19, '#fff3d6', 'center');
  }

  // charm tray down the left edge
  roundRect(ctx, 12, 404, 150, 212, 12);
  ctx.fillStyle = 'rgba(18,20,38,0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.stroke();
  text(ctx, 'CHARM TRAY', 87, 424, 13, '#ffd9a0', 'center');
  if (state.player.charms.length === 0) {
    text(ctx, 'earn at span 4 + 8', 87, 470, 12, '#cbb8ff', 'center');
    text(ctx, 'of 48 charms', 87, 492, 12, '#cbb8ff', 'center');
  }
  state.player.charms.slice(-4).forEach((id, i) => {
    const charm = charmById(id);
    const y = 442 + i * 43;
    ctx.beginPath(); ctx.arc(38, y + 16, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#7c4a21'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, charm.icon, 38, y + 17, 15, '#fff3d6', 'center');
    text(ctx, `${charm.name} ${'I'.repeat(charm.tier)}`, 60, y + 10, 12.5, '#ffffff', 'left');
    text(ctx, charm.text, 60, y + 27, 10, '#cbb8ff', 'left');
  });

  // your HUD above your hand
  hudPill(ctx, 176, 538, 'YOUR SPANS', `${state.player.bridge.length} / ${state.crossing.width}`, '#b7f4cd');
  hudPill(ctx, 302, 538, 'YOUR SCORE', String(state.player.score), '#ffd166');
  hudPill(ctx, 428, 538, 'YOUR ROPE', `◎ ${state.player.rope} (+${state.crossing.ropeRegen})`, '#a8dadc');
  lifeBar(ctx, 554, 546, 220, state.player.life, state.player.maxLife);
  text(ctx, 'YOUR LIFE', 664, 572, 11, '#ffffff', 'center');
  const touching = lastSpan(state.player);
  roundRect(ctx, 788, 540, 300, 36, 18);
  ctx.fillStyle = 'rgba(16,18,36,0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.stroke();
  text(ctx, touching
    ? `span to match: ${touching.name} — suit or rank`
    : 'first span: any card holds', 938, 559, 14, '#fff3d6', 'center');

  // action buttons
  for (const btn of BUTTONS) {
    const active = btn.id === 'menu' || (state.turn === 'player' && !state.over && selected >= 0);
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = active ? (btn.id === 'force' ? '#8f2430' : '#1d5c3a') : 'rgba(40,42,66,0.85)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd166' : 'rgba(255,217,160,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 - 8, 17, '#ffffff', 'center');
    text(ctx, btn.hint, btn.x + btn.w / 2, btn.y + btn.h / 2 + 13, 11, '#ffd9a0', 'center');
  }

  // your hand: seven big cards, verdicts painted on
  state.player.hand.forEach((card, i) => {
    const rect = handCardRect(i, state.player.hand.length);
    const isSel = i === selected;
    const verdict = state.turn === 'player' && !state.over ? cardVerdict(state, state.player, card) : null;
    drawCard(ctx, card, rect.x, rect.y - (isSel ? 30 : 0), rect.w, rect.h, {
      selected: isSel,
      verdict: verdict === 'special' ? null : verdict,
      dim: !canPay(state, card),
      costOverride: effectiveCost(state, state.player, card),
    });
    text(ctx, String(i + 1), rect.x + rect.w / 2, H - 4, 12, 'rgba(255,255,255,0.9)', 'center');
  });

  // last log line, bottom left over the cliff
  const lastLog = state.log[state.log.length - 1] || '';
  roundRect(ctx, 12, 742, 150, 46, 10);
  ctx.fillStyle = 'rgba(18,20,38,0.8)';
  ctx.fill();
  ctx.font = '600 10.5px Georgia, serif';
  ctx.fillStyle = '#e8e2ff';
  ctx.textAlign = 'left';
  wrapText(ctx, lastLog, 20, 756, 134, 13, 'left');
}

function canPay(state, card) {
  return state.player.rope >= effectiveCost(state, state.player, card);
}

export function wrapText(ctx, str, cx, y, maxWidth, lineHeight, align = 'center') {
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, 4).forEach((l, i) => {
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(l, align === 'left' ? cx : cx, y + i * lineHeight);
  });
  return lines.length;
}

export { finishById };
