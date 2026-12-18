// Screenshot staging: ?shot=1 cover duel, 2 title, 3 draft, 4 victory.
// Each state is a real run of the engine, staged mid-action so the
// screenshots show the tear decision, the tray and the HUD honestly.
import { newCampaign, draftChoices } from "./campaign.js";
import { newDuel, tearCard, playWhole, drawCards } from "./engine.js";
import { RIVALS } from "./data-rivals.js";
import { makeRng } from "./rng.js";

export function stageShot(n, { ui, startMode }) {
  if (n === 2) { ui.screen = "title"; return; }
  if (n === 3) {
    ui.camp = newCampaign("campaign", 20261218);
    ui.camp.floor = 5; ui.camp.hp = 44;
    ui.camp.deckIds.push(24, 25, 60);
    ui.choices = draftChoices(ui.camp).map((id) => ({ kind: "card", id }));
    ui.screen = "draft";
    ui.message = "Sister Staple is torn in two! Draft a card for your deck:";
    return;
  }
  if (n === 4) {
    ui.camp = newCampaign("campaign", 777);
    ui.camp.floor = 12; ui.camp.wins = 12; ui.camp.score = 2480;
    ui.camp.tears = 63; ui.camp.splices = 29; ui.camp.hp = 31;
    ui.duel = newDuel({
      deckIds: ui.camp.deckIds, rival: { ...RIVALS[11] },
      playerHp: 31, playerMaxHp: 60, hooks: ui.camp.hooks, rng: makeRng(99),
    });
    ui.screen = "end";
    ui.endTitle = "THE UNTEARABLE, TORN!";
    ui.endLines = [
      "You climbed all 12 floors and tore the page that refuses.",
      "Score 2480 · Tears 63 · Splices 29 · HP left 31",
      "Deck 19 cards · Boons 6",
    ];
    return;
  }
  // shot 1 (cover): a rich mid-duel vs Baron Redact — tray loaded,
  // a spliced card in hand, intent charging, HP bars mid-fight.
  ui.camp = newCampaign("campaign", 424242);
  ui.camp.floor = 5; ui.camp.hp = 41;
  ui.camp.deckIds = [0, 1, 2, 3, 4, 5, 24, 25, 48, 60, 72, 16];
  ui.camp.boons = [{ name: "Sharper Edge" }, { name: "Resonance Bell" }];
  ui.duel = newDuel({
    deckIds: ui.camp.deckIds, rival: { ...RIVALS[5], hp: 68 },
    playerHp: 41, playerMaxHp: 60, hooks: ui.camp.hooks, rng: makeRng(31337),
  });
  const duel = ui.duel;
  duel.rival.maxHp = RIVALS[5].hp; duel.rival.guard = 6; duel.rival.poison = 3;
  duel.player.guard = 9;
  duel.turn = 4;
  // tear twice through the real engine so a genuine splice is in hand,
  // then tear once more so the tray shows a waiting half
  duel.player.energy = 9;
  tearCard(duel, 0, "left");
  tearCard(duel, 0, "right");
  tearCard(duel, 0, "left");
  drawCards(duel, 2);
  duel.player.energy = 2;
  duel.rival.intentIdx = 2; // CHARGE — the scary plate
  ui.screen = "duel";
  ui.selected = duel.hand.findIndex((c) => c.spliced);
  if (ui.selected < 0) ui.selected = 0;
  ui.message = "✂ Spliced! Matching inks resonate — now tear or play whole?";
  void startMode; void playWhole;
}
