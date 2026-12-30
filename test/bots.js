// 손이 서툰 봇, 보통, 능숙. 규칙만 보고 내려간다
import { gapFill, gapW, gapZ, random } from "../src/rules.js";
export const SKILL = { 서툰: { lag: .42, err: .5, see: 55, jump: 9 }, 보통: { lag: .24, err: .22, see: 95, jump: 4 }, 능숙: { lag: .09, err: .06, see: 150, jump: 1.6 } };
export const PLANS = ["곧게", "가까운 것", "큰 것", "골라서"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function pilot(skill, plan, seed = 1) {
  const k = SKILL[skill], r = random(seed * 31 + 7); let next = 0, turn = 0, press = 0, brake = false, wob = 0, dir = 0, pickId = -1, off = 0, quiet = 0;
  return (run) => {
    const { p, M } = run; if (run.t < next) return { turn, press: press > run.t, brake }; next = run.t + k.lag * (.7 + r() * .6); wob = (r() - .5) * 2 * k.err; brake = false; const v = Math.hypot(p.vx, p.vz), mid = M.mid(p.z + 40);
    let tx = mid + (p.x - mid) * .55, ahead = 40, hard = null; const s = M.S.find((s) => p.z < s.z + s.len) ?? M.S.at(-1), g = M.gaps[s.i], gz = gapZ(g, p.x), left = M.slabs.filter((b) => b.stage === s.i && !b.gone && p.z < b.z + b.len * .6);
    const jumpable = (x) => gapW(g, x) < v * .8, hot = run.bits.filter((b) => b.wait <= 0 && b.v > 3 && Math.abs(b.x - p.x) < 9 && b.z - p.z > -14 && b.z - p.z < 12 + v * .5);
    // 끊을 눈판 고르기
    let b = null; if (left.length && plan !== "곧게") { if (plan === "큰 것") b = left.reduce((a, c) => (c.w * c.len > a.w * a.len ? c : a)); else if (plan === "가까운 것") b = left.reduce((a, c) => (Math.abs(c.x - p.x) < Math.abs(a.x - p.x) ? c : a)); else { const late = p.t > 0, slow = run.sun / M.def.limit < 1 - p.z / M.hut - .04, need = M.gaps[s.i].w > 19 && !M.slabs.some((q) => q.stage === s.i && q.gone); if (need || !slow) b = left.reduce((a, c) => (val(c) > val(a) ? c : a)); } if (b && b.z - p.z > k.see) b = null; }
    function val(c) { return c.w * c.len * c.thick / 60 - Math.abs(c.x - p.x) * 1.1 - (c.z < p.z ? 20 : 0); }
    if (!hot.length && run.t - quiet > 1.5) dir = b ? dir : 0; else if (hot.length) quiet = run.t;
    if (hot.length && !p.air) { const c = hot.reduce((a, q) => a + q.x, 0) / hot.length; hard = dir || Math.sign(p.x - c) || 1; }
    else if (b) { const inside = p.z > b.z - 2 && Math.abs(p.x - b.x) < b.w * .5; if (pickId !== b.id) { pickId = b.id; dir = 0; quiet = 0; } if (inside) { dir ||= Math.sign(b.x - p.x) || 1; hard = dir; } else { const side = Math.sign(p.x - b.x) || 1; tx = b.x + side * b.w * .42; ahead = Math.max(8, b.z + 4 - p.z); if (Math.abs(tx - p.x) > ahead * 1.4) brake = v > 11; } }
    else if (gz - p.z < k.see && gz > p.z - 2) { // 틈: 메워진 곳, 뛸 수 있는 곳, 다리
      if (gapFill(g, p.x) < .75 && !(jumpable(p.x) && Math.abs(p.yaw) < .7)) { let best = g.bridge, d = Math.abs(g.bridge - p.x) + 4; for (let x = g.x - M.def.wide; x < g.x + M.def.wide; x += 4) if (gapFill(g, x) > .85 && gapFill(g, x - 3) > .8 && gapFill(g, x + 3) > .8 && Math.abs(x - p.x) < d) { d = Math.abs(x - p.x); best = x; } tx = best; ahead = Math.max(7, gz - gapW(g, best) / 2 - 16 - p.z); if (d > ahead * 1.3 && v > 9) brake = true; }
      const lip = gz - gapW(g, p.x) / 2 - p.z; if (!press && gapFill(g, p.x) < .75 && jumpable(p.x) && lip < v * .75 + 3) { off = (r() - .5) * 2 * k.jump; press = run.t + Math.max(.05, (lip - 2.2 + off) / v); } }
    if (press && press < run.t - .3) press = 0;
    // 나무와 바위
    if (hard === null || !hot.length) { let bad = null; for (const L of [M.trees, M.rocks]) for (const t of L) { const d = t.z - p.z; if (d < 1 || d > Math.min(k.see, v * 1.7) || t.down) continue; const x = p.x + (p.vx / Math.max(4, p.vz)) * d, w = (t.s ?? 1) + 1.3; if (Math.abs(x - t.x) < w && (!bad || t.z < bad.t.z)) bad = { t, w, x }; } if (bad) { hard = null; tx = bad.t.x + (Math.sign(bad.x - bad.t.x) || 1) * (bad.w + 2.2); ahead = bad.t.z - p.z; brake = false; } }
    if (hard !== null) { const want = hard * 1.15; turn = clamp((want - p.yaw) * 2.5, -1, 1); } else { const want = clamp(Math.atan2(tx - p.x, ahead), -1.2, 1.2); turn = clamp((want - p.yaw) * 2.2 + wob, -1, 1); }
    return { turn, press: press > run.t, brake };
  };
}
