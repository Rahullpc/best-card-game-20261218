// rivals.js — 36 rival bridgewrights: 12 archetypes x 3 tiers.
// Each rival has a name, a procedurally drawn portrait (hat, coat, skin, scar,
// lantern), a favourite suit they hoard, and two readable habits the player can
// counter: aggression (how often they force a mismatch or reach for Shears)
// and skill (how well they pick the span that keeps their own bridge alive).
// Campaign mode walks all 36 in order; the tiers raise skill and aggression.

const ARCHETYPES = [
  { name: 'Mara the Rigger',    suit: 'hook',  hat: 'cap',    coat: '#2e86ab', skin: '#c98a5e', scar: false, lantern: '#ffd166' },
  { name: 'Old Bennic',         suit: 'bell',  hat: 'wide',   coat: '#6b4f2a', skin: '#e0b48c', scar: true,  lantern: '#ffb703' },
  { name: 'Sister Vey',         suit: 'moon',  hat: 'hood',   coat: '#4361ee', skin: '#f0c8a0', scar: false, lantern: '#caf0f8' },
  { name: 'Karg the Counter',   suit: 'coin',  hat: 'flat',   coat: '#7e2434', skin: '#a06a42', scar: true,  lantern: '#ffd166' },
  { name: 'Pell Thornwise',     suit: 'thorn', hat: 'leaf',   coat: '#155c33', skin: '#d9a066', scar: false, lantern: '#b7e4c7' },
  { name: 'The Gilded Aunt',    suit: 'crown', hat: 'crown',  coat: '#5a2d8f', skin: '#e8b88a', scar: false, lantern: '#f9c74f' },
  { name: 'Tomas Keykeeper',    suit: 'key',   hat: 'cap',    coat: '#8a6410', skin: '#c98a5e', scar: true,  lantern: '#ffe29a' },
  { name: 'Wren of the Starfall', suit: 'star', hat: 'hood',  coat: '#8f2c68', skin: '#f0c8a0', scar: false, lantern: '#ffc8dd' },
  { name: 'Captain Dovetail',   suit: 'hook',  hat: 'wide',   coat: '#174c63', skin: '#8c5a3c', scar: true,  lantern: '#ffd166' },
  { name: 'Mother Brine',       suit: 'bell',  hat: 'scarf',  coat: '#8f3315', skin: '#e0b48c', scar: false, lantern: '#ffb703' },
  { name: 'Ilya the Surveyor',  suit: 'moon',  hat: 'flat',   coat: '#24347e', skin: '#d9a066', scar: false, lantern: '#caf0f8' },
  { name: 'The Span Collector', suit: 'coin',  hat: 'mask',   coat: '#2b2d42', skin: '#c98a5e', scar: true,  lantern: '#f9c74f' },
];

const TIERS = [
  { label: 'I',   title: 'Apprentice', skill: 0.45, aggression: 0.25, life: 18 },
  { label: 'II',  title: 'Journeyman', skill: 0.68, aggression: 0.45, life: 20 },
  { label: 'III', title: 'Master',     skill: 0.88, aggression: 0.62, life: 22 },
];

// All 36 rivals in campaign order: every archetype at tier I, then II, then III,
// so the road across the gorge gets visibly harder as portraits repeat richer.
export function buildRivals36() {
  const rivals = [];
  for (let tier = 0; tier < TIERS.length; tier++) {
    for (let i = 0; i < ARCHETYPES.length; i++) {
      const a = ARCHETYPES[i];
      const t = TIERS[tier];
      rivals.push({
        index: rivals.length,
        name: a.name,
        tier: t.label,
        title: t.title,
        favouriteSuit: a.suit,
        skill: Math.min(0.97, t.skill + (i % 4) * 0.02),
        aggression: Math.min(0.9, t.aggression + (i % 3) * 0.04),
        life: t.life,
        portrait: { hat: a.hat, coat: a.coat, skin: a.skin, scar: a.scar, lantern: a.lantern, seed: i * 7 + tier * 31 },
      });
    }
  }
  return rivals;
}

export const RIVALS = buildRivals36();
