// crossings.js — the 8 crossings of the gorge.
// A crossing is a place with weather: how many spans wide the gorge is, how
// much rope the riggers can haul each turn, and one named hazard that bends a
// rule (wind pays bonus for one suit, fog hides the rival's hand, a rising
// river eats life on a clock, thin air halves rope, and so on).

export const CROSSINGS = [
  {
    id: 'first-span', name: 'The First Span', width: 12, ropeRegen: 5, hazard: 'none',
    blurb: 'A fair gorge and a fair wind. Twelve spans to the far cliff.',
    sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], river: '#2e86ab',
  },
  {
    id: 'bell-wind', name: 'Bellwind Narrows', width: 12, ropeRegen: 5, hazard: 'wind', windSuit: 'bell',
    blurb: 'The gorge wind rings for Bells: a Bell span scores double.',
    sky: ['#3a2b5c', '#e4572e', '#ffd166'], river: '#4361ee',
  },
  {
    id: 'fog-bank', name: 'The Fog Bank', width: 12, ropeRegen: 5, hazard: 'fog',
    blurb: 'Fog swallows the far cliff: the rival hand stays hidden.',
    sky: ['#334155', '#94a3b8', '#e2e8f0'], river: '#64748b',
  },
  {
    id: 'rising-river', name: 'Rising River', width: 11, ropeRegen: 6, hazard: 'river',
    blurb: 'The river climbs one step every 6 turns. After step 3 it takes life.',
    sky: ['#1d3557', '#457b9d', '#a8dadc'], river: '#1d7a8c',
  },
  {
    id: 'thin-air', name: 'Thin Air Ledge', width: 12, ropeRegen: 3, hazard: 'thin-air',
    blurb: 'High and breathless: rope comes back slowly. Cheap spans win.',
    sky: ['#22223b', '#9a8c98', '#f2e9e4'], river: '#4a4e69',
  },
  {
    id: 'thorn-shelf', name: 'Thorn Shelf', width: 13, ropeRegen: 5, hazard: 'thorns',
    blurb: 'Thirteen spans over a shelf of thorns: a dropped span costs 4 life.',
    sky: ['#14342b', '#2a9d5c', '#d8f3dc'], river: '#155c33',
  },
  {
    id: 'moon-tide', name: 'Moon Tide Crossing', width: 12, ropeRegen: 5, hazard: 'wind', windSuit: 'moon',
    blurb: 'Moonlight pulls the tide: a Moon span scores double.',
    sky: ['#0f1e46', '#4361ee', '#caf0f8'], river: '#24347e',
  },
  {
    id: 'the-long-gorge', name: 'The Long Gorge', width: 14, ropeRegen: 6, hazard: 'river',
    blurb: 'Fourteen spans, a rising river, and the far cliff a rumour.',
    sky: ['#3d0c02', '#9d4e15', '#ffd9a0'], river: '#7f4f24',
  },
];

export function crossingByIndex(i) {
  return CROSSINGS[((i % CROSSINGS.length) + CROSSINGS.length) % CROSSINGS.length];
}
