# TEARLINE — tear every card in half: left half strikes, right half guards, torn halves splice into new cards · 96 cards, 192 halves, 12 rivals, 36 boons, 24 events, 4 modes

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Cloud-vvvvv/tearline/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Cloud-vvvvv/tearline/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the make.fun bounty
[`best-card-game-20261218-0000`](https://make.fun/bounty/best-card-game-20261218-0000)
— $100 reward, 50 places paid, entries close 2026-12-19 08:00 Beijing
time. Entry fee: none.

## What it is

A complete, original card game, played offline in a desktop browser
from static files. **Every card is two halves split by a jagged gold
tear line.** Play a card **whole** (2 energy) and both halves fire —
left strikes, right guards. Or **tear it** (1 energy): play one half
now and send the other to the **splice tray**. Two torn halves stitch
into a brand-new card in your hand, free. Matching inks **resonate**
(+3 to both halves); countering inks **clash** (draw a card). The
whole game is that one decision, made every hand: whole, tear left,
or tear right — and what the tray is quietly building.

- **96 named cards / 192 halves** — commons, rares, epics and a
  splice-bait set that is weak whole and glorious torn; 12 keywords
  (Pierce, Drain, Venom, Stagger, Echo, Shatter, Thirst, Gamble…)
  that combine differently on every splice. Spliced cards are
  generated in play from real halves and labelled as splices, never
  counted as hand-made cards.
- **Four inks on a counter wheel** — Ember ▶ Tide ▶ Thorn ▶ Star ▶
  Ember. Strike with the ink that counters the rival's guard ink to
  pierce for half again as much.
- **12 rivals** up the paper tower, each with a drawn silhouette,
  a guard ink, a taunt and a readable intent pattern (hit, guard,
  mend, poison, curse a Torn Blank into your deck, charge ×2).
- **36 boons** (all implemented: free first tear, second tray slot,
  resonance bell, paper phoenix…), **24 events** with real costs,
  card drafts after every duel, boon drafts and events between.
- **4 modes** — Campaign (12 floors), Daily Tear (seeded),
  Endless Ladder, and 12 Puzzle Duels with fixed hands and turn
  limits. Clear WIN and LOSS screens with score, tears and splices.
- **Hint search** scores every legal play and explains the best
  tear, plus a duel log that narrates every rip and stitch.
- **Full HUD** — HP bars, energy, guard/poison, intent plate,
  splice tray, deck/discard, floor, boons, turn/tear/splice counts.
- Procedural paper-and-ink art on canvas (no assets, no emoji in
  the artwork), synthesized WebAudio tear/splice/hit sounds.

Balance is measured, not asserted: a greedy AI playing the real
engine wins 60/200 full campaigns (avg 8.6 floors cleared) and
solves 11/12 puzzles.

## How to play

Mouse or keyboard: `1`–`9` select a card, `W` play whole, `L` tear
(strike half), `R` tear (guard half), `Space` end turn, `H` hint,
`M` mute, `Esc` deselect. Fits 1280×720 with no scrolling.

## How to run

```sh
node serve.ts        # serves game/ at http://localhost:8080
node test.mjs        # 2359 checks incl. 200 full AI campaigns
node capture.mjs     # the 4 screenshots (?shot=1..4 staged states)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`game/` is plain static files with no build step and no network
request. `main.ts` (Node 22, standard library only) copies `game/`
and `screenshots/` to `/output` and writes `dossier.json` via
`buildDossier` from `vendor/makefun-game.ts` (the kit's copy,
unchanged; kit bundle sha256
`cac5e340d460b0d4f5960a4922c331a9b57b28f6cf48d4badbad559d9dc461d8`,
verified against the competition page).

## Layout

- `game/src/data-cards.js` — 96 cards / 192 halves
- `game/src/data-rivals.js` — 12 rivals and intent patterns
- `game/src/data-boons.js` — 36 boons · `data-events.js` — 24 events
- `game/src/engine.js` — tear/splice duel engine + hint search
- `game/src/campaign.js` — modes, drafts, events, puzzles
- `game/src/art.js`, `cards-draw.js` — procedural art and torn cards
- `game/src/main.js`, `shots.js`, `sound.js`, `rng.js`, `data-suits.js`
- `test.mjs` — 2359 checks including 200 full AI campaigns

MIT licensed. Original idea, art, sounds and names.
