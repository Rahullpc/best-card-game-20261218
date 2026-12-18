// BRIDGE OF CARDS — lay a bridge of cards across the gorge: a span only
// holds if its suit matches the card it touches, one mismatch drops it ·
// 312 cards, 8 suits, 36 rivals, 8 crossings, 48 charms
//
// Two bridgewrights race across a gorge, laying one card at a time as the
// next span of their bridge. A span holds only when its suit or rank matches
// the span it touches; force a mismatch and it drops into the river with 3 of
// your life. Spans cost rope equal to their rank. The catalogue is 312
// distinct cards (8 suits x 13 ranks x 3 finishes, the finish a rule: gilt
// scores and refunds rope, cracked scores more but Shears find it first),
// plus Anchor / Plank / Shears / Gust specials. 36 named rivals (12
// archetypes x 3 tiers) with readable habits, 8 crossings with named hazards
// (wind suits, fog, a rising river, thin air), 48 charms (16 kinds x 3
// tiers) earned mid-match, and Campaign / Quick / Endless modes. Canvas 2D,
// procedural art and WebAudio, keyboard + mouse, no network, no assets.
//
// This program hands the entry in: it copies game/ and screenshots/ beside
// this file to /output (or $MAKEFUN_OUTPUT_DIR) and writes dossier.json with
// the vendored make.fun library, after checking every declared screenshot in
// shots.json exists. Node 22, standard library only, deterministic output.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const TITLE = 'BRIDGE OF CARDS — lay a bridge of cards across the gorge: a span only holds if its suit matches the card it touches, one mismatch drops it · 312 cards, 8 suits, 36 rivals, 8 crossings, 48 charms';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

interface Shot { file: string; url: string }
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8')) as Shot[];
for (const shot of shots) {
  if (!existsSync(join(here, 'screenshots', shot.file))) {
    console.error(`missing screenshot ${shot.file} (state ${shot.url}) — render it before handing in`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(TITLE);
  console.log(`dossier.json written to ${join(out, 'dossier.json')} (${dossier.length.toLocaleString('en-US')} bytes, ${shots.length} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
