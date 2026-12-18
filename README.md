# BRIDGE OF CARDS — lay a bridge of cards across the gorge: a span only holds if its suit matches the card it touches, one mismatch drops it · 312 cards, 8 suits, 36 rivals, 8 crossings, 48 charms

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Rahullpc/best-card-game-20261218/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Rahullpc/best-card-game-20261218/reward.svg)](https://make.fun)

A complete card game built for [make.fun](https://make.fun). Two
bridgewrights race across a gorge, laying one card at a time as the next span
of their bridge. **A span only holds if its suit or rank matches the span it
touches — force a mismatch and it drops into the river with 3 of your life.**
First bridge to the far cliff, or last life standing, wins the crossing.

## How to play

- Click a card in your hand (or keys `1`–`7`), then **LAY SPAN** (`Enter`).
  Green `✓ HOLDS` / red `✗ DROPS` tags show the verdict before you commit.
- A span costs **rope equal to its rank** (the brown badge on every card);
  rope refills each turn. Cheap spans are fast, court cards are dear.
- **DISCARD +2** (`D`) when your hand is dead. **FORCE IT** (`F`) lays a
  mismatch on purpose: the span drops, you lose 3 life.
- Specials ride in the deck: **Anchor** (wild suit), **Plank** (free rank-0
  span), **Shears** (cut the rival's last span — cracked spans first),
  **Gust** (the rival redraws their whole hand).
- Earn a charm at span 4 and span 8; three ride in the tray and bend rules
  (rope, score, drop shields, discounts, bigger hands…).
- `Esc` menu · `M` mute. Mouse and keyboard both play the whole game.

## Measured scale (all of it real in the source)

| Thing | Count |
|---|---|
| Span cards | 8 suits × 13 ranks × 3 finishes = **312 distinct cards** (`buildCatalogue312`) |
| Suits | **8** — Key, Bell, Hook, Crown, Moon, Thorn, Coin, Star, each its own shape and colour |
| Finishes | 3 rule-bearing finishes: plain, gilt (+2 score, +1 rope back), cracked (+3 score, Shears find it first) |
| Rivals | **36** — 12 named archetypes × 3 tiers, procedural portraits, favourite suits, readable aggression/skill |
| Crossings | **8** gorges with named hazards: wind suits, fog, a rising river, thin air, thorn shelves |
| Charms | **48** — 16 kinds × 3 tiers, every effect read live by the engine |
| Modes | **3** — Campaign (36 rivals in order), Quick Crossing, Endless Gorge (grows a span per win) |
| Assets | 0 image/audio files — every pixel and sound is procedural, no network requests |

## The 8 crossings

The First Span · Bellwind Narrows (Bell spans score double) · The Fog Bank
(rival hand hidden) · Rising River (the river climbs and takes life) · Thin
Air Ledge (rope returns slowly) · Thorn Shelf (13 spans, drops cost 4) ·
Moon Tide Crossing (Moon spans score double) · The Long Gorge (14 spans,
rising river).

## Source layout

One job per file, named for what it does: `game/js/cards.js` (the 312-card
catalogue and the span rule), `rivals.js` (36 rivals), `crossings.js` (8
gorges), `charms.js` (48 charms), `engine.js` (rules, turns, rival AI),
`render.js` (the table), `screens.js` (title / win / loss), `input.js`,
`audio.js` (procedural WebAudio), `main.js` (wiring and screenshot states).

## Run it

Static files, no build step: serve the repository root and open `/game/`
(`node serve.ts 8080`), or hand the entry in with `node main.ts`, which
copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

SPDX-License-Identifier: MIT
