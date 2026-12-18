// main.js — BRIDGE OF CARDS: lay a bridge of cards across the gorge; a span
// only holds if its suit or rank matches the card it touches, and one
// mismatch drops it into the river. 312 cards, 8 suits, 36 rivals,
// 8 crossings, 48 charms. This file wires the engine to the canvas, runs the
// rival's turn, animates dropped spans, and holds the screenshot states.

import { newMatch, playCard, discardDraw, rivalTakeTurn, makeRng } from './engine.js';
import { drawTable, handCardRect, BUTTONS, W, H } from './render.js';
import { drawTitle, drawWin, drawLoss, MENU_BUTTONS, END_BUTTONS } from './screens.js';
import { attachInput, hit } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const progress = loadProgress();
let screen = 'title';
let state = null;
let selected = -1;
let banner = null;
let bannerUntil = 0;
let falling = null;
let rivalTimer = null;
let startTime = performance.now();

function loadProgress() {
  try {
    return { campaign: 0, wins: 0, tray: [], endlessWidth: 12, ...JSON.parse(localStorage.getItem('bridge-of-cards') || '{}') };
  } catch {
    return { campaign: 0, wins: 0, tray: [], endlessWidth: 12 };
  }
}

function saveProgress() {
  try { localStorage.setItem('bridge-of-cards', JSON.stringify(progress)); } catch { /* private mode */ }
}

function span(suit, rank, finish = 'plain') {
  const labels = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  return { kind: 'span', suit, rank, rankLabel: labels[rank - 1], finish, cost: rank, name: `${labels[rank - 1]} of ${suit[0].toUpperCase()}${suit.slice(1)}s` };
}

function special(id, cost) {
  return { kind: 'special', special: id, suit: null, rank: 0, rankLabel: '★', finish: 'plain', cost, name: id[0].toUpperCase() + id.slice(1) };
}

// Deterministic mid-match for the cover screenshot: both bridges 7–8 spans
// out, a mismatch tumbling toward the river, every HUD number alive.
function shotTableState() {
  const s = newMatch({ mode: 'campaign', rivalIndex: 13, crossingIndex: 0, seed: 20261218, tray: ['rope-coil-2', 'safety-net-1', 'gilt-paste-2'] });
  s.player.bridge = [
    span('key', 7, 'gilt'), span('key', 9), span('bell', 9), span('bell', 4, 'cracked'),
    span('moon', 4), span('moon', 12, 'gilt'), span('crown', 12), span('crown', 3),
  ];
  s.foe.bridge = [
    span('star', 6), span('coin', 6), span('coin', 10), span('hook', 10),
    span('hook', 11), span('thorn', 11), span('thorn', 2, 'cracked'),
  ];
  s.player.hand = [
    span('thorn', 3, 'gilt'), span('crown', 13), span('hook', 8), special('anchor', 4),
    special('shears', 3), span('star', 5, 'cracked'), span('coin', 10),
  ];
  s.foe.hand = [
    span('bell', 2), span('moon', 8), span('key', 5), special('gust', 3),
    span('coin', 7), span('star', 9), span('thorn', 2, 'gilt'),
  ];
  s.player.life = 17; s.player.score = 86; s.player.rope = 14; s.player.dropped = 1; s.player.laid = 8;
  s.foe.life = 14; s.foe.score = 71; s.foe.rope = 9; s.foe.laid = 7;
  s.turnCount = 9;
  s.log = ['Mara lays 2 of Thorns — span 7/12 (+5).', 'Your span to match: 3 of Crowns.'];
  return s;
}

function startMatch(mode) {
  const seed = (Date.now() % 2147483647) || 1;
  let rivalIndex = Math.floor(Math.random() * 36);
  let crossingIndex = Math.floor(Math.random() * 8);
  if (mode === 'campaign') {
    rivalIndex = progress.campaign % 36;
    crossingIndex = Math.floor(progress.campaign / 5) % 8;
  }
  state = newMatch({
    mode, rivalIndex, crossingIndex, seed,
    tray: mode === 'campaign' ? progress.tray.slice(-3) : [],
    endlessWidth: progress.endlessWidth,
  });
  selected = -1;
  falling = null;
  screen = 'table';
  showBanner(`${state.crossing.name} — first to ${state.crossing.width} spans crosses`);
}

function showBanner(text, ms = 2600) {
  banner = text;
  bannerUntil = performance.now() + ms;
}

function animateFall(event) {
  if (!event || event.type !== 'dropped') return;
  const fromLeft = event.side === 'player';
  const side = fromLeft ? state.player : state.foe;
  const width = state.crossing.width;
  const step = (W - 492) / width;
  const i = Math.min(side.bridge.length, width - 1);
  falling = {
    card: event.card,
    x: fromLeft ? 246 + (i + 0.5) * step : W - 246 - (i + 0.5) * step,
    y: fromLeft ? 468 : 286,
    tilt: 0.15,
    vy: 0,
    until: performance.now() + 1100,
  };
}

function afterAction(event) {
  selected = -1;
  if (event) {
    if (event.type === 'laid') sfx.lay();
    else if (event.type === 'dropped') { sfx.drop(); animateFall(event); }
    else if (event.type === 'cut') sfx.cut();
    else if (event.type === 'gust') sfx.gust();
    else if (event.type === 'discard') sfx.discard();
    showBanner(state.log[state.log.length - 1]);
  }
  if (state.over) {
    finishMatch();
    return;
  }
  if (state.turn === 'foe') {
    rivalTimer = setTimeout(() => {
      const rng = makeRng(state.seed + state.turnCount * 613 + state.foe.laid * 17);
      const foeEvent = rivalTakeTurn(state, rng);
      if (foeEvent) {
        if (foeEvent.type === 'dropped') { sfx.drop(); animateFall(foeEvent); }
        else if (foeEvent.type === 'cut') sfx.cut();
        else if (foeEvent.type === 'gust') sfx.gust();
        else sfx.lay();
        showBanner(state.log[state.log.length - 1]);
      }
      if (state.over) finishMatch();
    }, 850);
  }
}

function finishMatch() {
  if (state.over === 'win') {
    sfx.win();
    progress.wins++;
    if (state.mode === 'campaign') {
      progress.campaign = Math.min(35, progress.campaign + 1);
      progress.tray = state.player.charms.slice(-3);
    }
    if (state.mode === 'endless') progress.endlessWidth = Math.min(18, progress.endlessWidth + 1);
  } else {
    sfx.loss();
    if (state.mode === 'endless') progress.endlessWidth = 12;
  }
  saveProgress();
  setTimeout(() => { screen = state.over === 'win' ? 'win' : 'loss'; }, shot ? 0 : 900);
}

function tryLay(force) {
  if (screen !== 'table' || !state || state.turn !== 'player' || selected < 0) return;
  const event = playCard(state, 'player', selected, force);
  if (!event) {
    showBanner(force ? 'Not enough rope for that span.' : 'That span would drop — match suit or rank, or FORCE IT.');
    return;
  }
  afterAction(event);
}

function tryDiscard() {
  if (screen !== 'table' || !state || state.turn !== 'player' || selected < 0) return;
  afterAction(discardDraw(state, 'player', selected));
}

function onPointer(point) {
  if (screen === 'title') {
    const btn = MENU_BUTTONS.find((b) => hit(b, point));
    if (btn) { sfx.select(); startMatch(btn.id); }
    return;
  }
  if (screen === 'win' || screen === 'loss') {
    const btn = END_BUTTONS.find((b) => hit(b, point));
    if (btn) {
      sfx.select();
      if (btn.id === 'again') startMatch(state.mode);
      else screen = 'title';
    }
    return;
  }
  if (screen !== 'table' || !state) return;
  const btn = BUTTONS.find((b) => hit(b, point));
  if (btn) {
    if (btn.id === 'lay') tryLay(false);
    else if (btn.id === 'discard') tryDiscard();
    else if (btn.id === 'force') tryLay(true);
    else if (btn.id === 'menu') { clearTimeout(rivalTimer); screen = 'title'; }
    return;
  }
  for (let i = 0; i < state.player.hand.length; i++) {
    const rect = handCardRect(i, state.player.hand.length);
    const raised = i === selected ? 30 : 0;
    if (hit({ ...rect, y: rect.y - raised }, point)) {
      if (i === selected) tryLay(false);
      else { selected = i; sfx.select(); }
      return;
    }
  }
}

function onKey(key) {
  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if (screen === 'title') {
    if (key === '1') startMatch('campaign');
    else if (key === '2') startMatch('quick');
    else if (key === '3') startMatch('endless');
    else if (key === 'Enter') startMatch('campaign');
    return;
  }
  if (screen === 'win' || screen === 'loss') {
    if (key === 'Enter') startMatch(state.mode);
    else if (key === 'Escape') screen = 'title';
    return;
  }
  if (screen !== 'table' || !state) return;
  if (key === 'Escape') { clearTimeout(rivalTimer); screen = 'title'; }
  else if (key === 'Enter') tryLay(false);
  else if (key === 'd' || key === 'D') tryDiscard();
  else if (key === 'f' || key === 'F') tryLay(true);
  else if (/^[1-9]$/.test(key)) {
    const i = Number(key) - 1;
    if (i < state.player.hand.length) { selected = i; sfx.select(); }
  }
}

attachInput(canvas, { onPointer, onKey });

// ---- screenshot states: real renders of this same code, seeded ----
if (shot === 'table') {
  state = shotTableState();
  screen = 'table';
  selected = 0;
  falling = { card: span('bell', 8, 'cracked'), x: 812, y: 424, tilt: 0.48, vy: 0, until: Infinity };
  banner = 'Match suit or rank — one mismatch drops the span';
  bannerUntil = Infinity;
} else if (shot === 'title') {
  screen = 'title';
} else if (shot === 'win' || shot === 'loss') {
  state = shotTableState();
  if (shot === 'win') {
    state.player.bridge.push(span('thorn', 13, 'gilt'), span('star', 13), span('star', 6), span('coin', 6));
    state.player.score = 164; state.player.life = 11; state.player.cuts = 2; state.over = 'win';
    screen = 'win';
  } else {
    state.foe.bridge.push(span('thorn', 13), span('star', 13, 'gilt'), span('star', 6), span('coin', 6), span('coin', 9));
    state.player.score = 97; state.player.life = 5; state.player.dropped = 3; state.over = 'loss';
    screen = 'loss';
  }
}

function frame(now) {
  const t = shot ? 2.4 : (now - startTime) / 1000;
  if (falling && !shot) {
    falling.vy += 0.55;
    falling.y += falling.vy;
    falling.tilt += 0.03;
    if (now > falling.until) falling = null;
  }
  const view = {
    state, selected, t, progress,
    banner: banner && now < bannerUntil ? banner : null,
    falling,
  };
  if (screen === 'title') drawTitle(ctx, view);
  else if (screen === 'win') drawWin(ctx, view);
  else if (screen === 'loss') drawLoss(ctx, view);
  else if (state) drawTable(ctx, view);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks: the harness plays the real game through mouse and keys and
// reads state back from here. Harmless in normal play.
window.__game = {
  get state() { return state; },
  get screen() { return screen; },
  startMatch,
  handCardRect,
  BUTTONS,
  MENU_BUTTONS,
};
