// engine.js — the rules of BRIDGE OF CARDS, with no drawing in it.
// Two bridgewrights race across a gorge. On your turn you lay one card as the
// next span of your bridge: it holds only if its suit or rank matches the span
// it touches, and it costs rope equal to its rank. Force a mismatch and the
// span drops into the river with 3 of your life. First bridge to the far
// cliff — or last life standing — wins the crossing.

import { buildDeck, spanHolds, cardScore, finishById } from './cards.js';
import { RIVALS } from './rivals.js';
import { CROSSINGS, crossingByIndex } from './crossings.js';
import { CHARMS, charmValue } from './charms.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '36 rivals in order, 8 crossings, charms kept' },
  { id: 'quick', name: 'Quick Crossing', blurb: 'One random rival, one random gorge' },
  { id: 'endless', name: 'Endless Gorge', blurb: 'Win and the gorge grows a span wider' },
];

function newSide(life) {
  return {
    hand: [], bridge: [], life, maxLife: life, rope: 10, score: 0,
    dropped: 0, laid: 0, cuts: 0, charms: [], cutShields: 0,
  };
}

export function newMatch({ mode = 'quick', rivalIndex = 0, crossingIndex = 0, seed = 1, tray = [], endlessWidth = 0 } = {}) {
  const rng = makeRng(seed);
  const rival = RIVALS[((rivalIndex % 36) + 36) % 36];
  const crossing = { ...crossingByIndex(crossingIndex) };
  if (mode === 'endless' && endlessWidth > 0) crossing.width = endlessWidth;
  const deck = buildDeck(rng);
  const player = newSide(20);
  const foe = newSide(rival.life);
  player.charms = [...tray];
  player.cutShields = charmValue(tray, 'cutShield');
  const handSize = 7 + charmValue(tray, 'handSize');
  for (let i = 0; i < handSize; i++) player.hand.push(deck.pop());
  for (let i = 0; i < 7; i++) foe.hand.push(deck.pop());
  const planks = charmValue(tray, 'startPlank');
  for (let i = 0; i < planks; i++) {
    player.hand.push({ kind: 'special', special: 'plank', suit: null, rank: 0, rankLabel: '★', finish: 'plain', cost: 0, name: 'Plank' });
  }
  return {
    mode, rival, crossing, deck, discardPile: [], player, foe,
    turn: 'player', turnCount: 1, riverStep: 0, over: null,
    log: [`${rival.name} (${rival.title} ${rival.tier}) waits on the far cliff.`],
    lastPlay: null, seed,
  };
}

export function lastSpan(side) {
  return side.bridge[side.bridge.length - 1] || null;
}

export function effectiveCost(state, side, card) {
  const discount = side === state.player ? charmValue(side.charms, 'discount') : 0;
  return Math.max(0, card.cost - discount);
}

export function canAfford(state, side, card) {
  return side.rope >= effectiveCost(state, side, card);
}

// What the UI needs to paint a hand card: holds / mismatch / special / dear.
export function cardVerdict(state, side, card) {
  if (card.kind === 'special' && (card.special === 'shears' || card.special === 'gust')) return 'special';
  return spanHolds(card, lastSpan(side)) ? 'holds' : 'mismatch';
}

function draw(state, side, n) {
  for (let i = 0; i < n; i++) {
    if (side.hand.length >= 9) return; // a hand holds at most 9 cards
    if (state.deck.length === 0) {
      state.deck = state.discardPile.splice(0);
      const rng = makeRng(state.seed + state.turnCount * 977);
      for (let k = state.deck.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [state.deck[k], state.deck[j]] = [state.deck[j], state.deck[k]];
      }
    }
    if (state.deck.length) side.hand.push(state.deck.pop());
  }
}

function earnCharmIfMilestone(state, side) {
  if (side !== state.player) return;
  if (side.bridge.length === 4 || side.bridge.length === 8) {
    const rng = makeRng(state.seed * 31 + side.bridge.length * 131 + state.turnCount);
    const pool = CHARMS.filter((c) => !side.charms.includes(c.id));
    const charm = pool[Math.floor(rng() * pool.length)];
    side.charms.push(charm.id);
    side.cutShields += charm.effect === 'cutShield' ? charm.value : 0;
    side.life = Math.min(side.maxLife, side.life + 2 * charmValue(side.charms, 'heal'));
    state.log.push(`Charm earned: ${charm.name} ${'I'.repeat(charm.tier)} — ${charm.text}.`);
    state.lastPlay = { type: 'charm', charm, side: 'player' };
  }
}

function checkOver(state) {
  const width = state.crossing.width;
  if (state.player.bridge.length >= width || state.foe.life <= 0) state.over = 'win';
  else if (state.foe.bridge.length >= width || state.player.life <= 0) state.over = 'loss';
  if (state.over === 'win') {
    state.player.score += charmValue(state.player.charms, 'crossScore') * 10;
  }
  return state.over;
}

function endTurn(state) {
  if (checkOver(state)) return;
  state.turn = state.turn === 'player' ? 'foe' : 'player';
  if (state.turn === 'player') {
    state.turnCount++;
    const calm = charmValue(state.player.charms, 'riverCalm') * 2;
    if (state.crossing.hazard === 'river' && state.turnCount > 6 + calm && state.turnCount % 6 === 0) {
      state.riverStep++;
      if (state.riverStep >= 3) {
        state.player.life -= 1;
        state.foe.life -= 1;
        state.log.push('The river takes a life from both cliffs.');
      } else {
        state.log.push(`The river climbs — step ${state.riverStep}.`);
      }
    }
  }
  const side = state.turn === 'player' ? state.player : state.foe;
  const regen = state.crossing.ropeRegen + (side === state.player ? charmValue(side.charms, 'ropeRegen') : 0);
  side.rope = Math.min(18, side.rope + regen);
  draw(state, side, 1);
  checkOver(state);
}

// Lay a span (or fire a special). Returns an event the renderer animates:
// {type:'laid'|'dropped'|'cut'|'gust', card, side} or null if illegal.
export function playCard(state, who, handIndex, force = false) {
  if (state.over || state.turn !== who) return null;
  const side = who === 'player' ? state.player : state.foe;
  const other = who === 'player' ? state.foe : state.player;
  const card = side.hand[handIndex];
  if (!card) return null;
  const cost = effectiveCost(state, side, card);
  if (side.rope < cost) return null;

  if (card.kind === 'special' && card.special === 'shears') {
    side.hand.splice(handIndex, 1);
    side.rope -= cost;
    state.discardPile.push(card);
    let cut = null;
    if (other.bridge.length > 0) {
      if (other.cutShields > 0) {
        other.cutShields--;
        state.log.push(`${who === 'player' ? 'Your' : state.rival.name + "'s"} Shears bite an Iron Anchor and fail.`);
      } else {
        // A cracked span is fragile: Shears find it first, wherever it sits.
        const fragileAt = other.bridge.findIndex((c) => c.finish === 'cracked');
        cut = other.bridge.splice(fragileAt >= 0 ? fragileAt : other.bridge.length - 1, 1)[0];
        state.discardPile.push(cut);
        side.cuts++;
      }
    }
    if (who === 'player') side.score += charmValue(side.charms, 'shearScore') * 3;
    state.lastPlay = { type: 'cut', card, cut, side: who };
    state.log.push(`${who === 'player' ? 'You cut' : state.rival.name + ' cuts'} a span into the river.`);
    endTurn(state);
    return state.lastPlay;
  }

  if (card.kind === 'special' && card.special === 'gust') {
    side.hand.splice(handIndex, 1);
    side.rope -= cost;
    state.discardPile.push(card, ...other.hand.splice(0));
    draw(state, other, 7);
    if (who === 'player') side.score += charmValue(side.charms, 'gustScore') * 3;
    state.lastPlay = { type: 'gust', card, side: who };
    state.log.push(`A gust strips ${who === 'player' ? state.rival.name + "'s" : 'your'} hand — redrawn.`);
    endTurn(state);
    return state.lastPlay;
  }

  const touching = lastSpan(side);
  const holds = spanHolds(card, touching);
  if (!holds && !force) return null;
  side.hand.splice(handIndex, 1);
  side.rope -= cost;

  if (!holds) {
    const base = state.crossing.hazard === 'thorns' ? 4 : 3;
    const shield = who === 'player' ? charmValue(side.charms, 'dropShield') : 0;
    const damage = Math.max(0, base - shield);
    side.life -= damage;
    side.dropped++;
    state.discardPile.push(card);
    state.lastPlay = { type: 'dropped', card, side: who, damage };
    state.log.push(`Mismatch! ${card.name} drops into the river (−${damage} life).`);
    endTurn(state);
    return state.lastPlay;
  }

  side.bridge.push(card);
  side.laid++;
  let gained = cardScore(card);
  if (state.crossing.hazard === 'wind' && card.suit === state.crossing.windSuit) gained *= 2;
  if (who === 'player') {
    gained += charmValue(side.charms, 'spanScore');
    if (touching && card.suit && card.suit === touching.suit) gained += charmValue(side.charms, 'matchScore') * 2;
    if (touching && card.rank && card.rank === touching.rank) gained += charmValue(side.charms, 'rankScore') * 2;
    if (card.finish === 'cracked') gained += charmValue(side.charms, 'crackedScore') * 2;
    side.rope = Math.min(18, side.rope + finishById(card.finish).ropeRefund);
  }
  side.score += gained;
  state.lastPlay = { type: 'laid', card, side: who, gained };
  state.log.push(`${who === 'player' ? 'You lay' : state.rival.name + ' lays'} ${card.name} — span ${side.bridge.length}/${state.crossing.width} (+${gained}).`);
  earnCharmIfMilestone(state, side);
  endTurn(state);
  return state.lastPlay;
}

// Throw a card to the river and draw fresh ones. Costs the turn.
export function discardDraw(state, who, handIndex) {
  if (state.over || state.turn !== who) return null;
  const side = who === 'player' ? state.player : state.foe;
  const card = side.hand[handIndex];
  if (!card) return null;
  side.hand.splice(handIndex, 1);
  state.discardPile.push(card);
  const n = 2 + (who === 'player' ? charmValue(side.charms, 'redraw') : 0);
  draw(state, side, n);
  state.lastPlay = { type: 'discard', card, side: who };
  state.log.push(`${who === 'player' ? 'You' : state.rival.name} discard${who === 'player' ? '' : 's'} ${card.name} and draw${who === 'player' ? '' : 's'} ${n}.`);
  endTurn(state);
  return state.lastPlay;
}

// The rival's readable heuristic: cut when behind and aggressive, lay the
// span that scores well AND keeps the most of their hand alive, hoard their
// favourite suit, force a mismatch only when rich in life, else redraw.
export function rivalTakeTurn(state, rng) {
  const foe = state.foe;
  const player = state.player;
  const behind = player.bridge.length - foe.bridge.length;
  const shearsAt = foe.hand.findIndex((c) => c.special === 'shears');
  if (shearsAt >= 0 && player.bridge.length >= 4 && behind >= 1 && rng() < state.rival.aggression + 0.25) {
    return playCard(state, 'foe', shearsAt);
  }
  const touching = lastSpan(foe);
  let best = -1;
  let bestValue = -Infinity;
  foe.hand.forEach((card, i) => {
    if (cardVerdict(state, foe, card) !== 'holds') return;
    if (!canAfford(state, foe, card)) return;
    const keepsAlive = foe.hand.filter((c, k) => k !== i && spanHolds(c, card)).length;
    let value = cardScore(card) + keepsAlive * 2.2 * state.rival.skill;
    if (card.suit === state.rival.favouriteSuit) value += 3;
    if (card.special === 'anchor' || card.special === 'plank') value -= 4; // save wilds
    value += rng() * (1 - state.rival.skill) * 14; // weaker rivals blunder
    if (value > bestValue) { bestValue = value; best = i; }
  });
  if (best >= 0) return playCard(state, 'foe', best);
  const gustAt = foe.hand.findIndex((c) => c.special === 'gust');
  if (gustAt >= 0 && behind >= 2 && rng() < state.rival.aggression) {
    return playCard(state, 'foe', gustAt);
  }
  if (foe.life > 12 && rng() < state.rival.aggression * 0.5) {
    const cheap = foe.hand
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.kind === 'span' && canAfford(state, foe, c))
      .sort((a, b) => a.c.rank - b.c.rank)[0];
    if (cheap) return playCard(state, 'foe', cheap.i, true);
  }
  const worst = foe.hand
    .map((c, i) => ({ c, i }))
    .sort((a, b) => (a.c.rank || 0) - (b.c.rank || 0))[0];
  return discardDraw(state, 'foe', worst ? worst.i : 0);
}

export { CROSSINGS };
