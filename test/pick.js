// 규칙 셋을 그림 없이 견준다: node test/pick.js [판 수]
// 길이 2000, 폭 160의 비탈에서 같은 몸(속도, 방향, 기울기)으로 내려가고 규칙만 바꾼다.
const N = +process.argv[2] || 200, DT = 1 / 20;
const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SKILL = { 서툰: { lag: .5, err: .42, see: 45 }, 보통: { lag: .28, err: .18, see: 85 }, 능숙: { lag: .1, err: .05, see: 140 } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 한 판. rule 이 마찰·사고를 정하고 want 가 가고 싶은 곳을 말한다 */
function ride(rule, seed, skill, plan) {
  const r = random(seed * 977 + 13), w = rule.make(random(seed)), p = { x: 0, z: 0, a: 0, v: 8, t: 0, edge: 0, crash: 0 }, k = SKILL[skill]; let aim = 0, next = 0, wob = 0;
  while (p.z < 2000 && p.t < 260) {
    if (p.t >= next) { next = p.t + k.lag; wob = (r() - .5) * 2 * k.err; const to = rule.want(w, p, plan, k.see); aim = clamp(to + wob, -1.35, 1.35); }
    const d = clamp((aim - p.a) * 3, -1, 1); p.edge += (d - p.edge) * .3; p.a = clamp(p.a + p.edge * 1.7 * DT, -1.4, 1.4);
    const f = rule.feel(w, p), g = 4.1 * Math.cos(p.a) - .35 * f.drag - (.0036 * f.drag) * p.v * p.v - Math.abs(p.edge) * .9; p.v = Math.max(2, p.v + g * DT);
    p.x = clamp(p.x + Math.sin(p.a) * p.v * DT, -80, 80); p.z += Math.cos(p.a) * p.v * DT; p.t += DT; const c = rule.step(w, p, DT); if (c) { p.crash++; p.t += c; p.v = 4; }
  }
  return { t: p.t, crash: p.crash, tons: w.tons ?? 0, score: rule.score(w, p) };
}
const toward = (p, x, ahead) => Math.atan2(x - p.x, Math.max(6, ahead));

/** 1. 금: 가로로 그으면 눈판이 끊어져 앞으로 쏟아지고, 쏟아진 눈이 틈을 메운다 */
const crack = {
  make(r) { const st = []; for (let i = 0; i < 6; i++) { const z = 120 + i * 310, slabs = [-50, 0, 50].map((x) => ({ x: x + (r() - .5) * 16, w: 26 + r() * 22, z: z + r() * 30, len: 45, cut: 0, gone: 0 })); st.push({ slabs, gap: { z: z + 190, w: 6 + r() * 22, bridge: (r() - .5) * 150, fill: [0, 0, 0] } }); } return { st, tons: 0, slides: [] }; },
  want(w, p, plan, see) {
    const mine = w.slides.find((s) => s.v > 5 && Math.abs(p.x - s.x) < s.w / 2 + 3 && p.z > s.z - 45 && p.z < s.z + 8); if (mine) return (Math.sign(p.x - mine.x) || 1) * 1.2; // 끊었으면 옆으로 빠진다
    const s = w.st.find((s) => p.z < s.gap.z + 5); if (!s) return -p.x / 60; const g = s.gap, lane = (x) => (x < -25 ? 0 : x > 25 ? 2 : 1), jump = g.w < p.v * .62;
    const left = s.slabs.filter((b) => !b.gone && p.z < b.z + b.len - 8), open = g.fill.map((f, i) => [f >= g.w, [-50, 0, 50][i]]).filter((q) => q[0]).map((q) => q[1]);
    if (left.length && left[0].z - p.z < see && !open.length && plan !== "곧게") {
      const near = [...left].sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], big = [...left].sort((a, b) => b.w - a.w)[0], pick = plan === "큰 것" ? big : near;
      if (plan !== "골라서" || !(g.w < 17) || p.t < p.z / 21) { const inside = p.z > pick.z && Math.abs(p.x - pick.x) < pick.w; return inside ? (p.dir ??= Math.sign(pick.x - p.x) || 1) * 1.15 : ((p.dir = undefined), toward(p, pick.x - Math.sign(pick.x - p.x || 1) * pick.w * .35, pick.z + 6 - p.z)); }
    }
    if (g.z - p.z < see && !jump) { const to = [...open, g.bridge].sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0]; return toward(p, to, g.z - p.z); } return clamp(-p.x / 80, -.3, .3);
  },
  feel(w, p) { const run = w.slides.some((s) => Math.abs(p.x - s.x) < s.w / 2 && p.z < s.z && p.z > s.z0), bad = w.slides.some((s) => Math.abs(p.x - s.x) < s.w / 2 && p.z > s.z - 26 && p.z < s.z + 4 && s.v > 5); return { drag: bad ? 2.2 : run ? .72 : 1 }; },
  step(w, p, dt) {
    for (const s of w.st) { for (const b of s.slabs) if (!b.gone && p.z > b.z && p.z < b.z + b.len && Math.abs(p.x - b.x) < b.w / 2) { b.cut += Math.abs(Math.sin(p.a)) * p.v * dt * (.35 + Math.abs(p.a)) / b.w; if (b.cut > .42) { b.gone = 1; const m = b.w * (b.z + b.len - p.z); w.tons += m; w.slides.push({ x: b.x, w: b.w, z: p.z + 14, z0: p.z, v: 3, m }); } }
      const g = s.gap; if (p.z > g.z && !g.done) { g.done = 1; const f = g.fill[p.x < -25 ? 0 : p.x > 25 ? 2 : 1]; if (f < g.w && Math.abs(p.x - g.bridge) > 11 && g.w >= p.v * .62) return 7; } }
    for (const s of w.slides) if (s.v > 0) { s.v = Math.min(34, s.v + 8 * dt); s.z += s.v * dt; const g = w.st.find((q) => q.gap.z > s.z0)?.gap; if (g && s.z > g.z) { s.v = 0; const i = s.x < -25 ? 0 : s.x > 25 ? 2 : 1; g.fill[i] += s.m / 42; } }
    const s = w.slides.find((s) => s.v > 5 && Math.abs(p.x - s.x) < s.w / 2 && p.z > s.z - 26 && p.z < s.z + 4); p.bury = s ? (p.bury ?? 0) + dt : 0; if (p.bury > 1.6) { p.bury = 0; s.v = 0; return 8; } return 0;
  },
  score: (w, p) => w.tons / 100 + Math.max(0, 125 - p.t) * 1.1, plans: ["곧게", "가까운 것", "큰 것", "골라서"],
};
/** 2. 옛 자국: 지난 판의 자국 위는 빠르지만 두 번 타면 얇아져 꺼진다. 다섯 판을 이어 탄다 */
const trace = {
  make(r) { const rocks = []; for (let z = 90; z < 1980; z += 26) rocks.push({ x: (r() - .5) * 150, z, w: 5 + r() * 9 }); return { rocks, old: [], use: new Float32Array(200) }; },
  want(w, p, plan, see) { let to = clamp(-p.x / 80, -.3, .3); const o = w.old[Math.floor((p.z + 22) / 10)], thin = w.use[Math.floor((p.z + 22) / 10)]; if (o !== undefined && (plan === "늘 옛 자국" || (plan === "성한 곳만" && thin < 2))) to = toward(p, o, 22); const k = w.rocks.find((q) => q.z > p.z && q.z - p.z < see && Math.abs(p.x + Math.tan(p.a) * (q.z - p.z) - q.x) < q.w + 2); return k && !(o !== undefined && plan !== "늘 새 길") ? toward(p, k.x + (p.x < k.x ? -1 : 1) * (k.w + 5), k.z - p.z) : to; },
  feel(w, p) { const i = Math.floor(p.z / 10); p.on = w.old[i] !== undefined && Math.abs(w.old[i] - p.x) < 3; return { drag: p.on ? .62 : 1 }; },
  step(w, p) { const i = Math.floor(p.z / 10); if (i !== p.i) { p.i = i; (p.line ??= [])[i] = p.x; if (p.on && ++w.use[i] > 2) { w.use.fill(0, i, i + 15); return 4; } } const k = w.rocks.find((q) => !q["h" + p.id] && Math.abs(q.z - p.z) < 1.4 && Math.abs(q.x - p.x) < q.w); if (k) { k["h" + p.id] = 1; return 5; } return 0; },
  score: (w, p) => 200 - p.t, plans: ["늘 새 길", "늘 옛 자국", "성한 곳만"], again: 5,
};
/** 3. 해의 경계: 그늘이 뒤에서 내려온다. 볕은 무르고 느리고 잘 돈다, 그늘은 얼어서 빠르고 미끄럽다 */
const shade = {
  make(r) { return { ...trace.make(r), line: -60, k: 15 + r() * 6 }; },
  want(w, p, plan, see) { const k = w.rocks.find((q) => q.z > p.z && q.z - p.z < see && Math.abs(p.x + Math.tan(p.a) * (q.z - p.z) - q.x) < q.w + 2); if (k) return toward(p, k.x + (p.x < k.x ? -1 : 1) * (k.w + 5), k.z - p.z); if (plan === "볕에서" && p.z - w.line < 40) return 0; if (plan === "그늘에서" && p.z > w.line) return Math.sin(p.t * 1.5) * 1.1; if (plan === "경계에서" && p.z - w.line > 25) return Math.sin(p.t * 1.5) * .9; return clamp(-p.x / 80, -.3, .3); },
  feel(w, p) { const d = w.line - p.z; return { drag: d > 0 ? .72 : d > -30 ? .8 : 1.1 }; },
  step(w, p, dt) { w.line += (w.k + p.t * .08) * dt; if (p.z < w.line) p.a += (Math.sin(p.t * 7) * .9) * dt; return trace.step(w, p); }, score: (w, p) => 200 - p.t, plans: ["볕에서", "그늘에서", "경계에서"],
};
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
for (const [name, rule] of [["금(눈사태)", crack], ["옛 자국", trace], ["해의 경계", shade]]) {
  console.log(`\n${name}`); const best = {};
  for (const skill of Object.keys(SKILL)) { const win = {}, all = {}; for (const plan of rule.plans) { all[plan] = []; win[plan] = 0; }
    for (let s = 1; s <= N; s++) { let top = -1e9, who; for (const plan of rule.plans) { let q; if (rule.again) { const w = rule.make(random(s)); let sum = 0, cr = 0; const one = { ...rule, make: () => w, step: (a, p, d) => { p.id ??= w.no; return rule.step(a, p, d); } }; for (let i = 0; i < rule.again; i++) { w.no = i; let keep; const st = one.step; one.step = (a, p, d) => { keep = p; return st(a, p, d); }; q = ride(one, s, skill, plan); if (!i || plan === "늘 새 길") { w.old = keep.line; w.use.fill(0); } sum += q.score; cr += q.crash; one.step = st; } q = { ...q, score: sum / rule.again, crash: cr / rule.again }; } else q = ride(rule, s, skill, plan); all[plan].push(q); if (q.score > top) { top = q.score; who = plan; } } win[who]++; }
    console.log(` ${skill}  ` + rule.plans.map((p) => `${p}: 점수 ${avg(all[p].map((q) => q.score)).toFixed(0)} 사고 ${avg(all[p].map((q) => q.crash)).toFixed(1)} 최고 ${Math.round(win[p] / N * 100)}%`).join(" | ")); }
}
