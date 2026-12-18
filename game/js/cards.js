// cards.js — the 312-card catalogue of BRIDGE OF CARDS.
// 8 suits x 13 ranks x 3 finishes = 312 distinct span cards. The finish is a
// rule, not a skin: gilt scores +2 and refunds 1 rope, cracked scores +3 but
// the span is fragile (a rival Shears always finds it first), plain is honest.
// Four special kinds ride in the deck beside the catalogue: Anchor (wild
// suit), Plank (a free rank-0 span), Shears (cut the rival's last span) and
// Gust (the rival must redraw their whole hand).

export const SUITS = [
  { id: 'key',   name: 'Key',   color: '#e8b23a', dark: '#8a6410', shape: 'key' },
  { id: 'bell',  name: 'Bell',  color: '#e4572e', dark: '#8f3315', shape: 'bell' },
  { id: 'hook',  name: 'Hook',  color: '#2e86ab', dark: '#174c63', shape: 'hook' },
  { id: 'crown', name: 'Crown', color: '#9b5de5', dark: '#5a2d8f', shape: 'crown' },
  { id: 'moon',  name: 'Moon',  color: '#4361ee', dark: '#24347e', shape: 'moon' },
  { id: 'thorn', name: 'Thorn', color: '#2a9d5c', dark: '#155c33', shape: 'thorn' },
  { id: 'coin',  name: 'Coin',  color: '#d1495b', dark: '#7e2434', shape: 'coin' },
  { id: 'star',  name: 'Star',  color: '#f15bb5', dark: '#8f2c68', shape: 'star' },
];

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const FINISHES = [
  { id: 'plain',   name: 'Plain',   scoreBonus: 0, ropeRefund: 0, fragile: false },
  { id: 'gilt',    name: 'Gilt',    scoreBonus: 2, ropeRefund: 1, fragile: false },
  { id: 'cracked', name: 'Cracked', scoreBonus: 3, ropeRefund: 0, fragile: true },
];

export const SPECIALS = [
  { id: 'anchor', name: 'Anchor', cost: 4, blurb: 'Wild suit — holds against any span.' },
  { id: 'plank',  name: 'Plank',  cost: 0, blurb: 'A free rank-0 span. Holds against anything.' },
  { id: 'shears', name: 'Shears', cost: 3, blurb: "Cut the rival's last span into the river." },
  { id: 'gust',   name: 'Gust',   cost: 3, blurb: 'A gorge gust — the rival redraws their hand.' },
];

// The full 312-card catalogue, in catalogue order. Every card a player can
// ever hold as a span is one of these; the deck is built from it.
export function buildCatalogue312() {
  const cards = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      for (const finish of FINISHES) {
        cards.push({
          kind: 'span',
          suit: suit.id,
          rank,
          rankLabel: RANKS[rank - 1],
          finish: finish.id,
          cost: rank,
          name: `${RANKS[rank - 1]} of ${suit.name}s`,
        });
      }
    }
  }
  return cards;
}

export function suitById(id) {
  return SUITS.find((s) => s.id === id) || SUITS[0];
}

export function finishById(id) {
  return FINISHES.find((f) => f.id === id) || FINISHES[0];
}

export function specialById(id) {
  return SPECIALS.find((s) => s.id === id) || SPECIALS[0];
}

// A match deck: the whole 312-card catalogue shuffled, with 16 special cards
// (4 of each kind) shuffled in. rng is a seeded function returning [0,1).
export function buildDeck(rng) {
  const deck = buildCatalogue312();
  for (const special of SPECIALS) {
    for (let i = 0; i < 4; i++) {
      deck.push({
        kind: 'special',
        special: special.id,
        suit: null,
        rank: 0,
        rankLabel: '★',
        finish: 'plain',
        cost: special.cost,
        name: special.name,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// The one rule the whole game hangs on: a span holds only if its suit or its
// rank matches the span it touches. Anchor and Plank hold against anything;
// an empty bridgehead accepts any first span.
export function spanHolds(card, touching) {
  if (!touching) return true;
  if (card.kind === 'special') return card.special === 'anchor' || card.special === 'plank';
  if (touching.kind === 'special') return true;
  return card.suit === touching.suit || card.rank === touching.rank;
}

export function cardScore(card) {
  if (card.kind === 'special') return card.special === 'plank' ? 1 : 4;
  return card.rank + finishById(card.finish).scoreBonus;
}
