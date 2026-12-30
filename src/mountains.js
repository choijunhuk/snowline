// 산과 판(스키). 숫자만 있다

/** 산 하나. stages: 단의 수, wide: 골짜기의 반폭, gap: 틈의 너비 [가장 좁은, 가장 넓은], wood: 숲이 있는 단의 비율,
 *  wind: 옆바람, chase: 뒤에서 저절로 끊어지는 눈, limit: 해가 남은 초, marks: 표 셋 */
export const MOUNTAINS = [
  { id: "front", name: "앞산", line: "눈판이 넓고 틈이 좁습니다", stages: 5, wide: 78, steep: 1, gap: [9, 17], wood: .4, wind: 0, chase: 0, limit: 134, sky: 0, marks: [["hut"], ["tons", 4500], ["sun", 40]] },
  { id: "ice", name: "푸른 빙하", line: "메우지 않으면 돌아가야 하는 틈", stages: 5, wide: 84, steep: .94, gap: [15, 27], wood: 0, wind: 0, chase: 0, limit: 138, sky: 1, marks: [["hut"], ["fill", 4], ["tons", 6000]] },
  { id: "wood", name: "가문비 숲", line: "눈사태가 길을 낸다", stages: 6, wide: 80, steep: 1, gap: [10, 20], wood: 1, wind: 0, chase: 0, limit: 152, sky: 2, marks: [["hut"], ["trees", 130], ["clean"]] },
  { id: "ridge", name: "바람 능선", line: "좁고, 옆에서 바람이 민다", stages: 6, wide: 60, steep: 1.02, gap: [10, 18], wood: .2, wind: .6, chase: 0, limit: 150, sky: 3, marks: [["hut"], ["chain", 4], ["sun", 36]] },
  { id: "north", name: "북벽", line: "위의 눈도 가만있지 않는다", stages: 7, wide: 76, steep: 1.12, gap: [13, 25], wood: .45, wind: .4, chase: 1, limit: 164, sky: 4, marks: [["hut"], ["tons", 13000], ["clean"]] },
];

/** 판. speed: 빠르기, turn: 도는 힘, cut: 금이 가는 빠르기, jump: 뛰는 힘, grip: 옆으로 버티는 힘 */
export const SKIS = [
  { id: "plain", name: "나무판", line: "모난 데가 없다", need: 0, speed: 1, turn: 1, cut: 1, jump: 1, grip: 1 },
  { id: "long", name: "긴 판", line: "빠르고 뻣뻣하다", need: 3, speed: 1.09, turn: .82, cut: 1, jump: 1, grip: 1.1 },
  { id: "edge", name: "쇠날", line: "금이 빨리 간다, 대신 느리다", need: 6, speed: .88, turn: .92, cut: 1.2, jump: .92, grip: 1.25 },
  { id: "short", name: "짧은 판", line: "잘 돌고 높이 뛴다", need: 9, speed: .97, turn: 1.26, cut: 1, jump: 1.24, grip: .85 },
];

/** 날마다 하나: 날짜로 정해지는 산. 다섯 산의 성질을 섞는다 */
export function daily(day, random) {
  const r = random(day * 7919 + 3), pick = (a) => a[Math.floor(r() * a.length)], wood = pick([0, .35, .8]), low = 9 + Math.floor(r() * 7);
  return { id: "daily", name: "오늘의 산", line: "내일은 다른 산", stages: pick([5, 6, 6, 7]), wide: 56 + Math.floor(r() * 30), steep: .96 + r() * .16, gap: [low, low + 8 + Math.floor(r() * 7)], wood, wind: pick([0, 0, .7, 1]), chase: pick([0, 0, 1]), limit: 154, sky: Math.floor(r() * 5), marks: [["hut"], ["tons", 6500], ["sun", 32]] };
}
