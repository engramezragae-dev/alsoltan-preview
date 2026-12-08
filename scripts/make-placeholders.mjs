// Generates the demo placeholder artwork: abstract architectural elevations,
// clearly marked as demo data. No stock photos, no licensing questions.
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "demo");
fs.mkdirSync(OUT, { recursive: true });

function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const PALETTES = [
  { bg: "#F4EFE4", ink: "#1B1A16", line: "#A9863F", fill: "#E4DCCB", accent: "#6B7052" },
  { bg: "#EDE7DA", ink: "#191814", line: "#B08F45", fill: "#DCD3C0", accent: "#5E6349" },
  { bg: "#F7F3EA", ink: "#221F1A", line: "#9C7C39", fill: "#E8E0D0", accent: "#7A6A4A" },
];

function building(seed) {
  const r = rng(seed);
  const p = PALETTES[seed % PALETTES.length];
  const W = 1200;
  const H = 900;
  const floors = 4 + Math.floor(r() * 4);
  const cols = 3 + Math.floor(r() * 3);
  const marginX = 120;
  const baseY = 760;
  const buildW = W - marginX * 2;
  const buildH = 420 + Math.floor(r() * 120);
  const topY = baseY - buildH;
  const cellW = buildW / cols;
  const cellH = buildH / floors;

  let s = "";
  s += `<rect width="${W}" height="${H}" fill="${p.bg}"/>`;
  // sky rule + sun rays
  s += `<g stroke="${p.line}" stroke-width="2" opacity="0.55">`;
  for (let i = 0; i < 18; i++) {
    const a = (-Math.PI / 2) + (i - 9) * 0.09;
    const cx = 170, cy = 150;
    s += `<line x1="${cx + Math.cos(a) * 46}" y1="${cy + Math.sin(a) * 46}" x2="${cx + Math.cos(a) * 74}" y2="${cy + Math.sin(a) * 74}"/>`;
  }
  s += `</g>`;
  s += `<circle cx="170" cy="150" r="34" fill="none" stroke="${p.line}" stroke-width="2" opacity="0.7"/>`;
  s += `<line x1="0" y1="${baseY}" x2="${W}" y2="${baseY}" stroke="${p.ink}" stroke-width="3" opacity="0.8"/>`;
  // facade block
  s += `<rect x="${marginX}" y="${topY}" width="${buildW}" height="${buildH}" fill="${p.fill}" stroke="${p.ink}" stroke-width="3"/>`;
  // cornice
  s += `<rect x="${marginX - 18}" y="${topY - 26}" width="${buildW + 36}" height="26" fill="${p.ink}" opacity="0.85"/>`;
  // windows + balconies
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const x = marginX + c * cellW + cellW * 0.22;
      const y = topY + f * cellH + cellH * 0.2;
      const w = cellW * 0.56;
      const h = cellH * 0.46;
      const lit = r() > 0.72;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${lit ? p.line : p.bg}" opacity="${lit ? 0.35 : 0.95}" stroke="${p.ink}" stroke-width="2"/>`;
      s += `<line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="${p.ink}" stroke-width="1.5" opacity="0.7"/>`;
      if (r() > 0.6) {
        s += `<line x1="${x - 10}" y1="${y + h + 12}" x2="${x + w + 10}" y2="${y + h + 12}" stroke="${p.accent}" stroke-width="3"/>`;
        s += `<line x1="${x - 10}" y1="${y + h + 12}" x2="${x - 10}" y2="${y + h + 34}" stroke="${p.accent}" stroke-width="3"/>`;
        s += `<line x1="${x + w + 10}" y1="${y + h + 12}" x2="${x + w + 10}" y2="${y + h + 34}" stroke="${p.accent}" stroke-width="3"/>`;
      }
    }
  }
  // entrance
  s += `<rect x="${W / 2 - 42}" y="${baseY - 96}" width="84" height="96" fill="${p.ink}" opacity="0.85"/>`;
  s += `<rect x="${W / 2 - 30}" y="${baseY - 82}" width="60" height="82" fill="${p.line}" opacity="0.5"/>`;
  // caption band
  s += `<rect x="0" y="${H - 74}" width="${W}" height="74" fill="${p.bg}" opacity="0.96"/>`;
  s += `<line x1="0" y1="${H - 74}" x2="${W}" y2="${H - 74}" stroke="${p.ink}" stroke-width="2" opacity="0.25"/>`;
  s += `<text x="${W - 40}" y="${H - 30}" text-anchor="end" font-family="Georgia, serif" font-size="26" fill="${p.ink}" opacity="0.62">DEMO · بيانات تجريبية</text>`;
  s += `<text x="40" y="${H - 30}" font-family="Georgia, serif" font-size="24" fill="${p.ink}" opacity="0.5">AL SOLTAN · السلطان العقاري</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Demo placeholder illustration">${s}</svg>`;
}

for (let i = 1; i <= 12; i++) {
  fs.writeFileSync(path.join(OUT, `b${i}.svg`), building(i * 7 + 3));
}
console.log("placeholders written:", fs.readdirSync(OUT).length);
