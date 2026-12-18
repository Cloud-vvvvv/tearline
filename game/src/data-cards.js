// The 96 named cards of TEARLINE. Every card is two halves stitched
// down a jagged tear line: a left half and a right half, each with its
// own ink, value and keyword. Play a card whole for both halves, or
// tear it: play one half now and send the other to the splice tray,
// where two torn halves stitch into a brand-new card.
//
// Tuple: [name, leftInk, leftValue, leftKeyword, rightInk, rightValue,
// rightKeyword, rarity]  rarity 0 common, 1 rare, 2 epic.
import { SUITS } from "./data-suits.js";

const RAW = [
  // --- starter-grade commons: honest numbers, clean tears ---
  ["Cinder Postcard", "ember", 5, "none", "tide", 4, "none", 0],
  ["Harbour Receipt", "tide", 4, "none", "thorn", 5, "none", 0],
  ["Hedge Warrant", "thorn", 5, "none", "star", 4, "none", 0],
  ["Starlit IOU", "star", 4, "none", "ember", 5, "none", 0],
  ["Kiln Ticket", "ember", 6, "none", "ember", 3, "none", 0],
  ["Tide Table", "tide", 3, "draw", "tide", 5, "none", 0],
  ["Bramble Permit", "thorn", 6, "none", "thorn", 3, "ward", 0],
  ["Comet Stub", "star", 6, "none", "star", 3, "none", 0],
  ["Ashen Menu", "ember", 4, "venom", "thorn", 4, "none", 0],
  ["Salt Invoice", "tide", 5, "none", "ember", 4, "none", 0],
  ["Orchard Deed", "thorn", 4, "mend", "tide", 4, "none", 0],
  ["Moonlit Ledger", "star", 5, "none", "thorn", 4, "draw", 0],
  ["Furnace Note", "ember", 7, "none", "tide", 2, "none", 0],
  ["Breakwater Bill", "tide", 2, "none", "tide", 7, "ward", 0],
  ["Thicket Summons", "thorn", 7, "none", "star", 2, "none", 0],
  ["Eclipse Coupon", "star", 2, "surge", "star", 6, "none", 0],
  ["Ember Bookmark", "ember", 3, "draw", "star", 5, "none", 0],
  ["Drowned Flyer", "tide", 6, "stun", "ember", 3, "none", 0],
  ["Vine Pressing", "thorn", 3, "venom", "thorn", 6, "none", 0],
  ["Aurora Scrap", "star", 5, "echo", "tide", 3, "none", 0],
  ["Coal Sketch", "ember", 8, "none", "thorn", 1, "none", 0],
  ["Foam Sketch", "tide", 1, "mend", "ember", 6, "none", 0],
  ["Root Sketch", "thorn", 8, "none", "ember", 1, "none", 0],
  ["Nova Sketch", "star", 1, "draw", "thorn", 6, "none", 0],
  // --- rares: keywords start arguing with each other ---
  ["Glassblower's Writ", "ember", 6, "pierce", "tide", 5, "none", 1],
  ["Leech Ferry Pass", "tide", 6, "drain", "thorn", 4, "none", 1],
  ["Widow's Trellis", "thorn", 5, "venom", "star", 6, "ward", 1],
  ["Cartographer's Oath", "star", 6, "draw", "ember", 5, "none", 1],
  ["Anvil Confession", "ember", 9, "shatter", "ember", 2, "none", 1],
  ["Undertow Contract", "tide", 7, "stun", "tide", 4, "draw", 1],
  ["Briar Confessional", "thorn", 7, "thirst", "tide", 3, "mend", 1],
  ["Meteor Alibi", "star", 9, "gamble", "star", 3, "none", 1],
  ["Phoenix Postage", "ember", 5, "echo", "star", 5, "surge", 1],
  ["Kraken Footnote", "tide", 8, "pierce", "ember", 4, "none", 1],
  ["Gallows Ivy", "thorn", 8, "drain", "thorn", 4, "venom", 1],
  ["Zodiac Subpoena", "star", 7, "stun", "thorn", 5, "none", 1],
  ["Magma Marginalia", "ember", 6, "venom", "tide", 6, "ward", 1],
  ["Whirlpool Addendum", "tide", 5, "echo", "star", 6, "none", 1],
  ["Hollow Oak Decree", "thorn", 6, "ward", "ember", 6, "none", 1],
  ["Pulsar Postscript", "star", 6, "surge", "tide", 5, "draw", 1],
  ["Salamander Visa", "ember", 7, "drain", "thorn", 5, "none", 1],
  ["Siren Setlist", "tide", 7, "gamble", "star", 4, "mend", 1],
  ["Mandrake Recital", "thorn", 6, "stun", "ember", 5, "venom", 1],
  ["Quasar Receipt", "star", 8, "pierce", "tide", 4, "none", 1],
  ["Crematorium Waltz", "ember", 8, "echo", "ember", 4, "none", 1],
  ["Abyssal Menu", "tide", 6, "thirst", "thorn", 6, "none", 1],
  ["Elderwood Ultimatum", "thorn", 9, "shatter", "star", 3, "none", 1],
  ["Supernova Syllabus", "star", 7, "echo", "ember", 4, "surge", 1],
  // --- epics: the cards drafts are remembered by ---
  ["The Tear Itself", "ember", 10, "pierce", "star", 8, "echo", 2],
  ["Leviathan's Bookmark", "tide", 11, "drain", "tide", 7, "ward", 2],
  ["Worldroot Warrant", "thorn", 11, "thirst", "thorn", 8, "mend", 2],
  ["Event Horizon IOU", "star", 12, "gamble", "ember", 6, "surge", 2],
  ["Dragon's Carbon Copy", "ember", 9, "echo", "tide", 7, "draw", 2],
  ["Tsunami Footnote", "tide", 10, "shatter", "star", 7, "stun", 2],
  ["Heartwood Confession", "thorn", 10, "drain", "ember", 7, "venom", 2],
  ["Galaxy's Loose Page", "star", 10, "draw", "thorn", 8, "ward", 2],
  ["Volcano Vellum", "ember", 13, "none", "ember", 5, "none", 2],
  ["Mariana Marginalia", "tide", 5, "mend", "tide", 13, "ward", 2],
  ["Yggdrasil Appendix", "thorn", 13, "none", "star", 5, "draw", 2],
  ["Big Bang Blotter", "star", 13, "pierce", "star", 5, "none", 2],
  // --- the splice-bait set: weak whole, glorious torn ---
  ["Half a Threat", "ember", 11, "none", "tide", 1, "none", 1],
  ["Half a Promise", "tide", 1, "none", "thorn", 11, "ward", 1],
  ["Half a Prophecy", "star", 11, "gamble", "ember", 1, "surge", 1],
  ["Half a Garden", "thorn", 1, "mend", "star", 11, "none", 1],
  ["Left-Handed Storm", "tide", 10, "echo", "ember", 2, "none", 1],
  ["Right-Handed Wall", "ember", 2, "none", "tide", 10, "ward", 1],
  ["Severed Signature", "star", 9, "pierce", "thorn", 2, "venom", 1],
  ["Orphaned Seal", "thorn", 2, "venom", "star", 9, "draw", 1],
  ["Torn Invitation", "ember", 8, "surge", "tide", 8, "none", 1],
  ["Split Decision", "tide", 8, "stun", "thorn", 8, "none", 1],
  ["Forked Tongue", "thorn", 8, "venom", "star", 8, "echo", 1],
  ["Double Exposure", "star", 8, "draw", "ember", 8, "drain", 1],
  // --- late commons that keep drafts honest ---
  ["Candle Audit", "ember", 5, "stun", "star", 4, "none", 0],
  ["Puddle Audit", "tide", 5, "mend", "ember", 4, "none", 0],
  ["Moss Audit", "thorn", 5, "ward", "tide", 4, "none", 0],
  ["Meteor Audit", "star", 5, "none", "thorn", 4, "surge", 0],
  ["Forge Lullaby", "ember", 6, "mend", "ember", 5, "none", 0],
  ["Harbour Lullaby", "tide", 6, "none", "tide", 5, "mend", 0],
  ["Forest Lullaby", "thorn", 6, "draw", "thorn", 5, "none", 0],
  ["Orbit Lullaby", "star", 6, "none", "star", 5, "draw", 0],
  ["Spark Manifesto", "ember", 7, "gamble", "tide", 4, "none", 0],
  ["Wave Manifesto", "tide", 7, "none", "thorn", 4, "stun", 0],
  ["Seed Manifesto", "thorn", 7, "venom", "star", 4, "none", 0],
  ["Star Manifesto", "star", 7, "echo", "ember", 4, "none", 0],
  ["Last Page, Ember", "ember", 9, "drain", "star", 2, "none", 1],
  ["Last Page, Tide", "tide", 9, "shatter", "ember", 2, "none", 1],
  ["Last Page, Thorn", "thorn", 9, "pierce", "tide", 2, "none", 1],
  ["Last Page, Star", "star", 9, "thirst", "thorn", 2, "none", 1],
  ["First Page, Ember", "ember", 2, "surge", "star", 9, "ward", 1],
  ["First Page, Tide", "tide", 2, "draw", "ember", 9, "none", 1],
  ["First Page, Thorn", "thorn", 2, "mend", "tide", 9, "ward", 1],
  ["First Page, Star", "star", 2, "venom", "thorn", 9, "echo", 1],
  ["Middle Page, Ember", "ember", 6, "shatter", "tide", 6, "mend", 1],
  ["Middle Page, Tide", "tide", 6, "drain", "thorn", 6, "ward", 1],
  ["Middle Page, Thorn", "thorn", 6, "echo", "star", 6, "venom", 1],
  ["Middle Page, Star", "star", 6, "stun", "ember", 6, "draw", 1],
];

export const CARDS = RAW.map((r, i) => ({
  id: i, name: r[0], rarity: r[7],
  left: { ink: r[1], value: r[2], keyword: r[3], side: "left", from: r[0] },
  right: { ink: r[4], value: r[5], keyword: r[6], side: "right", from: r[0] },
}));

export function cardById(id) { return CARDS[id]; }
export function halfLabel(half) {
  const s = SUITS[half.ink];
  return `${s.glyph} ${half.value}${half.keyword !== "none" ? " " + half.keyword : ""}`;
}
export function starterDeckIds() {
  // Ten honest commons: two of each ink leaning, two splice-bait.
  return [0, 1, 2, 3, 4, 5, 6, 7, 16, 17];
}
export function draftPool(rarityCap) {
  return CARDS.filter((c) => c.rarity <= rarityCap).map((c) => c.id);
}
export const CARD_COUNT = CARDS.length;
export const HALF_COUNT = CARDS.length * 2;
