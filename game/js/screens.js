// screens.js — title, win and loss screens of BRIDGE OF CARDS.
// The title sells the hook in one line over a finished card bridge; the win
// screen walks you across it; the loss screen shows it in the river.

import { W, H, roundRect, text, drawGorge, drawCard, drawCardBack, drawPortrait, drawSuitGlyph } from './render.js';
import { SUITS } from './cards.js';
import { RIVALS } from './rivals.js';
import { MODES } from './engine.js';
import { charmById } from './charms.js';

export const MENU_BUTTONS = MODES.map((mode, i) => ({
  id: mode.id, label: mode.name, blurb: mode.blurb,
  x: 390, y: 468 + i * 76, w: 500, h: 64,
}));

export const END_BUTTONS = [
  { id: 'again', label: 'CROSS AGAIN', x: 390, y: 640, w: 240, h: 58 },
  { id: 'menu', label: 'TITLE', x: 650, y: 640, w: 240, h: 58 },
];

function demoBridge(ctx, t, broken = false) {
  const demo = [
    { kind: 'span', suit: 'key', rank: 7, rankLabel: '7', finish: 'gilt', cost: 7, name: '7 of Keys' },
    { kind: 'span', suit: 'key', rank: 9, rankLabel: '9', finish: 'plain', cost: 9, name: '9 of Keys' },
    { kind: 'span', suit: 'bell', rank: 9, rankLabel: '9', finish: 'plain', cost: 9, name: '9 of Bells' },
    { kind: 'span', suit: 'bell', rank: 4, rankLabel: '4', finish: 'cracked', cost: 4, name: '4 of Bells' },
    { kind: 'span', suit: 'moon', rank: 4, rankLabel: '4', finish: 'plain', cost: 4, name: '4 of Moons' },
    { kind: 'span', suit: 'moon', rank: 12, rankLabel: 'Q', finish: 'gilt', cost: 12, name: 'Q of Moons' },
    { kind: 'span', suit: 'crown', rank: 12, rankLabel: 'Q', finish: 'plain', cost: 12, name: 'Q of Crowns' },
    { kind: 'span', suit: 'crown', rank: 3, rankLabel: '3', finish: 'plain', cost: 3, name: '3 of Crowns' },
    { kind: 'span', suit: 'thorn', rank: 3, rankLabel: '3', finish: 'plain', cost: 3, name: '3 of Thorns' },
    { kind: 'span', suit: 'thorn', rank: 11, rankLabel: 'J', finish: 'gilt', cost: 11, name: 'J of Thorns' },
    { kind: 'span', suit: 'star', rank: 11, rankLabel: 'J', finish: 'plain', cost: 11, name: 'J of Stars' },
    { kind: 'span', suit: 'star', rank: 13, rankLabel: 'K', finish: 'gilt', cost: 13, name: 'K of Stars' },
  ];
  ctx.strokeStyle = 'rgba(255,243,214,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const x = 246 + i * ((W - 492) / 12);
    const y = 372 + Math.sin((i / 12) * Math.PI) * 30;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  demo.forEach((card, i) => {
    const x = 246 + (i + 0.5) * ((W - 492) / 12);
    const y = 372 + Math.sin(((i + 0.5) / 12) * Math.PI) * 30;
    if (broken && i >= 5 && i <= 7) {
      drawCard(ctx, card, x - 38, y + 26 + (i - 5) * 30, 76, 108, { tilt: 0.7 - (i - 5) * 0.5 });
    } else {
      drawCard(ctx, card, x - 38, y - 54, 76, 108, { tilt: (i % 2 ? 0.04 : -0.04) + Math.sin(t * 1.2 + i) * 0.015 });
    }
  });
}

export function drawTitle(ctx, view) {
  const { t, progress } = view;
  drawGorge(ctx, { sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], river: '#2e86ab' }, t, 0);
  demoBridge(ctx, t, false);
  // title block
  roundRect(ctx, 240, 36, 800, 196, 20);
  ctx.fillStyle = 'rgba(16,18,36,0.82)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, 'BRIDGE OF CARDS', 640, 92, 64, '#ffd9a0', 'center');
  text(ctx, 'Lay a bridge of cards across the gorge — a span only holds if its', 640, 140, 20, '#ffffff', 'center');
  text(ctx, 'suit or rank matches the card it touches. One mismatch drops it.', 640, 166, 20, '#ffffff', 'center');
  SUITS.forEach((suit, i) => {
    drawSuitGlyph(ctx, suit.shape, 452 + i * 54, 204, 17, suit.color);
  });
  // scale strip: the measured size of the game, on the title itself
  const scale = [['312', 'CARDS'], ['8', 'SUITS'], ['36', 'RIVALS'], ['8', 'CROSSINGS'], ['48', 'CHARMS']];
  scale.forEach(([num, label], i) => {
    const x = 290 + i * 142;
    roundRect(ctx, x, 252, 128, 58, 12);
    ctx.fillStyle = 'rgba(16,18,36,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.stroke();
    text(ctx, num, x + 64, 274, 28, '#ffd166', 'center');
    text(ctx, label, x + 64, 298, 12, '#ffffff', 'center');
  });
  // how to play, left; rival strip, right
  roundRect(ctx, 24, 452, 330, 240, 14);
  ctx.fillStyle = 'rgba(16,18,36,0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.stroke();
  text(ctx, 'HOW TO CROSS', 189, 478, 18, '#ffd9a0', 'center');
  const lines = [
    'Click a card (or keys 1–7), then LAY SPAN.',
    'It holds only on a suit or rank match.',
    'Cost = rank, paid in rope (◎).',
    'Force a mismatch: span drops, −3 life.',
    'Discard +2 when your hand is dead.',
    'Anchor is wild · Shears cut · Gust redraws.',
    'First bridge across — or last life — wins.',
  ];
  lines.forEach((line, i) => text(ctx, line, 42, 508 + i * 26, 14.5, '#e8e2ff', 'left', '600'));
  roundRect(ctx, 926, 452, 330, 240, 14);
  ctx.fillStyle = 'rgba(16,18,36,0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.stroke();
  text(ctx, '36 RIVALS AWAIT', 1091, 478, 18, '#ffd9a0', 'center');
  for (let i = 0; i < 6; i++) {
    drawPortrait(ctx, RIVALS[(progress.campaign + i) % 36], 950 + (i % 3) * 102, 496 + Math.floor(i / 3) * 88, 80);
  }
  text(ctx, `campaign rival ${Math.min(36, progress.campaign + 1)} of 36 · wins ${progress.wins}`, 1091, 678, 13, '#cbb8ff', 'center');
  // mode menu
  for (const btn of MENU_BUTTONS) {
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fillStyle = 'rgba(29,92,58,0.92)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, btn.label.toUpperCase(), btn.x + btn.w / 2, btn.y + 22, 22, '#ffffff', 'center');
    text(ctx, btn.blurb, btn.x + btn.w / 2, btn.y + 46, 13.5, '#d8f3dc', 'center', '600');
  }
  text(ctx, 'mouse + keyboard · M mute · a complete card game, no network, every pixel procedural', 640, 776, 13, 'rgba(255,255,255,0.85)', 'center', '600');
}

function statPanel(ctx, state, title, subtitle, color) {
  roundRect(ctx, 340, 452, 600, 168, 16);
  ctx.fillStyle = 'rgba(16,18,36,0.97)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, title, 640, 492, title.length > 16 ? 31 : 40, color, 'center');
  text(ctx, subtitle, 640, 528, 16, '#ffffff', 'center', '600');
  const stats = [
    ['SPANS', `${state.player.bridge.length}/${state.crossing.width}`],
    ['SCORE', String(state.player.score)],
    ['DROPPED', String(state.player.dropped)],
    ['CUTS', String(state.player.cuts)],
    ['LIFE LEFT', String(Math.max(0, state.player.life))],
    ['TURNS', String(state.turnCount)],
  ];
  stats.forEach(([label, value], i) => {
    const x = 376 + i * 92;
    text(ctx, value, x + 40, 568, 24, '#ffd166', 'center');
    text(ctx, label, x + 40, 594, 10.5, '#cbb8ff', 'center');
  });
  if (state.player.charms.length) {
    const names = state.player.charms.map((id) => charmById(id).name).join(' · ');
    text(ctx, `charms in tray: ${names}`, 640, 616, 12.5, '#d8f3dc', 'center', '600');
  }
}

export function drawWin(ctx, view) {
  const { state, t } = view;
  drawGorge(ctx, state.crossing, t, state.riverStep);
  demoBridge(ctx, t, false);
  // the bridgewright walks the finished bridge, lantern in hand
  const walk = 0.5 + Math.sin(t * 0.5) * 0.18;
  const wx = 246 + walk * (W - 492);
  const wy = 372 + Math.sin(walk * Math.PI) * 30 - 74;
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(wx, wy, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b5542c';
  ctx.beginPath(); ctx.arc(wx, wy - 4, 14, Math.PI, 0); ctx.fill();
  ctx.fillRect(wx + 8, wy - 7, 16, 5);
  ctx.fillStyle = '#1d5c3a';
  ctx.beginPath();
  ctx.moveTo(wx - 11, wy + 40); ctx.lineTo(wx, wy + 10); ctx.lineTo(wx + 11, wy + 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#14342b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(wx, wy + 12); ctx.lineTo(wx, wy + 38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx, wy + 38); ctx.lineTo(wx - 12, wy + 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx, wy + 38); ctx.lineTo(wx + 13, wy + 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx, wy + 20); ctx.lineTo(wx + 22, wy + 30); ctx.stroke();
  const glow = ctx.createRadialGradient(wx + 30, wy + 34, 2, wx + 30, wy + 34, 46);
  glow.addColorStop(0, 'rgba(255,209,102,0.95)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(wx - 20, wy - 14, 100, 100);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, wx + 24, wy + 26, 12, 18, 4);
  ctx.fill();
  // confetti cards fluttering down
  for (let i = 0; i < 26; i++) {
    const cx = (i * 197 + t * 40) % W;
    const cy = (i * 131 + t * 90) % 440;
    drawCardBack(ctx, cx, cy, 30, 42, Math.sin(t * 2 + i) * 0.7);
  }
  drawPortrait(ctx, state.rival, 1096, 60, 96);
  text(ctx, `${state.rival.name}, beaten`, 1144, 176, 14, '#ffffff', 'center');
  statPanel(ctx, state, 'YOU CROSSED', `${state.crossing.name} is yours — ${state.rival.name} watches from the far cliff.`, '#37d67a');
  drawEndButtons(ctx);
}

export function drawLoss(ctx, view) {
  const { state, t } = view;
  drawGorge(ctx, state.crossing, t, state.riverStep);
  demoBridge(ctx, t, true);
  // splashes where the middle spans went in
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const sx = 560 + i * 90;
    const sy = 612 + (i % 2) * 26;
    ctx.beginPath(); ctx.ellipse(sx, sy, 44 + Math.sin(t * 3 + i) * 8, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, 22, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawPortrait(ctx, state.rival, 1096, 60, 96);
  text(ctx, `${state.rival.name} crossed first`, 1144, 176, 14, '#ffffff', 'center');
  statPanel(ctx, state, 'THE GORGE TAKES YOUR HAND', `Your bridge is in the river at ${state.crossing.name}. The cards remember.`, '#e63946');
  drawEndButtons(ctx);
}

function drawEndButtons(ctx) {
  for (const btn of END_BUTTONS) {
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fillStyle = btn.id === 'again' ? 'rgba(29,92,58,0.95)' : 'rgba(40,42,66,0.95)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, 19, '#ffffff', 'center');
  }
  text(ctx, 'Enter — cross again · Esc — title', 640, 728, 13, 'rgba(255,255,255,0.85)', 'center', '600');
}

export { H };
