// Procedural paper-and-ink art: no assets, no emoji in the artwork.
// A parchment tower interior, drifting torn scraps, ink vignettes for
// each suit, and twelve rival silhouettes drawn from body plans.
import { SUITS } from "./data-suits.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function drawTable(ctx, W, H, t, floor) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2a1e33"); g.addColorStop(0.55, "#3d2b3a"); g.addColorStop(1, "#241722");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // tower window arches with night sky
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 260, y = 36, w = 150, h = 250;
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, "#141c3a"); sky.addColorStop(1, "#3a2b57");
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 70);
    ctx.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 70);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(232,201,140,0.5)"; ctx.lineWidth = 3; ctx.stroke();
    // stars in the window
    ctx.fillStyle = "rgba(255,244,200,0.85)";
    for (let s = 0; s < 9; s++) {
      const sx = x + 14 + ((s * 47 + i * 31) % (w - 28));
      const sy = y + 22 + ((s * 61 + i * 17) % 150);
      const tw = 1.4 + Math.sin(t / 700 + s) * 0.7;
      ctx.beginPath(); ctx.arc(sx, sy, tw, 0, 7); ctx.fill();
    }
    // moon in the middle window
    if (i === 2) {
      ctx.fillStyle = "#f5e6b8";
      ctx.beginPath(); ctx.arc(x + w / 2, y + 78, 26, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a2450";
      ctx.beginPath(); ctx.arc(x + w / 2 + 12, y + 70, 22, 0, 7); ctx.fill();
    }
  }
  // the great table: green baize with a gold tear-line down the middle
  const tg = ctx.createLinearGradient(0, 300, 0, H);
  tg.addColorStop(0, "#274d3d"); tg.addColorStop(1, "#173327");
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(30, H); ctx.lineTo(150, 318); ctx.lineTo(W - 150, 318); ctx.lineTo(W - 30, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(212,175,55,0.65)"; ctx.lineWidth = 3; ctx.stroke();
  // jagged gold tear line across the table
  ctx.strokeStyle = "rgba(255,215,110,0.9)"; ctx.lineWidth = 3;
  ctx.beginPath();
  let y = 452;
  ctx.moveTo(60, y);
  for (let x = 60; x <= W - 60; x += 36) { y = 452 + ((x / 36) % 2 ? -9 : 9); ctx.lineTo(x, y); }
  ctx.stroke();
  // drifting torn scraps
  ctx.fillStyle = "rgba(245,236,214,0.5)";
  for (let i = 0; i < 14; i++) {
    const px = ((i * 173 + t / 28) % (W + 60)) - 30;
    const py = 90 + ((i * 97) % 420) + Math.sin(t / 900 + i * 2) * 12;
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(t / 1100 + i) * 0.7);
    ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  }
  if (floor !== undefined) {
    ctx.fillStyle = "rgba(255,240,200,0.16)";
    ctx.font = "700 190px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(String(floor + 1), W / 2, 300);
  }
}
export function drawInkVignette(ctx, ink, x, y, w, h, seed = 0) {
  const s = SUITS[ink];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.pale); g.addColorStop(1, s.color);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const cx = x + w / 2, cy = y + h / 2;
  if (ink === "ember") {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["#7c2410", "#e8542f", "#ffb03a"][i];
      const fw = w * (0.62 - i * 0.17), fh = h * (0.95 - i * 0.2);
      ctx.beginPath();
      ctx.moveTo(cx - fw / 2, y + h);
      ctx.quadraticCurveTo(cx - fw / 2, cy, cx + (i - 1) * 4, y + h - fh);
      ctx.quadraticCurveTo(cx + fw / 2, cy, cx + fw / 2, y + h);
      ctx.closePath(); ctx.fill();
    }
  } else if (ink === "tide") {
    for (let row = 0; row < 4; row++) {
      ctx.strokeStyle = row % 2 ? "#0d3d57" : "#eaf7ff";
      ctx.lineWidth = 4; ctx.beginPath();
      for (let px = 0; px <= w; px += 6) {
        const py = y + 12 + row * (h / 4) + Math.sin(px / 13 + row * 2 + seed) * 5;
        px === 0 ? ctx.moveTo(x + px, py) : ctx.lineTo(x + px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx, cy - 4, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#0d3d57";
    ctx.beginPath(); ctx.arc(cx + 3, cy - 6, 2.4, 0, 7); ctx.fill();
  } else if (ink === "thorn") {
    ctx.strokeStyle = "#17401f"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, y + h);
    ctx.quadraticCurveTo(cx - 16, cy, cx + 6, y + 8); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const ly = y + h - 10 - i * (h / 6.5), dir = i % 2 ? 1 : -1;
      ctx.fillStyle = i % 2 ? "#3d9b4f" : "#2c7a3c";
      ctx.beginPath();
      ctx.moveTo(cx, ly);
      ctx.quadraticCurveTo(cx + dir * w * 0.42, ly - 12, cx + dir * w * 0.46, ly + 4);
      ctx.quadraticCurveTo(cx + dir * w * 0.2, ly + 8, cx, ly + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#17401f";
      ctx.beginPath();
      ctx.moveTo(cx + dir * 4, ly - 4); ctx.lineTo(cx + dir * 16, ly - 16); ctx.lineTo(cx + dir * 10, ly + 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#e8546a";
    ctx.beginPath(); ctx.arc(cx + 6, y + 12, 7, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "#2c1c4d"; ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = "rgba(255,244,200,0.9)";
      ctx.beginPath();
      ctx.arc(x + ((i * 37 + seed * 13) % w), y + ((i * 53) % h), 1.8, 0, 7); ctx.fill();
    }
    drawStar(ctx, cx, cy, Math.min(w, h) * 0.34, "#ffd76a");
    drawStar(ctx, cx + w * 0.26, cy - h * 0.24, 8, "#e7dbff");
  }
  ctx.restore();
}
export function drawStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
// Twelve rival silhouettes from simple body plans: robe, head, and one
// unmistakable prop each, readable at thumbnail size.
export function drawRival(ctx, rival, x, y, scale, t) {
  const bob = Math.sin(t / 800) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(scale, scale);
  // aura
  const aura = ctx.createRadialGradient(0, -40, 8, 0, -40, 105);
  aura.addColorStop(0, rival.hue + "55"); aura.addColorStop(1, rival.hue + "00");
  ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -40, 105, 0, 7); ctx.fill();
  // robe
  ctx.fillStyle = rival.hue;
  ctx.beginPath();
  ctx.moveTo(-46, 78); ctx.quadraticCurveTo(-40, -28, -18, -52);
  ctx.lineTo(18, -52); ctx.quadraticCurveTo(40, -28, 46, 78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.moveTo(0, -52); ctx.lineTo(18, -52); ctx.quadraticCurveTo(40, -28, 46, 78); ctx.lineTo(0, 78);
  ctx.closePath(); ctx.fill();
  // head: a pale paper mask
  ctx.fillStyle = "#f3e9d2";
  ctx.beginPath(); ctx.ellipse(0, -72, 24, 29, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(90,60,30,0.6)"; ctx.lineWidth = 2; ctx.stroke();
  // eyes: ink slits, angrier for later rivals
  ctx.strokeStyle = "#241722"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-13, -78); ctx.lineTo(-4, -74); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -78); ctx.lineTo(4, -74); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -56); ctx.quadraticCurveTo(0, -52, 7, -56); ctx.stroke();
  const body = rival.body;
  ctx.lineWidth = 4;
  if (body === "pageboy") { // folded paper cap
    ctx.fillStyle = "#e8c98c";
    ctx.beginPath(); ctx.moveTo(-26, -92); ctx.lineTo(0, -122); ctx.lineTo(26, -92); ctx.closePath(); ctx.fill();
  } else if (body === "madame") { // annotation quill + spectacles
    ctx.strokeStyle = "#241722"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(-9, -73, 8, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(9, -73, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = "#c0392b";
    ctx.beginPath(); ctx.moveTo(34, -20); ctx.lineTo(58, -64); ctx.lineTo(46, -14); ctx.closePath(); ctx.fill();
  } else if (body === "captain") { // blotter hat + anchor
    ctx.fillStyle = "#17384a"; ctx.fillRect(-28, -104, 56, 14);
    ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(40, -6); ctx.lineTo(40, 44); ctx.stroke();
    ctx.beginPath(); ctx.arc(40, 44, 16, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (body === "index") { // tabbed crown of index cards
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = ["#e8542f", "#1f7fa8", "#3d9b4f", "#8a5fc0", "#d4af37"][i + 2];
      ctx.fillRect(i * 13 - 6, -118 + Math.abs(i) * 6, 12, 26);
    }
  } else if (body === "sister") { // staple halo
    ctx.strokeStyle = "#c0c8d0"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-22, -104); ctx.lineTo(-22, -122); ctx.lineTo(22, -122); ctx.lineTo(22, -104); ctx.stroke();
  } else if (body === "baron") { // redaction bars
    ctx.fillStyle = "#111";
    ctx.fillRect(-24, -84, 48, 12); ctx.fillRect(-18, -62, 36, 10);
  } else if (body === "cartographer") { // compass rose
    drawStar(ctx, 42, 6, 20, "#d4af37");
    ctx.strokeStyle = "#8a6d2f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(42, 6, 24, 0, 7); ctx.stroke();
  } else if (body === "widow") { // veil + rose
    ctx.fillStyle = "rgba(30,20,50,0.55)";
    ctx.beginPath(); ctx.ellipse(0, -70, 30, 40, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#8f1f3a"; ctx.beginPath(); ctx.arc(-34, 22, 10, 0, 7); ctx.fill();
  } else if (body === "general") { // guillotine blade
    ctx.fillStyle = "#c0c8d0";
    ctx.beginPath(); ctx.moveTo(30, -96); ctx.lineTo(66, -96); ctx.lineTo(66, -58); ctx.lineTo(30, -76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8f2f2f"; ctx.fillRect(-30, -108, 60, 12);
  } else if (body === "proofreader") { // red pencil + caret marks
    ctx.save(); ctx.translate(42, 10); ctx.rotate(0.6);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(-5, -44, 10, 66);
    ctx.fillStyle = "#f3e9d2";
    ctx.beginPath(); ctx.moveTo(-5, 22); ctx.lineTo(0, 38); ctx.lineTo(5, 22); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (body === "queen") { // quire crown
    ctx.fillStyle = "#d4af37";
    ctx.beginPath();
    ctx.moveTo(-26, -96); ctx.lineTo(-26, -122); ctx.lineTo(-12, -104); ctx.lineTo(0, -128);
    ctx.lineTo(12, -104); ctx.lineTo(26, -122); ctx.lineTo(26, -96); ctx.closePath(); ctx.fill();
    drawStar(ctx, 0, -108, 7, "#8f1f3a");
  } else { // the Untearable: a giant blank page with a gold seal
    ctx.fillStyle = "#f7f1de"; ctx.fillRect(-40, -128, 80, 108);
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 3; ctx.strokeRect(-40, -128, 80, 108);
    ctx.fillStyle = "#b8860b"; ctx.beginPath(); ctx.arc(0, -40, 15, 0, 7); ctx.fill();
    drawStar(ctx, 0, -40, 9, "#fff3c4");
    ctx.strokeStyle = "#241722"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-16, -92); ctx.lineTo(-5, -87); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -92); ctx.lineTo(5, -87); ctx.stroke();
  }
  ctx.restore();
}
export function drawHero(ctx, x, y, scale, t) {
  // The player: a small tear-witch with oversized scissors.
  const bob = Math.sin(t / 700 + 2) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(scale, scale);
  ctx.fillStyle = "#274d5d";
  ctx.beginPath();
  ctx.moveTo(-34, 66); ctx.quadraticCurveTo(-30, -20, -14, -42);
  ctx.lineTo(14, -42); ctx.quadraticCurveTo(30, -20, 34, 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f3e9d2";
  ctx.beginPath(); ctx.ellipse(0, -58, 19, 23, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#17384a";
  ctx.beginPath();
  ctx.moveTo(-30, -70); ctx.lineTo(6, -118); ctx.lineTo(30, -70);
  ctx.quadraticCurveTo(0, -58, -30, -70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd76a"; drawStar(ctx, 2, -92, 7, "#ffd76a");
  ctx.strokeStyle = "#241722"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-10, -62); ctx.lineTo(-3, -60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -62); ctx.lineTo(3, -60); ctx.stroke();
  // scissors
  ctx.save(); ctx.translate(38, 6); ctx.rotate(Math.sin(t / 500) * 0.14);
  ctx.strokeStyle = "#d8dee6"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, -26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(36, 16); ctx.stroke();
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(-10, -10, 8, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(-10, 12, 8, 0, 7); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
