import type { CalculatorMode, CardType, SkillLevel, SkillScoreTable, StarterHand } from "../types";

export const HITTER_CUTS = {
  signature: [31, 34, 42, 50],
  impact: [40, 45, 51, 58],
  goldenGlove: [33, 37, 45, 55],
  national: [38, 43, 46, 52],
} as const;

export const TARGETS = ["3000위", "1000위", "500위", "종결"];

type Criteria = {
  cuts: readonly [number, number, number, number] | readonly [number];
  note?: string;
  chooseHand?: boolean;
};

export function getChallengeCriteria(
  mode: CalculatorMode, card: CardType, fixedId: string, hand: StarterHand
): Criteria | null {
  if (card === "allStar") return null;
  if (mode === "hitter") return { cuts: HITTER_CUTS[card] };
  if (card === "national") return null;
  if (mode === "starter") {
    if (card === "signature") return { cuts: [32, 37, 41, 52] };
    if (card === "goldenGlove") return { cuts: [34, 39, 43, 55] };
    if (fixedId === "starter_skill_001" || fixedId === "starter_skill_028") {
      return { cuts: [45, 50, 56, 63], note: "좌승사자 고정 1옵 특별컷" };
    }
    return { cuts: [38, 43, 49, 56], note: "임팩트 선발 기본컷" };
  }
  const closer = mode === "closer";
  if (card === "signature") return { cuts: closer ? [36, 40, 47, 55] : [35, 39, 45, 54] };
  if (card === "goldenGlove") {
    return closer ? { cuts: [39, 43, 51, 60], note: "골든글러브 마무리 참고컷" } : null;
  }
  if (fixedId === mode + "_skill_001") {
    return { cuts: [42, 50, 57, closer ? 64 : 63], note: "마당쇠 고정 1옵" };
  }
  if (closer && fixedId === "closer_skill_068") {
    return {
      cuts: hand === "left" ? [42, 46, 55, 64] : [42, 46, 54, 63],
      note: "소방수 고정 1옵",
      chooseHand: true,
    };
  }
  return { cuts: [42], note: "이 1옵은 1000위 이상 기준이 없어 3000위까지만 판정해요." };
}

export function evaluateChallenge(
  cuts: Criteria["cuts"],
  slots: { id: string; name: string; level: SkillLevel }[],
  table: SkillScoreTable,
  auto: boolean
) {
  if (slots.length !== 3 || slots.some(slot => !slot.id)) return null;
  const skills = slots.map(({ id, name, level }) => {
    const row = table[id];
    const score = row?.[level];
    const next = level < 10 ? row?.[(level + 1) as SkillLevel] : undefined;
    return {
      name,
      score: score === undefined ? null : Math.round(score * 100),
      gain: next === undefined || score === undefined ? 0 : Math.round((next - score) * 100),
    };
  });
  if (skills.some(skill => skill.score === null)) return null;

  // Compare in hundredths. Ties retain the original slot order.
  const base = skills.reduce((sum, skill) => sum + (skill.score ?? 0), 0);
  const ranked = [...skills].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const stages = cuts.map((cut, index) => {
    const boosted = auto ? ranked.slice(0, Math.max(0, index - 1)) : [];
    const score = base + boosted.reduce((sum, skill) => sum + skill.gain, 0);
    return { cut, score, met: score >= cut * 100 };
  });
  const next = stages.findIndex(stage => !stage.met);
  return { stages, reached: next < 0 ? stages.length : next, ranked, auto };
}
