// 손: 방향키/WASD, 마우스, 한 손가락
export function makeInput(el, on) {
  const keys = new Set(), MAP = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "j", ArrowUp: "j", KeyW: "j", ArrowDown: "b", KeyS: "b" }, off = [], hand = { turn: 0, press: false, brake: false, kind: "key", used: 0 }; let finger = null, flick = 0, mouse = null, moved = 0, click = false;
  const add = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); }, clear = () => { keys.clear(); finger = null; click = false; flick = 0; };
  add(window, "keydown", (e) => { const k = MAP[e.code]; if (on.key?.(e)) { e.preventDefault(); return; } if (!k || !on.live()) return; e.preventDefault(); keys.add(k); hand.kind = "key"; mouse = null; moved = 0; }); add(window, "keyup", (e) => { const k = MAP[e.code]; if (k) keys.delete(k); }); add(window, "blur", clear);
  add(el, "pointerdown", (e) => { if (!on.live()) return; if (e.pointerType === "mouse") { if (e.button === 0) { click = true; mouse = e.clientX / innerWidth; hand.kind = "mouse"; } return; } e.preventDefault(); if (!finger) { finger = { id: e.pointerId, x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, t: performance.now() }; hand.kind = "touch"; try { el.setPointerCapture(e.pointerId); } catch {} } });
  add(el, "pointermove", (e) => { if (e.pointerType === "mouse") { if (!on.live()) return; moved += Math.abs(e.movementX); if (moved > 60) { mouse = e.clientX / innerWidth; hand.kind = "mouse"; } return; } if (finger?.id !== e.pointerId) return; const now = performance.now(), dy = finger.Y - e.clientY, dt = Math.max(8, now - finger.t); if (dy / dt > .75 && finger.y - e.clientY > 26 && !flick) { flick = now; finger.y = e.clientY; } finger.X = e.clientX; finger.Y = e.clientY; finger.t = now; const d = finger.X - finger.x, R = 74; if (Math.abs(d) > R) finger.x = finger.X - Math.sign(d) * R; });
  const up = (e) => { if (e.pointerType === "mouse") click = false; else if (finger?.id === e.pointerId) finger = null; }; add(window, "pointerup", up); add(window, "pointercancel", up);
  return {
    hand, clear, stop: () => off.forEach((f) => f()),
    read() {
      if (keys.has("l") || keys.has("r") || (hand.kind === "key" && !click && !finger)) hand.turn = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0); else if (hand.kind === "mouse" && mouse !== null) { const v = (mouse - .5) * 3.2; hand.turn = Math.abs(v) < .1 ? 0 : Math.max(-1, Math.min(1, v)); } else if (hand.kind === "touch") { const v = finger ? (finger.X - finger.x) / 58 : 0; hand.turn = Math.abs(v) < .12 ? 0 : Math.max(-1, Math.min(1, v)); }
      const f = flick && performance.now() - flick < 260; if (flick && !f) flick = performance.now() - flick < 520 ? flick : 0; hand.press = keys.has("j") || (hand.kind === "mouse" && click) || !!f; hand.brake = keys.has("b") || !!(finger && finger.Y - finger.y > 78); if (hand.turn || hand.press) hand.used++; return hand;
    },
  };
}
