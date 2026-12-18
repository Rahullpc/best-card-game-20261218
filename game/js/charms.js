// charms.js — 48 charms: 16 kinds x 3 tiers, every one a live rule.
// Three charms ride in the tray during a match. A charm is earned at span 4
// and span 8, and for winning a crossing. Effects are read by the engine at
// the moment they matter (rope regen, span score, a dropped span, a cut), so
// a charm in the tray is never decoration.

const KINDS = [
  { id: 'rope-coil',    name: 'Rope Coil',    icon: '◎', effect: 'ropeRegen',  text: (t) => `+${t} rope every turn` },
  { id: 'gilt-paste',   name: 'Gilt Paste',   icon: '✦', effect: 'spanScore',  text: (t) => `+${t} score per span laid` },
  { id: 'safety-net',   name: 'Safety Net',   icon: '▦', effect: 'dropShield', text: (t) => `a dropped span costs ${t} less life` },
  { id: 'iron-anchor',  name: 'Iron Anchor',  icon: '⚓', effect: 'cutShield',  text: (t) => `Shears fail against you ${t} time${t > 1 ? 's' : ''}` },
  { id: 'second-wind',  name: 'Second Wind',  icon: '↻', effect: 'redraw',     text: (t) => `discard draws ${2 + t} cards instead of 2` },
  { id: 'hearth-ember', name: 'Hearth Ember', icon: '♥', effect: 'heal',       text: (t) => `+${2 * t} life when a charm is earned` },
  { id: 'cheap-knots',  name: 'Cheap Knots',  icon: '∞', effect: 'discount',   text: (t) => `spans cost ${t} less rope` },
  { id: 'river-pearl',  name: 'River Pearl',  icon: '●', effect: 'riverCalm',  text: (t) => `the rising river waits ${2 * t} extra turns` },
  { id: 'suit-lens',    name: 'Suit Lens',    icon: '◉', effect: 'matchScore', text: (t) => `a suit match scores +${2 * t}` },
  { id: 'rank-lens',    name: 'Rank Lens',    icon: '◍', effect: 'rankScore',  text: (t) => `a rank match scores +${2 * t}` },
  { id: 'deep-pockets', name: 'Deep Pockets', icon: '▣', effect: 'handSize',   text: (t) => `hold ${7 + t} cards instead of 7` },
  { id: 'spare-plank',  name: 'Spare Plank',  icon: '═', effect: 'startPlank', text: (t) => `start with ${t} Plank in hand` },
  { id: 'gust-fan',     name: 'Gust Fan',     icon: '≋', effect: 'gustScore',  text: (t) => `Gust also scores +${3 * t}` },
  { id: 'shear-oil',    name: 'Shear Oil',    icon: '✂', effect: 'shearScore', text: (t) => `Shears also score +${3 * t}` },
  { id: 'cracked-glue', name: 'Cracked Glue', icon: '✚', effect: 'crackedScore', text: (t) => `cracked spans score +${2 * t} more` },
  { id: 'finish-bell',  name: 'Finish Bell',  icon: '♪', effect: 'crossScore', text: (t) => `crossing the gorge scores +${10 * t}` },
];

// All 48 charms. Tier scales the number inside the effect; the engine reads
// charmValue(charms, effect) and never hard-codes a charm's strength.
export function buildCharms48() {
  const charms = [];
  for (const kind of KINDS) {
    for (let tier = 1; tier <= 3; tier++) {
      charms.push({
        id: `${kind.id}-${tier}`,
        kind: kind.id,
        name: kind.name,
        tier,
        icon: kind.icon,
        effect: kind.effect,
        value: tier,
        text: kind.text(tier),
      });
    }
  }
  return charms;
}

export const CHARMS = buildCharms48();

export function charmById(id) {
  return CHARMS.find((c) => c.id === id) || CHARMS[0];
}

// Total strength of one effect across the charms in a tray.
export function charmValue(tray, effect) {
  let total = 0;
  for (const id of tray) {
    const charm = charmById(id);
    if (charm.effect === effect) total += charm.value;
  }
  return total;
}
