/* ------------------------------------------------------------------
   The city as a physical place.

   The old build was a node graph you clicked through. This turns the
   same graph into ground you walk on: every location keeps its
   position, every connection between two locations becomes an actual
   street with width, and everything that is not street is building.

   So the map you explore on foot is the same city the strangers
   describe — their directions stay true.
------------------------------------------------------------------- */

import { NODES, EDGES } from "./city.js";

export const SCALE = 3.4;
export const W = Math.round(900 * SCALE);   // 3060
export const H = Math.round(620 * SCALE);   // 2108

export const ROAD_HALF = 38;   // streets are 76px across
export const PLAZA_R = 104;    // open ground at each landmark

export const WP = {};          // landmark id -> world position
for (const id in NODES) WP[id] = { x: NODES[id].x * SCALE, y: NODES[id].y * SCALE };

export const SEGS = EDGES.map(([a, b, mode, mins]) => ({
  a, b, mode, mins, p: WP[a], q: WP[b]
}));

/* ---------- geometry ---------- */

function distToSeg(x, y, p, q){
  const dx = q.x - p.x, dy = q.y - p.y;
  const L2 = dx * dx + dy * dy;
  let t = L2 ? ((x - p.x) * dx + (y - p.y) * dy) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = p.x + t * dx, cy = p.y + t * dy;
  return Math.hypot(x - cx, y - cy);
}

export function isOpen(x, y){
  if (x < 24 || y < 24 || x > W - 24 || y > H - 24) return false;
  for (const id in WP) if (Math.hypot(x - WP[id].x, y - WP[id].y) < PLAZA_R) return true;
  for (const s of SEGS) if (distToSeg(x, y, s.p, s.q) < ROAD_HALF) return true;
  return false;
}

/* Coarse lookup so collision and drawing never pay the full cost. */
export const CELL = 17;
export const GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
export const MASK = new Uint8Array(GW * GH);
for (let gy = 0; gy < GH; gy++)
  for (let gx = 0; gx < GW; gx++)
    MASK[gy * GW + gx] = isOpen(gx * CELL + CELL / 2, gy * CELL + CELL / 2) ? 1 : 0;

export function walkable(x, y){
  const gx = (x / CELL) | 0, gy = (y / CELL) | 0;
  if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return false;
  return MASK[gy * GW + gx] === 1;
}

/* ---------- buildings ---------- */
/* Anything that is not street becomes a block with a footprint, so the
   city reads as buildings with streets between them, not empty void. */

function rng(seed){
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const BUILDINGS = (() => {
  const out = [];
  const r = rng(20261222);
  const STEP = 104;
  for (let y = 40; y < H - 40; y += STEP){
    for (let x = 40; x < W - 40; x += STEP){
      const w = STEP - 16 - r() * 26, h = STEP - 16 - r() * 26;
      const bx = x + r() * 10, by = y + r() * 10;
      // keep a margin clear of the street so pavements read properly
      let clear = true;
      for (let i = 0; i <= 3 && clear; i++)
        for (let j = 0; j <= 3 && clear; j++)
          if (isOpen(bx + (w * i) / 3, by + (h * j) / 3)) clear = false;
      if (!clear) continue;
      const tone = 0.5 + r() * 0.5;
      out.push({ x: bx, y: by, w, h, tone, lit: r() < 0.55, seed: r() });
    }
  }
  return out;
})();

/* ---------- street furniture ---------- */
/* Small things that make a street look lived in. Placed on open ground
   away from the middle of the road. */

export const PROPS = (() => {
  const out = [];
  const r = rng(77711);
  for (const s of SEGS){
    const len = Math.hypot(s.q.x - s.p.x, s.q.y - s.p.y);
    const n = Math.max(2, Math.floor(len / 230));
    for (let i = 1; i <= n; i++){
      const t = i / (n + 1);
      const nx = -(s.q.y - s.p.y) / len, ny = (s.q.x - s.p.x) / len;
      const off = (ROAD_HALF - 9) * (r() < 0.5 ? -1 : 1);
      out.push({
        x: s.p.x + (s.q.x - s.p.x) * t + nx * off,
        y: s.p.y + (s.q.y - s.p.y) * t + ny * off,
        kind: r() < 0.62 ? "lamp" : "tree",
        seed: r()
      });
    }
  }
  return out;
})();

/* ---------- spawn ---------- */

export function nearestOpen(x, y){
  if (walkable(x, y)) return { x, y };
  for (let r = CELL; r < 420; r += CELL){
    for (let a = 0; a < 16; a++){
      const t = (a / 16) * Math.PI * 2;
      const nx = x + Math.cos(t) * r, ny = y + Math.sin(t) * r;
      if (walkable(nx, ny)) return { x: nx, y: ny };
    }
  }
  return { x, y };
}

/* Which landmark, if any, the player is standing in. */
export function placeAt(x, y){
  for (const id in WP)
    if (Math.hypot(x - WP[id].x, y - WP[id].y) < PLAZA_R) return id;
  return null;
}
