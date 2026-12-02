"use strict";
// Flower catalogue, painted petal textures and 3D geometry. No libraries.

// ─── Helpers ───────────────────────────────────────────────────────────────
const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a,s) => [a[0]*s, a[1]*s, a[2]*s];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => { const l = Math.hypot(a[0],a[1],a[2]) || 1; return mul(a, 1/l); };
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const lerp = (a,b,t) => a + (b-a)*t;
const bez = (p0,p1,p2,p3,t) => { const s = 1-t; return [0,1,2].map(i => s*s*s*p0[i] + 3*s*s*t*p1[i] + 3*s*t*t*p2[i] + t*t*t*p3[i]); };
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16) / 255);
const rgba = (h, a) => `rgba(${[1,3,5].map(i => parseInt(h.slice(i, i+2), 16)).join(",")},${a})`;

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jit = s => (rnd() - 0.5) * s;

function frame(dir, roll) {
  const n = norm(dir);
  let u = norm(cross([0,1,0], n));
  if (Math.abs(n[1]) > 0.985) u = [1,0,0];
  const v = cross(n, u), c = Math.cos(roll), s = Math.sin(roll);
  return { n, u: add(mul(u,c), mul(v,s)), v: add(mul(v,c), mul(u,-s)) };
}
// radial and sideways unit vectors at angle a around a flower's axis
const spoke = (F, a) => ({ out: add(mul(F.u, Math.cos(a)), mul(F.v, Math.sin(a))), side: add(mul(F.u, -Math.sin(a)), mul(F.v, Math.cos(a))) });
const local = (F, x, y, z) => add(F.c, mul(add(mul(F.u, x), add(mul(F.v, y), mul(F.n, z))), F.R));

// ─── Catalogue ─────────────────────────────────────────────────────────────
const lilyAnther = { anther: "#a8340c", antherTip: "#e8741a", filament: "#cfe58a", filamentTip: "#ffd9c8", stigma: "#8c2440" };
const TYPES = [
  { id: "crimson", name: "Crimson Lily", kind: "lily", size: 1.0, accent: "#ff1f5e", ...lilyAnther, anther: "#9e2400", antherTip: "#ffa812", filament: "#e4e58a", filamentTip: "#ffc9c0", papillae: "#5a0016",
    petal: { stops: [[0,"#cccc66"],[.2,"#a8062c"],[.42,"#c4063a"],[.72,"#e30845"],[1,"#ff3d78"]], margin: ["#ff9cb8", .18], guide: ["#eddb33", .46], midrib: ["#8a0020", .7], spots: ["#4a0010", 80], vein: "#76001c" } },
  { id: "stargazer", name: "Stargazer Lily", kind: "lily", size: 1.0, accent: "#ff4d86", ...lilyAnther, papillae: "#8e0b38",
    petal: { stops: [[0,"#dbe96a"],[.16,"#f7b8c4"],[.34,"#dd1558"],[.7,"#ef3a76"],[1,"#ff86ac"]], margin: ["#fff1f5", .52], guide: ["#e6ee58", .46], midrib: ["#9c0434", .75], spots: ["#74032b", 85], vein: "#8f0535" } },
  { id: "pink", name: "Pink Lily", kind: "lily", size: 1.0, accent: "#ff9cc4", ...lilyAnther, papillae: "#d4487c",
    petal: { stops: [[0,"#d6e978"],[.2,"#fff1ef"],[.45,"#f58db4"],[.75,"#f9a8c6"],[1,"#ec6a9d"]], margin: ["#fff7fa", .5], guide: ["#d2e75c", .5], midrib: ["#d8467f", .6], spots: ["#b01f57", 55], vein: "#cf4a80" } },
  { id: "white", name: "White Lily", kind: "lily", size: 1.0, accent: "#fff6dd", ...lilyAnther, anther: "#8a3310", antherTip: "#d9781c",
    petal: { stops: [[0,"#b9d94c"],[.18,"#e9f2b6"],[.42,"#fffdf4"],[.8,"#ffffff"],[1,"#f7f6ee"]], margin: ["#ffffff", .3], guide: ["#bcdc4a", .6], midrib: ["#c9dd8c", .65], spots: null, vein: "#b7c39a" } },
  { id: "tiger", name: "Tiger Lily", kind: "lily", size: 1.0, accent: "#ff9a2e", ...lilyAnther, anther: "#6e1d08", antherTip: "#a63a10", filament: "#ffb35c", filamentTip: "#ff8a3c", papillae: "#6b1500", recurve: 1.35,
    petal: { stops: [[0,"#e8b928"],[.25,"#ff9a12"],[.55,"#ff6a08"],[1,"#f24d05"]], margin: ["#ffb347", .3], guide: ["#ffd23a", .42], midrib: ["#c93500", .55], spots: ["#33060a", 95], vein: "#b82e00" } },
  { id: "golden", name: "Golden Lily", kind: "lily", size: 1.0, accent: "#ffe45c", ...lilyAnther,
    petal: { stops: [[0,"#a6c92c"],[.2,"#ffe11f"],[.6,"#ffd400"],[1,"#fff07a"]], margin: ["#fff7b8", .45], guide: ["#ff9d0a", .55], midrib: ["#e79a00", .6], spots: ["#8a3a00", 30], vein: "#d99200" } },
  { id: "spider", name: "Blue Spider Lily", kind: "spider", size: 1.0, accent: "#5c9dff", anther: "#e8f4ff", antherTip: "#9fd0ff", filament: "#1f55d8", filamentTip: "#b9dcff",
    petal: { stops: [[0,"#8fd1c8"],[.2,"#1740c4"],[.6,"#2468f0"],[1,"#7ab6ff"]], margin: ["#bfe0ff", .45], midrib: ["#0b248a", .7], spots: null, vein: "#0a1f7a" } },
  { id: "rose", name: "Rose", kind: "rose", size: 0.92, accent: "#ff3b52",
    petal: { stops: [[0,"#4d0010"],[.35,"#a3001f"],[.75,"#dc0f35"],[1,"#ff4c68"]], margin: ["#ff8a9a", .22], midrib: ["#7a0016", .25], spots: null, vein: "#5e0012" } },
  { id: "tulip", name: "Tulip", kind: "tulip", size: 0.82, accent: "#ff5fa2",
    petal: { stops: [[0,"#f6f2c8"],[.22,"#ff8fbf"],[.6,"#f4297c"],[1,"#ff74ad"]], margin: ["#ffc4de", .35], midrib: ["#c8085a", .55], spots: null, vein: "#b10a55" } },
  { id: "hibiscus", name: "Hibiscus", kind: "hibiscus", size: 0.95, accent: "#ff2e63",
    petal: { stops: [[0,"#3a0010"],[.24,"#700020"],[.34,"#e80c46"],[.75,"#ff2862"],[1,"#ff6b93"]], margin: ["#ffa5bd", .25], midrib: ["#ffc0cd", .55], spots: null, vein: "#ffd0da", rays: "#ffc6d2" } },
  { id: "sunflower", name: "Sunflower", kind: "daisy", size: 1.02, accent: "#ffc928", disc: { r: 0.40, count: 300, inner: "#2a1204", outer: "#c47410" }, rays: { count: 22, len: 0.78, width: 0.125 },
    petal: { stops: [[0,"#d98200"],[.25,"#ffb300"],[.7,"#ffd20a"],[1,"#ffe95e"]], margin: ["#fff09a", .25], midrib: ["#e08e00", .5], spots: null, vein: "#c97c00" } },
  { id: "daisy", name: "Daisy", kind: "daisy", size: 0.86, accent: "#fff3c4", disc: { r: 0.23, count: 150, inner: "#c97a00", outer: "#ffd91f" }, rays: { count: 27, len: 0.80, width: 0.085 },
    petal: { stops: [[0,"#cfd8a0"],[.2,"#f6f6ea"],[.7,"#ffffff"],[1,"#fdf3f6"]], margin: ["#ffffff", .2], midrib: ["#dfe0d0", .45], spots: null, vein: "#bfc2b4" } },
  { id: "lotus", name: "Lotus", kind: "lotus", size: 1.0, accent: "#ff9ac8",
    petal: { stops: [[0,"#fbf0b8"],[.25,"#fff4f2"],[.6,"#ffb3d4"],[1,"#ee4b95"]], margin: ["#ffd6e8", .25], midrib: ["#e3609c", .35], spots: null, vein: "#d6458a" } },
];
const typeById = id => TYPES.find(t => t.id === id) || TYPES[0];

const luma = c => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
const hexOf = c => "#" + c.map(x => Math.round(clamp(x) * 255).toString(16).padStart(2, "0")).join("");

// The same flower repainted in any colour the visitor picks ("" keeps its own).
function variant(type, colour) {
  if (!colour) return type;
  const c = rgb(colour), lum = luma(c), dark = 0.45 * (1 - 0.8 * lum);
  const shade = k => hexOf(mix(c, [0,0,0], k)), tone = k => hexOf(mix(c, [1,1,1], k));
  const p = type.petal, heart = rgb(p.stops[0][1]);
  const greenHeart = heart[1] >= heart[0] * 0.95 && heart[1] > heart[2];
  const throat = greenHeart ? p.stops[0][1] : shade(luma(heart) < 0.25 ? 0.72 : dark);
  const paleLines = hex => luma(rgb(hex)) > 0.6 && luma(rgb(p.stops[2][1])) < 0.5;   // hibiscus has light veins
  const out = {
    ...type, id: type.id + colour, base: type.id, accent: tone(0.12), shine: 1 - 0.45 * smooth(0.5, 0.95, lum),
    petal: {
      stops: [[0, throat], [0.2, shade(dark)], [0.42, shade(dark * 0.55)], [0.72, colour], [1, tone(0.22)]],
      margin: [tone(0.65), p.margin ? Math.min(p.margin[1], 0.3) : 0.2],
      guide: p.guide,
      midrib: p.midrib && [paleLines(p.midrib[0]) ? tone(0.7) : shade(dark + 0.15), p.midrib[1]],
      spots: p.spots && [shade(0.68), p.spots[1]],
      vein: paleLines(p.vein) ? tone(0.7) : shade(dark + 0.12),
      rays: p.rays && tone(0.75),
    },
  };
  if (type.papillae) out.papillae = shade(0.55);
  if (type.kind === "spider") Object.assign(out, { filament: shade(0.15), filamentTip: tone(0.65) });
  return out;
}

// ─── Painted texture atlas (1024², eight tiles of 256×512) ─────────────────
const TILE = { petal: 0, petal2: 1, leaf: 2, leafOval: 3, stem: 4, white: 5, bud: 6 };

function paintAtlas(type) {
  seed = 99;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const W = 256, H = 512;
  const tile = (i, fn) => {
    g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H);
    g.beginPath(); g.rect(0, 0, W, H); g.clip(); fn(); g.restore();
  };
  const X = u => (u + 1) / 2 * W, Y = v => (1 - v) * H;
  const base = stops => { const gr = g.createLinearGradient(0, H, 0, 0); stops.forEach(([v, c]) => gr.addColorStop(v, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
  const edges = (colour, alpha, width) => {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, rgba(colour, 1)); gr.addColorStop(width / 2, rgba(colour, 0.55)); gr.addColorStop(width, rgba(colour, 0));
    gr.addColorStop(1 - width, rgba(colour, 0)); gr.addColorStop(1 - width / 2, rgba(colour, 0.55)); gr.addColorStop(1, rgba(colour, 1));
    g.globalAlpha = Math.min(1, alpha * 2); g.fillStyle = gr; g.fillRect(0, 0, W, H * 0.86); g.globalAlpha = 1;
  };
  const glowAt = (u, v, rx, ry, colour, alpha) => {
    g.save(); g.translate(X(u), Y(v)); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgba(colour, alpha)); gr.addColorStop(0.55, rgba(colour, alpha * 0.65)); gr.addColorStop(1, rgba(colour, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const veins = (colour, count, alpha) => {
    for (let k = 0; k < count; k++) {
      const u0 = -0.96 + 1.92 * k / (count - 1) + jit(0.05), end = 0.7 + rnd() * 0.3, ph = rnd() * 6;
      for (const [dx, style] of [[0, rgba(colour, alpha * (0.5 + rnd()))], [2.2, `rgba(255,255,255,${alpha * 0.55})`]]) {
        g.strokeStyle = style; g.lineWidth = 0.8 + rnd();
        g.beginPath();
        for (let v = 0; v <= end; v += 0.03) { const x = X(u0 + 0.03 * Math.sin(v * 11 + ph) * v) + dx; v ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); }
        g.stroke();
      }
    }
  };
  const midrib = (colour, alpha, top) => {
    const gr = g.createLinearGradient(0, H, 0, Y(top));
    gr.addColorStop(0, rgba(colour, alpha)); gr.addColorStop(1, rgba(colour, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(X(-0.075), H); g.lineTo(X(0), Y(top)); g.lineTo(X(0.075), H); g.fill();
    for (const s of [-1, 1]) { g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(s * 0.09), H); g.quadraticCurveTo(X(s * 0.07), Y(0.4), X(0), Y(top)); g.stroke(); }
  };
  const grain = amount => { for (let i = 0; i < amount; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.09)" : "rgba(60,0,30,.05)"; g.fillRect(rnd() * W, rnd() * H, 1.6, 1.6); } };

  const p = type.petal;
  const petal = (shift) => () => {
    base(p.stops);
    if (p.margin) edges(p.margin[0], p.margin[1], 0.27);
    if (p.guide) glowAt(0, 0.02, W * 0.17, H * p.guide[1], p.guide[0], 0.95);
    veins(p.vein, 26, 0.2);
    if (p.rays) for (let i = 0; i < 26; i++) { const u = jit(1.7); g.strokeStyle = rgba(p.rays, 0.25 + rnd() * 0.4); g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); g.moveTo(X(u * 0.35), Y(0.3)); g.quadraticCurveTo(X(u * 0.7), Y(0.42), X(u), Y(0.46 + rnd() * 0.22)); g.stroke(); }
    if (p.midrib) midrib(p.midrib[0], p.midrib[1], 0.9);
    if (p.spots) for (let i = 0; i < p.spots[1]; i++) {
      const v = 0.13 + Math.pow(rnd(), 1.25) * 0.5, u = (rnd() < 0.5 ? -1 : 1) * (0.09 + rnd() * (0.22 + v * 0.55));
      const s = (1.5 + rnd() * rnd() * 5.2) * (1.15 - v);
      g.fillStyle = rgba(p.spots[0], 0.55 + rnd() * 0.4);
      g.beginPath(); g.ellipse(X(u), Y(v + shift), s, s * (1.2 + rnd() * 0.9), jit(0.5) + u * 0.25, 0, 7); g.fill();
    }
    grain(2600);
    glowAt(0, 0, W * 0.75, H * 0.13, "#1d2a00", 0.3);     // soft shade deep in the throat
  };
  tile(TILE.petal, petal(0));
  tile(TILE.petal2, petal(0.03));

  tile(TILE.leaf, () => {
    base([[0,"#123f14"],[.45,"#2b7a24"],[1,"#5aa832"]]);
    for (let i = -5; i <= 5; i++) { g.strokeStyle = i ? "rgba(178,222,110,.38)" : "rgba(205,238,140,.85)"; g.lineWidth = i ? 1.6 : 5; g.beginPath(); g.moveTo(X(i / 5.6), H); g.lineTo(X(i / 5.6), 0); g.stroke(); }
    edges("#0e3510", 0.3, 0.2); grain(2200);
  });
  tile(TILE.leafOval, () => {
    base([[0,"#134416"],[.5,"#2c8128"],[1,"#4f9e2c"]]);
    g.strokeStyle = "rgba(196,232,128,.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(W/2, H); g.lineTo(W/2, 8); g.stroke();
    for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) { g.lineWidth = 2.2; g.beginPath(); g.moveTo(W/2, Y(i / 9)); g.quadraticCurveTo(X(s * 0.4), Y(i / 9 + 0.07), X(s * 0.95), Y(i / 9 + 0.17)); g.stroke(); }
    edges("#0d3611", 0.25, 0.18); grain(2600);
  });
  tile(TILE.stem, () => {
    base([[0,"#1c5418"],[1,"#5d9c32"]]);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? "190,230,120" : "10,40,8"},.3)`; g.lineWidth = 1 + rnd() * 3; const x = rnd() * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + jit(16), H); g.stroke(); }
  });
  tile(TILE.white, () => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); });
  tile(TILE.bud, () => {
    const mid = p.stops[Math.floor(p.stops.length / 2)][1], end = p.stops[p.stops.length - 1][1];
    base([[0,"#3d8a26"],[.35,"#a9cf4f"],[.68,mid],[1,end]]);
    for (let i = 0; i < 9; i++) { const x = (i + 0.5) / 9 * W; g.strokeStyle = "rgba(255,255,255,.32)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H); g.bezierCurveTo(x + 14, H * 0.65, x - 14, H * 0.35, x + 6, 0); g.stroke(); g.strokeStyle = "rgba(40,70,10,.28)"; g.beginPath(); g.moveTo(x + 7, H); g.bezierCurveTo(x + 21, H * 0.65, x - 7, H * 0.35, x + 13, 0); g.stroke(); }
    grain(1800);
  });
  return cv;
}

// ─── Mesh building ─────────────────────────────────────────────────────────
// mesh vertex: position(3) normal(3) uv(2) colour(3) edge(1)
let mesh, rims, strands;
const tileUV = (t, a, b) => [((t % 4) * 256 + 3 + a * 250) / 1024, (Math.floor(t / 4) * 512 + 3 + (1 - b) * 506) / 1024];

// grid(a, b) with a, b in 0…1 returns a point; builds triangles with smooth normals.
function grid(fn, na, nb, tile, colour = [1,1,1], edge = null) {
  const P = [];
  for (let j = 0; j <= nb; j++) { const row = []; for (let i = 0; i <= na; i++) row.push(fn(i / na, j / nb)); P.push(row); }
  const N = P.map((row, j) => row.map((_, i) => {
    const jj = Math.max(1, Math.min(nb - 1, j));
    const du = sub(P[jj][Math.min(na, i + 1)], P[jj][Math.max(0, i - 1)]);
    const dv = sub(P[Math.min(nb, j + 1)][i], P[Math.max(0, j - 1)][i]);
    return norm(cross(du, dv));
  }));
  const vertex = (i, j) => {
    const a = i / na, b = j / nb, p = P[j][i], n = N[j][i], t = tileUV(tile, a, b);
    mesh.push(p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1], colour[0], colour[1], colour[2], edge ? edge(a * 2 - 1, b) : 0);
  };
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
    vertex(i, j); vertex(i + 1, j); vertex(i + 1, j + 1);
    vertex(i, j); vertex(i + 1, j + 1); vertex(i, j + 1);
  }
  if (!edge) return;
  const petal = edge === petalEdge;
  for (let j = 0; j < nb; j++) for (const i of [0, na]) {
    const v = (j + 0.5) / nb;
    rims.push({ a: P[j][i], b: P[j + 1][i], inner: P[j][i ? i - 1 : 1], w: smooth(0.1, petal ? 0.45 : 0.3, v), petal });
  }
  if (!petal) return;
  for (let i = 0; i < na; i++) rims.push({ a: P[nb][i], b: P[nb][i + 1], inner: P[nb - 1][i], w: 1, petal });
  const lifted = (i, j) => add(P[j][i], mul(N[j][i], N[j][i][2] < 0 ? -0.008 : 0.008));
  const vein = (i, j, i2, j2, fade) => strands.push({ a: lifted(i, j), b: lifted(i2, j2), uv: tileUV(tile, i / na, j / nb), colour, fade });
  const ribs = [0.07, 0.15, 0.23, 0.31, 0.39, 0.5, 0.61, 0.69, 0.77, 0.85, 0.93];
  for (const k of ribs) {
    const i = Math.round(k * na), end = Math.floor(nb * (0.6 + rnd() * 0.33));
    const strong = Math.abs(k - 0.5) < 0.06 ? 1.35 : 0.8 + rnd() * 0.5;      // the midrib carries furthest
    for (let j = 1; j < end; j++) vein(i, j, Math.min(na, i + 1), j + 1, strong * (1 - 0.5 * j / nb));
    // a branch leaving the rib halfway up
    const br = Math.floor(end * (0.4 + rnd() * 0.3)), dir = k < 0.5 ? -1 : 1;
    for (let j = br, i2 = i; j < Math.min(nb, br + 6); j++) {
      const next = Math.max(0, Math.min(na, i2 + dir));
      vein(i2, j, next, j + 1, 0.55 * (1 - j / nb));
      i2 = next;
    }
  }
  for (let n = 0; n < 30; n++) {                                             // fine cross veinlets between the ribs
    const j = 2 + Math.floor(rnd() * (nb - 4)), i = Math.floor(rnd() * (na - 2));
    vein(i, j, i + 2, Math.max(0, Math.min(nb, j + (rnd() < 0.5 ? 1 : -1))), 0.45);
  }
}
const petalEdge = (u, v) => Math.max(Math.abs(u) * smooth(0.18, 0.45, v), smooth(0.9, 1, v));

function tube(p0, p1, p2, p3, r0, r1, segs, sides, tile, colourA = [1,1,1], colourB = colourA) {
  const ring = (a, b) => {
    const p = bez(p0,p1,p2,p3,b), d = norm(sub(bez(p0,p1,p2,p3,Math.min(1,b+0.02)), bez(p0,p1,p2,p3,Math.max(0,b-0.02))));
    const s = norm(cross(d, Math.abs(d[2]) > 0.9 ? [0,1,0] : [0,0,1])), q = cross(d, s), r = lerp(r0, r1, b), t = a * 6.2832;
    return add(p, add(mul(s, Math.cos(t) * r), mul(q, Math.sin(t) * r)));
  };
  // split along the length so the colour can change from base to tip
  const parts = colourA === colourB ? 1 : 3;
  for (let k = 0; k < parts; k++) grid((a, b) => ring(a, (k + b) / parts), sides, Math.ceil(segs / parts), tile, mix(colourA, colourB, parts === 1 ? 0 : k / (parts - 1)));
}

// ellipsoid with three full-radius axis vectors
function blob(c, A, B, C, colour, na = 8, nb = 5) {
  grid((a, b) => {
    const t = a * 6.2832, f = (b - 0.5) * 3.1416, cf = Math.max(0.02, Math.cos(f));
    return add(c, add(mul(A, Math.sin(f)), add(mul(B, cf * Math.cos(t)), mul(C, cf * Math.sin(t)))));
  }, na, nb, TILE.white, colour);
}
const ball = (c, r, colour, na, nb) => blob(c, [r,0,0], [0,r,0], [0,0,r], colour, na, nb);

// a dew drop: remembered here, drawn later as a glint

// ─── Lilies ────────────────────────────────────────────────────────────────
function lilyTepal(F, o) {
  const half = v => o.width * (0.13 * (1 - v) + Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.8))), 0.78) * (1 - 0.06 * v));
  const at = (u, v) => {
    const h = half(v), { out, side } = spoke(F, o.theta + o.twist * Math.sin(v * 2.4 + o.phase) * v);
    const rho = Math.pow(v, 1.08) * (0.40 + 0.60 * Math.min(1.1, o.open)) * o.length;
    const z = (0.86 * v - 1.02 * o.open * Math.pow(v, 2.3) + 0.24 * Math.max(0, 1 - o.open) * v) * o.length + o.lift;
    const fold = 0.30 * Math.abs(u) * h - 0.034 * Math.exp(-u*u * 38) * (1 - v) + 0.018 * Math.exp(-Math.pow(Math.abs(u) - 0.22, 2) * 90) * (1 - v);
    const wave = o.wave * Math.sin(v * 19 + o.phase + (u > 0 ? 0 : 2.2)) * u*u*u*u * Math.sin(Math.PI * v);
    return add(F.c, mul(add(mul(out, rho), add(mul(side, u * h), mul(F.n, z + fold + wave))), F.R));
  };
  grid((a, b) => at(a * 2 - 1, b), 18, 32, o.tile, [1,1,1], petalEdge);
  return at;
}

function stamens(F, type, scale = 1) {
  const R = F.R * scale;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.2832 + 0.55 + jit(0.3), x = Math.cos(a), y = Math.sin(a), reach = (0.34 + rnd() * 0.11) * scale;
    const end = local(F, x * reach, y * reach + 0.1 * scale, (0.70 + jit(0.14)) * scale);
    tube(local(F, 0, 0, 0.05), local(F, 0, 0, 0.38 * scale), local(F, x * reach * 0.45, y * reach * 0.45 - 0.05, 0.64 * scale), end, 0.015 * R, 0.0085 * R, 18, 5, TILE.white, rgb(type.filament), rgb(type.filamentTip));
    const lie = norm(add(mul(F.u, -y + jit(0.6)), add(mul(F.v, x + jit(0.6)), mul(F.n, jit(0.4))))), q = norm(cross(lie, F.n)), s = cross(lie, q);
    blob(end, mul(lie, 0.094 * R), mul(q, 0.028 * R), mul(s, 0.026 * R), rgb(type.anther), 8, 8);
    for (let k = 0; k < 16; k++) ball(add(end, add(mul(lie, jit(0.15) * R), add(mul(q, jit(0.052) * R), mul(s, jit(0.052) * R)))), 0.0085 * R, rgb(type.antherTip), 4, 3);
  }
  const tip = local(F, 0.03 * scale, 0.27 * scale, 0.95 * scale);
  tube(local(F, 0, 0, 0.05), local(F, 0, 0, 0.4 * scale), local(F, 0, 0.02, 0.78 * scale), tip, 0.023 * R, 0.014 * R, 18, 6, TILE.white, rgb(type.filament), rgb(type.filamentTip));
  for (let i = 0; i < 3; i++) { const { out } = spoke(F, i * 2.094 + 0.6); ball(add(tip, mul(out, 0.022 * R)), 0.028 * R, rgb(type.stigma || type.antherTip), 8, 5); }
}

function lily(F, type, open) {
  for (let i = 0; i < 6; i++) {
    const inner = i % 2 === 1;
    const o = { theta: i / 6 * 6.2832 + 1.5708 + jit(0.13), phase: rnd() * 6.28, width: inner ? 0.325 : 0.232, lift: inner ? 0.014 : -0.03, length: inner ? 1 : 1.04,
      open: open * (type.recurve || 1) * (0.93 + rnd() * 0.14), twist: 0.08, wave: inner ? 0.044 : 0.022, tile: inner ? TILE.petal : TILE.petal2 };
    const at = lilyTepal(F, o);
    if (type.papillae) for (let k = 0; k < (inner ? 22 : 10); k++) {
      const v = 0.14 + rnd() * 0.24, u = (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.38), p = at(u, v);
      const q = add(p, mul(norm(add(F.n, [jit(0.9), jit(0.9), jit(0.5)])), (0.025 + rnd() * 0.035) * F.R));
      tube(p, mix(p, q, 0.33), mix(p, q, 0.66), q, 0.009 * F.R, 0.0035 * F.R, 3, 4, TILE.white, rgb(type.papillae));
    }
  }
  if (open > 0.15) stamens(F, type);
}

function spider(F, type, open) {
  // an umbel: several thin, curled florets with very long stamens
  for (let f = 0; f < 5; f++) {
    const a = f / 5 * 6.2832 + 0.4;
    const centre = f === 4 ? local(F, 0, 0.04, 0.16) : local(F, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
    const G = { c: centre, R: F.R * 0.74, ...frame(add(F.n, mul(spoke(F, a).out, f === 4 ? 0.1 : 0.75)), a) };
    tube(local(F, 0, 0, -0.35), local(F, 0, 0, -0.15), mix(F.c, centre, 0.7), centre, 0.037 * F.R, 0.023 * F.R, 10, 6, TILE.stem);
    for (let i = 0; i < 6; i++) lilyTepal(G, { theta: i / 6 * 6.2832 + jit(0.4), phase: rnd() * 6.28, width: 0.072, lift: 0, length: 0.95, open: 1.55 * open, twist: 0.3, wave: 0.05, tile: i % 2 ? TILE.petal : TILE.petal2 });
    if (open > 0.15) for (let i = 0; i < 4; i++) {
      const b = i / 4 * 6.2832 + jit(0.7), x = Math.cos(b), y = Math.sin(b);
      const end = local(G, x * 0.62, y * 0.45 + 0.78, 0.86 + jit(0.3));
      tube(G.c, local(G, x * 0.2, y * 0.2 - 0.12, 0.55), local(G, x * 0.62, y * 0.45 + 0.1, 1.05), end, 0.0095 * F.R, 0.0042 * F.R, 22, 4, TILE.white, rgb(type.filament), rgb(type.filamentTip));
      ball(end, 0.022 * F.R, rgb(type.anther), 6, 4);
    }
  }
}

// ─── Cupped petals: rose, tulip, lotus ─────────────────────────────────────
// A petal that leaves the axis at angle a0 and ends at a1 (radians from the axis).
function cupPetal(F, o) {
  const at = (u, v) => {
    const reach = v * (1 - o.cut * Math.pow(Math.abs(u), o.cutPow));
    let rho = o.rho0, z = o.z0;
    for (let k = 0; k < 14; k++) {
      const s = reach * (k + 0.5) / 14;
      const al = o.a0 + (o.a1 - o.a0) * s + o.curl * smooth(0.7, 1, s) * (1 - 0.35 * Math.abs(u));
      rho += Math.sin(al) * o.L * reach / 14; z += Math.cos(al) * o.L * reach / 14;
    }
    rho = Math.max(0.012, rho);
    const h = o.W * o.shape(reach);
    const bend = Math.max(rho, h / 1.45), ang = u * h / bend;
    const { out } = spoke(F, o.theta + ang);
    const ripple = o.ripple * Math.sin(u * 9 + o.phase) * smooth(0.65, 1, v);
    const crease = o.crease * Math.abs(u) * h;
    const r = rho + ripple - crease + o.thick * u;
    return add(F.c, mul(add(mul(out, r), mul(F.n, z + ripple * 0.5)), F.R));
  };
  grid((a, b) => at(a * 2 - 1, b), 16, 18, o.tile, o.colour || [1,1,1], petalEdge);
  return at;
}

function sepals(F, type, count, length, width, spread) {
  for (let i = 0; i < count; i++) {
    cupPetal(F, { theta: i / count * 6.2832 + 0.35, a0: spread, a1: spread + 0.35, curl: 0.5, L: length, W: width, rho0: 0.05, z0: -0.06, cut: 0, cutPow: 2, ripple: 0, phase: 0, crease: 0, thick: 0,
      shape: v => (1 - v) * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, v + 0.12))) + 0.02, tile: TILE.leaf });
  }
}

function rose(F, type, open) {
  const count = 30, shape = v => (0.3 + 0.7 * Math.sin(Math.min(1, v * 1.25) * 1.5708)) * (1 - 0.18 * smooth(0.82, 1, v));
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), o = Math.max(0.12, open);
    const at = cupPetal(F, {
      theta: i * 2.39996, a0: lerp(0.28, 1.28, t * o), a1: lerp(-0.52, 1.05, Math.pow(t, 1.5)) * o - 0.3 * (1 - o), curl: lerp(0, 1.25, smooth(0.45, 1, t)) * o,
      L: lerp(0.36, 0.90, Math.pow(t, 0.8)), W: lerp(0.19, 0.50, t), rho0: lerp(0.015, 0.13, t), z0: lerp(0.10, -0.08, t),
      cut: 0.3, cutPow: 4, ripple: 0.022 * t + 0.006, phase: rnd() * 6.28, crease: 0, thick: 0.012, shape, tile: i % 2 ? TILE.petal : TILE.petal2,
      colour: mul([1,1,1], lerp(0.78, 1.08, t) * (0.94 + rnd() * 0.12)),
    });
  }
  sepals(F, type, 5, 0.75, 0.13, 1.5);
}

function tulip(F, type, open) {
  const shape = v => (0.32 + 0.68 * Math.sin(Math.PI * (0.08 + 0.74 * v))) * (1 - 0.8 * smooth(0.76, 1, v)) + 0.015;
  for (let i = 0; i < 6; i++) {
    const inner = i % 2;
    const at = cupPetal(F, { theta: i / 6 * 6.2832 + 0.2 + jit(0.12), a0: (inner ? 1.05 : 1.2) * (0.75 + 0.25 * open), a1: (inner ? -0.55 : -0.40) + 0.38 * open, curl: 0.18 * open,
      L: inner ? 1.28 : 1.22, W: inner ? 0.40 : 0.44, rho0: inner ? 0.06 : 0.09, z0: 0, cut: 0.12, cutPow: 2, ripple: 0.007, phase: rnd() * 6, crease: -0.04, thick: 0.006,
      shape, tile: inner ? TILE.petal2 : TILE.petal });
  }
  if (open > 0.5) for (let i = 0; i < 6; i++) { const { out } = spoke(F, i * 1.047), end = add(local(F, 0, 0, 0.62), mul(out, 0.13 * F.R)); tube(F.c, local(F, 0, 0, 0.25), mix(F.c, end, 0.6), end, 0.014 * F.R, 0.01 * F.R, 8, 5, TILE.white, rgb("#e9e6a0")); blob(end, mul(F.n, 0.075 * F.R), mul(out, 0.025 * F.R), mul(cross(F.n, out), 0.025 * F.R), rgb("#3a1840")); }
}

function lotus(F, type, open) {
  const shape = v => (0.24 + 0.76 * Math.sin(Math.PI * Math.pow(Math.min(1, v), 0.82) * 0.92 + 0.05)) * (1 - 0.82 * smooth(0.84, 1, v)) + 0.01;
  const rings = [[9, 1.42, 0.92, 1.02, 0.27, 0.12, 0], [9, 1.12, 0.52, 0.93, 0.255, 0.09, 0.35], [8, 0.82, 0.22, 0.80, 0.22, 0.13, 0.1], [6, 0.58, 0.02, 0.63, 0.17, 0.15, 0.5]];
  rings.forEach(([count, a0, a1, L, W, rho0, offset], k) => {
    for (let i = 0; i < count; i++) {
      const at = cupPetal(F, { theta: i / count * 6.2832 + offset + jit(0.08), a0: a0 * (0.35 + 0.65 * open), a1: a1 * open - 0.3 * (1 - open), curl: -0.12, L: L * (0.95 + rnd() * 0.1), W, rho0, z0: k * 0.022,
        cut: 0.08, cutPow: 2, ripple: 0.004, phase: rnd() * 6, crease: -0.1, thick: 0.008, shape, tile: k % 2 ? TILE.petal2 : TILE.petal });
    }
  });
  if (open < 0.5) return;
  blob(local(F, 0, 0, 0.22), mul(F.n, 0.075 * F.R), mul(F.u, 0.17 * F.R), mul(F.v, 0.17 * F.R), rgb("#e6d22c"), 20, 10);
  for (let i = 0; i < 16; i++) { const r = 0.135 * Math.sqrt((i + 0.5) / 16), a = i * 2.39996; ball(local(F, Math.cos(a) * r, Math.sin(a) * r, 0.285), 0.018 * F.R, rgb("#9a8a10")); }
  for (let i = 0; i < 58; i++) { const { out } = spoke(F, i * 2.39996), end = add(local(F, 0, 0, 0.36 + jit(0.1)), mul(out, (0.27 + rnd() * 0.09) * F.R)); tube(add(F.c, mul(out, 0.13 * F.R)), add(local(F, 0, 0, 0.18), mul(out, 0.24 * F.R)), mix(F.c, end, 0.85), end, 0.007 * F.R, 0.005 * F.R, 8, 4, TILE.white, rgb("#ffd83a")); blob(end, mul(F.n, 0.04 * F.R), mul(out, 0.012 * F.R), mul(cross(F.n, out), 0.012 * F.R), rgb("#ffb300"), 5, 4); }
}

// ─── Sunflower and daisy ───────────────────────────────────────────────────
function daisy(F, type, open) {
  const D = type.disc, Y = type.rays;
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < Y.count; i++) {
    const a = (i + layer * 0.5) / Y.count * 6.2832 + jit(0.09), L = Y.len * (layer ? 0.9 : 1) * (0.9 + rnd() * 0.18);
    const lift = (layer ? 0.28 : 0.08) + jit(0.18) + (1 - open) * 1.25, droop = 0.34 * open + jit(0.2), phase = rnd() * 6;
    const at = (u, v) => {
      const { out, side } = spoke(F, a + 0.05 * Math.sin(v * 3 + phase) * v);
      const h = Y.width * (0.22 + 0.78 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.04 + 0.95 * Math.pow(v, 0.9)))), 0.65)) * (1 - 0.35 * smooth(0.85, 1, v));
      const rho = D.r * 0.82 + Math.cos(lift) * L * v, z = Math.sin(lift) * L * v - droop * v * v * L * 0.6 + (layer ? 0.012 : -0.025);
      const fold = 0.42 * Math.abs(u) * h - 0.012 * Math.cos(u * 9.4) * Math.sin(Math.PI * v);
      return add(F.c, mul(add(mul(out, rho), add(mul(side, u * h), mul(F.n, z + fold))), F.R));
    };
    grid((p, q) => at(p * 2 - 1, q), 10, 18, layer ? TILE.petal : TILE.petal2, [1,1,1], petalEdge);
  }
  blob(local(F, 0, 0, 0.015), mul(F.n, D.r * 0.24 * F.R), mul(F.u, D.r * F.R), mul(F.v, D.r * F.R), rgb(D.inner), 26, 10);
  for (let i = 0; i < D.count; i++) {
    const f = Math.sqrt((i + 0.5) / D.count), r = D.r * 0.97 * f, a = i * 2.39996;
    const colour = mul(mix(rgb(D.inner), rgb(D.outer), smooth(0.45, 1, f)), 0.85 + rnd() * 0.4);
    ball(local(F, Math.cos(a) * r, Math.sin(a) * r, D.r * 0.25 * Math.sqrt(1 - f * f * 0.9) + 0.012), D.r * (0.038 + 0.028 * f) * F.R * (150 / D.count + 0.55), colour, 6, 4);
  }
  sepals(F, type, 11, D.r + 0.32, 0.075, 1.65);
}

// ─── Hibiscus ──────────────────────────────────────────────────────────────
function hibiscus(F, type, open) {
  for (let i = 0; i < 5; i++) {
    const theta = i / 5 * 6.2832 + 1.5708 + jit(0.1), phase = rnd() * 6.28;
    const at = (w, r) => {
      const spread = 0.82 * (0.52 + 0.48 * Math.sin(Math.min(1, r * 1.25) * 1.5708));
      const reach = 1 - 0.2 * w*w*w*w + 0.025 * Math.sin(w * 13 + phase) - 0.045 * Math.exp(-w*w * 90);
      const rr = r * reach, { out } = spoke(F, theta + w * spread * (0.45 + 0.55 * open) + 0.05 * Math.sin(r * 3 + phase));
      const depth = 0.40 * Math.sin(rr * 1.95) - 0.24 * rr*rr*rr*rr * open + (1 - open) * 0.9 * rr + w * 0.08 * rr + 0.05 * rr*rr * Math.sin(w * 8.5 + phase + rr * 2) + 0.05 * w*w * rr - 0.012 * Math.cos(w * 22) * rr;
      return add(F.c, mul(add(mul(out, rr * (0.35 + 0.65 * open)), mul(F.n, depth)), F.R));
    };
    grid((a, b) => at(a * 2 - 1, b), 24, 24, i % 2 ? TILE.petal : TILE.petal2, [1,1,1], petalEdge);
  }
  sepals(F, type, 5, 0.6, 0.12, 1.15);
  if (open < 0.5) return;
  const axis = s => local(F, 0, 0.30 * s * s, 0.06 + 0.98 * s);
  tube(axis(0), axis(0.33), axis(0.66), axis(1), 0.045 * F.R, 0.015 * F.R, 24, 8, TILE.white, rgb("#c4083c"), rgb("#ffb0b0"));
  for (let i = 0; i < 60; i++) {
    const s = 0.55 + rnd() * 0.37, { out } = spoke(F, rnd() * 6.28), base = axis(s), tip = add(base, mul(add(mul(out, 0.07 + rnd() * 0.07), mul(F.n, 0.05)), F.R));
    tube(base, mix(base, tip, 0.33), mix(base, tip, 0.66), tip, 0.006 * F.R, 0.004 * F.R, 3, 4, TILE.white, rgb("#ffb8a8"));
    ball(tip, (0.019 + rnd() * 0.008) * F.R, mix(rgb("#ffb400"), rgb("#fff25a"), rnd()), 6, 4);
  }
  for (let i = 0; i < 5; i++) { const { out } = spoke(F, i * 1.2566 + 0.4), top = axis(1), tip = add(top, mul(add(mul(out, 0.11), mul(F.n, 0.09)), F.R)); tube(top, mix(top, tip, 0.3), mix(top, tip, 0.7), tip, 0.011 * F.R, 0.008 * F.R, 6, 5, TILE.white, rgb("#ffa8a8")); ball(tip, 0.032 * F.R, rgb("#e30b20"), 10, 7); }
}

const KINDS = { lily, spider, rose, tulip, lotus, daisy, hibiscus };

// ─── Stems, leaves, buds ───────────────────────────────────────────────────
function leaf(base, tip, facing, width, oval) {
  const axis = mul(sub(tip, base), oval ? 0.8 : 1);       // broad leaves are shorter, so they read as ovals
  const n = norm(facing), side = norm(cross(n, axis)), phase = rnd() * 6, teeth = 9 + Math.floor(rnd() * 3);
  const at = (w, t) => {
    let h = width * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.025 + 0.975 * Math.pow(t, oval ? 0.72 : 0.8)))), oval ? 0.9 : 0.8);
    if (oval) {
      // a saw edge: each tooth climbs to a point and drops back, fading out at the stalk and the tip
      const saw = 1 - 0.19 * (1 - (t * teeth) % 1) * smooth(0.08, 0.26, t) * (1 - smooth(0.9, 1, t));
      h *= 1.95 * saw;
    }
    const lift = 0.22 * Math.sin(t * 2.7) - 0.24 * t*t + 0.48 * Math.abs(w) * h + 0.03 * Math.sin(t * 9 + phase) * w * w;
    return add(base, add(mul(axis, t), add(mul(side, w * h), mul(n, lift))));
  };
  grid((a, b) => at(a * 2 - 1, b), 12, oval ? 54 : 30, oval ? TILE.leafOval : TILE.leaf, mul([1,1,1], 0.9 + rnd() * 0.25), (u, v) => Math.abs(u) * 0.82 * smooth(0.1, 0.3, v));
}

function lilyBud(base, tip, radius) {
  const axis = sub(tip, base), n = norm(axis), u = norm(cross(n, [0,0,1])), v = cross(n, u);
  grid((a, t) => {
    const ang = a * 6.2832;
    const rad = radius * (0.30 + 0.70 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.45))), 0.8)) * (1 - 0.9 * smooth(0.88, 1, t)) * (1 + 0.085 * Math.cos(ang * 6));
    const bow = mul(u, Math.sin(t * Math.PI) * radius * 0.45);
    return add(base, add(bow, add(mul(axis, t), add(mul(u, Math.cos(ang) * rad), mul(v, Math.sin(ang) * rad)))));
  }, 36, 26, TILE.bud);
}

function bud(type, from, base, tip, radius) {
  tube(from, add(from, [(base[0] - from[0]) * 0.2, (base[1] - from[1]) * 0.55, -0.15]), add(base, mul(sub(base, tip), 0.5)), base, 0.046, 0.032, 20, 7, TILE.stem);
  if (type.kind === "lily" || type.kind === "spider") return lilyBud(base, tip, radius);
  const axis = sub(tip, base), len = Math.hypot(axis[0], axis[1], axis[2]);
  const R = len * (type.kind === "tulip" ? 0.62 : type.kind === "daisy" ? 0.55 : 0.68);
  const F = { c: base, R, ...frame(add(norm(axis), [0, 0, type.kind === "daisy" ? 0.7 : 0.15]), 0.3) };
  KINDS[type.kind](F, type, type.kind === "daisy" ? 0.35 : 0.12);
}

// ─── Arrangements ──────────────────────────────────────────────────────────
// spec: [centre, facing, size, roll, stem bend, openness]
function bloom(type, root, spec) {
  let [c, d, R, roll, bend, open] = spec;
  R *= type.size;
  if (type.kind === "tulip") d = [d[0] * 0.55, d[1] + 1.25, d[2] * 0.62];
  if (type.kind === "lotus") d = [d[0] * 0.6, d[1] + 0.72, d[2]];
  if (type.kind === "rose") d = [d[0], d[1] + 0.3, d[2]];
  const F = { c, R, ...frame(d, roll) };
  if (type.kind === "tulip") F.c = add(c, [0, -0.45, 0]);
  const neck = add(F.c, mul(F.n, -0.05 * R));
  const behind = add(neck, add(mul(F.n, -0.55), [bend[0] * -0.15, -0.15, -0.1]));
  tube(root, add(root, [bend[0] * 0.3, 0.7, -0.3]), behind, neck, 0.069, 0.049, 34, 8, TILE.stem);
  if (type.kind === "lily" || type.kind === "daisy") blob(add(F.c, mul(F.n, -0.07 * R)), mul(F.n, 0.14 * R), mul(F.u, 0.065 * R), mul(F.v, 0.065 * R), rgb("#6ea83c"), 10, 7);
  KINDS[type.kind](F, type, open);
}

const isOval = type => ["rose", "hibiscus", "daisy"].includes(type.kind);

// A wide spray of four.
function leftSpray(type) {
  const root = [0.05, -1.95, -0.3], o = isOval(type);
  leaf([0.0,-1.55,-0.34], [ 2.70,-1.28,-0.05], [0.1,0.8,0.6], 0.27, o);
  leaf([0.0,-1.70,-0.30], [-2.65,-1.42, 0.00], [-0.1,0.8,0.6], 0.26, o);
  leaf([0.1,-1.10,-0.45], [ 2.40, 1.05,-0.70], [-0.3,0.5,1.0], 0.22, o);
  leaf([-0.1,-0.95,-0.45], [-2.45, 0.95,-0.70], [0.3,0.5,1.0], 0.22, o);
  leaf([0.0,-1.85,-0.25], [ 1.15,-2.10, 0.70], [0.0,1.0,0.4], 0.22, o);

  bloom(type, root, [[-1.72, 0.14, 0.12], [-0.40, 0.06, 1.0], 1.08, 0.18, [-1.0,-0.2], 1]);
  bloom(type, root, [[-0.04, 0.80,-0.12], [ 0.04, 0.30, 1.0], 1.12, 0.62, [ 0.1,-0.4], 1]);
  bloom(type, root, [[ 1.72, 0.08, 0.18], [ 0.42, 0.04, 1.0], 1.08,-0.25, [ 1.0,-0.2], 1]);
  bloom(type, root, [[ 0.10,-0.82, 0.62], [-0.06,-0.28, 1.0], 0.95, 0.05, [ 0.2,-0.2], 1]);

  bud(type, [0.0,-0.9,-0.45], [-1.04,1.06,-0.3], [-1.50,1.82,-0.1], 0.18);
  bud(type, [0.1,-0.9,-0.45], [ 1.02,1.02,-0.3], [ 1.40,1.68,-0.05], 0.16);
}

// A taller bunch: three open, one opening, one bud.
function rightBunch(type) {
  const root = [0.08, -2.15, -0.2], o = isOval(type);
  leaf([0.08,-1.65,-0.28], [ 1.80,-1.48,0.05], [0.1,0.8,0.6], 0.26, o);
  leaf([0.04,-1.80,-0.26], [-1.72,-1.58,0.00], [-0.1,0.8,0.65], 0.24, o);
  leaf([0.02,-0.95,-0.45], [-1.75, 0.20,-0.65], [0.2,0.5,1.0], 0.21, o);
  leaf([0.10,-0.50,-0.45], [ 1.45, 1.22,-0.70], [-0.2,0.4,1.0], 0.20, o);

  bloom(type, root, [[-0.64, 0.64, 0.00], [-0.36, 0.24, 1.0], 1.06, 0.20, [-0.6,-0.4], 1]);
  bloom(type, root, [[ 0.80, 0.12, 0.28], [ 0.42, 0.10, 1.0], 1.08,-0.30, [ 0.7,-0.3], 1]);
  bloom(type, root, [[-0.54,-0.78, 0.54], [-0.30,-0.22, 1.0], 1.0, 0.55, [-0.5,-0.2], 1]);
  bloom(type, root, [[ 0.74,-1.02, 0.30], [ 0.55,-0.35, 0.75], 0.76, 0.30, [ 0.4,-0.1], 0.38]);

  bud(type, [0.03,-0.3,-0.45], [0.14,1.28,-0.25], [0.30,2.20,-0.1], 0.18);
}

// one blossom on its own, for the picker thumbnails
function single(type) {
  const tulipy = type.kind === "tulip";
  const F = { c: [0,0,0], R: 1, ...frame(tulipy ? [0.1, 1, 0.55] : type.kind === "lotus" ? [0.05, 0.85, 1] : type.kind === "rose" ? [0.05, 0.4, 1] : [0.12, 0.14, 1], 0.2) };
  KINDS[type.kind](F, type, 1);
}

// ─── Drawing it the way the reel does: dots, strands, fuzzy rims, trails ────
const atlasCache = new Map();
function atlas(type) {
  if (!atlasCache.has(type.id)) {
    const keep = seed;
    const canvas = paintAtlas(type);
    if (atlasCache.size >= 10) atlasCache.delete(atlasCache.keys().next().value);
    atlasCache.set(type.id, { canvas, pixels: canvas.getContext("2d").getImageData(0, 0, 1024, 1024).data });
    seed = keep;
  }
  return atlasCache.get(type.id);
}

const FRINGE = { rose: 0.5, daisy: 0.6, lotus: 0.6, hibiscus: 0.7, tulip: 0.8, spider: 0.8 };
const RIM_GLOW = { crimson: 0.9, stargazer: 0.85, white: 0.55, daisy: 0.55, pink: 0.75, golden: 0.8, sunflower: 0.85 };  // pale petals glare otherwise
const RIM_TINT = { rose: 0.3, sunflower: 0.45, golden: 0.35, tiger: 0.3, spider: 0.35 };

// dot / line vertex: position(3) colour(3) size-or-end(1) alpha(1) seed(1)
function pointLines(type, budget) {
  const { pixels } = atlas(type), tint = rgb(type.accent);
  const texel = (u, v) => { const k = ((v * 1024 | 0) * 1024 + (u * 1024 | 0)) * 4; return [pixels[k] / 255, pixels[k+1] / 255, pixels[k+2] / 255]; };
  const shine = type.shine ?? RIM_GLOW[type.id] ?? 1;
  const solid = [], glow = [], lines = [], trails = [], spikes = [];
  const put = (b, p, c, size, alpha, s) => b.push(p[0], p[1], p[2], c[0], c[1], c[2], size, alpha, s);
  const spark = (p, c, size, alpha) => put(glow, p, c, size, alpha, rnd());
  const line = (a, b, ca, cb, alpha) => { const s = rnd(); put(lines, a, ca, 0, alpha, s); put(lines, b, cb, 0, alpha, s); };
  const streak = (p, c, alpha) => { const s = rnd(); put(trails, p, c, 0, alpha, s); put(trails, p, c, 1, alpha, s); };

  // A spike: two slightly bent segments leaning out of the surface, bright at the root and
  // gone by the point. The size slot carries 0…1 along its length, which makes it shimmer.
  const spike = (p, out, up, len, colour, tipColour, alpha) => {
    const s = rnd();
    const seg = (a, b, ca, cb, t0, t1) => { put(spikes, a, ca, t0, alpha, s); put(spikes, b, cb, t1, alpha, s); };
    const dir = norm(add(mul(out, 0.7 + rnd() * 0.55), mul(up, jit(0.7))));   // fans off the surface, both ways
    const curl = norm(add(cross(dir, up), [jit(0.6), jit(0.6), jit(0.6)]));
    const mid = add(add(p, mul(dir, len * 0.5)), mul(curl, len * jit(0.3)));
    const end = add(add(p, mul(dir, len)), mul(curl, len * jit(0.62)));
    const root = mix(colour, [1,1,1], 0.55), half = mix(colour, tipColour, 0.5);
    seg(p, mid, root, half, 0, 0.5);
    seg(mid, end, half, mul(tipColour, 0.05), 0.5, 1);
    if (rnd() < 0.45) spark(end, root, 0.008 + rnd() * 0.012, 0.55 * alpha);
    if (rnd() < 0.16) spark(mid, colour, 0.008, 0.3 * alpha);
  };

  // scatter dots over every surface, coloured from the painted petals
  const areaOf = i => {
    const e = [0,1,2].map(k => mesh[i+12+k] - mesh[i+k]), f = [0,1,2].map(k => mesh[i+24+k] - mesh[i+k]);
    const c = cross(e, f);
    return Math.hypot(c[0], c[1], c[2]) / 2;
  };
  let total = 0;
  for (let i = 0; i < mesh.length; i += 36) total += areaOf(i);
  const density = Math.min(10000, budget / total), grow = Math.min(1.35, Math.sqrt(10000 / density));
  const light = norm([-0.35, 0.65, 0.7]);
  const tileOf = i => Math.floor(mesh[i+6] * 4) + Math.floor(mesh[i+7] * 2) * 4;
  const stemSpike = [0.52, 0.86, 0.34], stemTip = [0.12, 0.42, 0.08];
  for (let i = 0; i < mesh.length; i += 36) {
    const want = areaOf(i) * density, count = Math.floor(want) + (rnd() < want % 1 ? 1 : 0);
    const stem = tileOf(i) === TILE.stem;
    for (let j = 0; j < count; j++) {
      let a = rnd(), b = rnd();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const at = k => mesh[i+k] * (1 - a - b) + mesh[i+12+k] * a + mesh[i+24+k] * b;
      const p = [at(0), at(1), at(2)], n = norm([at(3), at(4), at(5)]), t = texel(at(6), at(7));
      const shade = (0.70 + 0.44 * Math.abs(n[0]*light[0] + n[1]*light[1] + n[2]*light[2])) * (0.76 + rnd() * 0.50);
      const c = [t[0] * at(8) * shade, t[1] * at(9) * shade, t[2] * at(10) * shade];
      put(solid, p, c, (0.0140 + rnd() * 0.0075) * grow, 1, rnd());
      if (rnd() < 1 / 36) streak(p, mix(c, [1,1,1], 0.55), 0.5);
      if (stem && rnd() < 0.02) {                                   // fine bristles on the stems
        const side = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1,0,0] : [0,1,0]));
        spike(p, n, side, 0.022 + Math.pow(rnd(), 2) * 0.075, stemSpike, stemTip, 0.3 * shine);
      }
    }
  }

  // veins as fine strands
  for (const v of strands) {
    const t = texel(v.uv[0], v.uv[1]), c = mix([t[0] * v.colour[0], t[1] * v.colour[1], t[2] * v.colour[2]], [1,1,1], 0.36);
    line(v.a, v.b, c, c, 0.25 * shine * v.fade);
  }

  // the reel's signature: a glowing, hairy rim round every petal
  const rimColour = mix([1,1,1], tint, type.base ? 0.2 : RIM_TINT[type.id] ?? 0.1), leafColour = [0.62, 0.9, 0.3];
  const fringe = FRINGE[type.kind] ?? 1;
  const leafTip = [0.18, 0.5, 0.12];
  for (const r of rims) {
    if (r.w <= 0) continue;
    const d = sub(r.b, r.a), want = Math.hypot(d[0], d[1], d[2]) * (r.petal ? 330 * fringe : 150) * r.w;
    const along = norm(d);
    const count = Math.floor(want) + (rnd() < want % 1 ? 1 : 0), colour = r.petal ? rimColour : leafColour;
    for (let j = 0; j < count; j++) {
      const p = add(add(r.a, mul(d, rnd())), [jit(0.007), jit(0.007), jit(0.007)]);
      spark(p, colour, 0.012 + rnd() * 0.012, (r.petal ? 0.4 * shine : 0.3) * r.w);
      if (rnd() < (r.petal ? 0.45 : 0.3)) {
        const out = norm(sub(p, r.inner));
        const q = add(p, add(mul(out, 0.012 + rnd() * 0.034), [jit(0.025), jit(0.025), jit(0.025)]));
        line(p, q, colour, r.petal ? tint : [0.2, 0.55, 0.14], 0.3 * shine * r.w);
        if (rnd() < 0.18) spark(q, colour, 0.01, 0.55 * shine * r.w);
      }
      if (rnd() < (r.petal ? 0.085 * fringe : 0.14) * r.w) {        // the long spikes, on petals and leaves alike
        const out = norm(sub(p, r.inner)), up = norm(cross(along, out));   // up: away from the surface
        const len = r.petal ? (0.05 + Math.pow(rnd(), 2) * 0.26) * fringe * r.w
                            : (0.05 + Math.pow(rnd(), 2) * 0.24) * r.w;
        spike(p, out, up, len, colour, r.petal ? tint : leafTip, (r.petal ? 0.72 : 0.46) * shine * r.w);
      }
      if (r.petal && rnd() < 1 / 38) spark(p, tint, 0.09, 0.07);
    }
  }
  return { solid, glow, lines, trails, spikes };
}

// Builds a group centred on its own middle.
function buildGroup(type, make, budget = 230000) {
  seed = 7;
  mesh = []; rims = []; strands = [];
  make(type);
  const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9];
  for (let i = 0; i < mesh.length; i += 12) for (let k = 0; k < 3; k++) { const x = mesh[i+k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
  const mid = [0,1,2].map(k => (lo[k] + hi[k]) / 2);
  for (let i = 0; i < mesh.length; i += 12) for (let k = 0; k < 3; k++) mesh[i+k] -= mid[k];
  rims = rims.map(r => ({ ...r, a: sub(r.a, mid), b: sub(r.b, mid), inner: sub(r.inner, mid) }));
  strands = strands.map(v => ({ ...v, a: sub(v.a, mid), b: sub(v.b, mid) }));

  const drawn = pointLines(type, budget);
  const out = { mesh: new Float32Array(mesh), bx: (hi[0] - lo[0]) / 2, by: (hi[1] - lo[1]) / 2 };
  for (const k in drawn) out[k] = new Float32Array(drawn[k]);
  mesh = rims = strands = null;
  return out;
}
