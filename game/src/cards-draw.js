// Drawing a TEARLINE card: two illustrated halves split by a jagged
// gold tear line. Left half strikes, right half guards; both values,
// inks and keywords stay readable at thumbnail size.
import { SUITS, keywordName } from "./data-suits.js";
import { roundRect, drawInkVignette } from "./art.js";

export const CARD_W = 150, CARD_H = 212;

function halfPath(ctx, x, y, w, h, side) {
  const mid = x + w / 2;
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(x + 10, y); ctx.lineTo(mid, y);
    for (let i = 1; i <= 8; i++) ctx.lineTo(mid + (i % 2 ? -6 : 6), y + (h * i) / 8);
    ctx.lineTo(x + 10, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 10);
    ctx.lineTo(x, y + 10); ctx.quadraticCurveTo(x, y, x + 10, y);
  } else {
    ctx.moveTo(mid, y); ctx.lineTo(x + w - 10, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + 10);
    ctx.lineTo(x + w, y + h - 10); ctx.quadraticCurveTo(x + w, y + h, x + w - 10, y + h);
    ctx.lineTo(mid, y + h);
    for (let i = 7; i >= 0; i--) ctx.lineTo(mid + (i % 2 ? -6 : 6), y + (h * i) / 8);
  }
  ctx.closePath();
}
function drawHalf(ctx, half, x, y, w, h, label) {
  const s = SUITS[half.ink];
  ctx.save();
  halfPath(ctx, x, y, w, h, half.side);
  ctx.clip();
  ctx.fillStyle = "#f7f1de"; ctx.fillRect(x, y, w, h);
  const hx = half.side === "left" ? x : x + w / 2;
  drawInkVignette(ctx, half.ink, hx + 5, y + 34, w / 2 - 10, 74, half.value);
  ctx.fillStyle = s.deep;
  ctx.fillRect(hx, y, w / 2, 30);
  ctx.fillStyle = "#fff";
  ctx.font = "700 11px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(label, hx + w / 4, y + 13);
  ctx.font = "700 13px Georgia, serif";
  ctx.fillText(`${s.glyph} ${s.name}`, hx + w / 4, y + 27);
  // the big value
  ctx.fillStyle = s.deep;
  ctx.font = "900 44px Georgia, serif";
  ctx.fillText(String(half.value), hx + w / 4, y + 152);
  const kw = keywordName(half.keyword);
  if (kw) {
    ctx.fillStyle = s.color;
    roundRect(ctx, hx + 6, y + 160, w / 2 - 12, 20, 9); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 11px Georgia, serif";
    ctx.fillText(kw.toUpperCase(), hx + w / 4, y + 174);
  }
  ctx.restore();
  ctx.save();
  halfPath(ctx, x, y, w, h, half.side);
  ctx.strokeStyle = s.deep; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
}
export function drawCard(ctx, card, x, y, opts = {}) {
  const w = opts.w || CARD_W, h = opts.h || CARD_H;
  const lift = opts.lift || 0;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 - lift);
  ctx.rotate(opts.rot || 0);
  ctx.translate(-w / 2, -h / 2);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  roundRect(ctx, 4, 7, w, h, 12); ctx.fill();
  drawHalf(ctx, card.left, 0, 0, w, h, "⚔ STRIKE");
  drawHalf(ctx, card.right, 0, 0, w, h, "🛡 GUARD");
  // jagged gold tear line, the game's signature
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(w / 2, 2);
  for (let i = 1; i <= 8; i++) ctx.lineTo(w / 2 + (i % 2 ? -6 : 6), (h * i) / 8);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#d4af37";
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a2b10"; ctx.font = "900 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("✂", w / 2, h / 2 + 5);
  // name banner
  ctx.fillStyle = card.spliced ? "#5a3a8f" : card.rarity === 2 ? "#8f6a10" : "#2c2438";
  roundRect(ctx, 6, h - 30, w - 12, 24, 8); ctx.fill();
  ctx.fillStyle = "#ffeec2";
  ctx.font = `700 ${card.name.length > 18 ? 11 : 13}px Georgia, serif`;
  ctx.fillText(card.name, w / 2, h - 14);
  if (opts.dim) { ctx.fillStyle = "rgba(20,14,28,0.45)"; roundRect(ctx, 0, 0, w, h, 12); ctx.fill(); }
  if (opts.selected) {
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 4;
    roundRect(ctx, -3, -3, w + 6, h + 6, 14); ctx.stroke();
  }
  ctx.restore();
}
export function drawCardBack(ctx, x, y, w = 74, h = 104, label = "") {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)"; roundRect(ctx, x + 3, y + 5, w, h, 9); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "#3c2560"); g.addColorStop(1, "#1d1433");
  ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 2; roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,215,110,0.9)"; ctx.setLineDash([5, 4]); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 8);
  for (let i = 1; i <= 6; i++) ctx.lineTo(x + w / 2 + (i % 2 ? -4 : 4), y + 8 + ((h - 16) * i) / 6);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#ffd76a"; ctx.font = "900 20px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("✂", x + w / 2, y + h / 2 + 7);
  if (label) {
    ctx.fillStyle = "#ffeec2"; ctx.font = "700 13px Georgia, serif";
    ctx.fillText(label, x + w / 2, y + h + 18);
  }
  ctx.restore();
}
export function drawTrayHalf(ctx, half, x, y, w = 66, h = 96) {
  // A torn half waiting in the splice tray: one illustrated side,
  // one ragged edge.
  const s = SUITS[half.ink];
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)"; roundRect(ctx, x + 3, y + 5, w, h, 8); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, y); ctx.lineTo(x + w - 8, y);
  for (let i = 1; i <= 6; i++) ctx.lineTo(x + w - 8 + (i % 2 ? 5 : -3), y + (h * i) / 6);
  ctx.lineTo(x + 8, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 8);
  ctx.lineTo(x, y + 8); ctx.quadraticCurveTo(x, y, x + 8, y);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = "#f7f1de"; ctx.fillRect(x, y, w, h);
  drawInkVignette(ctx, half.ink, x + 4, y + 22, w - 10, 38, half.value);
  ctx.fillStyle = s.deep; ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = "#fff"; ctx.font = "700 10px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(`${s.glyph} ${half.side === "left" ? "STRIKE" : "GUARD"}`, x + w / 2, y + 14);
  ctx.fillStyle = s.deep; ctx.font = "900 30px Georgia, serif";
  ctx.fillText(String(half.value), x + w / 2, y + h - 12);
  ctx.restore();
}
