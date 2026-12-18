// TEARLINE — tear every card in half: left half strikes, right half
// guards, torn halves splice into new cards. A complete card game:
// 96 named cards (192 halves), 12 rivals, 36 boons, 24 events,
// campaign / daily / endless / puzzle modes, hint search, full HUD.
import { CARDS, CARD_COUNT, HALF_COUNT, cardById } from "./data-cards.js";
import { SUITS, counters } from "./data-suits.js";
import { RIVALS } from "./data-rivals.js";
import { BOON_COUNT } from "./data-boons.js";
import { EVENT_COUNT } from "./data-events.js";
import { newDuel, playWhole, tearCard, endTurn, currentIntent, nextIntent, describeIntent, hintBestPlay, wholeCost, tearCost, makeCardInstance } from "./engine.js";
import { MODES, newCampaign, currentRival, draftChoices, boonChoices, eventChoice, applyBoon, applyEventEffect, afterDuel, PUZZLES } from "./campaign.js";
import { drawTable, drawRival, drawHero, roundRect, drawStar } from "./art.js";
import { drawCard, drawCardBack, drawTrayHalf, CARD_W, CARD_H } from "./cards-draw.js";
import { sfx, setMuted, isMuted } from "./sound.js";
import { stageShot } from "./shots.js";

const W = 1280, H = 720;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
let buttons = [];
let mouse = { x: 0, y: 0 };
let ui = { screen: "title", camp: null, duel: null, selected: -1, hint: "", message: "", choices: null, event: null, puzzle: null, help: false, fxText: [] };

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
}
addEventListener("resize", resize); resize();

function button(x, y, w, h, label, action, opts = {}) {
  buttons.push({ x, y, w, h, label, action, disabled: opts.disabled });
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? "rgba(60,52,72,0.85)" : hover ? (opts.color || "#8f6a10") : (opts.color || "#5a3a8f");
  if (opts.ghost) ctx.fillStyle = hover ? "rgba(255,238,194,0.22)" : "rgba(30,22,44,0.72)";
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = hover && !opts.disabled ? 3 : 1.6;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = opts.disabled ? "#9a8fa8" : "#ffeec2";
  ctx.font = `700 ${opts.font || 17}px Georgia, serif`; ctx.textAlign = "center";
  const lines = label.split("\n");
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h / 2 + 6 + (i - (lines.length - 1) / 2) * 20));
}
function text(str, x, y, font, color = "#ffeec2", align = "center") {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(24,17,36,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(212,175,55,0.75)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function hpBar(x, y, w, hp, maxHp, color, label) {
  ctx.fillStyle = "rgba(0,0,0,0.55)"; roundRect(ctx, x, y, w, 22, 8); ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  ctx.fillStyle = color; roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 18, 7); ctx.fill();
  text(`${label} ${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 16, "700 14px Georgia, serif", "#fff");
}

// ---------- game flow ----------
function startMode(mode) {
  sfx.click();
  if (mode === "puzzle") { ui.screen = "puzzles"; return; }
  ui.camp = newCampaign(mode);
  ui.puzzle = null;
  startDuel();
}
function startPuzzle(i) {
  const p = PUZZLES[i];
  ui.camp = newCampaign("puzzle", 1234 + i);
  ui.camp.hp = 40; ui.camp.maxHp = 40;
  ui.puzzle = { ...p, index: i };
  ui.duel = newDuel({
    deckIds: p.deckIds, rival: { ...p.rival }, playerHp: 40, playerMaxHp: 40,
    hooks: ui.camp.hooks, rng: ui.camp.rng,
  });
  ui.screen = "duel"; ui.selected = -1; ui.hint = p.hint;
  ui.message = `Win within ${p.turns} turns!`;
}
function startDuel() {
  const camp = ui.camp;
  ui.duel = newDuel({
    deckIds: camp.deckIds, extraCards: camp.extraCards.map(cloneCard),
    rival: currentRival(camp), playerHp: camp.hp, playerMaxHp: camp.maxHp,
    hooks: camp.hooks, rng: camp.rng, skipFirstIntent: camp.skipFirstIntent,
  });
  camp.skipFirstIntent = false;
  ui.screen = "duel"; ui.selected = -1; ui.hint = "";
  ui.message = `Floor ${camp.floor + 1}: ${ui.duel.rival.name} — ${ui.duel.rival.title}`;
}
function cloneCard(c) {
  return { ...c, left: { ...c.left }, right: { ...c.right } };
}
function duelFinished() {
  const camp = ui.camp, duel = ui.duel;
  if (ui.puzzle) {
    const wonInTime = duel.won && duel.turn <= ui.puzzle.turns + 1;
    ui.screen = "end";
    ui.endTitle = wonInTime ? "PUZZLE SOLVED!" : duel.won ? "Too slow…" : "TORN APART";
    ui.endLines = [
      `${ui.puzzle.name} — ${duel.won ? `won on turn ${duel.turn}` : "the rival still stands"}`,
      `Tears: ${duel.tearsThisDuel} · Splices: ${duel.splicesMade} · Damage: ${duel.damageDealt}`,
      ui.puzzle.hint,
    ];
    wonInTime ? sfx.win() : sfx.lose();
    return;
  }
  afterDuel(camp, duel);
  if (camp.over) {
    ui.screen = "end";
    ui.endTitle = camp.won ? "THE UNTEARABLE, TORN!" : "TORN APART";
    ui.endLines = camp.won
      ? [`You climbed all 12 floors and tore the page that refuses.`,
         `Score ${camp.score} · Tears ${camp.tears} · Splices ${camp.splices} · HP left ${camp.hp}`,
         `Deck ${camp.deckIds.length + camp.extraCards.length} cards · Boons ${camp.boons.length}`]
      : [`${duel.rival.name} keeps floor ${camp.floor + 1}. The tower refolds.`,
         `Floors cleared ${camp.wins} · Score ${camp.score} · Tears ${camp.tears} · Splices ${camp.splices}`,
         `Tip: tear early — the splice tray is a second hand.`];
    camp.won ? sfx.win() : sfx.lose();
    return;
  }
  sfx.win();
  // reward flow: draft a card, then boon on even floors, event on odd
  ui.choices = draftChoices(camp).map((id) => ({ kind: "card", id }));
  ui.screen = "draft";
  ui.message = `${duel.rival.name} is torn in two! Draft a card for your deck:`;
}
function afterDraft() {
  const camp = ui.camp;
  if (camp.floor % 2 === 0) {
    ui.choices = boonChoices(camp).map((b) => ({ kind: "boon", boon: b }));
    ui.screen = "boon";
    ui.message = "The tower offers a boon:";
  } else {
    ui.event = eventChoice(camp);
    ui.screen = "event";
  }
}
function resolveFollowUp(result) {
  if (typeof result === "string") { ui.message = result; startDuel(); return; }
  ui.message = result.text;
  if (result.followUp === "draft") {
    ui.choices = draftChoices(ui.camp).map((id) => ({ kind: "card", id }));
    ui.screen = "draft"; ui.afterChoice = () => startDuel();
  } else if (result.followUp === "boon") {
    ui.choices = boonChoices(ui.camp).map((b) => ({ kind: "boon", boon: b }));
    ui.screen = "boon"; ui.afterChoice = () => startDuel();
  } else if (result.followUp === "remove") {
    ui.screen = "remove"; ui.afterChoice = () => startDuel();
  }
}
function doPlay(kind) {
  const duel = ui.duel;
  if (ui.selected < 0 || !duel || duel.over) return;
  const before = duel.splicesMade;
  const r = kind === "whole" ? playWhole(duel, ui.selected)
    : tearCard(duel, ui.selected, kind === "left" ? "left" : "right");
  if (!r.ok) { ui.message = r.why === "not enough energy" ? "Not enough energy — tear for 1, whole costs 2." : r.why; return; }
  kind === "whole" ? sfx.whole() : sfx.tear();
  if (duel.splicesMade > before) setTimeout(() => sfx.splice(), 120);
  ui.selected = -1; ui.hint = "";
  ui.message = duel.log[duel.log.length - 1] || "";
  if (duel.over) setTimeout(duelFinished, 650);
}
function doEndTurn() {
  const duel = ui.duel;
  if (!duel || duel.over) return;
  endTurn(duel);
  sfx.hit();
  ui.selected = -1; ui.hint = "";
  ui.message = duel.log[duel.log.length - 1] || "";
  if (duel.over) setTimeout(duelFinished, 650);
}

// ---------- screens ----------
function drawTitle(t) {
  drawTable(ctx, W, H, t);
  // hero and rival face off behind the title, cards fanned between
  drawHero(ctx, 215, 330, 1.5, t);
  drawRival(ctx, RIVALS[11], 1065, 320, 1.45, t);
  const fan = [25, 26, 27, 24, 60];
  fan.forEach((id, i) => {
    drawCard(ctx, makeCardInstance(id), 430 + i * 92, 400 - Math.abs(i - 2) * -14, { rot: (i - 2) * 0.09, w: 132, h: 186 });
  });
  panel(240, 34, 800, 196, 0.82);
  text("✂  TEARLINE  ✂", W / 2, 118, "900 76px Georgia, serif", "#ffd76a");
  text("Tear every card in half: left half strikes, right half guards,", W / 2, 158, "italic 700 22px Georgia, serif");
  text("torn halves splice into brand-new cards.", W / 2, 186, "italic 700 22px Georgia, serif");
  text(`${CARD_COUNT} named cards · ${HALF_COUNT} halves · 12 rivals · ${BOON_COUNT} boons · ${EVENT_COUNT} events · 4 modes`,
    W / 2, 216, "700 16px Georgia, serif", "#c9b8e8");
  MODES.forEach((m, i) => {
    button(300 + (i % 2) * 360, 252 + Math.floor(i / 2) * 74, 340, 62,
      `${m.name}\n${m.text}`, () => startMode(m.id), { font: 13 });
  });
  button(520, 640, 240, 44, "How to play (H)", () => { ui.help = true; }, { ghost: true });
  text("Mouse + keyboard · 1-9 select · W whole · L/R tear · Space end turn · M mute",
    W / 2, 706, "600 14px Georgia, serif", "rgba(255,238,194,0.75)");
}
function drawHelp() {
  panel(290, 70, 700, 580, 0.94);
  text("HOW TO PLAY", W / 2, 122, "900 34px Georgia, serif", "#ffd76a");
  const lines = [
    "Every card is two halves split by a gold tear line.",
    "⚔ LEFT half strikes the rival.   🛡 RIGHT half guards you.",
    "",
    "PLAY WHOLE (2 energy): both halves fire at once.",
    "TEAR (1 energy): play ONE half now; the other half",
    "goes to the SPLICE TRAY. Two tray halves stitch into",
    "a brand-new card in your hand — free!",
    "",
    "Matching inks RESONATE (+3 to both halves).",
    "Countering inks CLASH (draw a card).",
    "Ink wheel: Ember ▶ Tide ▶ Thorn ▶ Star ▶ Ember.",
    "Strike with the ink that counters the rival's guard",
    "ink to pierce for half again as much damage.",
    "",
    "Read the rival's intent plate. Guard the big hits,",
    "tear on quiet turns, splice on loud ones.",
    "Win duels, draft cards and boons, climb 12 floors,",
    "and tear THE UNTEARABLE. Lose all HP and you fall.",
  ];
  lines.forEach((l, i) => text(l, W / 2, 166 + i * 27, "600 18px Georgia, serif"));
  button(540, 596, 200, 44, "Close (Esc)", () => { ui.help = false; });
}
function drawDuel(t) {
  const duel = ui.duel, camp = ui.camp;
  drawTable(ctx, W, H, t, camp ? camp.floor : 0);
  // top HUD bar
  panel(16, 12, 1248, 52, 0.82);
  const modeName = ui.puzzle ? ui.puzzle.name : `${MODES.find((m) => m.id === camp.mode).name} · Floor ${camp.floor + 1}${camp.mode === "endless" ? "" : " / 12"}`;
  text(modeName, 32, 45, "700 18px Georgia, serif", "#ffd76a", "left");
  text(`Turn ${duel.turn} · Tears ${duel.tearsThisDuel} · Splices ${duel.splicesMade} · Deck ${duel.deck.length} · Discard ${duel.discard.length}`,
    W / 2 + 60, 45, "700 16px Georgia, serif");
  button(1152, 20, 96, 36, isMuted() ? "♪ Off" : "♪ On", () => setMuted(!isMuted()), { ghost: true, font: 14 });

  // rival (top right of table) + intent plate
  drawRival(ctx, duel.rival, 655, 318, 1.15, t);
  panel(742, 76, 330, 92, 0.88);
  text(duel.rival.name, 907, 104, "900 21px Georgia, serif", "#ffd76a");
  text(duel.rival.title, 907, 126, "italic 600 13px Georgia, serif", "#c9b8e8");
  const gi = SUITS[duel.rival.guardInk];
  text(`Guard ink ${gi.glyph} ${gi.name} — strike with ${Object.values(SUITS).find((s) => s.beats === duel.rival.guardInk).glyph} to pierce`,
    907, 148, "700 13px Georgia, serif", gi.pale);
  hpBar(742, 174, 330, duel.rival.hp, duel.rival.maxHp, "#c0392b", "RIVAL HP");
  if (duel.rival.guard > 0) text(`🛡 guard ${duel.rival.guard}`, 520, 228, "700 15px Georgia, serif", "#a8d8ff");
  if (duel.rival.poison > 0) text(`☠ poison ${duel.rival.poison}`, 520, 252, "700 15px Georgia, serif", "#9be15d");
  // intent plate
  panel(1090, 76, 174, camp && camp.seeTwo ? 118 : 92, 0.92);
  text("INTENT", 1177, 100, "700 13px Georgia, serif", "#c9b8e8");
  text(describeIntent(currentIntent(duel)), 1177, 128, "900 17px Georgia, serif", "#ff9d7a");
  if (camp && camp.seeTwo) text(`then ${describeIntent(nextIntent(duel))}`, 1177, 156, "700 13px Georgia, serif", "#c9b8e8");
  text(`“${duel.rival.taunt}”`, 1177, camp && camp.seeTwo ? 182 : 154, "italic 600 12px Georgia, serif", "rgba(255,238,194,0.8)");

  // hero + player plate (left)
  drawHero(ctx, 205, 362, 1.25, t);
  panel(36, 76, 330, 92, 0.88);
  text("YOU — the Tear-Witch", 201, 104, "900 20px Georgia, serif", "#ffd76a");
  text(camp && camp.boons.length ? `Boons: ${camp.boons.map((b) => b.name).join(" · ").slice(0, 52)}` : "No boons yet — win duels to draft them",
    201, 128, "600 13px Georgia, serif", "#c9b8e8");
  text(`Energy ${"●".repeat(duel.player.energy)}${"○".repeat(Math.max(0, 3 - duel.player.energy))}  (${duel.player.energy})`,
    201, 150, "900 16px Georgia, serif", "#ffd76a");
  hpBar(36, 174, 330, duel.player.hp, duel.player.maxHp, "#3d9b4f", "YOUR HP");
  if (duel.player.guard > 0) text(`🛡 guard ${duel.player.guard}`, 201, 220, "700 15px Georgia, serif", "#a8d8ff");
  if (duel.player.poison > 0) text(`☠ poison ${duel.player.poison}`, 201, 240, "700 15px Georgia, serif", "#9be15d");

  // log (left, under hero)
  panel(24, 392, 300, 118, 0.72);
  text("DUEL LOG", 40, 414, "700 12px Georgia, serif", "#c9b8e8", "left");
  duel.log.slice(-4).forEach((l, i) => {
    text(l.length > 44 ? l.slice(0, 44) + "…" : l, 40, 436 + i * 19, "600 12.5px Georgia, serif", "rgba(255,238,194,0.9)", "left");
  });
  // deck + discard piles
  drawCardBack(ctx, 36, 528, 66, 92, `Deck ${duel.deck.length}`);
  drawCardBack(ctx, 118, 528, 66, 92, `Discard ${duel.discard.length}`);

  // splice tray (right)
  panel(1046, 392, 210, 150, 0.85);
  text("✂ SPLICE TRAY", 1151, 418, "900 16px Georgia, serif", "#ffd76a");
  text(duel.tray.length === 0 ? "Tear a card to start a splice" :
    duel.tray.length === 1 ? "One more half stitches a new card!" : "Stitching…",
    1151, 440, "600 12.5px Georgia, serif", "#c9b8e8");
  duel.tray.forEach((half, i) => drawTrayHalf(ctx, half, 1078 + i * 78, 448, 66, 88));
  if (duel.tray.length === 0) {
    ctx.strokeStyle = "rgba(255,215,110,0.5)"; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
    roundRect(ctx, 1078, 448, 66, 88, 8); ctx.stroke();
    roundRect(ctx, 1156, 448, 66, 88, 8); ctx.stroke();
    ctx.setLineDash([]);
    text("+", 1151, 502, "900 26px Georgia, serif", "rgba(255,215,110,0.7)");
  }

  // message + hint line
  panel(340, 392, 686, 44, 0.8);
  text(ui.hint || ui.message || "Select a card: play it whole, or tear it in half.",
    683, 420, "700 15.5px Georgia, serif", ui.hint ? "#9be15d" : "#ffeec2");

  // hand
  const n = duel.hand.length;
  const spacing = Math.min(158, 760 / Math.max(1, n));
  const startX = W / 2 - ((n - 1) * spacing) / 2 - CARD_W / 2;
  duel.hand.forEach((card, i) => {
    const x = startX + i * spacing, y = 468;
    const selected = ui.selected === i;
    const hover = mouse.x >= x && mouse.x <= x + CARD_W && mouse.y >= y && mouse.y <= y + CARD_H;
    drawCard(ctx, card, x, y, { selected, lift: selected ? 26 : hover ? 12 : 0, rot: (i - (n - 1) / 2) * 0.016 });
    text(String(i + 1), x + CARD_W / 2, y + CARD_H + 22, "700 13px Georgia, serif", "rgba(255,238,194,0.8)");
    buttons.push({ x, y: y - (selected ? 26 : 0), w: CARD_W, h: CARD_H, action: () => { ui.selected = selected ? -1 : i; sfx.click(); } });
  });

  // action buttons for the selected card
  if (ui.selected >= 0 && duel.hand[ui.selected]) {
    const card = duel.hand[ui.selected];
    const wc = wholeCost(duel, card), tc = tearCost(duel);
    button(356, 446 - 0, 0, 0, "", () => {}); buttons.pop(); // layout anchor no-op
    button(300, 356, 216, 34, `PLAY WHOLE · ${wc}⚡ (W)`, () => doPlay("whole"),
      { disabled: duel.player.energy < wc, color: "#8f6a10", font: 15 });
    button(528, 356, 216, 34, `✂ TEAR: STRIKE ${card.left.value} · ${tc}⚡ (L)`, () => doPlay("left"),
      { disabled: duel.player.energy < tc, color: "#a83a2f", font: 15 });
    button(756, 356, 216, 34, `✂ TEAR: GUARD ${card.right.value} · ${tc}⚡ (R)`, () => doPlay("right"),
      { disabled: duel.player.energy < tc, color: "#2f6f8f", font: 15 });
  }
  button(1058, 560, 196, 56, "END TURN ⏎\n(Space)", doEndTurn, { color: "#7c2410", font: 16 });
  button(1058, 626, 196, 44, "💡 Hint (H)", () => {
    const h = hintBestPlay(duel);
    ui.hint = h ? `Hint: ${h.text}` : "Hint: end the turn.";
    sfx.click();
  }, { ghost: true, font: 15 });
  button(24, 646, 160, 44, "Help (H?)", () => { ui.help = true; }, { ghost: true, font: 14 });
  if (duel.over) {
    panel(390, 250, 500, 120, 0.92);
    text(duel.won ? "RIVAL TORN IN TWO!" : "YOU ARE TORN APART", W / 2, 305, "900 36px Georgia, serif", duel.won ? "#9be15d" : "#ff9d7a");
    text(duel.won ? "Draft your reward…" : "The tower refolds…", W / 2, 340, "italic 700 18px Georgia, serif");
  }
}
function drawChoices(t, title) {
  drawTable(ctx, W, H, t, ui.camp ? ui.camp.floor : 0);
  panel(190, 60, 900, 92, 0.88);
  text(title, W / 2, 104, "900 32px Georgia, serif", "#ffd76a");
  text(ui.message, W / 2, 138, "700 17px Georgia, serif");
  const choices = ui.choices || [];
  const spacing = choices.length > 3 ? 250 : 300;
  const startX = W / 2 - ((choices.length - 1) * spacing) / 2;
  choices.forEach((choice, i) => {
    const cx = startX + i * spacing;
    if (choice.kind === "card") {
      const card = makeCardInstance(choice.id);
      drawCard(ctx, card, cx - 95, 210, { w: 190, h: 268 });
      const c = cardById(choice.id);
      text(c.rarity === 2 ? "★ EPIC" : c.rarity === 1 ? "◆ RARE" : "● COMMON",
        cx, 512, "900 16px Georgia, serif", c.rarity === 2 ? "#ffd76a" : "#c9b8e8");
      button(cx - 85, 532, 170, 48, `Take (${i + 1})`, () => {
        ui.camp.deckIds.push(choice.id); sfx.splice();
        if (ui.afterChoice) { const f = ui.afterChoice; ui.afterChoice = null; f(); }
        else afterDraft();
      });
    } else {
      panel(cx - 125, 210, 250, 268, 0.92);
      drawStar(ctx, cx, 272, 30, "#ffd76a");
      text(choice.boon.name, cx, 336, "900 20px Georgia, serif", "#ffd76a");
      wrapText(choice.boon.text, cx, 368, 216, 19, "600 15.5px Georgia, serif");
      button(cx - 85, 532, 170, 48, `Take (${i + 1})`, () => {
        applyBoon(ui.camp, choice.boon); sfx.splice();
        if (ui.afterChoice) { const f = ui.afterChoice; ui.afterChoice = null; f(); }
        else { ui.event = eventChoice(ui.camp); ui.screen = "event"; }
      });
    }
  });
  if (title.includes("Draft a card")) {
    button(520, 616, 240, 46, "Skip — heal 6 HP", () => {
      ui.camp.hp = Math.min(ui.camp.maxHp, ui.camp.hp + 6);
      if (ui.afterChoice) { const f = ui.afterChoice; ui.afterChoice = null; f(); }
      else afterDraft();
    }, { ghost: true });
  }
}
function wrapText(str, cx, y, maxW, lineH, font) {
  ctx.font = font; ctx.fillStyle = "#ffeec2"; ctx.textAlign = "center";
  const words = str.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW && line) { ctx.fillText(line, cx, yy); yy += lineH; line = w; }
    else line = line ? line + " " + w : w;
  }
  if (line) ctx.fillText(line, cx, yy);
}
function drawEvent(t) {
  drawTable(ctx, W, H, t, ui.camp.floor);
  drawHero(ctx, 240, 360, 1.5, t);
  panel(340, 110, 720, 300, 0.92);
  text(ui.event.name, 700, 172, "900 36px Georgia, serif", "#ffd76a");
  wrapText(ui.event.text, 700, 216, 620, 26, "italic 600 20px Georgia, serif");
  text(`Your HP ${ui.camp.hp} / ${ui.camp.maxHp} · Floor ${ui.camp.floor + 1} ahead: ${currentRival(ui.camp).name}`,
    700, 292, "700 16px Georgia, serif", "#c9b8e8");
  ui.event.choices.forEach((choice, i) => {
    button(430, 448 + i * 76, 540, 60, `${choice.label}  (${i + 1})`, () => {
      sfx.click();
      resolveFollowUp(applyEventEffect(ui.camp, choice.effect));
    }, { font: 18 });
  });
}
function drawRemove(t) {
  drawTable(ctx, W, H, t, ui.camp.floor);
  panel(240, 48, 800, 84, 0.88);
  text("Remove a card from your deck", W / 2, 92, "900 30px Georgia, serif", "#ffd76a");
  text(ui.message, W / 2, 120, "700 15px Georgia, serif");
  const ids = ui.camp.deckIds.slice(0, 12);
  ids.forEach((id, i) => {
    const x = 120 + (i % 6) * 178, y = 170 + Math.floor(i / 6) * 250;
    drawCard(ctx, makeCardInstance(id), x, y, { w: 150, h: 212 });
    buttons.push({ x, y, w: 150, h: 212, action: () => {
      ui.camp.deckIds.splice(ui.camp.deckIds.indexOf(id), 1);
      sfx.tear();
      if (ui.afterChoice) { const f = ui.afterChoice; ui.afterChoice = null; f(); }
    } });
  });
}
function drawPuzzles(t) {
  drawTable(ctx, W, H, t);
  panel(240, 40, 800, 96, 0.88);
  text("PUZZLE DUELS", W / 2, 88, "900 38px Georgia, serif", "#ffd76a");
  text("Fixed hands, fixed rivals. Win inside the turn limit — tearing is the answer.",
    W / 2, 122, "700 16px Georgia, serif");
  PUZZLES.forEach((p, i) => {
    const x = 110 + (i % 4) * 278, y = 180 + Math.floor(i / 4) * 130;
    button(x, y, 256, 108, `${p.name}\nRival HP ${p.rival.hp} · win in ${p.turns} turns`,
      () => startPuzzle(i), { font: 15 });
  });
  button(520, 620, 240, 48, "Back", () => { ui.screen = "title"; }, { ghost: true });
}
function drawEnd(t) {
  drawTable(ctx, W, H, t);
  const won = ui.endTitle.includes("TORN!") || ui.endTitle.includes("SOLVED");
  if (won) { drawHero(ctx, W / 2, 452, 1.7, t); }
  else { drawRival(ctx, ui.duel ? ui.duel.rival : RIVALS[11], W / 2, 452, 1.6, t); }
  // confetti scraps for a win, grey rain for a loss
  for (let i = 0; i < 40; i++) {
    const px = (i * 137 + t / (won ? 9 : 22)) % W;
    const py = (i * 89 + t / (won ? 6 : 10)) % H;
    ctx.fillStyle = won ? ["#ffd76a", "#e8542f", "#1f7fa8", "#3d9b4f", "#8a5fc0"][i % 5] : "rgba(180,180,200,0.5)";
    ctx.save(); ctx.translate(px, py); ctx.rotate(i + t / 600);
    ctx.fillRect(-6, -3, 12, 6); ctx.restore();
  }
  panel(290, 84, 700, 190, 0.9);
  text(won ? "★ WIN ★" : "✂ LOSS ✂", W / 2, 140, "900 26px Georgia, serif", won ? "#9be15d" : "#ff9d7a");
  text(ui.endTitle, W / 2, 192, "900 44px Georgia, serif", "#ffd76a");
  (ui.endLines || []).forEach((l, i) => text(l, W / 2, 232 + i * 26, "700 16.5px Georgia, serif"));
  button(400, 560, 220, 56, "Play again", () => startMode(ui.camp ? ui.camp.mode : "campaign"), { color: "#8f6a10" });
  button(660, 560, 220, 56, "Title screen", () => { ui.screen = "title"; }, { ghost: true });
}

// ---------- input ----------
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * W;
  mouse.y = ((e.clientY - r.top) / r.height) * H;
});
canvas.addEventListener("click", () => {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (!b.disabled && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
      b.action(); return;
    }
  }
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "m") { setMuted(!isMuted()); return; }
  if (k === "escape") { ui.help = false; ui.selected = -1; return; }
  if (ui.help) return;
  if (k === "h" && ui.screen === "title") { ui.help = true; return; }
  if (ui.screen === "duel") {
    if (k >= "1" && k <= "9") { const i = Number(k) - 1; if (ui.duel.hand[i]) ui.selected = i; }
    else if (k === "w") doPlay("whole");
    else if (k === "l") doPlay("left");
    else if (k === "r") doPlay("right");
    else if (k === " " || k === "enter") { e.preventDefault(); doEndTurn(); }
    else if (k === "h") { const h = hintBestPlay(ui.duel); ui.hint = h ? `Hint: ${h.text}` : "Hint: end the turn."; }
  } else if ((ui.screen === "draft" || ui.screen === "boon") && k >= "1" && k <= "4") {
    const b = buttons[Number(k) - 1]; if (b) b.action();
  } else if (ui.screen === "event" && (k === "1" || k === "2")) {
    const b = buttons[Number(k) - 1]; if (b) b.action();
  } else if (ui.screen === "title" && k >= "1" && k <= "4") {
    startMode(MODES[Number(k) - 1].id);
  }
});

// ---------- main loop ----------
function frame(t) {
  buttons = [];
  if (ui.screen === "title") drawTitle(t);
  else if (ui.screen === "duel") drawDuel(t);
  else if (ui.screen === "draft") drawChoices(t, "✂ Draft a card");
  else if (ui.screen === "boon") drawChoices(t, "★ Choose a boon");
  else if (ui.screen === "event") drawEvent(t);
  else if (ui.screen === "remove") drawRemove(t);
  else if (ui.screen === "puzzles") drawPuzzles(t);
  else if (ui.screen === "end") drawEnd(t);
  if (ui.help) drawHelp();
  if (statusEl) {
    statusEl.textContent = ui.screen === "duel" && ui.duel
      ? `TEARLINE duel vs ${ui.duel.rival.name}. Your HP ${ui.duel.player.hp}, rival HP ${ui.duel.rival.hp}, energy ${ui.duel.player.energy}, hand ${ui.duel.hand.length} cards.`
      : `TEARLINE ${ui.screen} screen.`;
  }
  requestAnimationFrame(frame);
}
// Screenshot staging (?shot=1..4) builds real mid-game states.
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(Number(shot), { ui, startMode, startDuel, drawCardInstance: makeCardInstance });
requestAnimationFrame(frame);
export { ui, startMode };
