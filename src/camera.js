// 카메라: 뒤에서 따라가며 산을 보여 준다
import { THREE, U } from "./gl.js";
import { ground, gridAt, noise } from "./rules.js";
export function makeCamera(st) {
  const cam = st.cam, pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let yaw = 0, slope = -.4, roll = 0, fov = 62, shake = 0, dip = 0, y0 = 0, wide = 0, reveal = 0, fresh = true, turnK = 0; const calm = st.calm, soft = (k, dt) => 1 - Math.exp(-k * dt);
  const fit = () => (st.w / st.h < .8 ? 12 : 0); // 세로 화면은 더 넓게 본다
  function set(dt, t, f, r) { cam.position.copy(pos); if (shake > .002 && !calm) { cam.position.x += noise(t * 21, 1) * shake * .30; cam.position.y += noise(t * 24, 2) * shake * .28; } cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(r); if (Math.abs(cam.fov - f) > .02) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
  return {
    reset() { fresh = true; shake = 0; dip = 0; wide = reveal = 0; }, jolt(k) { shake = Math.max(shake, k); }, reveal(t) { reveal = t; }, dip(k) { dip = Math.max(dip, k); },
    follow(run, y, dt, t, rumble) {
      const p = run.p, v = Math.hypot(p.vx, p.vz), M = run.M, dir = p.down > 0 ? yaw : Math.atan2(p.vx, Math.max(3, p.vz)) * .56, sl = Math.max(-.72, Math.min(-.12, (gridAt(M, p.x, p.z + 26) - gridAt(M, p.x, p.z - 8)) / 34)); if (fresh) { yaw = dir; slope = sl; y0 = y; }
      yaw += (dir - yaw) * soft(3.2, dt); slope += (sl - slope) * soft(1.7, dt); y0 += (y - y0) * soft(p.air > .15 ? 7 : 13, dt); turnK += (p.edge - turnK) * soft(4, dt); const tall = fit(), D = 4.7 + v * .042 + tall * .12 + wide * 3.2, H = 1.72 + v * .014 + tall * .06 + wide * 1.9, sx = Math.sin(yaw), sz = Math.cos(yaw);
      reveal = Math.max(0, reveal - dt); wide += ((reveal > 0 && !calm ? 1 : 0) - wide) * soft(reveal > 0 ? 3.4 : 1.1, dt); dip *= Math.exp(-dt * 6); shake = Math.max(shake * Math.exp(-dt * 4), rumble); pos.set(p.x - sx * D - turnK * .7 * Math.cos(yaw), y0 + H - slope * D * .86 - dip * .55, -p.z + sz * D); const gy = ground(run, pos.x, -pos.z) + 1.25; if (pos.y < gy) pos.y = gy; look.set(p.x + sx * 15 + turnK * 1.1, y0 + 1.15 + slope * 15 * .60 - dip * .3, -p.z - sz * 15);
      roll += ((calm ? 0 : -turnK * .085) - roll) * soft(6, dt); const want = 57 + tall + wide * 5 + (calm ? 0 : Math.max(0, v - 10) * .5); fov += (want - fov) * soft(2.2, dt); if (fresh) { fov = want; fresh = false; } set(dt, t, fov, roll);
    },
    /** 첫 화면: 산 위에서 사람을 앞에 두고 노을을 본다 */
    rest(run, y, t) { const p = run.p, s = U.uSun.value, k = calm ? 0 : Math.sin(t * .12) * .35, f = st.w / st.h < .8; pos.set(p.x - s.x * 6 - 2.2 + k + (f ? 2 : 0), y + 1.75, -p.z + 5.6 + (f ? 1.4 : 0)); const g = ground(run, pos.x, -pos.z) + .75; if (pos.y < g) pos.y = g; look.set(p.x + s.x * 14 + (f ? -.5 : -2.4), y + (f ? -1.5 : -1.1), -p.z - 15); set(0, t, f ? 66 : 54, 0); fresh = true; },
    /** 마지막: 아래에서 올려다보면 산에 그은 줄이 한눈에 들어온다 */
    whole(run, k, t, y) { const M = run.M, p = run.p, e = k * k * (3 - 2 * k), hut = run.over === "hut", end = hut ? M.hut : Math.max(500, p.z), top = gridAt(M, M.mid(20), 20), low = gridAt(M, M.mid(end), end), L = end, drift = calm ? 0 : Math.sin(t * .07) * 14; a.set(p.x + 5.5, y + 2.6, -p.z - 8.5); b.set(M.mid(end) + 40 + drift + L * .10, low + L * .15, -end - L * .27); pos.lerpVectors(a, b, e); const g = ground(run, pos.x, -pos.z) + 2; if (pos.y < g) pos.y = g; a.set(p.x, y + 1.1, -p.z); b.set(M.mid(end * .55) + L * (fit() ? 0 : .16), low + (top - low) * (fit() ? .30 : .50), -end * .50); look.lerpVectors(a, b, Math.min(1, e * 1.15)); set(0, t, 52 + fit(), 0); fresh = true; },
    free(px, py, pz, lx, ly, lz, f = 50) { pos.set(px, py, pz); look.set(lx, ly, lz); shake = 0; set(0, 0, f, 0); fresh = true; },
  };
}
