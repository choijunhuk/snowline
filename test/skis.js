// 판 넷을 견준다: node test/skis.js [씨앗 수]
import { MOUNTAINS, SKIS } from "../src/mountains.js"; import { makeMountain } from "../src/rules.js"; import { play } from "./balance.js";
const N = +process.argv[2] || 4, avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
for (const def of MOUNTAINS) { const Ms = Array.from({ length: N }, (_, s) => makeMountain(def, s + 1)); console.log(def.name); for (const ski of SKIS) { const R = Ms.flatMap((M, s) => ["큰 것", "골라서"].map((plan) => play(M, ski, "능숙", plan, s))); console.log(`  ${ski.name.padEnd(4)} 도착 ${Math.round(avg(R.map((q) => +q.hut)) * 100)}% 해 ${avg(R.map((q) => q.sun)).toFixed(0)} 톤 ${avg(R.map((q) => q.tons)).toFixed(0)} 사고 ${avg(R.map((q) => q.crash)).toFixed(1)} 표 ${avg(R.map((q) => q.marks)).toFixed(2)}`); } }
