// 규칙과 물리. 화면을 모른다. x: 옆, z: 내려간 거리, y: 높이 (미터, 초, 톤)
export const G = 9.81, GRID = { step: 1.25, nx: 257, nz: 2177, x0: -160, z0: -160 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 부드러운 잡음 -1..1 */
export function noise(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; }

// ───────── 산
/** 산 하나를 만든다. 같은 seed 면 언제나 같은 산이다 */
export function makeMountain(def, seed) {
  const r = random(seed * 7919 + def.id.length * 131 + def.stages), S = [], ph = [r() * 6.3, r() * 6.3, r() * 6.3], turn = def.wide > 65 ? 1 : .55;
  const mid = (z) => (Math.sin(z / 330 + ph[0]) * 30 + Math.sin(z / 151 + ph[1]) * 11) * turn * ease(-40, 160, z);
  // 단: 완만한 턱 → 눈판이 얹힌 어깨 → 가파른 골 → 틈
  let z = 22; for (let i = 0; i < def.stages; i++) { const len = Math.round(300 + r() * 70); S.push({ i, z, len }); z += len; } const hut = z + 70;
  const slope = (q) => { if (q < 0) return q > -110 ? mix(.3, .62, -q / 110) : .62; if (q > hut - 45) return mix(.2, .03, ease(hut - 45, hut + 15, q)) + ease(hut + 70, hut + 170, q) * .72; const s = S.find((s) => q < s.z + s.len) ?? S[S.length - 1], u = (q - s.z) / s.len; if (q < 22) return .46; return def.steep * (mix(s.i ? .2 : .46, .66, ease(.1, .27, u)) - .28 * ease(.6, .74, u) - .17 * ease(.76, .84, u) + .01 * ease(.9, 1, u)); };
  const ZN = 4200, Z0 = -1400, line = new Float32Array(ZN); { let h = 0; for (let i = -Z0; i < ZN; i++) { line[i] = h; h -= slope(i + Z0 + .5); } h = 0; for (let i = -Z0 - 1; i >= 0; i--) { const q = i + Z0; h += q > -260 ? slope(q) : -.9; line[i] = h; } }
  const fall = (q) => { const f = clamp(q - Z0, 0, ZN - 2), i = Math.floor(f); return line[i] + (line[i + 1] - line[i]) * (f - i); };
  // 골: 단마다 세 갈래, 아래에서 둘이 만난다
  for (const s of S) { const join = r() < .5 ? 0 : 2, w = def.wide * .62; s.lanes = [-1, 0, 1].map((k, i) => { const from = k * w + (r() - .5) * 12, to = i === join ? k * w * .28 : k * w * .92; return { from, to, deep: 2.6 + r() * 2.4 }; }); }
  const laneX = (s, i, q) => mid(q) + mix(s.lanes[i].from, s.lanes[i].to, ease(s.z + s.len * .4, s.z + s.len * .78, q));
  const slabs = [], gaps = [], trees = [], rocks = [], lips = [], flags = [];
  for (const s of S) {
    const order = [0, 1, 2].map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), n = s.i === 0 ? 1 : r() < .3 ? 2 : 3, big = Math.floor(r() * n);
    for (let k = 0; k < n; k++) { const i = s.i === 0 ? 1 : order[k], w = s.i === 0 ? def.wide * 1.62 : (k === big ? 44 + r() * 14 : 25 + r() * 12) * (def.wide < 60 ? .72 : 1), top = s.z + s.len * (.17 + r() * .07) - (s.i === 0 ? 32 : 0), len = 46 + r() * 22 + (k === big && s.i ? 14 : 0), side = r() < .5 ? -1 : 1; slabs.push({ id: slabs.length, stage: s.i, lane: i, x: s.i ? laneX(s, i, top + 20) : mid(top + 20), z: top, len, w, thick: s.i ? 1.5 + r() * .9 : 1.1 + r() * .3, side, seed: r() * 100, ripe: s.i === 0 && k === 0, cut: 0, hit: 0, gone: 0, at: 0, front: 0 }); }
    const gz = s.z + s.len * .87, gw = mix(def.gap[0], def.gap[1], clamp((s.i + r() * 1.6) / def.stages, 0, 1)) * (s.i === 0 ? .8 : 1), side = r() < .5 ? -1 : 1; const g = { id: s.i, z: gz, w: gw, x: mid(gz), half: def.wide + 34, bridge: mid(gz) + side * def.wide * (.72 + r() * .16), bw: 12, seed: r() * 100, fill: new Float32Array(64), done: 0 }; gaps.push(g);
    if (s.i && r() < .75) { const i = Math.floor(r() * 3), q = slabs.filter((b) => b.stage === s.i)[0]; lips.push({ x: q.x + (r() - .5) * 8, z: q.z - 10 - r() * 5, w: 15 + r() * 7, h: 1.5 + r() * .8 }); }
  }
  const lipAt = (x, q) => { let h = 0; for (const l of lips) { const d = q - l.z; if (d < -16 || d > 2.5) continue; const e = 1 - ease(l.w * .55, l.w, Math.abs(x - l.x)); h += l.h * e * (d <= 0 ? ease(-16, 0, d) ** 1.4 : 1 - ease(0, 2.5, d)); } return h; };
  const open = [r() < .5 ? 1 : 0, r() < .5 ? 1 : 0];
  /** 눈판과 틈을 빼고 본 땅의 높이. 어디서나 셀 수 있다 */
  function bare(x, q) {
    const c = mid(q), u = x - c, a = Math.abs(u), side = u < 0 ? 0 : 1; let h = fall(q);
    const st = S.find((s) => q < s.z + s.len) ?? S[S.length - 1], k = ease(st.z + st.len * .16, st.z + st.len * .34, q) * (1 - ease(st.z + st.len * .8, st.z + st.len * .98, q)); if (k > 0 && a < def.wide + 40) for (let i = 0; i < 3; i++) { const d = (x - laneX(st, i, q)) / 19; if (d * d < 9) h -= st.lanes[i].deep * k * Math.exp(-d * d); }
    // 어깨: 골짜기의 양옆. 어떤 곳은 낮아 구름바다가 보인다
    const over = a - def.wide; if (over > -26) { const wall = 8 + 34 * ease(-.35, .75, noise(q / 210, side * 9 + 3, seed)) * (open[side] ? .7 : 1.15); const up = ease(-26, 62, over); h += wall * up + (over > 0 ? noise(x / 21, q / 21, seed + 5) * 3.2 * ease(0, 40, over) : 0); if (over > 66) { const d = over - 66; h -= d * mix(.34, .86, ease(0, 90, d)); const crest = (v) => 1 - Math.sqrt(v * v + .012) , rib = crest(noise(q / 235 + side * 40 + d / 900, d / 1500, seed + 9)), fork = crest(noise(q / 112 + d / 300, d / 420 + side * 9, seed + 12)), rg = 1 - Math.abs(noise(x / 160 + 7, q / 190, seed + 14)); h += rib * rib * Math.min(d, 900) * .52 + fork * fork * Math.min(d, 420) * .11 + rg * rg * 46 * ease(10, 150, d) - ease(60, 500, d) * 60; const horn = Math.max(0, noise(q / 390 + side * 17, 4.4, seed + 21) - .12); h += horn * 210 * ease(20, 130, d) * (1 - ease(130, 420, d)); } }
    h += noise(x / 130, q / 150, seed + 1) * 4.2 * ease(20, 90, q) + noise(x / 41, q / 46, seed + 2) * 1.15 * ease(0, 60, q) + noise(x / 12, q / 14, seed + 3) * .17; if (q < -70) { const k = ease(-70, -240, q), e = noise(x / 170 + 3, q / 210, seed + 31); h += k * ((1 - Math.abs(e)) ** 2 * 95 - Math.abs(x - 26) * .34 + (1 - Math.abs(noise(x / 58, q / 64, seed + 33))) ** 2 * 26); } return h + lipAt(x, q);
  }
  const { step, nx, nz, x0, z0 } = GRID, H = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = bare(x0 + i * step, z0 + j * step);
  const M = { def, seed, S, H, hut, mid, bare, laneX, slabs, gaps, trees, rocks, lips, flags, length: hut };
  // 나무: 골의 가파른 곳. 숲이 짙은 산은 단마다 있다
  for (const s of S) { if (s.i && r() < def.wood) { const n = 70 + Math.floor(r() * 50), a = s.z + s.len * .42, b = s.z + s.len * .74, from = -def.wide * .95, wide = def.wide * 1.9, clear = r() * wide + from; for (let i = 0; i < n; i++) { const tz = mix(a, b, r()), tx = mid(tz) + from + r() * wide; if (Math.abs(tx - mid(tz) - clear) < 7 || trees.some((t) => Math.abs(t.x - tx) < 4.2 && Math.abs(t.z - tz) < 5.5)) continue; trees.push({ x: tx, z: tz, h: 9 + r() * 8, down: 0, dir: 0 }); } } }
  for (let i = 0; i < 330; i++) { const tz = r() * (hut + 60), side = r() < .5 ? -1 : 1, tx = mid(tz) + side * (def.wide + 14 + r() * r() * 62); if (noise(tx / 40, tz / 60, seed + 11) > -.1 && Math.abs(tz - hut) > 10) trees.push({ x: tx, z: tz, h: 6 + r() * 9, down: 0, dir: 0 }); }
  for (let i = 0; i < 150; i++) { const tz = r() * (hut - 90) + 20, inside = i < def.stages * 5, side = r() < .5 ? -1 : 1, tx = mid(tz) + (inside ? (r() - .5) * 2 * def.wide : side * (def.wide + 4 + r() * 70)), size = inside ? 1.1 + r() * 1.6 : 1.2 + r() * r() * 6; if (inside && (slabs.some((b) => Math.abs(tx - b.x) < b.w / 2 + 7 && tz > b.z - 34 && tz < b.z + b.len + 14) || gaps.some((g) => Math.abs(tz - g.z) < g.w / 2 + 16) || tz < 200)) continue; rocks.push({ x: tx, z: tz, s: size, a: r() * 6.3 }); }
  for (const b of slabs) { for (const k of [-1, 1]) flags.push({ x: b.x + k * (b.w / 2 + 1.5), z: b.z + crackZ(b, k * .5) - 1, s: 1 }); const n = Math.round(b.w / 11); for (let i = 1; i < n; i++) flags.push({ x: b.x + (i / n - .5) * b.w, z: b.z + crackZ(b, i / n - .5) - 1.4, s: .42 }); }
  // 가까운 것만 빨리 찾게 줄을 나눈다
  M.rowT = rows(trees); M.rowR = rows(rocks); return M;
}
const ROW = 12, rows = (list) => { const m = new Map(); for (const t of list) { const k = Math.floor(t.z / ROW); (m.get(k) ?? m.set(k, []).get(k)).push(t); } return m; };
/** 눈판에 이미 가 있는 금의 모양. u: -0.5..0.5 */
export const crackZ = (b, u) => 5 + Math.abs(u) * Math.abs(u) * 22 + noise(u * 7 + b.seed, 3.1) * 2.6 + noise(u * 23 + b.seed, 9.7) * 1.3 + (hash(Math.round(u * 34), 7, Math.floor(b.seed)) - .5) * 1.5 + (hash(Math.round(u * 120), 3, Math.floor(b.seed)) - .5) * .55;
/** 눈판의 두께 (0..thick). 가장자리는 얇다 */
export function slabThick(b, x, z) { const u = (x - b.x) / b.w, v = (z - b.z) / b.len; if (u < -.56 || u > .56 || v < -.12 || v > 1.2) return 0; const e = (1 - ease(.4, .54, Math.abs(u + noise(z / 27, b.seed) * .04))) * (1 - ease(.74, 1.1, v + noise(x / 34, b.seed + 4) * .10)) * ease(-.1, .1, v); return b.thick * e; }
export const gapZ = (g, x) => g.z + noise(x / 26, g.seed) * 7 + noise(x / 7, g.seed + 5) * 1.3;
export const gapW = (g, x) => g.w * (.82 + noise(x / 19, g.seed + 9) * .2) * (1 - ease(g.half - 14, g.half, Math.abs(x - g.x)));
export const gapBin = (g, x) => clamp(Math.floor(((x - g.x) / g.half * .5 + .5) * 64), 0, 63);
export const gapFill = (g, x) => { const f = clamp(((x - g.x) / g.half * .5 + .5) * 64 - .5, 0, 62.99), i = Math.floor(f); return Math.max(mix(g.fill[i], g.fill[i + 1], f - i), 1 - ease(g.bw - 1.5, g.bw + 1.5, Math.abs(x - g.bridge))); };
/** 틈의 어디쯤인가: 0 밖, 0..1 안쪽 깊이 */
export const inGap = (g, x, z) => { const w = gapW(g, x) / 2, d = Math.abs(z - gapZ(g, x)); return w < .8 || d > w ? 0 : 1 - gapFill(g, x); };

export function gridAt(M, x, z) { const { step, nx, nz, x0, z0 } = GRID, fx = clamp((x - x0) / step, 0, nx - 1.001), fz = clamp((z - z0) / step, 0, nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i, H = M.H; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + nx] * (1 - u) + H[k + nx + 1] * u) * v; }

// ───────── 한 판
export const STATE = { step: 2.5, nx: 128, nz: 1024, x0: -160, z0: -160 }; // 눈의 상태: 쓸린 바닥, 쌓인 눈
/** slow: 해가 천천히 진다 (느긋하게) */
export function newRun(M, ski, slow = false) {
  for (const b of M.slabs) Object.assign(b, { cut: 0, hit: 0, gone: 0, at: 0, front: 0, warn: 0 }); for (const g of M.gaps) { g.fill.fill(0); g.done = 0; } for (const t of M.trees) t.down = 0;
  const x = M.mid(0), run = { M, ski, slow, t: 0, sun: M.def.limit, over: "", bits: [], slides: [], tons: 0, total: M.slabs.reduce((s, b) => s + tonsOf(b), 0), chain: 0, best: 0, filled: 0, felled: 0, crashes: 0, leap: 0, top: 0, ev: [], line: [], bed: new Uint8Array(STATE.nx * STATE.nz), heap: new Uint8Array(STATE.nx * STATE.nz), dirty: [1e9, -1], rnd: random(M.seed + 77),
    p: { x, z: 2, y: 0, vx: 0, vy: 0, vz: 8, yaw: 0, edge: 0, air: 0, crouch: 0, held: false, down: 0, safe: 0, bury: 0, dust: 0, skid: 0, slip: 0, rough: 0, wind: 0, land: 0, n: [0, 1, 0], onBed: false, inSlab: null, brake: 0 } };
  run.p.y = ground(run, x, 2); run.p.vy = (gridAt(M, x, 4) - gridAt(M, x, 2)) / 2 * run.p.vz; return run;
}
/** 눈판 하나의 무게. 1세제곱미터에 0.28톤 */
export const tonsOf = (b) => b.w * b.len * b.thick * .28 * .86;
const cell = (x, z) => { const i = Math.floor((x - STATE.x0) / STATE.step), j = Math.floor((z - STATE.z0) / STATE.step); return i < 0 || j < 0 || i >= STATE.nx || j >= STATE.nz ? -1 : j * STATE.nx + i; };
const soft = (A, x, z) => { const fx = (x - STATE.x0) / STATE.step - .5, fz = (z - STATE.z0) / STATE.step - .5, i = clamp(Math.floor(fx), 0, STATE.nx - 2), j = clamp(Math.floor(fz), 0, STATE.nz - 2), u = clamp(fx - i, 0, 1), v = clamp(fz - j, 0, 1), k = j * STATE.nx + i; return ((A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + STATE.nx] * (1 - u) + A[k + STATE.nx + 1] * u) * v) / 255; };
export const HEAP = 1.5; // 쌓인 눈의 가장 높은 두께
/** 발밑의 높이: 땅 + 남은 눈판 + 쌓인 눈 */
export function ground(run, x, z) { let y = gridAt(run.M, x, z); for (const b of run.M.slabs) if (z > b.z - 9 && z < b.z + b.len * 1.2 && Math.abs(x - b.x) < b.w * .57) { const h = slabThick(b, x, z); if (h) y += b.gone ? h * (1 - ease(.2, .5, soft(run.bed, x, z))) : h; } return y + soft(run.heap, x, z) * HEAP; }

const say = (run, type, more) => run.ev.push({ type, ...more });
/** 눈판을 끊는다. 내가 그은 금보다 아래의 눈만 내려간다 */
function release(run, b, x, z, by) {
  if (b.gone) return; const r = run.rnd, top = Math.max(b.z + 2, by === "me" ? z + 1 : b.z + 3), share = clamp((b.z + b.len - top) / b.len, .06, 1), tons = tonsOf(b) * share, n = Math.round(clamp(tons / 9, 26, 96)); b.gone = 1; b.at = run.t; b.front = top;
  const link = by === "slide" ? run.slides[run.slides.length - 1]?.link + 1 || 1 : 1, s = { id: run.slides.length, slab: b.id, tons, light: b.ripe, heavy: b.ripe ? 0 : tons + (by === "slide" ? 260 : 0), link, x, z, t: run.t, by, live: n, v: 0 }; run.slides.push(s); if (by !== "self") { run.tons += tons; } run.chain = link; run.best = Math.max(run.best, link);
  for (let i = 0; i < n; i++) { const u = (i + r()) / n - .5, q = Math.sqrt(r()), px = b.x + u * b.w * .94, pz = mix(top, b.z + b.len, q), d = Math.hypot(px - x, pz - z); run.bits.push({ s, x: px, z: pz, y: 0, vx: 0, vz: 0, v: 0, m: tons / n, wait: d / 75, age: 0, r: r(), size: Math.sqrt(b.w * b.len * share / n) * .66 }); }
  say(run, "break", { x, z, tons, slab: b, link, by });
}
/** 눈사태의 덩이들. 골을 따라 흐르고, 틈에 빠지고, 나무를 눕히고, 완만한 곳에서 멈춘다 */
function flow(run, dt) {
  const M = run.M, mark = (A, k, v) => { if (k >= 0 && A[k] < v) { A[k] = v; const j = Math.floor(k / STATE.nx); if (j < run.dirty[0]) run.dirty[0] = j; if (j > run.dirty[1]) run.dirty[1] = j; } }; let far = 0;
  for (const b of run.bits) {
    if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { b.vz = 1.5; const R = Math.ceil(b.size / STATE.step); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (b.z + j * STATE.step >= b.s.z - 2) mark(run.bed, cell(b.x + i * STATE.step, b.z + j * STATE.step), 255); } continue; } b.age += dt;
    const e = 2.4, hx = (gridAt(M, b.x + e, b.z) - gridAt(M, b.x - e, b.z)) / (2 * e), hz = (gridAt(M, b.x, b.z + e) - gridAt(M, b.x, b.z - e)) / (2 * e), v = Math.hypot(b.vx, b.vz) + .01, mu = clamp(.45 - b.s.heavy * .000072, .25, .43), k = 1.62;
    b.vx += (-G * hx * k * .72 - (b.vx / v) * mu * G - b.vx * v * .0068 - b.vx * .35) * dt; b.vz += (-G * hz * k - (b.vz / v) * mu * G - b.vz * v * .0068) * dt; if (b.vz < 0) b.vz = 0; b.x += b.vx * dt + (noise(b.age * 1.3, b.r * 90) * 2.2) * dt; b.z += b.vz * dt; b.v = v; if (v > far) far = v;
    for (let q = -1; q <= 1; q++) mark(run.bed, cell(b.x + q * 2.5, b.z), 255); if (b.r < .5) mark(run.heap, cell(b.x, b.z), 26);
    if (!b.s.light) for (const o of M.slabs) if (!o.gone && b.z > o.z + 2 && b.z < o.z + o.len * .8 && Math.abs(b.x - o.x) < o.w * .47) { o.hit += b.m; if (o.hit > tonsOf(o) * .22) release(run, o, b.x, b.z, "slide"); }
    for (const g of M.gaps) if (Math.abs(b.z - g.z) < g.w + 12) { const w = gapW(g, b.x) / 2; if (w > .8 && Math.abs(b.z - gapZ(g, b.x)) < w && gapFill(g, b.x) < .97) { const i = gapBin(g, b.x), per = g.half * 2 / 64, was = gapFill(g, b.x); for (let q = -3; q <= 3; q++) { const j = clamp(i + q, 0, 63); g.fill[j] = Math.min(1, g.fill[j] + (b.m * (4 - Math.abs(q)) / 16) / (per * g.w * .85)); } if (was < .8 && gapFill(g, b.x) >= .8 && !g.done) { g.done = 1; run.filled++; say(run, "fill", { x: b.x, z: g.z, gap: g }); } b.dead = 1; b.s.live--; } }
    if (v > 7) { const row = Math.floor(b.z / ROW); for (let q = row - (b.z % ROW < 2.4); q <= row; q++) for (const t of M.rowT.get(q) ?? []) if (!t.down && Math.abs(t.x - b.x) < 3.4 && Math.abs(t.z - b.z) < 2.6) { t.down = run.t + .001; t.dir = Math.atan2(b.vx, b.vz); b.vx *= .965; b.vz *= .965; if (Math.abs(t.x - M.mid(t.z)) < M.def.wide * 1.2) run.felled++; say(run, "tree", { x: t.x, z: t.z }); } }
    if ((v < 2.2 && b.age > 1.2) || b.age > 24 || (b.s.light && b.z > M.gaps[0].z + 26) || b.z > M.hut - 52 || Math.abs(b.x) > 158) { b.dead = 1; b.s.live--; const k = cell(b.x, b.z); if (k >= 0) for (const [d, a] of [[0, 90], [1, 55], [-1, 55], [STATE.nx, 55], [-STATE.nx, 55]]) if (run.heap[k + d] !== undefined) mark(run.heap, k + d, Math.min(235, run.heap[k + d] + a)); }
  }
  if (run.bits.some((b) => b.dead)) run.bits = run.bits.filter((b) => !b.dead); run.top = far; for (const s of run.slides) if (s.live <= 0 && !s.done) { s.done = 1; say(run, "settle", { slide: s }); }
}
const SUN_COST = { gap: 6, tree: 4, rock: 4, bury: 7 };
function crash(run, why) { const p = run.p; if (p.down > 0 || p.safe > 0) return; p.down = why === "gap" ? 1.15 : 1.35; run.crashes++; run.sun -= SUN_COST[why] * (run.slow ? .6 : 1); p.why = why; p.crouch = 0; p.held = false; p.bury = 0; say(run, "crash", { why, x: p.x, z: p.z }); }

/** 한 걸음. hand: { turn: -1..1, press: 웅크림, brake } */
export function step(run, hand, dt) {
  const { M, p, ski } = run; if (run.over) { flow(run, dt); return; } run.t += dt; run.sun -= dt * (run.slow ? .72 : 1); p.safe -= dt; p.land = Math.max(0, p.land - dt * 3);
  if (p.down > 0) { // 넘어졌다. 미끄러지다 일어난다
    p.down -= dt; const k = Math.exp(-dt * 3.2); p.vx *= k; p.vz *= k; if (p.why !== "gap") { p.x += p.vx * dt; p.z += p.vz * dt; } p.y = ground(run, p.x, p.z); p.air = 0; if (p.down <= 0) { if (p.why === "gap") { const g = M.gaps.find((g) => Math.abs(g.z - p.z) < g.w + 14); if (g) p.z = gapZ(g, p.x) + gapW(g, p.x) / 2 + 4; } p.y = ground(run, p.x, p.z); p.yaw = 0; p.edge = 0; p.vx = 0; p.vz = 7; p.vy = 0; p.safe = 1.6; say(run, "up", {}); }
  } else ride(run, hand, dt);
  const L = run.line, n = L.length; if (n < 1790 && (!n || Math.abs(p.z - L[n - 1]) + Math.abs(p.x - L[n - 2]) > 4)) L.push(p.x, p.z);
  flow(run, dt); for (const g of M.gaps) if (!g.passed) g.passed = 0;
  // 북벽: 지나온 눈판이 뒤에서 저절로 끊어진다
  if (M.def.chase) for (const b of M.slabs) if (!b.gone && b.stage % 2 === 1 && p.z > b.z + b.len + 26 && p.z < b.z + b.len + 60) { if (!b.warn) { b.warn = run.t; say(run, "warn", { slab: b }); } else if (run.t - b.warn > .7) release(run, b, b.x, b.z + 3, "self"); }
  if (p.z > M.hut - 14 && !run.over) { run.over = "hut"; say(run, "hut", {}); } else if (run.sun <= 0) { run.sun = 0; run.over = "night"; say(run, "night", {}); }
}
function ride(run, hand, dt) {
  const { M, p, ski } = run, e = .9, turn = clamp(hand.turn || 0, -1, 1);
  p.edge += (turn - p.edge) * (1 - Math.exp(-dt * (Math.abs(turn) > Math.abs(p.edge) ? 7.5 : 10))); p.brake += ((hand.brake ? 1 : 0) - p.brake) * (1 - Math.exp(-dt * 9));
  // 웅크렸다 놓으면 뛴다
  // 살짝 떠 있을 때 떼어도 뛰고, 내려앉기 직전에 떼면 내려앉자마자 뛴다
  p.want = Math.max(0, (p.want ?? 0) - dt); if (hand.press) { p.crouch = Math.min(1, p.crouch + dt / .42); p.held = true; } else { if (p.held) { p.want = .18; p.power = p.crouch; } p.held = false; p.crouch = Math.max(0, p.crouch - dt * 5); }
  if (p.want > 0 && p.air < .13) { p.want = 0; p.vy = p.vy + (2.7 + 2.9 * p.power) * ski.jump; if (p.air <= 0) p.from = p.z; p.air = .131; p.y += .06; say(run, "jump", { power: p.power }); }
  const air = p.air > 0;
  // 눈사태 속인가
  let near = 0, cx = 0, cz = 0, dust = 0; for (const b of run.bits) if (b.v > 3.5 && b.wait <= 0) { const dx = b.x - p.x, dz = b.z - p.z, d = dx * dx + dz * dz; if (d < 22) { near++; cx += b.vx; cz += b.vz; } if (d < 500) dust += 1 - d / 500; } p.dust += (Math.min(1, dust / 7) - p.dust) * dt * 4;
  const high = p.y - (air ? ground(run, p.x, p.z) : p.y); if (near && high < 1.6) { const k = Math.min(3, near); const mine = run.slides.some((s) => s.by === "me" && run.t - s.t < 1) || !run.bits.some((b) => b.v > 3.5 && b.wait <= 0 && !M.slabs[b.s.slab]?.ripe && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < 22); p.bury += mine ? 0 : dt * (.08 + .11 * k); // 막 끊은 눈에서는 빠져나올 틈을 주고, 맨 위의 눈판에는 묻히지 않는다
    p.vx += (cx / near - p.vx) * dt * .8; p.vz += (cz / near - p.vz) * dt * .8; if (p.bury >= 1) return crash(run, "bury"); } else p.bury = Math.max(0, p.bury - dt * .8); p.near = near;
  const speed0 = Math.hypot(p.vx, p.vz), grip = near ? .5 : 1;
  if (!Number.isFinite(p.yaw)) p.yaw = 0; const rate = p.air > 0 ? .5 : (.52 + 13 / (speed0 + 9)) * ski.turn * grip; p.yaw += p.edge * rate * dt; if (Math.abs(turn) < .15) p.yaw -= p.yaw * dt * 1.15; if (M.def.wind) { const gust = (noise(run.t * .34, M.seed) * .8 + noise(run.t * 1.1, M.seed + 3) * .35) * M.def.wind; p.wind = gust; p.vx += gust * (air ? 5.2 : 2.7) * dt; } p.yaw = clamp(p.yaw, -1.22, 1.22);
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  if (air) { p.air += dt; p.vy -= G * dt; p.vx *= 1 - .02 * dt; p.vz *= 1 - .02 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const y = ground(run, p.x, p.z);
    if (p.y <= y) { const g = hole(run, p); if (g) return crash(run, "gap"); const hx = (ground(run, p.x + e, p.z) - ground(run, p.x - e, p.z)) / (2 * e), hz = (ground(run, p.x, p.z + e) - ground(run, p.x, p.z - e)) / (2 * e), hit = Math.max(0, hx * p.vx + hz * p.vz - p.vy) / Math.hypot(1, hx, hz), long = p.air, far = p.z - (p.from ?? p.z); p.air = 0; p.y = y; p.vy = Math.min(hx * p.vx + hz * p.vz, ((gridAt(M, p.x + e, p.z) - gridAt(M, p.x - e, p.z)) * p.vx + (gridAt(M, p.x, p.z + e) - gridAt(M, p.x, p.z - e)) * p.vz) / (2 * e)); p.land = Math.min(1, hit / 9); const b = slabAt(run, p); if (b && hit > 5) { b.cut += (hit - 4) * .1; b.touch = run.t; if (b.cut >= 1) release(run, b, p.x, p.z, "me"); } for (const g of M.gaps) if (p.from < g.z && p.z > g.z && !inGap(g, p.x, p.z)) { run.leap++; say(run, "over", { gap: g }); } if (long > .25) say(run, "land", { hit, long, far }); }
  } else {
    const hx = clamp((ground(run, p.x + e, p.z) - ground(run, p.x - e, p.z)) / (2 * e), -.9, .9), hz = clamp((ground(run, p.x, p.z + e) - ground(run, p.x, p.z - e)) / (2 * e), -1.1, .5), q = 1 + hx * hx + hz * hz; p.n = [-hx, 1, -hz];
    p.vx += (-G * hx / q) * dt; p.vz += (-G * hz / q) * dt; let f = p.vx * fx + p.vz * fz, s = p.vx * fz - p.vz * fx; const E = Math.abs(p.edge), bite = (2.1 + 5.6 * E) * ski.grip * (near ? .4 : 1), was = Math.hypot(f, s), s1 = s * Math.exp(-bite * dt); p.slip = Math.abs(s); s = s1; const lost = was - Math.hypot(f, s); if (f > 0) f += lost * (.86 - .2 * E); // 날로 돌면 빠르기가 남고, 미끄러지면 깎인다
    p.bedNow = soft(run.bed, p.x, p.z) > .4; const heap = soft(run.heap, p.x, p.z); p.rough += ((heap > .2 ? heap : 0) - p.rough) * Math.min(1, dt * 8); const drag = (p.bedNow ? .62 : 1) * (1 + p.rough * 1.5) / ski.speed ** 2; f -= (.42 * (p.bedNow ? .4 : 1.05) + .0033 * drag * (1 - .13 * p.crouch) * f * f + E * E * 1.15) * dt; if (p.brake > .05) { const k = Math.max(0, 1 - p.brake * 7.5 * dt / Math.max(4, Math.hypot(f, s))); f *= k; s *= k; } f = Math.max(f, 2.5);
    p.vx = f * fx + s * fz; p.vz = f * fz - s * fx; p.skid = clamp((p.slip * .16 + E * .55 + p.brake * .9) * was / 20, 0, 1.4); p.x += p.vx * dt; p.z += p.vz * dt; const y = ground(run, p.x, p.z), free = p.y + p.vy * dt - .5 * G * dt * dt, pull = (2.3 + 1.2 * p.crouch + 3.2 * E) * G * dt * dt + .012 + E * .03; const gx = (gridAt(M, p.x + e, p.z) - gridAt(M, p.x - e, p.z)) / (2 * e), gz = (gridAt(M, p.x, p.z + e) - gridAt(M, p.x, p.z - e)) / (2 * e), vyNew = Math.min((y - p.y) / dt, gx * p.vx + gz * p.vz); // 눈판의 턱에 걸려 튀어 오르지 않게, 솟는 힘은 땅의 생김새로만 센다
   
    if (free - y > pull && p.vy > vyNew + .8) { p.air = .001; p.from = p.z; p.y = free; p.vy -= G * dt; } else { p.y = y; p.vy += (clamp(vyNew, -30, 14) - p.vy) * Math.min(1, dt * 22); }
    const g = hole(run, p); if (g) return crash(run, "gap");
    // 날로 눈판을 가로지르면 금이 간다
    const b = slabAt(run, p); p.inSlab = b; if (b) { const line = b.z + crackZ(b, (p.x - b.x) / b.w), on = Math.abs(p.z - line) < 5 ? 1.5 : 1, go = Math.abs(p.vx) * dt * (.3 + .85 * E) * on * ski.cut; if (Math.abs(p.vx) > 2.5 && E > .12) { b.cut += go / (b.w * .4); b.touch = run.t; say(run, "cut", { slab: b, k: b.cut }); if (b.cut >= 1) release(run, b, p.x, p.z, "me"); } else if (b.ripe && !b.gone) { b.cut += (Math.hypot(p.vx, p.vz) + 5) * dt / 26; b.touch = run.t; say(run, "cut", { slab: b, k: b.cut }); if (b.cut >= 1) release(run, b, p.x, p.z, "me"); } } // 맨 위의 눈판은 이미 약해서 올라서기만 해도 갈라진다
  }
  const a = Math.abs(p.x) - 154; if (a > 0) { p.x = Math.sign(p.x) * 154; p.vx *= -.2; }
  if (p.safe <= 0 && p.y - gridAt(M, p.x, p.z) < 4) { const row = Math.floor(p.z / ROW); for (let q = row - 1; q <= row + 1; q++) { for (const t of M.rowT.get(q) ?? []) if (!t.down && Math.abs(t.z - p.z) < 1 && Math.abs(t.x - p.x) < .85) return crash(run, "tree"); for (const t of M.rowR.get(q) ?? []) if (Math.hypot(t.z - p.z, t.x - p.x) < t.s * .8 && p.y - gridAt(M, t.x, t.z) < t.s * .75) return crash(run, "rock"); } }
}
const slabAt = (run, p) => run.M.slabs.find((b) => !b.gone && p.z > b.z - 1 && p.z < b.z + b.len && Math.abs(p.x - b.x) < b.w * .5) ?? null;
const hole = (run, p) => run.p.safe <= 0 && run.M.gaps.find((g) => Math.abs(p.z - g.z) < g.w + 12 && inGap(g, p.x, p.z) > .28);

/** 표 셋을 받았는가 */
export const goalsOf = (def, slow) => def.marks.map(([k, n]) => (k === "sun" && slow ? [k, Math.round(n * 1.6)] : [k, n])); // 느긋하게 갈 때는 남길 해도 많다
export function marks(run) { const hut = run.over === "hut"; return goalsOf(run.M.def, run.slow).map(([k, n]) => hut && ({ hut: true, tons: run.tons >= n, sun: run.sun >= n, fill: run.filled >= n, trees: run.felled >= n, chain: run.best >= n, clean: run.crashes === 0 })[k]); }
