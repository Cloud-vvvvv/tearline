// TEARLINE suits: four inks on a counter wheel. Each ink beats the next:
// Ember burns Tide dry, Tide drowns Thorn, Thorn roots out Star,
// Star outshines Ember. A strike whose ink counters the rival's guard
// ink pierces for half again as much; a splice of countering inks
// clashes and draws a card, a splice of matching inks resonates.
export const SUITS = {
  ember: { id: "ember", name: "Ember", glyph: "▲", color: "#e8542f", deep: "#7c2410", pale: "#ffd9c4", beats: "tide" },
  tide: { id: "tide", name: "Tide", glyph: "●", color: "#1f7fa8", deep: "#0d3d57", pale: "#c4ecff", beats: "thorn" },
  thorn: { id: "thorn", name: "Thorn", glyph: "◆", color: "#3d9b4f", deep: "#17401f", pale: "#d2f2c9", beats: "star" },
  star: { id: "star", name: "Star", glyph: "★", color: "#8a5fc0", deep: "#3c2560", pale: "#e7dbff", beats: "ember" },
};
export const SUIT_IDS = Object.keys(SUITS);
export function counters(a, b) { return SUITS[a] && SUITS[a].beats === b; }
export function suitName(id) { return SUITS[id] ? SUITS[id].name : id; }

// Keywords a half can carry. Left halves mostly strike, right halves
// mostly guard, but the best cards break that habit on purpose.
export const KEYWORDS = {
  none: { name: "", text: "" },
  pierce: { name: "Pierce", text: "ignores guard" },
  drain: { name: "Drain", text: "heal for half dealt" },
  venom: { name: "Venom", text: "adds poison stacks" },
  draw: { name: "Draw", text: "draw a card" },
  stun: { name: "Stagger", text: "rival intent weakens" },
  surge: { name: "Surge", text: "+1 energy" },
  ward: { name: "Ward", text: "guard carries over" },
  mend: { name: "Mend", text: "heal the value" },
  echo: { name: "Echo", text: "repeat at half value" },
  shatter: { name: "Shatter", text: "double vs guarding rival" },
  thirst: { name: "Thirst", text: "double vs poisoned rival" },
  gamble: { name: "Gamble", text: "0 to double, coin flip" },
};
export function keywordName(id) { return KEYWORDS[id] ? KEYWORDS[id].name : ""; }
export function keywordText(id) { return KEYWORDS[id] ? KEYWORDS[id].text : ""; }
