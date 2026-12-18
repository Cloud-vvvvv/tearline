// Twelve rivals climb the paper tower with you. Each has a guard ink
// (strike it with the countering ink to pierce), a portrait body plan,
// and an intent pattern the player can read and plan tears around.
// Intent kinds: hit (damage), guard (gains guard), mend (heals),
// venom (poison on you), curse (stuffs a Torn Blank into your deck),
// charge (next hit doubles).
export const RIVALS = [
  { name: "Pell the Pageboy", title: "who folds every corner", hp: 49, guardInk: "tide", body: "pageboy", hue: "#c98a4b",
    pattern: [["hit", 9], ["hit", 10], ["guard", 6]], taunt: "Mind the creases!" },
  { name: "Madame Margin", title: "annotator of other people's duels", hp: 61, guardInk: "thorn", body: "madame", hue: "#7a4b8f",
    pattern: [["hit", 10], ["venom", 2], ["hit", 11], ["guard", 7]], taunt: "I have notes on you." },
  { name: "Captain Blotter", title: "soaks up every spill", hp: 72, guardInk: "ember", body: "captain", hue: "#2f6f8f",
    pattern: [["guard", 9], ["hit", 11], ["hit", 12]], taunt: "Spill something. I dare you." },
  { name: "The Index", title: "alphabetical and unforgiving", hp: 81, guardInk: "star", body: "index", hue: "#4b5a6a",
    pattern: [["hit", 11], ["curse", 1], ["hit", 13], ["guard", 8]], taunt: "You are filed under: torn." },
  { name: "Sister Staple", title: "binds what you tear", hp: 90, guardInk: "tide", body: "sister", hue: "#8f4b5a",
    pattern: [["hit", 12], ["mend", 8], ["hit", 14], ["guard", 9]], taunt: "Nothing stays torn near me." },
  { name: "Baron Redact", title: "black bars where his heart was", hp: 99, guardInk: "thorn", body: "baron", hue: "#6a4a7a",
    pattern: [["curse", 1], ["hit", 13], ["charge", 0], ["hit", 11]], taunt: "████ your move." },
  { name: "The Cartographer", title: "maps the tear before it happens", hp: 107, guardInk: "ember", body: "cartographer", hue: "#4b8f6a",
    pattern: [["hit", 13], ["guard", 11], ["hit", 15], ["venom", 3]], taunt: "I drew your defeat to scale." },
  { name: "Widow Vellum", title: "married to the last page", hp: 119, guardInk: "star", body: "widow", hue: "#5a4b8f",
    pattern: [["venom", 3], ["hit", 14], ["mend", 10], ["hit", 16]], taunt: "Grief is just paper, darling." },
  { name: "General Guillotine", title: "the paper-cutter general", hp: 130, guardInk: "tide", body: "general", hue: "#8f2f2f",
    pattern: [["charge", 0], ["hit", 12], ["hit", 15], ["guard", 12]], taunt: "Edges down. Heads up." },
  { name: "The Proofreader", title: "finds the flaw in every line", hp: 139, guardInk: "thorn", body: "proofreader", hue: "#6a5a2f",
    pattern: [["hit", 15], ["curse", 1], ["hit", 16], ["guard", 13], ["venom", 3]], taunt: "Typo. Typo. Fatal typo." },
  { name: "Queen Quire", title: "sovereign of folded gatherings", hp: 157, guardInk: "ember", body: "queen", hue: "#b8860b",
    pattern: [["guard", 14], ["hit", 16], ["mend", 12], ["charge", 0], ["hit", 14]], taunt: "Kneel, loose leaf." },
  { name: "THE UNTEARABLE", title: "the page that refuses", hp: 186, guardInk: "star", body: "untearable", hue: "#e8e3d5",
    pattern: [["hit", 17], ["curse", 1], ["charge", 0], ["hit", 15], ["guard", 16], ["venom", 4]], taunt: "Tear me. I insist." },
];
export const RIVAL_COUNT = RIVALS.length;
export function rivalForFloor(floor, endless) {
  const base = RIVALS[Math.min(floor, RIVALS.length - 1)];
  if (!endless || floor < RIVALS.length) return { ...base };
  const laps = Math.floor(floor / RIVALS.length);
  const r = RIVALS[floor % RIVALS.length];
  return { ...r, name: r.name + " +" + laps, hp: Math.round(r.hp * (1 + laps * 0.55)) };
}
