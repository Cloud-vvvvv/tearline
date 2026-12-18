// TEARLINE duel engine: pure logic, no canvas. The whole game in one
// decision — play a card WHOLE (both halves, 2 energy) or TEAR it
// (one half now for 1 energy, the other half to the splice tray).
// Two tray halves stitch into a new card in your hand: matching inks
// RESONATE (+3 to both halves), countering inks CLASH (draw a card).
import { CARDS, cardById } from "./data-cards.js";
import { counters } from "./data-suits.js";

let nextUid = 1;
export function makeCardInstance(cardId) {
  const c = cardById(cardId);
  return {
    uid: nextUid++, cardId, name: c.name, rarity: c.rarity, spliced: false,
    left: { ...c.left }, right: { ...c.right },
  };
}
export function makeBlank() {
  return {
    uid: nextUid++, cardId: -1, name: "Torn Blank", rarity: 0, spliced: false, blank: true,
    left: { ink: "star", value: 0, keyword: "none", side: "left", from: "Torn Blank" },
    right: { ink: "star", value: 0, keyword: "none", side: "right", from: "Torn Blank" },
  };
}
export function spliceName(a, b) {
  const first = a.from.split(" ")[0].replace(/'s$/, "");
  const last = b.from.split(" ").slice(-1)[0];
  return `${first}-${last} Splice`;
}
export function makeSplicedCard(halfA, halfB, hooks) {
  const bonus = halfA.ink === halfB.ink ? (hooks.has("bigResonance") ? 6 : 3) : 0;
  const left = { ...halfA, side: "left", value: halfA.value + bonus };
  const right = { ...halfB, side: "right", value: halfB.value + bonus };
  return {
    uid: nextUid++, cardId: -2, name: spliceName(halfA, halfB), rarity: 1,
    spliced: true, resonance: bonus > 0, clash: counters(halfA.ink, halfB.ink) || counters(halfB.ink, halfA.ink),
    left, right,
  };
}

export function newDuel({ deckIds, extraCards = [], rival, playerHp, playerMaxHp, hooks, rng, skipFirstIntent = false }) {
  const deck = rng.shuffle([...deckIds.map(makeCardInstance), ...extraCards]);
  const state = {
    hooks, rng, turn: 1, over: false, won: false,
    player: { hp: playerHp, maxHp: playerMaxHp, guard: hooks.has("startGuard") ? 10 : 0, poison: 0, energy: 0 },
    rival: { ...rival, maxHp: rival.hp, guard: 0, poison: 0, intentIdx: skipFirstIntent ? 1 : 0, charge: false, stagger: 0 },
    deck, hand: [], discard: [], tray: [], log: [],
    tearsThisTurn: 0, tearsThisDuel: 0, splicesMade: 0, cardsPlayed: 0, damageDealt: 0,
    lastAction: null, fx: [],
  };
  if (hooks.has("trayStart")) {
    const c = CARDS[rng.int(CARDS.length)];
    state.tray.push({ ...c.left });
  }
  startTurn(state, true);
  return state;
}

export function currentIntent(state) {
  const p = state.rival.pattern;
  const [kind, value] = p[state.rival.intentIdx % p.length];
  return { kind, value: state.rival.charge && kind === "hit" ? value * 2 : value };
}
export function nextIntent(state) {
  const p = state.rival.pattern;
  const [kind, value] = p[(state.rival.intentIdx + 1) % p.length];
  return { kind, value };
}

export function startTurn(state, first = false) {
  const { hooks } = state;
  if (!first) {
    // poison ticks at the start of your turn for both sides
    tickPoison(state, "rival");
    tickPoison(state, "player");
    if (checkOver(state)) return;
  }
  if (!hooks.has("keepGuard")) state.player.guard = first ? state.player.guard : 0;
  state.player.energy = 3 + (hooks.has("plusEnergy") ? 1 : 0);
  state.tearsThisTurn = 0;
  state.discard.push(...state.hand);
  state.hand = [];
  drawCards(state, hooks.has("wideHand") ? 6 : 5);
  state.log.push(`— Turn ${state.turn}: ${state.rival.name} intends ${describeIntent(currentIntent(state))} —`);
}

function tickPoison(state, who) {
  const side = state[who];
  if (side.poison > 0) {
    const dmg = side.poison + (who === "rival" && state.hooks.has("venomPlus") ? side.poison : 0);
    side.hp -= dmg;
    side.poison = Math.max(0, side.poison - 1);
    state.log.push(`${who === "rival" ? state.rival.name : "You"} take ${dmg} poison.`);
    state.fx.push({ kind: "poison", who, amount: dmg });
  }
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = state.rng.shuffle(state.discard);
      state.discard = [];
      state.log.push("Discard reshuffled into the deck.");
    }
    const card = state.deck.pop();
    state.hand.push(card);
    if (card.blank && state.hooks.has("blankHeal")) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
      state.log.push("Blank Eater: the Torn Blank heals you 3.");
    }
  }
}

export function wholeCost(state, card) {
  let cost = 2;
  if (card.spliced && state.hooks.has("cheapSplice")) cost = 1;
  return cost;
}
export function tearCost(state) {
  if (state.hooks.has("freeFirstTear") && state.tearsThisTurn === 0) return 0;
  return 1;
}
export function trayCapacity(state) { return state.hooks.has("thirdTray") ? 3 : 2; }

function resolveHalf(state, half, { torn }) {
  const { hooks } = state;
  let value = half.value + (torn && hooks.has("frayed") ? 2 : 0);
  const isStrike = half.side === "left";
  const events = [];
  const strike = (mult) => {
    let dmg = Math.round(value * mult);
    if (half.keyword === "gamble") {
      const roll = state.rng.next();
      dmg = Math.round(dmg * (hooks.has("luckyGamble") ? 0.5 + roll * 1.5 : roll * 2));
    }
    if (half.keyword === "thirst" && state.rival.poison > 0) dmg *= 2;
    if (half.keyword === "shatter" && state.rival.guard > 0) dmg *= hooks.has("shatterTriple") ? 3 : 2;
    if (counters(half.ink, state.rival.guardInk)) {
      dmg = Math.round(dmg * (hooks.has("doubleCounter") ? 2 : 1.5));
      events.push("counter-ink pierce!");
    }
    if (half.keyword === "pierce") { dmg += hooks.has("piercePlus") ? 4 : 0; }
    else {
      const absorbed = Math.min(state.rival.guard, dmg);
      state.rival.guard -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0) events.push(`${absorbed} blocked`);
    }
    state.rival.hp -= dmg;
    state.damageDealt += dmg;
    events.push(`${dmg} damage`);
    state.fx.push({ kind: "hit", who: "rival", amount: dmg, ink: half.ink });
    if (half.keyword === "drain" || (half.keyword === "thirst" && hooks.has("thirstDrain"))) {
      const heal = hooks.has("fullDrain") ? dmg : Math.ceil(dmg / 2);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
      events.push(`drain +${heal} HP`);
    }
    if (half.keyword === "venom") {
      const stacks = Math.max(1, Math.round(value / 3));
      state.rival.poison += stacks;
      events.push(`+${stacks} poison`);
    }
    if (half.keyword === "stun") {
      state.rival.stagger += 1;
      events.push("rival staggered");
    }
  };
  const guardUp = () => {
    let g = value + (half.keyword === "ward" && hooks.has("wardPlus") ? 4 : 0);
    state.player.guard += g;
    events.push(`+${g} guard`);
    state.fx.push({ kind: "guard", who: "player", amount: g, ink: half.ink });
    if (half.keyword === "mend") {
      const heal = value * (hooks.has("mendDouble") ? 2 : 1);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
      events.push(`mend +${heal} HP`);
    }
    if (half.keyword === "venom") {
      const stacks = Math.max(1, Math.round(value / 3));
      state.rival.poison += stacks;
      events.push(`+${stacks} poison`);
    }
  };
  if (isStrike) strike(1); else guardUp();
  if (half.keyword === "echo") {
    events.push("echo!");
    if (isStrike) strike(hooks.has("fullEcho") ? 1 : 0.5); else guardUp();
  }
  if (half.keyword === "draw") {
    const n = hooks.has("drawDouble") ? 2 : 1;
    drawCards(state, n);
    events.push(`draw ${n}`);
  }
  if (half.keyword === "surge") {
    const n = hooks.has("surgeDouble") ? 2 : 1;
    state.player.energy += n;
    events.push(`+${n} energy`);
  }
  if (half.keyword === "mend" && isStrike) {
    const heal = value * (hooks.has("mendDouble") ? 2 : 1);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    events.push(`mend +${heal} HP`);
  }
  return events;
}

function maybeSplice(state) {
  if (state.tray.length < 2) return null;
  if (state.tray.length >= trayCapacity(state) || trayCapacity(state) === 2) {
    const [a, b] = state.tray.splice(0, 2);
    const card = makeSplicedCard(a, b, state.hooks);
    state.hand.push(card);
    state.splicesMade++;
    let note = card.resonance ? "RESONANCE +value" : card.clash ? "CLASH — draw" : "spliced";
    if (card.clash) drawCards(state, state.hooks.has("bigClash") ? 2 : 1);
    if (state.hooks.has("spliceHeal")) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 2);
    }
    state.log.push(`✂ ${a.from} + ${b.from} stitch into ${card.name} (${note}).`);
    state.fx.push({ kind: "splice", card });
    return card;
  }
  return null;
}

export function playWhole(state, handIdx) {
  const card = state.hand[handIdx];
  if (!card || state.over) return { ok: false, why: "no card" };
  const cost = wholeCost(state, card);
  if (state.player.energy < cost) return { ok: false, why: "not enough energy" };
  state.player.energy -= cost;
  state.hand.splice(handIdx, 1);
  const bonus = state.hooks.has("gildedWhole") ? 3 : 0;
  const left = { ...card.left, value: card.left.value + bonus };
  const right = { ...card.right, value: card.right.value + bonus };
  const ev = [...resolveHalf(state, left, { torn: false }), ...resolveHalf(state, right, { torn: false })];
  state.discard.push(card);
  state.cardsPlayed++;
  state.lastAction = { kind: "whole", card };
  state.log.push(`Played ${card.name} whole: ${ev.join(", ")}.`);
  checkOver(state);
  return { ok: true, events: ev };
}

export function tearCard(state, handIdx, side) {
  const card = state.hand[handIdx];
  if (!card || state.over) return { ok: false, why: "no card" };
  const cost = tearCost(state);
  if (state.player.energy < cost) return { ok: false, why: "not enough energy" };
  state.player.energy -= cost;
  state.hand.splice(handIdx, 1);
  const played = side === "left" ? card.left : card.right;
  const kept = side === "left" ? card.right : card.left;
  const ev = resolveHalf(state, played, { torn: true });
  state.tray.push({ ...kept });
  state.tearsThisTurn++;
  state.tearsThisDuel++;
  state.cardsPlayed++;
  state.lastAction = { kind: "tear", card, side };
  state.log.push(`✂ Tore ${card.name}: played ${side} (${ev.join(", ")}), ${kept.side} half to the tray.`);
  let spliced = null;
  if (state.hooks.has("instantFirst") && state.tearsThisDuel === 1 && state.tray.length === 1) {
    const c = CARDS[state.rng.int(CARDS.length)];
    state.tray.push({ ...c.right });
    state.log.push("First Tear Bell: a stranger's half joins the tray.");
  }
  spliced = maybeSplice(state);
  checkOver(state);
  return { ok: true, events: ev, spliced };
}

export function endTurn(state) {
  if (state.over) return;
  const intent = currentIntent(state);
  const staggerCut = state.rival.stagger > 0 ? 4 : 0;
  if (intent.kind === "hit") {
    let dmg = Math.max(0, intent.value - staggerCut);
    const absorbed = Math.min(state.player.guard, dmg);
    state.player.guard -= absorbed;
    dmg -= absorbed;
    state.player.hp -= dmg;
    state.fx.push({ kind: "hit", who: "player", amount: dmg });
    state.log.push(`${state.rival.name} hits for ${intent.value}${absorbed ? ` (${absorbed} guarded)` : ""}: you take ${dmg}.`);
    state.rival.charge = false;
  } else if (intent.kind === "guard") {
    state.rival.guard += intent.value;
    state.log.push(`${state.rival.name} guards +${intent.value}.`);
  } else if (intent.kind === "mend") {
    state.rival.hp = Math.min(state.rival.maxHp, state.rival.hp + intent.value);
    state.log.push(`${state.rival.name} mends ${intent.value} HP.`);
  } else if (intent.kind === "venom") {
    state.player.poison += intent.value;
    state.log.push(`${state.rival.name} poisons you (+${intent.value}).`);
  } else if (intent.kind === "curse") {
    state.discard.push(makeBlank());
    state.log.push(`${state.rival.name} stuffs a Torn Blank into your discard.`);
  } else if (intent.kind === "charge") {
    state.rival.charge = true;
    state.log.push(`${state.rival.name} charges — next hit doubles!`);
  }
  if (state.rival.stagger > 0 && state.hooks.has("staggerDelay")) {
    state.log.push("Stagger Stone: the rival's pattern slips a beat.");
  } else {
    state.rival.intentIdx++;
  }
  state.rival.stagger = 0;
  state.turn++;
  if (!checkOver(state)) startTurn(state);
}

export function checkOver(state) {
  if (state.rival.hp <= 0) { state.over = true; state.won = true; }
  else if (state.player.hp <= 0) {
    if (state.hooks.has("phoenix") && !state.phoenixUsed) {
      state.phoenixUsed = true;
      state.player.hp = 1;
      state.log.push("Paper Phoenix: you refuse to stay torn. 1 HP.");
      return false;
    }
    state.over = true; state.won = false;
  }
  return state.over;
}

export function describeIntent(intent) {
  switch (intent.kind) {
    case "hit": return `⚔ hit ${intent.value}`;
    case "guard": return `🛡 guard +${intent.value}`;
    case "mend": return `✚ mend ${intent.value}`;
    case "venom": return `☠ poison +${intent.value}`;
    case "curse": return `▭ stuff a Torn Blank`;
    case "charge": return `⚡ CHARGE (next hit ×2)`;
    default: return intent.kind;
  }
}

// A greedy hint search: scores every legal play this turn and names
// the best, so the hint log teaches the tear decision instead of
// hiding it. Pure estimate — never mutates state.
export function hintBestPlay(state) {
  let best = null;
  const consider = (score, text) => { if (!best || score > best.score) best = { score, text }; };
  state.hand.forEach((card, i) => {
    const lv = card.left.value, rv = card.right.value;
    const counterBonus = counters(card.left.ink, state.rival.guardInk) ? lv * 0.5 : 0;
    if (state.player.energy >= wholeCost(state, card)) {
      consider(lv + counterBonus + rv * 0.8, `Play ${card.name} WHOLE (${lv} strike + ${rv} guard)`);
    }
    if (state.player.energy >= tearCost(state)) {
      const spliceValue = state.tray.length === 1
        ? (state.tray[0].ink === card.right.ink ? 9 : 6) : 2;
      consider(lv + counterBonus + spliceValue, `TEAR ${card.name}: strike ${lv} now, tray the ${rv} guard half${state.tray.length === 1 ? " — it splices!" : ""}`);
      const guardNeed = currentIntent(state).kind === "hit" ? Math.min(rv, currentIntent(state).value) : rv * 0.4;
      consider(guardNeed + (state.tray.length === 1 ? 8 : 2), `TEAR ${card.name}: guard ${rv} now, tray the ${lv} strike half${state.tray.length === 1 ? " — it splices!" : ""}`);
    }
    void i;
  });
  return best;
}

// Greedy auto-player used by tests and the attract-mode demo.
export function autoPlayTurn(state) {
  let guard = 0;
  while (!state.over && guard++ < 30) {
    const hint = hintBestPlay(state);
    if (!hint || state.hand.length === 0) break;
    // find the card the hint named and do the named action
    let acted = false;
    for (let i = 0; i < state.hand.length && !acted; i++) {
      const card = state.hand[i];
      if (!hint.text.includes(card.name)) continue;
      if (hint.text.includes("WHOLE")) acted = playWhole(state, i).ok;
      else if (hint.text.includes("strike")) acted = tearCard(state, i, "left").ok;
      else acted = tearCard(state, i, "right").ok;
    }
    if (!acted) break;
    if (state.player.energy <= 0) break;
  }
  if (!state.over) endTurn(state);
}
export function autoPlayDuel(state, maxTurns = 60) {
  let t = 0;
  while (!state.over && t++ < maxTurns) autoPlayTurn(state);
  return state;
}
