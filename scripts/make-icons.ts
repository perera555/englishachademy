// Renders the crest to PNG app icons (public/app-icon-192.png, public/app-icon-512.png) for the PWA manifest.
// Uses a tiny built-in path rasteriser + pngjs (already installed with qrcode), so no image libraries are needed.
// Run: npx tsx scripts/make-icons.ts
import { writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { CREST } from "../lib/brand";

// Minimal scanline rasteriser for SVG paths made of M/L/C/Z commands.
type Pt = [number, number];
function flatten(d: string): Pt[][] {
  const toks = d.match(/[MLCZ]|-?\d*\.?\d+/g)!;
  const polys: Pt[][] = []; let cur: Pt[] = []; let i = 0; let p: Pt = [0, 0]; let cmd = "";
  const num = () => parseFloat(toks[i++]);
  while (i < toks.length) {
    if (/[MLCZ]/.test(toks[i])) cmd = toks[i++];
    if (cmd === "M") { if (cur.length) polys.push(cur); p = [num(), num()]; cur = [p]; cmd = "L"; }
    else if (cmd === "L") { p = [num(), num()]; cur.push(p); }
    else if (cmd === "C") {
      const c1: Pt = [num(), num()], c2: Pt = [num(), num()], e: Pt = [num(), num()];
      for (let t = 1; t <= 16; t++) {
        const s = t / 16, a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, dd = s ** 3;
        cur.push([a * p[0] + b * c1[0] + c * c2[0] + dd * e[0], a * p[1] + b * c1[1] + c * c2[1] + dd * e[1]]);
      }
      p = e;
    } else if (cmd === "Z") { if (cur.length) polys.push(cur); cur = []; }
  }
  if (cur.length) polys.push(cur);
  return polys;
}
function inside(polys: Pt[][], x: number, y: number) {
  let c = false;
  for (const poly of polys) for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const layers: [string, [number, number, number]][] = [
  [CREST.shield, [245, 158, 11]], [CREST.inner, [30, 58, 138]], [CREST.star, [245, 158, 11]],
  [CREST.bookLeft, [255, 255, 255]], [CREST.bookRight, [238, 242, 255]],
];
const flat = layers.map(([d, c]) => [flatten(d), c] as const);

for (const size of [192, 512]) {
  const png = new PNG({ width: size, height: size });
  const pad = size * 0.1, scale = (size - 2 * pad) / 140, ox = (size - 120 * scale) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let col: [number, number, number] = [247, 248, 251];
    // 2x2 supersampling for smoother edges
    const acc = [0, 0, 0];
    for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      col = [247, 248, 251];
      const u = (x + sx - ox) / scale, v = (y + sy - pad) / scale;
      for (const [polys, c] of flat) if (inside(polys, u, v)) col = c;
      acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2];
    }
    const idx = (size * y + x) << 2;
    png.data[idx] = acc[0] / 4; png.data[idx + 1] = acc[1] / 4; png.data[idx + 2] = acc[2] / 4; png.data[idx + 3] = 255;
  }
  writeFileSync(`public/app-icon-${size}.png`, PNG.sync.write(png));
  console.log(`public/app-icon-${size}.png`);
}
