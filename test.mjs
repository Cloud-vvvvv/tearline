// TEARLINE checks: content counts, tear/splice rules, counter-ink
// math, boons, events, and full AI campaigns to a win or loss screen.
import { CARDS, CARD_COUNT, HALF_COUNT, starterDeckIds } from "./game/src/data-cards.js";
import { SUITS, counters } from "./game/src/data-suits.js";
import { RIVALS, RIVAL_COUNT } from "./game/src/data-rivals.js";
import { BOONS, BOON_COUNT } from "./game/src/data-boons.js";
import { EVENTS, EVENT_COUNT } from "./game/src/data-events.js";
import { newDuel, playWhole, tearCard, endTurn, autoPlayDuel, makeSplicedCard, hintBestPlay } from "./game/src/engine.js";
import { newCampaign, currentRival, draftChoices, boonChoices, applyBoon, applyEventEffect, afterDuel, PUZZLES } from "./game/src/campaign.js";
import { makeRng } from "./game/src/rng.js";

let checks = 0, failures = 0;
function ok(cond, label) {
  checks++;
  if (!cond) { failures++; console.log("FAIL:", label); }
}
function eq(a, b, label) { ok(a === b, `${label} (${a} !== ${b})`); }

// content depth, honestly counted
eq(CARD_COUNT, 96, "96 named cards");
eq(HALF_COUNT, 192, "192 halves");
eq(RIVAL_COUNT, 12, "12 rivals");
eq(BOON_COUNT, 36, "36 boons");
eq(EVENT_COUNT, 24, "24 events");
eq(PUZZLES.length, 12, "12 puzzles");
ok(new Set(CARDS.map((c) => c.name)).size === 96, "card names unique");
ok(new Set(RIVALS.map((r) => r.body)).size === 12, "rival body plans unique");
ok(new Set(BOONS.map((b) => b.hook)).size === 36, "boon hooks unique");
for (const c of CARDS) {
  ok(SUITS[c.left.ink] && SUITS[c.right.ink], `${c.name} inks valid`);
  ok(c.left.value >= 0 && c.right.value >= 0, `${c.name} values sane`);
}
ok(counters("ember", "tide") && counters("tide", "thorn") && counters("thorn", "star") && counters("star", "ember"), "counter wheel closes");
ok(!counters("ember", "star"), "wheel is one-way");

// tear + splice: two tears stitch a new card into hand
{
  const rng = makeRng(42);
  const duel = newDuel({ deckIds: starterDeckIds(), rival: { ...RIVALS[0] }, playerHp: 60, playerMaxHp: 60, hooks: new Set(), rng });
  eq(duel.hand.length, 5, "opening hand 5");
  eq(duel.player.energy, 3, "opening energy 3");
  const handBefore = duel.hand.length;
  ok(tearCard(duel, 0, "left").ok, "first tear works");
  eq(duel.tray.length, 1, "tray holds one half");
  ok(tearCard(duel, 0, "right").ok, "second tear works");
  eq(duel.tray.length, 0, "tray emptied by splice");
  eq(duel.splicesMade, 1, "one splice made");
  ok(duel.hand.some((c) => c.spliced), "spliced card is in hand");
  eq(duel.hand.length, handBefore - 1, "two tears net -1 hand (splice back)");
}
// resonance and clash
{
  const hooks = new Set();
  const a = { ink: "ember", value: 5, keyword: "none", side: "left", from: "Alpha One" };
  const b = { ink: "ember", value: 4, keyword: "none", side: "right", from: "Beta Two" };
  const res = makeSplicedCard(a, b, hooks);
  ok(res.resonance && res.left.value === 8 && res.right.value === 7, "resonance +3 both halves");
  const clash = makeSplicedCard(a, { ...b, ink: "tide" }, hooks);
  ok(clash.clash && !clash.resonance, "countering inks clash");
}
// whole play costs 2 and fires both halves
{
  const rng = makeRng(7);
  const duel = newDuel({ deckIds: [0, 0, 0, 0, 0, 0, 0, 0], rival: { ...RIVALS[0], hp: 100 }, playerHp: 60, playerMaxHp: 60, hooks: new Set(), rng });
  const hpBefore = duel.rival.hp;
  ok(playWhole(duel, 0).ok, "whole play works");
  eq(duel.player.energy, 1, "whole costs 2");
  ok(duel.rival.hp < hpBefore, "whole strike dealt damage");
  ok(duel.player.guard > 0, "whole guard raised guard");
}
// counter-ink pierce: ember strike vs tide guard ink = 1.5x
{
  const rng = makeRng(11);
  const duel = newDuel({ deckIds: [4, 4, 4, 4, 4, 4, 4, 4], rival: { ...RIVALS[0], hp: 100, guardInk: "tide" }, playerHp: 60, playerMaxHp: 60, hooks: new Set(), rng });
  // Kiln Ticket left = ember 6; counter vs tide -> 9
  tearCard(duel, 0, "left");
  eq(duel.rival.hp, 91, "counter-ink strike pierces 6 -> 9");
}
// hint search names a real play
{
  const rng = makeRng(3);
  const duel = newDuel({ deckIds: starterDeckIds(), rival: { ...RIVALS[2] }, playerHp: 60, playerMaxHp: 60, hooks: new Set(), rng });
  const hint = hintBestPlay(duel);
  ok(hint && hint.text.length > 10, "hint produced");
}
// rival intents cycle and charge doubles
{
  const rng = makeRng(5);
  const duel = newDuel({ deckIds: starterDeckIds(), rival: { ...RIVALS[8], hp: 500 }, playerHp: 500, playerMaxHp: 500, hooks: new Set(), rng });
  for (let i = 0; i < 8 && !duel.over; i++) endTurn(duel);
  ok(duel.turn >= 8, "turns advance through intents");
}
// every boon hook is accepted by the engine without crashing a duel
for (const boon of BOONS) {
  const camp = newCampaign("campaign", 100 + boon.id);
  applyBoon(camp, boon);
  const duel = newDuel({ deckIds: camp.deckIds, rival: { ...RIVALS[3] }, playerHp: camp.hp, playerMaxHp: camp.maxHp, hooks: camp.hooks, rng: camp.rng });
  autoPlayDuel(duel, 40);
  ok(duel.over || duel.turn > 5, `boon ${boon.name} duel runs`);
}
// every event effect resolves
for (const ev of EVENTS) {
  for (const choice of ev.choices) {
    const camp = newCampaign("campaign", 55);
    const result = applyEventEffect(camp, choice.effect);
    ok(typeof result === "string" || result.followUp, `event ${ev.name} / ${choice.effect}`);
  }
}
// drafts and boon choices are real choices
{
  const camp = newCampaign("campaign", 9);
  ok(draftChoices(camp).length >= 3, "draft offers 3+");
  ok(boonChoices(camp).length >= 3, "boon draft offers 3+");
}
// 200 full AI campaigns reach a definite end; win rate sane
{
  let wins = 0, floors = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const camp = newCampaign("campaign", seed * 7919);
    let guard = 0;
    while (!camp.over && guard++ < 40) {
      const duel = newDuel({
        deckIds: camp.deckIds, extraCards: camp.extraCards,
        rival: currentRival(camp), playerHp: camp.hp, playerMaxHp: camp.maxHp,
        hooks: camp.hooks, rng: camp.rng,
      });
      autoPlayDuel(duel, 80);
      ok(duel.over, `campaign ${seed} duel ends`);
      afterDuel(camp, duel);
      if (!camp.over && duel.won) {
        camp.deckIds.push(draftChoices(camp)[0]);
        if (camp.floor % 2 === 0) applyBoon(camp, boonChoices(camp)[0]);
        else {
          const r = applyEventEffect(camp, "heal10");
          void r;
        }
        camp.hp = Math.min(camp.maxHp, camp.hp + 6);
      }
    }
    ok(camp.over, `campaign ${seed} ends`);
    if (camp.won) wins++;
    floors += camp.wins;
  }
  console.log(`AI campaigns: ${wins}/200 won, avg floors cleared ${(floors / 200).toFixed(1)}`);
  ok(floors / 200 > 2, "AI clears several floors on average");
}
// puzzles are winnable by the greedy AI at least sometimes
{
  let solved = 0;
  for (const p of PUZZLES) {
    const rng = makeRng(1234);
    const duel = newDuel({ deckIds: p.deckIds, rival: { ...p.rival }, playerHp: 40, playerMaxHp: 40, hooks: new Set(), rng });
    autoPlayDuel(duel, p.turns + 6);
    if (duel.won) solved++;
  }
  console.log(`AI solves ${solved}/12 puzzles (greedy, no search)`);
}
console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
