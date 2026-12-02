"use strict";
// Drawing (the reel's glowing dots and lines), the fold-away flower picker and interaction.

const canvas = document.getElementById("c");
const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
if (!gl) { document.getElementById("err").style.display = "block"; throw new Error("WebGL unavailable"); }

const BACKDROP = [0.012, 0.008, 0.02];

// ─── Shaders ───────────────────────────────────────────────────────────────
const BREEZE = `
uniform mat4 uMVP; uniform vec2 uOffset; uniform float uTime, uBuild;
vec3 breeze(vec3 p){
  float k = smoothstep(-2.1, 1.4, p.y);
  p.x += sin(uTime * .85 + p.y * 1.3) * .030 * k;
  p.z += cos(uTime * .65 + p.y * 1.7 + p.x) * .022 * k;
  return p;
}`;

// A dim painted petal just behind the dots, so the gaps between them show colour and not black.
const BED_VS = BREEZE + `
attribute vec3 aPos, aNorm, aCol; attribute vec2 aUV;
uniform mat3 uRot;
varying vec3 vCol; varying vec2 vUV; varying float vFade;
void main(){
  vec4 c = uMVP * vec4(breeze(aPos), 1.);
  c.xy += uOffset * c.w;
  c.z += .00014 * c.w;
  gl_Position = c;
  vec3 N = normalize(uRot * aNorm);
  float lit = .70 + .44 * abs(dot(N, normalize(vec3(-.35, .65, .70))));
  vCol = aCol * lit; vUV = aUV;
  // follows the dots in, from the stem upwards
  vFade = clamp((uBuild - clamp((aPos.y + 2.2) / 4.2, 0., 1.) * .6 - .62) / .5, 0., 1.);
}`;

const BED_FS = `
precision mediump float;
uniform sampler2D uTex; uniform vec3 uBack;
varying vec3 vCol; varying vec2 vUV; varying float vFade;
void main(){
  if (vFade <= 0.) discard;
  gl_FragColor = vec4(mix(uBack, texture2D(uTex, vUV).rgb * vCol * .46, vFade), 1.);
}`;

const FX_VS = BREEZE + `
attribute vec3 aPos, aCol; attribute float aSize, aAlpha, aSeed;
uniform vec2 uMouse;
uniform float uPix, uSpin, uAspect, uHover, uSwell, uFade, uDist;
uniform mediump float uKind;
varying vec3 vCol; varying float vA, vStar;
float h(float n){ return fract(sin(n) * 43758.5453); }
void main(){
  vec3 p = breeze(aPos);
  if (uKind > 2.5) {                                        // spikes quiver on their own
    p.x += sin(uTime * 1.9 + aSeed * 24.) * .008 * aSize;
    p.z += cos(uTime * 1.6 + aSeed * 37.) * .007 * aSize;
  }
  // grows from the stem up, each dot sliding in from the side
  float delay = clamp((aPos.y + 2.2) / 4.2, 0., 1.) * .6 + h(aSeed * 91.7) * .28;
  float t = clamp((uBuild - delay) / .45, 0., 1.); t = 1. - pow(1. - t, 3.);
  float side = h(aSeed * 13.1) > .5 ? 1. : -1.;
  p.x += (1. - t) * side * (.8 + h(aSeed * 7.3) * 3.5);
  p.y += (1. - t) * (h(aSeed * 3.9) - .5) * .12;
  vec4 c = uMVP * vec4(p, 1.);
  c.xy += uOffset * c.w;
  // the cursor scatters nearby dots
  vec2 d = c.xy / c.w - uMouse; d.x *= uAspect;
  float f = uHover * smoothstep(.24, 0., length(d));
  vec2 push = normalize(d + vec2(.0001)) * f * (.02 + h(aSeed * 5.1) * .11);
  push.x /= uAspect;
  c.xy += push * c.w;
  vCol = aCol; vA = aAlpha * (.12 + .88 * t);
  vStar = step(.05, aSize) * step(.5, uKind) * step(uKind, 1.5);
  if (uKind > 2.5) {                                        // spikes: a shimmer, and a wave of light climbing the plant
    float g = aSize;                                        // 0 at the root, 1 at the point
    float tw = .58 + .42 * sin(uTime * (1.5 + h(aSeed) * 2.6) + aSeed * 47.);
    float wave = smoothstep(1.2, 0., abs(aPos.y - (mod(uTime * .5, 10.) - 3.8)));
    vA *= mix(1., tw, g * .9) * (1. + wave * 1.25);
    vCol += vec3(.30, .26, .22) * wave;
  } else if (uKind > 1.5) {                                 // horizontal light trails
    float band = smoothstep(.34, 0., abs(aPos.y - (mod(uTime * .75, 9.) - 3.4)));
    float len = pow(h(aSeed * 31.7), 2.) * (band * .85 + min(uSpin, 1.) * .6 + .018) + (1. - t) * .35;
    c.x += aSize * side * len * c.w;
    vA = aAlpha * (1. - aSize) * clamp(len * 5., 0., 1.);
  }
  vA *= clamp(1. - (c.w / uDist - 1.) * 1.5, .62, 1.18) * uFade;   // near parts read brighter, which gives depth
  gl_Position = c;
  float twinkle = uKind > .5 ? .75 + .25 * sin(uTime * (1.5 + h(aSeed) * 3.) + aSeed * 60.) : 1.;
  gl_PointSize = max(1., aSize * uPix / c.w * twinkle * uSwell);
}`;

const FX_FS = `
precision mediump float;
uniform mediump float uKind;
uniform float uPoints;
varying vec3 vCol; varying float vA, vStar;
void main(){
  float a = vA;
  if (uPoints > .5) {
    vec2 q = gl_PointCoord - .5;
    float r = length(q) * 2.;
    if (r > 1.) discard;
    if (uKind < .5) { gl_FragColor = vec4(vCol * (1.08 - .3 * r * r) * a, 1.); return; }
    a *= 1. - r;
    if (vStar > .5) a += (max(0., 1. - abs(q.x) * 20.) * max(0., 1. - abs(q.y) * 2.6)
                        + max(0., 1. - abs(q.y) * 20.) * max(0., 1. - abs(q.x) * 2.6)) * .45 * vA;
  }
  gl_FragColor = vec4(vCol, a);
}`;

// attrs: [name, size, offset in floats]; stride in floats
function program(vs, fs, attrs, stride, uniforms) {
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  attrs.forEach(([name], i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return { p, attrs, stride: stride * 4, u: Object.fromEntries(uniforms.map(n => [n, gl.getUniformLocation(p, n)])) };
}
const bedProg = program(BED_VS, BED_FS, [["aPos",3,0],["aNorm",3,3],["aUV",2,6],["aCol",3,8]], 12, ["uMVP","uOffset","uTime","uBuild","uRot","uTex","uBack"]);
const fxProg = program(FX_VS, FX_FS, [["aPos",3,0],["aCol",3,3],["aSize",1,6],["aAlpha",1,7],["aSeed",1,8]], 9, ["uMVP","uOffset","uTime","uBuild","uMouse","uPix","uSpin","uAspect","uHover","uSwell","uFade","uDist","uKind","uPoints"]);

let enabled = 0;
function use(prog, buffer) {
  gl.useProgram(prog.p);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let i = prog.attrs.length; i < enabled; i++) gl.disableVertexAttribArray(i);
  enabled = prog.attrs.length;
  prog.attrs.forEach(([, size, offset], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, prog.stride, offset * 4); });
}
function makeBuffer(data, stride) {
  const id = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, id);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return { id, count: data.length / stride };
}

// ─── Flowers on the GPU ────────────────────────────────────────────────────
const made = new Map();
function texture(type) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas(type).canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const PARTS = ["mesh", "solid", "glow", "lines", "trails", "spikes"];
function upload(type, make) {
  const g = buildGroup(type, make);
  const G = { type, tex: texture(type), bx: g.bx, by: g.by };
  for (const part of PARTS) G[part] = makeBuffer(g[part], part === "mesh" ? 12 : 9);
  return G;
}
const release = G => { for (const part of PARTS) gl.deleteBuffer(G[part].id); gl.deleteTexture(G.tex); };

const SIDES = [leftSpray, rightBunch];
function bunch(side) {
  const key = side + ":" + shown[side].id;
  let G = made.get(key);
  if (!G) {
    G = upload(shown[side], SIDES[side]);
    // keep only a handful of bunches in graphics memory
    for (const [old, other] of made) {
      if (made.size < 6) break;
      if (!shown.some((type, s) => old === s + ":" + type.id)) { release(other); made.delete(old); }
    }
    made.set(key, G);
  }
  return G;
}

const pollen = (() => {
  seed = 31;
  const data = [];
  for (let i = 0; i < 900; i++) {
    const p = [jit(13), jit(6), jit(3)], c = mix([1, 0.91, 0.94], [1, 0.8, 0.35], rnd());
    data.push(p[0], p[1], p[2], c[0], c[1], c[2], 0.007 + rnd() * 0.018, 0.1 + rnd() * 0.32, rnd());
  }
  return makeBuffer(new Float32Array(data), 9);
})();

// ─── Drawing ───────────────────────────────────────────────────────────────
const F = 3.17;
function camera(aspect, dist, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
  const near = 0.5, far = 40, a = (far + near) / (near - far), b = 2 * far * near / (near - far), fx = F / aspect;
  return {
    // projection * translate(0, 0, -dist) * rotX(pitch) * rotY(yaw), column major
    mvp: new Float32Array([fx*cy, F*sx*sy, -a*cx*sy, cx*sy,   0, F*cx, a*sx, -sx,   fx*sy, -F*sx*cy, a*cx*cy, -cx*cy,   0, 0, -a*dist+b, dist]),
    rot: new Float32Array([cy, sx*sy, -cx*sy,   0, cx, sx,   sy, -sx*cy, cx*cy]),
  };
}

const view = { time: 0, spin: 0, hover: 0, mouse: [9, 9], trails: true, still: false };

// shot: { cam, offset, build, height, aspect }
function fx(buffer, mode, kind, shot, swell = 1, fade = 1) {
  const u = fxProg.u;
  use(fxProg, buffer.id);
  gl.uniformMatrix4fv(u.uMVP, false, shot.cam.mvp);
  gl.uniform2f(u.uOffset, shot.offset[0], shot.offset[1]);
  gl.uniform1f(u.uTime, view.time);
  gl.uniform1f(u.uBuild, shot.build);
  gl.uniform2f(u.uMouse, view.mouse[0], view.mouse[1]);
  gl.uniform1f(u.uHover, view.hover);
  gl.uniform1f(u.uPix, shot.height * 0.5 * F);
  gl.uniform1f(u.uSpin, view.spin);
  gl.uniform1f(u.uAspect, shot.aspect);
  gl.uniform1f(u.uDist, shot.dist);
  gl.uniform1f(u.uSwell, swell);
  gl.uniform1f(u.uFade, fade);
  gl.uniform1f(u.uKind, kind);
  gl.uniform1f(u.uPoints, mode === gl.POINTS ? 1 : 0);
  gl.drawArrays(mode, 0, buffer.count);
}

function drawFlowers(G, shot, back) {
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);

  const u = bedProg.u;
  use(bedProg, G.mesh.id);
  gl.bindTexture(gl.TEXTURE_2D, G.tex);
  gl.uniformMatrix4fv(u.uMVP, false, shot.cam.mvp);
  gl.uniformMatrix3fv(u.uRot, false, shot.cam.rot);
  gl.uniform2f(u.uOffset, shot.offset[0], shot.offset[1]);
  gl.uniform1f(u.uTime, view.time);
  gl.uniform1f(u.uBuild, shot.build);
  gl.uniform3fv(u.uBack, back);
  gl.drawArrays(gl.TRIANGLES, 0, G.mesh.count);

  fx(G.solid, gl.POINTS, 0, shot);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
  fx(G.glow, gl.POINTS, 1, shot, 3.6, 0.14);                  // a soft halo, then the crisp sparks on top
  fx(G.lines, gl.LINES, 1, shot);
  fx(G.spikes, gl.LINES, 3, shot);
  fx(G.glow, gl.POINTS, 1, shot);
  if (view.trails && !view.still) fx(G.trails, gl.LINES, 2, shot);
  gl.depthMask(true);
}

// ─── Picker ────────────────────────────────────────────────────────────────
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const chosen = [typeById(store.get("flowers:left") || "crimson").id, typeById(store.get("flowers:right") || "crimson").id];
const KEYS = [["flowers:left", "flowers:leftColor"], ["flowers:right", "flowers:rightColor"]];
const isColour = v => /^#[0-9a-f]{6}$/i.test(v || "");
const tint = KEYS.map(k => isColour(store.get(k[1])) ? store.get(k[1]) : "");   // "" = the flower's own colour
const shown = chosen.map((id, s) => variant(typeById(id), tint[s]));            // what is on screen right now
const born = [null, null];
let applyTo = "both";
const targets = () => applyTo === "both" ? [0, 1] : [Number(applyTo)];

const panel = document.getElementById("panel");
const opener = document.getElementById("open");
const closer = document.getElementById("close");
let panelOpen = store.get("flowers:panel") === "open";
function showPanel(open, remember = true) {
  const hadFocus = panel.contains(document.activeElement);
  panelOpen = open;
  document.body.classList.toggle("open", open);
  panel.inert = !open;
  opener.inert = open;
  opener.setAttribute("aria-expanded", open);
  if (remember) store.set("flowers:panel", open ? "open" : "closed");
  if (!open && hadFocus) opener.focus({ preventScroll: true });
}
opener.addEventListener("click", () => { showPanel(true); closer.focus({ preventScroll: true }); });
closer.addEventListener("click", () => showPanel(false));
addEventListener("keydown", e => { if (e.key === "Escape" && panelOpen) showPanel(false); });

const list = document.getElementById("list");
const cards = TYPES.map(type => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "card"; b.dataset.id = type.id;
  b.style.setProperty("--accent", type.accent);
  b.innerHTML = `<span class="thumb"></span><span class="name">${type.name}</span><span class="tags"></span>`;
  b.addEventListener("click", () => pick(type.id));
  list.appendChild(b);
  return b;
});
function mark() {
  for (const c of cards) {
    const l = chosen[0] === c.dataset.id, r = chosen[1] === c.dataset.id;
    c.setAttribute("aria-pressed", l || r);
    c.querySelector(".tags").textContent = l && r ? "L R" : l ? "L" : r ? "R" : "";
  }
  chosen.forEach((id, s) => opener.style.setProperty("--c" + s, tint[s] || typeById(id).accent));
  markColour();
}

const pending = new Set(), regrow = new Set();
let timer = 0;
function rebuild(sides, delay) {
  for (const s of sides) pending.add(s);
  clearTimeout(timer);
  document.body.classList.add("busy");
  // let the highlight paint (and a dragged colour settle) before the brief geometry build
  timer = setTimeout(() => {
    for (const s of pending) {
      shown[s] = variant(typeById(chosen[s]), tint[s]);
      bunch(s);
      if (regrow.has(s)) born[s] = null;
    }
    pending.clear(); regrow.clear();
    document.body.classList.remove("busy");
  }, delay);
}
function pick(id) {
  for (const s of targets()) {
    chosen[s] = id; tint[s] = "";                // a newly picked flower starts in its own colour
    store.set(KEYS[s][0], id); store.set(KEYS[s][1], "");
    regrow.add(s);
  }
  mark();
  rebuild(targets(), 30);
}

// ─── Colour ────────────────────────────────────────────────────────────────
const COLOURS = [["", "Natural"], ["#c4001d", "Red"], ["#e30845", "Crimson"], ["#ff5c93", "Pink"], ["#ff6a08", "Orange"], ["#ffd400", "Yellow"],
  ["#f4f0e8", "White"], ["#b48cff", "Lavender"], ["#8a2be2", "Violet"], ["#2468f0", "Blue"], ["#12c2c9", "Aqua"]];
const swatches = document.getElementById("swatches"), custom = document.getElementById("custom"), colourName = document.getElementById("colourName");
const chips = COLOURS.map(([value, name]) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = value ? "sw" : "sw natural"; b.dataset.value = value;
  b.title = value ? name : "The flower's own colour"; b.setAttribute("aria-label", b.title);
  if (value) b.style.setProperty("--sw", value); else b.textContent = "↺";
  b.addEventListener("click", () => paint(value, 30));
  swatches.insertBefore(b, custom.parentElement);
  return b;
});
function markColour() {
  const values = targets().map(s => tint[s].toLowerCase());
  const same = values.every(v => v === values[0]) ? values[0] : null;    // null: the two sides differ
  for (const b of chips) b.setAttribute("aria-pressed", b.dataset.value === same);
  const preset = COLOURS.find(([v]) => v === same), own = !!same && !preset;
  custom.parentElement.classList.toggle("on", own);
  custom.parentElement.style.setProperty("--sw", own ? same : "transparent");
  colourName.textContent = same === null ? "mixed" : preset ? preset[1] : same;
  if (same) custom.value = same;
}
function paint(value, delay) {
  for (const s of targets()) { tint[s] = value; store.set(KEYS[s][1], value); }
  mark();
  rebuild(targets(), delay);
}
custom.addEventListener("input", () => paint(custom.value, 220));
for (const b of document.querySelectorAll("[data-apply]")) b.addEventListener("click", () => {
  applyTo = b.dataset.apply;
  for (const o of document.querySelectorAll("[data-apply]")) o.setAttribute("aria-pressed", o === b);
  markColour();
});
document.getElementById("trails").addEventListener("change", e => view.trails = e.target.checked);
document.getElementById("replay").addEventListener("click", () => born.fill(null));

// Real thumbnails, made one per frame once the picker is first opened.
const queue = TYPES.slice();
const thumb = document.createElement("canvas");
thumb.width = thumb.height = 144;
function thumbnail() {
  const type = queue.shift();
  const G = upload(type, single);
  const size = 288, back = [0.045, 0.03, 0.065];
  canvas.width = canvas.height = size;
  gl.viewport(0, 0, size, size);
  gl.clearColor(back[0], back[1], back[2], 1);
  gl.depthMask(true);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const keep = { ...view };
  Object.assign(view, { time: 0, spin: 0, hover: 0, still: true });
  const near = F * Math.max(G.bx, G.by) * 1.04;
  drawFlowers(G, { cam: camera(1, near, 0, 0), offset: [0, 0], build: 3, height: size, aspect: 1, dist: near }, back);
  Object.assign(view, keep);
  const g = thumb.getContext("2d");
  g.clearRect(0, 0, 144, 144);
  g.drawImage(canvas, 0, 0, 144, 144);
  cards[TYPES.indexOf(type)].querySelector(".thumb").style.backgroundImage = `url(${thumb.toDataURL()})`;
  release(G);
}

// ─── Interaction ───────────────────────────────────────────────────────────
view.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let yaw = 0, pitch = 0.04, userYaw = 0, userPitch = 0.04, zoom = 1, dragging = false, px = 0, py = 0, hoverTarget = 0;
canvas.addEventListener("pointerdown", e => {
  if (panelOpen) showPanel(false);          // touching the flowers folds the picker away
  dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointerup", () => dragging = false);
canvas.addEventListener("pointercancel", () => dragging = false);
canvas.addEventListener("pointerleave", () => hoverTarget = 0);
canvas.addEventListener("pointermove", e => {
  view.mouse = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2];
  hoverTarget = dragging ? 0 : 1;
  if (!dragging) return;
  userYaw = Math.max(-0.55, Math.min(0.55, userYaw + (e.clientX - px) * 0.005));
  userPitch = Math.max(-0.5, Math.min(0.6, userPitch + (e.clientY - py) * 0.004));
  px = e.clientX; py = e.clientY;
});
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.max(0.55, Math.min(1.6, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });

// ─── Frame loop ────────────────────────────────────────────────────────────
const title = document.querySelector("header");
let last = 0, slide = panelOpen ? 1 : 0, started = null;
const solo = [0, 0], gone = [0, 0];     // eased 0…1: this side is taking the middle / has left the stage

function tick(ms) {
  requestAnimationFrame(tick);
  if (panelOpen && queue.length) thumbnail();
  const time = ms / 1000, dt = Math.min(0.05, time - last); last = time;
  if (started === null) started = time;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H);

  const nextYaw = yaw + (userYaw - yaw) * (1 - Math.exp(-dt * 6));
  view.spin += (Math.abs(nextYaw - yaw) / Math.max(dt, 0.001) * 0.6 - view.spin) * 0.08;
  yaw = nextYaw;
  pitch += (userPitch - pitch) * (1 - Math.exp(-dt * 6));
  view.hover += (hoverTarget - view.hover) * 0.08;
  view.time = view.still ? 0 : time;
  const age = since => view.still ? 2 : (time - since) / 2.8;

  // the flowers have the whole window; they only make room while the picker is open
  slide += ((panelOpen ? 1 : 0) - slide) * (view.still ? 1 : 1 - Math.exp(-dt * 8));
  const narrow = innerWidth <= 720;
  const left = narrow ? 0 : 232 * slide, bottom = narrow ? 244 * slide : 0;
  const wide = innerWidth / innerHeight >= 1.15;
  const aspect = W / H, sx = 1 - left / innerWidth;
  const cx = left / innerWidth;
  let places;
  if (wide) places = [{ x: -0.43, y: -0.12, hx: 0.42, hy: 0.66 }, { x: 0.55, y: -0.04, hx: 0.31, hy: 0.66 }];
  else {   // tall windows: one above the other, between the title and the controls
    const top = title.offsetTop + title.offsetHeight, room = innerHeight - Math.max(58, bottom) - top;
    places = [0.94, 0.80].map((hx, i) => ({ x: 0, y: 1 - 2 * (top + room * (i ? 0.75 : 0.25)) / innerHeight, hx, hy: room / innerHeight * 0.50 }));
  }

  // choosing Left or Right brings that bunch to the middle and sends the other one off stage
  const only = applyTo === "both" ? null : Number(applyTo), ease = view.still ? 1 : 1 - Math.exp(-dt * 5);
  const middle = wide ? { x: 0, y: -0.11, hx: 0.66, hy: 0.69 }
    : { x: 0, y: (places[0].y + places[1].y) / 2, hx: 0.94, hy: places[0].hy * 1.9 };

  gl.depthMask(true);
  gl.clearColor(BACKDROP[0], BACKDROP[1], BACKDROP[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
  fx(pollen, gl.POINTS, 1, { cam: camera(aspect, 9, yaw, pitch), offset: [0, 0], build: age(started), height: H, aspect, dist: 9 });
  gl.depthMask(true);

  places.forEach((home, i) => {
    solo[i] += ((only === i ? 1 : 0) - solo[i]) * ease;
    gone[i] += ((only !== null && only !== i ? 1 : 0) - gone[i]) * ease;
    if (gone[i] > 0.985) return;
    const place = {};
    for (const k in home) place[k] = lerp(home[k], middle[k], solo[i]);
    const G = bunch(i);
    if (born[i] === null) born[i] = time;
    const exit = gone[i] * 2.5 * (i ? 1 : -1);                    // sideways on wide windows, up or down on tall ones
    const x = cx + place.x * sx + (wide ? exit : 0), y = place.y - (wide ? 0 : exit);
    const dist = Math.max(F * G.by / place.hy, F * G.bx / (aspect * place.hx * sx)) * zoom;
    const sway = view.still ? 0 : Math.sin(time * 0.32 + i * 2.1) * 0.32;
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    drawFlowers(G, { cam: camera(aspect, dist, yaw + sway, pitch), offset: [x, y], build: age(born[i]), height: H, aspect, dist }, BACKDROP);
  });
}

mark();
showPanel(panelOpen, false);
requestAnimationFrame(tick);
