import { useToolResult } from "../lib/toolUsage";
import { ToolHeading, ScoreHero, SkillRow, SkillPicker, Points, Odds } from "../components/SkillTools";
import { useMemo, useState } from "react";
import { KakaoAdFitMobileMidBanner } from "../components/KakaoAdFitFixedBanner";
import { getGameDataSet, type GameDataSet } from "../data/gameData";
import { RESULT_GRADE_COLORS } from "../data/uiColors";
import { getDefaultLevels, getSkillLevelOptions } from "../lib/toolboxHelpers";
import type {
  CalculatorMode,
  CardType,
  HitterPositionGroup,
  SkillLevel,
  SkillMeta,
  StarterHand,
} from "../types";
import type { SkillChangeResponse, SkillChangeSkill } from "../types/skillChange";
import { calculateAdvancedSkillOdds, type SkillOddsResult } from "../utils/advancedSkillOdds";
import { calculateSkillTotal } from "../utils/calculate";
import { formatTopPercent } from "../utils/formatOdds";
import { judgeSkillResultByProbability, type JudgeResult } from "../utils/judge";
import { normalizeSkillBaseName } from "../utils/skillChangeRollCore";

type ComparedSkill = SkillChangeSkill & {
  skillId: string;
  displayName: string;
  score: number;
  matched: boolean;
  candidateSkillIds: string[];
  needsSelection: boolean;
};

const MODE_OPTIONS: Array<{ value: CalculatorMode; label: string }> = [
  { value: "hitter", label: "타자" },
  { value: "starter", label: "선발" },
  { value: "middle", label: "중계" },
  { value: "closer", label: "마무리" },
];

const CARD_TYPE_OPTIONS: Array<{ value: CardType; label: string }> = [
  { value: "impact", label: "임팩트" },
  { value: "signature", label: "시그니처" },
  { value: "allStar", label: "올스타" },
  { value: "goldenGlove", label: "골든글러브" },
  { value: "national", label: "국가대표" },
];

const STARTER_HAND_OPTIONS: Array<{ value: StarterHand; label: string }> = [
  { value: "right", label: "우투" },
  { value: "left", label: "좌투" },
];
const HITTER_POSITION_GROUP_OPTIONS: Array<{ value: HitterPositionGroup; label: string }> = [
  { value: "fielder", label: "야수" },
  { value: "catcher", label: "포수" },
];


function createBlankSkillChangeResponse(cardType: CardType = "signature"): SkillChangeResponse {
  const defaultLevels = getDefaultLevels(cardType);
  const blankSkills = [1, 2, 3].map((slot) => ({
    slot,
    name: null,
    level: defaultLevels[slot - 1],
  }));

  return {
    ok: true,
    request_id: null,
    image: {
      path: "",
      width: 0,
      height: 0,
    },
    left: blankSkills,
    right: blankSkills,
  };
}

function normalizeName(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/[★☆]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function getDataSet(mode: CalculatorMode, starterHand: StarterHand): GameDataSet | null {
  if (mode === "hitter") {
    return getGameDataSet({ playerType: "hitter" });
  }

  if (mode === "starter") {
    return getGameDataSet({ playerType: "pitcher", pitcherRole: "starter", starterHand });
  }

  return getGameDataSet({ playerType: "pitcher", pitcherRole: mode });
}

type SkillMetaMatch = {
  meta: SkillMeta | null;
  candidates: SkillMeta[];
  needsSelection: boolean;
};

function findSkillMeta(
  skill: SkillChangeSkill,
  dataSet: GameDataSet,
  cardType: CardType,
  selectedSkillId: string | null
): SkillMetaMatch {
  const candidates = dataSet.skills.filter((meta) => meta.availableCardTypes.includes(cardType));
  const selected = selectedSkillId
    ? candidates.find((meta) => meta.id === selectedSkillId) ?? null
    : null;
  if (selected) {
    return { meta: selected, candidates: [selected], needsSelection: false };
  }

  const requested = normalizeName(skill.name);
  if (!requested) {
    return { meta: null, candidates: [], needsSelection: false };
  }

  const exact = candidates.find((meta) => normalizeName(meta.name) === requested);
  if (exact) {
    return { meta: exact, candidates: [exact], needsSelection: false };
  }

  const familyMatches = candidates.filter((meta) => {
    const metaName = normalizeName(meta.name);
    return metaName === requested || metaName.startsWith(`${requested}(`);
  });

  if (familyMatches.length === 0) {
    return { meta: null, candidates: [], needsSelection: false };
  }

  if (familyMatches.length === 1) {
    return { meta: familyMatches[0], candidates: familyMatches, needsSelection: false };
  }

  const level = normalizeLevel(skill.level);
  const defaultMeta = [...familyMatches].sort((first, second) => {
    const firstScore = dataSet.scoreTable[first.id]?.[level] ?? 0;
    const secondScore = dataSet.scoreTable[second.id]?.[level] ?? 0;
    return secondScore - firstScore;
  })[0];

  return { meta: defaultMeta, candidates: familyMatches, needsSelection: true };
}

function normalizeLevel(level: number | null): SkillLevel {
  return level === 5 || level === 6 || level === 7 || level === 8 || level === 9 || level === 10
    ? level
    : 5;
}

function compareSkills(
  skills: SkillChangeSkill[],
  dataSet: GameDataSet | null,
  cardType: CardType,
  selectedSkillIds: Record<string, string>,
  side: "left" | "right"
): { skills: ComparedSkill[]; total: number } {
  if (!dataSet) {
    return {
      skills: skills.map((skill) => ({
        ...skill,
        skillId: "",
        displayName: skill.name ?? "미선택",
        score: 0,
        matched: false,
        candidateSkillIds: [],
        needsSelection: false,
      })),
      total: 0,
    };
  }

  const comparedSkills = skills.slice(0, 3).map<ComparedSkill>((skill) => {
    const level = normalizeLevel(skill.level);
    const match = findSkillMeta(skill, dataSet, cardType, selectedSkillIds[`${side}-${skill.slot}`] ?? null);
    const meta = match.meta;

    return {
      ...skill,
      level,
      skillId: meta?.id ?? "",
      displayName: meta?.name ?? skill.name ?? "미선택",
      score: meta ? dataSet.scoreTable[meta.id]?.[level] ?? 0 : 0,
      matched: Boolean(meta),
      candidateSkillIds: match.candidates.map((candidate) => candidate.id),
      needsSelection: match.needsSelection,
    };
  });

  const total = calculateSkillTotal({
    cardType,
    skillIds: comparedSkills.map((skill) => skill.skillId),
    skillLevels: comparedSkills.map((skill) => normalizeLevel(skill.level)),
    scoreTable: dataSet.scoreTable,
  });

  return { skills: comparedSkills, total };
}

function calculateCompareOdds(
  compared: { skills: ComparedSkill[]; total: number },
  dataSet: GameDataSet | null,
  mode: CalculatorMode,
  cardType: CardType,
  hitterPositionGroup: HitterPositionGroup
): SkillOddsResult | null {
  if (!dataSet || compared.skills.length < 3 || compared.skills.some((skill) => !skill.skillId)) {
    return null;
  }

  if (getDuplicateSkillFamilies(compared.skills, dataSet).length > 0) {
    return null;
  }

  const [skill1, skill2, skill3] = compared.skills;

  return calculateAdvancedSkillOdds({
    mode,
    cardType,
    hitterPositionGroup,
    skills: dataSet.skills,
    scoreTable: dataSet.scoreTable,
    skillIds: [skill1.skillId, skill2.skillId, skill3.skillId],
    skillLevels: [
      normalizeLevel(skill1.level),
      normalizeLevel(skill2.level),
      normalizeLevel(skill3.level),
    ],
    targetScore: compared.total,
  });
}

function formatOddsPercent(odds: SkillOddsResult | null): string {
  return formatTopPercent(odds?.scoreAtLeastProbability);
}

function formatExpectedRolls(odds: SkillOddsResult | null): string {
  return odds?.expectedRollsForScoreAtLeast != null
    ? `${odds.expectedRollsForScoreAtLeast.toLocaleString("ko-KR", {
        minimumFractionDigits: odds.expectedRollsForScoreAtLeast < 10 ? 1 : 0,
        maximumFractionDigits: odds.expectedRollsForScoreAtLeast < 10 ? 1 : 0,
      })}회`
    : "-";
}

function getJudgeGrade(judgeResult: JudgeResult | null): string {
  return judgeResult?.grade ?? "-";
}

function getJudgeGradeColor(judgeResult: JudgeResult | null): string {
  return judgeResult ? RESULT_GRADE_COLORS[judgeResult.grade] : "#94a3b8";
}

function getDuplicateSkillFamilies(
  skills: ComparedSkill[],
  dataSet: GameDataSet | null
): string[] {
  if (!dataSet) {
    return [];
  }

  const familyCounts = new Map<string, number>();

  skills.forEach((skill) => {
    if (!skill.skillId) {
      return;
    }

    const meta = dataSet.skills.find((candidate) => candidate.id === skill.skillId);
    if (!meta) {
      return;
    }

    const familyName = normalizeSkillBaseName(meta.name);
    familyCounts.set(familyName, (familyCounts.get(familyName) ?? 0) + 1);
  });

  return [...familyCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([familyName]) => familyName);
}

function formatCombinationStatus(
  compared: { skills: ComparedSkill[]; total: number },
  duplicateFamilies: string[]
): string {
  if (duplicateFamilies.length > 0) {
    return `${duplicateFamilies.join(", ")} 계열은 한 번에 같이 나올 수 없습니다.`;
  }

  if (compared.skills.some((skill) => !skill.skillId)) {
    return "스킬 3개를 모두 선택하면 확률이 표시됩니다.";
  }

  return "";
}

export default function SkillCompareBetaView() {
  const [result, setResult] = useState<SkillChangeResponse | null>(() =>
    createBlankSkillChangeResponse()
  );
  const [mode, setMode] = useState<CalculatorMode>("hitter");
  const [hitterPositionGroup, setHitterPositionGroup] =
    useState<HitterPositionGroup>("fielder");
  const [starterHand, setStarterHand] = useState<StarterHand>("right");
  const [cardType, setCardType] = useState<CardType>("signature");
  const [selectedSkillIds, setSelectedSkillIds] = useState<Record<string, string>>({});

  const skillLevelOptions = useMemo(() => getSkillLevelOptions(cardType), [cardType]);

  const dataSet = useMemo(() => getDataSet(mode, starterHand), [mode, starterHand]);
  const comparedLeft = useMemo(
    () => compareSkills(result?.left ?? [], dataSet, cardType, selectedSkillIds, "left"),
    [cardType, dataSet, result?.left, selectedSkillIds]
  );
  const comparedRight = useMemo(
    () => compareSkills(result?.right ?? [], dataSet, cardType, selectedSkillIds, "right"),
    [cardType, dataSet, result?.right, selectedSkillIds]
  );
  const leftOdds = useMemo(
    () => calculateCompareOdds(comparedLeft, dataSet, mode, cardType, hitterPositionGroup),
    [cardType, comparedLeft, dataSet, hitterPositionGroup, mode]
  );
  const rightOdds = useMemo(
    () => calculateCompareOdds(comparedRight, dataSet, mode, cardType, hitterPositionGroup),
    [cardType, comparedRight, dataSet, hitterPositionGroup, mode]
  );
  const leftDuplicateFamilies = useMemo(
    () => getDuplicateSkillFamilies(comparedLeft.skills, dataSet),
    [comparedLeft.skills, dataSet]
  );
  const rightDuplicateFamilies = useMemo(
    () => getDuplicateSkillFamilies(comparedRight.skills, dataSet),
    [comparedRight.skills, dataSet]
  );
  const leftCombinationStatus = formatCombinationStatus(comparedLeft, leftDuplicateFamilies);
  const rightCombinationStatus = formatCombinationStatus(comparedRight, rightDuplicateFamilies);
  const leftJudgeResult = judgeSkillResultByProbability(leftOdds?.scoreAtLeastProbability);
  const rightJudgeResult = judgeSkillResultByProbability(rightOdds?.scoreAtLeastProbability);
  const scoreDiff = Number((comparedRight.total - comparedLeft.total).toFixed(2));

  function handleCardTypeChange(nextCardType: CardType) {
    const nextLevelOptions = getSkillLevelOptions(nextCardType);
    const nextDefaultLevels = getDefaultLevels(nextCardType);

    setCardType(nextCardType);
    setSelectedSkillIds({});
    setResult((currentResult) => {
      if (!currentResult) {
        return currentResult;
      }

      const normalizeSkills = (skills: SkillChangeSkill[]) =>
        skills.map((skill, index) => {
          const level = normalizeLevel(skill.level);
          return {
            ...skill,
            level: nextLevelOptions.includes(level) ? level : nextDefaultLevels[index] ?? 5,
          };
        });

      return {
        ...currentResult,
        left: normalizeSkills(currentResult.left),
        right: normalizeSkills(currentResult.right),
      };
    });
  }

  function updateSkillLevel(side: "left" | "right", slot: number, level: SkillLevel) {
    setResult((currentResult) => {
      if (!currentResult) {
        return currentResult;
      }

      return {
        ...currentResult,
        [side]: currentResult[side].map((skill) =>
          skill.slot === slot ? { ...skill, level } : skill
        ),
      };
    });
  }

  function updateSkillMeta(side: "left" | "right", slot: number, skillId: string) {
    setSelectedSkillIds((current) => ({
      ...current,
      [`${side}-${slot}`]: skillId,
    }));
  }

  function getSelectableSkillOptions() {
    if (!dataSet) {
      return [];
    }

    return dataSet.skills.filter((meta) => meta.availableCardTypes.includes(cardType));
  }

  const selectableSkillOptions = getSelectableSkillOptions();

  function getSelectableSkillOptionsForSide(side: "left" | "right", slot: number) {
    if (!dataSet) {
      return [];
    }

    const selectedSameSideIds = [1, 2, 3]
      .filter((targetSlot) => targetSlot !== slot)
      .map((targetSlot) => selectedSkillIds[`${side}-${targetSlot}`])
      .filter(Boolean);
    const selectedFamilies = new Set(
      selectedSameSideIds
        .map((skillId) => dataSet.skills.find((candidate) => candidate.id === skillId))
        .filter((skill): skill is SkillMeta => Boolean(skill))
        .map((skill) => normalizeSkillBaseName(skill.name))
    );

    return selectableSkillOptions.filter((option) => {
      const currentValue = selectedSkillIds[`${side}-${slot}`];
      return option.id === currentValue || !selectedFamilies.has(normalizeSkillBaseName(option.name));
    });
  }

  const ready = !leftCombinationStatus && !rightCombinationStatus;
  useToolResult("compare", ready ? "ready" : null);
  return (
    <main className="st-page">
      <ToolHeading view="skillCompareBeta" title="고스변 점수 비교" reset={() => {
        setSelectedSkillIds({});
        setResult(createBlankSkillChangeResponse(cardType));
      }} />
      <section className="st-controls" aria-label="점수 기준 선택">
        <div className="control-section">
          <span>선수 구분</span>
          <div className="toggle-row">
            {MODE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`toggle-btn ${mode === option.value ? "active" : ""}`}
                onClick={() => setMode(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "hitter" && (
          <div className="control-section">
            <span>타자 구분</span>
            <div className="toggle-row">
              {HITTER_POSITION_GROUP_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`toggle-btn ${hitterPositionGroup === option.value ? "active" : ""}`}
                  onClick={() => setHitterPositionGroup(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "starter" && (
          <div className="control-section">
            <span>투구 손</span>
            <div className="toggle-row">
              {STARTER_HAND_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`toggle-btn ${starterHand === option.value ? "active" : ""}`}
                  onClick={() => setStarterHand(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="control-section">
          <span>카드 타입</span>
          <select value={cardType} onChange={(event) => handleCardTypeChange(event.target.value as CardType)}>
            {CARD_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {result && <>
        <ScoreHero label="변경 전후 차이" value={ready ?
          <strong className={scoreDiff > 0 ? "st-up" : scoreDiff < 0 ? "st-down" : ""}>
            {scoreDiff > 0 ? "+" : ""}{scoreDiff.toFixed(2)}
          </strong> : "—"}
          note={!ready ? "양쪽 스킬을 모두 선택해 주세요." : scoreDiff === 0 ? "두 조합의 점수가 같아요." :
            scoreDiff > 0 ? "변경 후보가 더 높아요." : "현재 조합이 더 높아요."}>
          <div className="st-compare-values">
            <div><small>현재</small><strong>{comparedLeft.total.toFixed(2)}</strong></div>
            <span>→</span>
            <div><small>변경 후보</small><strong>{comparedRight.total.toFixed(2)}</strong></div>
          </div>
        </ScoreHero>
        <KakaoAdFitMobileMidBanner enabled />
        <div className="st-pair st-compare">
          {(["left", "right"] as const).map(side => {
            const left = side === "left";
            const title = left ? "현재 스킬" : "변경 후보";
            const group = left ? comparedLeft : comparedRight;
            const judge = left ? leftJudgeResult : rightJudgeResult;
            const odds = left ? leftOdds : rightOdds;
            const status = left ? leftCombinationStatus : rightCombinationStatus;
            return <section key={side} className="st-card">
              <div className="st-row st-head">
                <h2>{title}</h2>
                <b className="st-chip" style={{ color: getJudgeGradeColor(judge) }}>{getJudgeGrade(judge)}</b>
              </div>
              {group.skills.map((skill, index) => (
                <SkillRow key={skill.slot} index={index} label={title} level={normalizeLevel(skill.level)}
                  levels={skillLevelOptions} setLevel={level => updateSkillLevel(side, skill.slot, level)}
                  score={skill.skillId ? skill.score : undefined}>
                  <SkillPicker label={title + " " + skill.slot + "번"} options={getSelectableSkillOptionsForSide(side, skill.slot)}
                    value={skill.skillId} change={id => updateSkillMeta(side, skill.slot, id)} />
                </SkillRow>
              ))}
              <Points label={cardType === "impact" ? "2·3번 합계" : "총점"} value={group.total} />
              <Odds percent={formatOddsPercent(odds)} rolls={formatExpectedRolls(odds)} />
              {status && <p className="st-hint">{status}</p>}
            </section>;
          })}
        </div>
        <div className="st-row st-foot">
          <small>{cardType === "impact" ? "고정 1옵을 제외한 점수를 비교해요." : "같은 계열의 스킬은 중복 선택할 수 없어요."}</small>
          <button className="st-secondary" onClick={() => {
            setResult({ ...result, left: result.right, right: result.left });
            setSelectedSkillIds(Object.fromEntries(Object.entries(selectedSkillIds).map(([key, id]) =>
              [key.startsWith("left-") ? key.replace("left-", "right-") : key.replace("right-", "left-"), id]
            )));
          }}>↔ 서로 바꾸기</button>
        </div>
      </>}
    </main>
  );
}
