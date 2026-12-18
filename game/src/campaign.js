// Campaign structure: climb 12 floors of the paper tower. Win a duel,
// draft a card; every even floor draft a boon; odd floors an event.
// Modes: Campaign, Daily Tear (seeded), Endless Ladder, Puzzle Duels.
import { CARDS, starterDeckIds, draftPool } from "./data-cards.js";
import { BOONS } from "./data-boons.js";
import { EVENTS } from "./data-events.js";
import { rivalForFloor, RIVALS } from "./data-rivals.js";
import { makeRng, dailySeed } from "./rng.js";
import { makeCardInstance, makeSplicedCard, makeBlank } from "./engine.js";

export const MODES = [
  { id: "campaign", name: "Campaign — The Paper Tower", text: "12 rivals · drafts · boons · events" },
  { id: "daily", name: "Daily Tear", text: "Today's seeded tower, same for everyone" },
  { id: "endless", name: "Endless Ladder", text: "The tower refolds forever. How high?" },
  { id: "puzzle", name: "Puzzle Duels", text: "12 set duels, fixed hands, turn limits" },
];

export function newCampaign(mode, seed) {
  const rng = makeRng(seed ?? (mode === "daily" ? dailySeed() : (Date.now() % 1000000000)));
  return {
    mode, rng, floor: 0, hp: 60, maxHp: 60,
    deckIds: starterDeckIds(), extraCards: [],
    boons: [], hooks: new Set(), skipFirstIntent: false, seeTwo: false,
    wins: 0, tears: 0, splices: 0, over: false, won: false, score: 0,
  };
}
export function currentRival(camp) {
  return rivalForFloor(camp.floor, camp.mode === "endless");
}
export function totalFloors(camp) {
  return camp.mode === "endless" ? Infinity : RIVALS.length;
}
export function draftChoices(camp) {
  const cap = camp.floor >= 8 ? 2 : camp.floor >= 4 ? 1 : 1;
  const pool = draftPool(cap).filter((id) => !camp.deckIds.includes(id) || CARDS[id].rarity > 0);
  const n = camp.hooks.has("draftFour") ? 4 : 3;
  // weight epics late: sample then sort by rarity so the choice reads well
  return camp.rng.sample(pool, n).sort((a, b) => CARDS[b].rarity - CARDS[a].rarity);
}
export function boonChoices(camp) {
  const owned = new Set(camp.boons.map((b) => b.id));
  const pool = BOONS.filter((b) => !owned.has(b.id));
  const n = camp.hooks.has("boonFour") ? 4 : 3;
  return camp.rng.sample(pool, Math.min(n, pool.length));
}
export function eventChoice(camp) {
  return EVENTS[camp.rng.int(EVENTS.length)];
}
export function applyBoon(camp, boon) {
  camp.boons.push(boon);
  camp.hooks.add(boon.hook);
  if (boon.hook === "thickPaper") { camp.maxHp += 12; camp.hp = Math.min(camp.maxHp, camp.hp + 12); }
  if (boon.hook === "seeTwo") camp.seeTwo = true;
}
function randomSpliced(camp) {
  const a = CARDS[camp.rng.int(CARDS.length)];
  const b = CARDS[camp.rng.int(CARDS.length)];
  return makeSplicedCard({ ...a.left }, { ...b.right }, camp.hooks);
}
function draftLeaning(camp, ink) {
  const pool = CARDS.filter((c) => c.left.ink === ink && c.rarity >= 1);
  return camp.rng.pick(pool).id;
}
// Returns a human-readable result line; choices that need a follow-up
// draft return {followUp: "draft"|"boon"|"remove"} for the UI.
export function applyEventEffect(camp, effect) {
  const heal = (n) => { camp.hp = Math.min(camp.maxHp, camp.hp + n); return `Healed ${n} HP (${camp.hp}/${camp.maxHp}).`; };
  const hurt = (n) => { camp.hp -= n; return `Lost ${n} HP (${camp.hp}/${camp.maxHp}).`; };
  switch (effect) {
    case "nothing": return "You walk away, pages intact.";
    case "heal5": return heal(5); case "heal6": return heal(6); case "heal7": return heal(7);
    case "heal8": return heal(8); case "heal9": return heal(9); case "heal10": return heal(10);
    case "heal11": return heal(11); case "heal12": return heal(12); case "heal13": return heal(13);
    case "heal14": return heal(14); case "heal16": return heal(16);
    case "remove": return { followUp: "remove", text: "Choose a card to remove." };
    case "removeHeal": return { followUp: "remove", text: heal(10) + " Choose a card to remove." };
    case "removeHeal14": return { followUp: "remove", text: heal(14) + " Choose a card to remove." };
    case "bloodDraft": hurt(6); return { followUp: "draft", text: "The merchant takes his page. Draft:" };
    case "bloodDraft4": hurt(4); return { followUp: "draft", text: "Blood for ink. Draft:" };
    case "bloodBoon": hurt(8); return { followUp: "boon", text: "The shrine accepts. Choose a boon:" };
    case "bloodBoon6": hurt(6); return { followUp: "boon", text: "The witch cackles. Choose a boon:" };
    case "bloodBoonRare": hurt(8); return { followUp: "boon", text: "Everything, for everything. Choose a boon:" };
    case "boon": return { followUp: "boon", text: "Choose a boon:" };
    case "blankBoon": camp.extraCards.push(makeBlank()); return { followUp: "boon", text: "A Torn Blank joins your deck. Choose a boon:" };
    case "draftCommon": return { followUp: "draft", text: "Draft a card:" };
    case "draftTide": camp.deckIds.push(draftLeaning(camp, "tide")); return "A Tide card joins your deck.";
    case "draftEmber": camp.deckIds.push(draftLeaning(camp, "ember")); return "An Ember card joins your deck.";
    case "draftThorn": camp.deckIds.push(draftLeaning(camp, "thorn")); return "A Thorn card joins your deck.";
    case "draftStar": camp.deckIds.push(draftLeaning(camp, "star")); return "A Star card joins your deck.";
    case "freeSplice": { const c = randomSpliced(camp); camp.extraCards.push(c); return `${c.name} joins your deck.`; }
    case "twoSplices": { const a = randomSpliced(camp), b = randomSpliced(camp); camp.extraCards.push(a, b); return `${a.name} and ${b.name} join your deck.`; }
    case "upgradeHalf": case "upgradeHalf2": {
      const n = effect === "upgradeHalf" ? 3 : 2;
      const id = camp.rng.pick(camp.deckIds);
      camp.extraCards.push(upgradeInstance(id, n));
      camp.deckIds.splice(camp.deckIds.indexOf(id), 1);
      return `${CARDS[id].name} upgraded: both halves +${n}.`;
    }
    case "bloodUpgrade": {
      hurt(5);
      for (let i = 0; i < 2 && camp.deckIds.length; i++) {
        const id = camp.rng.pick(camp.deckIds);
        camp.extraCards.push(upgradeInstance(id, 2));
        camp.deckIds.splice(camp.deckIds.indexOf(id), 1);
      }
      return "Sharpened on the edge: two cards upgraded +2.";
    }
    case "skipIntent": camp.skipFirstIntent = true; return "The next rival's first intent is skipped.";
    case "seeTwoEvent": camp.seeTwo = true; camp.hooks.add("seeTwo"); return "You will see two intents ahead from now on.";
    case "bloodMaxHp": hurt(7); camp.maxHp += 7; camp.hp += 7; return `Pressed flat and stronger: max HP ${camp.maxHp}.`;
    case "gambleHeal": return camp.rng.next() < 0.5 ? heal(16) : hurt(8) + " The oracle bites.";
    default: return heal(6);
  }
}
function upgradeInstance(cardId, n) {
  const inst = makeCardInstance(cardId);
  inst.left.value += n; inst.right.value += n;
  inst.name = CARDS[cardId].name + " ✦";
  return inst;
}
export function afterDuel(camp, duel) {
  camp.hp = Math.max(0, duel.player.hp);
  camp.tears += duel.tearsThisDuel;
  camp.splices += duel.splicesMade;
  if (duel.won) {
    camp.wins++;
    camp.score += 100 + duel.player.hp + duel.splicesMade * 15;
    if (camp.hooks.has("duelHeal")) camp.hp = Math.min(camp.maxHp, camp.hp + 4);
    camp.floor++;
    if (camp.mode !== "endless" && camp.floor >= RIVALS.length) { camp.over = true; camp.won = true; }
  } else {
    camp.over = true; camp.won = false;
  }
  return camp;
}
export function restHeal(camp) {
  const n = camp.hooks.has("restDouble") ? 24 : 12;
  camp.hp = Math.min(camp.maxHp, camp.hp + n);
  return n;
}
// 12 puzzle duels: fixed deck, fixed rival, win within N turns.
export const PUZZLES = RIVALS.map((r, i) => ({
  name: `Puzzle ${i + 1}: ${r.name}`,
  rival: { ...r, hp: 26 + i * 6 },
  deckIds: [0, 1, 2, 3, 16, 17, 18, 19, 48 + (i % 12), 60 + (i % 12)],
  turns: 4 + Math.floor(i / 3),
  hint: i % 3 === 0 ? "Tear first: the tray is a second hand."
    : i % 3 === 1 ? "Counter the guard ink to pierce."
    : "Guard the charge turn, strike the quiet one.",
}));
export const PUZZLE_COUNT = PUZZLES.length;
