import { useToolResult } from "../lib/toolUsage";
import { useEffect, useMemo } from "react";
import { useFormState } from "../components/useFormState";
import { SkillRow, SkillPicker, ScoreHero, Points } from "../components/SkillTools";
import { KakaoAdFitSkillScoreBanner, KakaoAdFitMobileMidBanner } from "../components/KakaoAdFitFixedBanner";
import type {
  CalculatorMode,
  HitterBattingSide,
  HitterPositionGroup,
  PitcherStaminaRange,
  SkillLevel,
  SkillMeta,
  StarterHand,
} from "../types";
import type { GameDataSet } from "../data/gameData";
import {
  isPitcherStaminaSkillEligible,
  PITCHER_STAMINA_RANGE_OPTIONS,
} from "../utils/pitcherSkillFilters";
import {
  calculateSkillMarbleOdds,
  type SkillMarbleMode,
  type SkillMarbleOutcome,
} from "../utils/skillMarbleOdds";
import { normalizeSkillBaseName } from "../utils/skillChangeRollCore";
import {
  HITTER_FIVE_TOOL_RANGE_OPTIONS,
  HITTER_TABLE_SETTER_RUN_OPTIONS,
  isHitterConditionalSkillEligible,
  type HitterFiveToolRange,
  type HitterTableSetterRunRange,
} from "../utils/hitterSkillFilters";

interface SkillMarbleCalculatorViewProps {
  formKey: string;
  mode: CalculatorMode;
  hitterPositionGroup: HitterPositionGroup;
  hitterBattingSide: HitterBattingSide;
  starterHand: StarterHand;
  pitcherStaminaRange: PitcherStaminaRange;
  gameData: GameDataSet;
  selectedSkillMeta: {
    skill1: SkillMeta | undefined;
    skill2: SkillMeta | undefined;
    skill3: SkillMeta | undefined;
  };
  filteredSkills: SkillMeta[];
  resolvedSkill1: string;
  resolvedSkill2: string;
  resolvedSkill3: string;
  level2: SkillLevel;
  level3: SkillLevel;
  marbleMode: SkillMarbleMode;
  setSkill1: (skillId: string) => void;
  setSkill2: (skillId: string) => void;
  setSkill3: (skillId: string) => void;
  setLevel2: (level: SkillLevel) => void;
  setLevel3: (level: SkillLevel) => void;
  onModeChange: (nextMode: CalculatorMode) => void;
  onHitterBattingSideChange: (nextSide: HitterBattingSide) => void;
  onStarterHandChange: (nextHand: StarterHand) => void;
  onPitcherStaminaRangeChange: (nextRange: PitcherStaminaRange) => void;
  onMarbleModeChange: (nextMode: SkillMarbleMode) => void;
}

function formatProbability(probability: number) {
  return `${(probability * 100).toLocaleString("ko-KR", {
    minimumFractionDigits: probability > 0 && probability < 0.001 ? 4 : 2,
    maximumFractionDigits: probability > 0 && probability < 0.001 ? 4 : 2,
  })}%`;
}

function formatScore(score: number) {
  return score.toLocaleString("ko-KR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function OutcomeList({ title, outcomes }: { title: string; outcomes: SkillMarbleOutcome[] }) {
  return (
    <section className="st-card">
      <h3>{title}</h3>
      <div className="st-examples">
        {outcomes.map((outcome) => (
          <div key={`${outcome.skill2.id}-${outcome.skill3.id}`} className="st-row">
            <span>
              {outcome.skill2.name} / {outcome.skill3.name}
            </span>
            <strong>{formatScore(outcome.score)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function getSkillsForPlayerSide(
  skills: SkillMeta[],
  mode: CalculatorMode,
  battingSide: HitterBattingSide,
  starterHand: StarterHand,
  staminaRange: PitcherStaminaRange,
  tableSetterRunRange: HitterTableSetterRunRange,
  fiveToolRange: HitterFiveToolRange
) {
  const impactOnlySkills = skills.filter(
    (skill) => skill.name !== "도전정신(5성)" && !skill.name.replace(/\s+/g, "").startsWith("포수리드")
  );

  if (mode !== "hitter") {
    return impactOnlySkills.filter((skill) => {
      if (mode === "starter" && skill.name.replace(/\s+/g, "").startsWith("마당쇠")) {
        return false;
      }
      if (!isPitcherStaminaSkillEligible(skill, mode, staminaRange)) {
        return false;
      }
      if (skill.name.includes("(좌투)")) {
        return starterHand === "left";
      }
      if (skill.name.includes("(우투)")) {
        return starterHand === "right";
      }

      return true;
    });
  }

  return impactOnlySkills.filter((skill) => {
    if (
      !isHitterConditionalSkillEligible(skill, {
        tableSetterRunRange,
        fiveToolRange,
      })
    ) {
      return false;
    }
    if (skill.name.includes("(좌타)")) {
      return battingSide === "left";
    }
    if (skill.name.includes("(우타)")) {
      return battingSide === "right";
    }
    if (skill.name.includes("(양타)")) {
      return battingSide === "switch";
    }

    return true;
  });
}

function getFilteredSkillReplacement(skill: SkillMeta | undefined, skillPool: SkillMeta[]) {
  if (!skill) {
    return "";
  }

  if (skillPool.some((candidate) => candidate.id === skill.id)) {
    return skill.id;
  }

  const baseName = normalizeSkillBaseName(skill.name);
  return skillPool.find((candidate) => normalizeSkillBaseName(candidate.name) === baseName)?.id ?? "";
}

export default function SkillMarbleCalculatorView({
  formKey,
  mode,
  hitterPositionGroup,
  hitterBattingSide,
  starterHand,
  pitcherStaminaRange,
  gameData,
  selectedSkillMeta,
  filteredSkills,
  resolvedSkill1,
  resolvedSkill2,
  resolvedSkill3,
  level2,
  level3,
  marbleMode,
  setSkill1,
  setSkill2,
  setSkill3,
  setLevel2,
  setLevel3,
  onModeChange,
  onHitterBattingSideChange,
  onStarterHandChange,
  onPitcherStaminaRangeChange,
  onMarbleModeChange,
}: SkillMarbleCalculatorViewProps) {
  const [tableSetterRunRange, setTableSetterRunRange] =
    useFormState<HitterTableSetterRunRange>(formKey, "142-plus");
  const [fiveToolRange, setFiveToolRange] = useFormState<HitterFiveToolRange>(formKey, "275-299");
  const marbleSkillPool = useMemo(
    () =>
      getSkillsForPlayerSide(
        filteredSkills,
        mode,
        hitterBattingSide,
        starterHand,
        pitcherStaminaRange,
        tableSetterRunRange,
        fiveToolRange
      ),
    [
      filteredSkills,
      fiveToolRange,
      hitterBattingSide,
      mode,
      pitcherStaminaRange,
      starterHand,
      tableSetterRunRange,
    ]
  );
  const marbleCalculationSkills = useMemo(
    () =>
      getSkillsForPlayerSide(
        gameData.skills,
        mode,
        hitterBattingSide,
        starterHand,
        pitcherStaminaRange,
        tableSetterRunRange,
        fiveToolRange
      ),
    [
      fiveToolRange,
      gameData.skills,
      hitterBattingSide,
      mode,
      pitcherStaminaRange,
      starterHand,
      tableSetterRunRange,
    ]
  );

  useEffect(() => {
    const nextSkill1 = getFilteredSkillReplacement(selectedSkillMeta.skill1, marbleSkillPool);
    const nextSkill2 = getFilteredSkillReplacement(selectedSkillMeta.skill2, marbleSkillPool);
    const nextSkill3 = getFilteredSkillReplacement(selectedSkillMeta.skill3, marbleSkillPool);

    if (resolvedSkill1 !== nextSkill1) {
      setSkill1(nextSkill1);
    }
    if (resolvedSkill2 !== nextSkill2) {
      setSkill2(nextSkill2);
    }
    if (resolvedSkill3 !== nextSkill3) {
      setSkill3(nextSkill3);
    }
  }, [
    marbleSkillPool,
    resolvedSkill1,
    resolvedSkill2,
    resolvedSkill3,
    selectedSkillMeta.skill1,
    selectedSkillMeta.skill2,
    selectedSkillMeta.skill3,
    setSkill1,
    setSkill2,
    setSkill3,
  ]);

  const result = calculateSkillMarbleOdds({
    skills: marbleCalculationSkills,
    scoreTable: gameData.scoreTable,
    calculatorMode: mode,
    fixedSkillId: resolvedSkill1,
    currentSkill2Id: resolvedSkill2,
    currentSkill3Id: resolvedSkill3,
    level2,
    level3,
    hitterPositionGroup,
    mode: marbleMode,
  });
  useToolResult("calculate", result
    ? [mode, marbleMode, resolvedSkill1, resolvedSkill2, resolvedSkill3, level2, level3, result.betterProbability].join("/")
    : null);
  const handLabel = mode === "hitter" ? "타석" : "투구손";
  const battingSideLabel =
    hitterBattingSide === "switch" ? "양타" : hitterBattingSide === "left" ? "좌타" : "우타";
  const leftLabel = mode === "hitter" ? "좌타" : "좌투";
  const rightLabel = mode === "hitter" ? "우타" : "우투";
  const probabilities = [
    { title: "상승", value: result?.betterProbability ?? 0, color: "#12ae88" },
    { title: "비슷함 (±1점)", value: result?.similarProbability ?? 0, color: "#90a7c6" },
    { title: "하락", value: result?.worseProbability ?? 0, color: "#ed7183" },
  ];
  return (
    <>
      <section className="st-controls">
          <div className="control-section">
            <label>대상</label>
            <div className="toggle-row toggle-row-modes">
              {[
                ["hitter", "타자"],
                ["starter", "선발"],
                ["middle", "중계"],
                ["closer", "마무리"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`toggle-btn ${mode === value ? "active" : ""}`}
                  onClick={() => onModeChange(value as CalculatorMode)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-section">
            <label>{handLabel}</label>
            {mode === "hitter" ? (
              <div className="toggle-row skill-marble-hand-row">
                <button
                  type="button"
                  className={`toggle-btn ${hitterBattingSide === "left" ? "active" : ""}`}
                  onClick={() => onHitterBattingSideChange("left")}
                >
                  좌타
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${hitterBattingSide === "right" ? "active" : ""}`}
                  onClick={() => onHitterBattingSideChange("right")}
                >
                  우타
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${hitterBattingSide === "switch" ? "active" : ""}`}
                  onClick={() => onHitterBattingSideChange("switch")}
                >
                  양타
                </button>
              </div>
            ) : (
              <div className="toggle-row">
                <button
                  type="button"
                  className={`toggle-btn ${starterHand === "left" ? "active" : ""}`}
                  onClick={() => onStarterHandChange("left")}
                >
                  {leftLabel}
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${starterHand === "right" ? "active" : ""}`}
                  onClick={() => onStarterHandChange("right")}
                >
                  {rightLabel}
                </button>
              </div>
            )}
          </div>

          {mode !== "hitter" && (
            <div className="control-section">
              <label>지구력 구간</label>
              <select
                className="skill-marble-filter-select"
                value={pitcherStaminaRange}
                onChange={(event) => onPitcherStaminaRangeChange(event.target.value as PitcherStaminaRange)}
              >
                {PITCHER_STAMINA_RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === "hitter" && (
            <>
              <div className="control-section">
                <label>선봉장 주루</label>
                <select
                  className="skill-marble-filter-select"
                  value={tableSetterRunRange}
                  onChange={(event) =>
                    setTableSetterRunRange(event.target.value as HitterTableSetterRunRange)
                  }
                >
                  {HITTER_TABLE_SETTER_RUN_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="control-section">
                <label>5툴 주수</label>
                <select
                  className="skill-marble-filter-select"
                  value={fiveToolRange}
                  onChange={(event) => setFiveToolRange(event.target.value as HitterFiveToolRange)}
                >
                  {HITTER_FIVE_TOOL_RANGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
      </section>
      <KakaoAdFitSkillScoreBanner enabled />
      <ScoreHero label="점수가 높아질 확률" value={result ? formatProbability(result.betterProbability) : "—"}
        unit="" note={result ? "기존 2·3번 합계보다 1점 초과 상승" : "고정 1옵과 2·3번 스킬을 선택해 주세요."}>
        <small>기대 점수</small><strong>{result ? formatScore(result.expectedScore) + "점" : "—"}</strong>
      </ScoreHero>
      <KakaoAdFitMobileMidBanner enabled />
      <div className="st-pair" key={formKey}>
        <section className="st-card">
          <div className="st-row st-head"><h2>기존 스킬</h2><span className="st-chip">1번 고정</span></div>
          {[
            { id: resolvedSkill1, level: 6 as const, choose: setSkill1, setLevel: undefined },
            { id: resolvedSkill2, level: level2, choose: setSkill2, setLevel: setLevel2 },
            { id: resolvedSkill3, level: level3, choose: setSkill3, setLevel: setLevel3 },
          ].map((slot, index, slots) => (
            <SkillRow key={index} index={index} level={slot.level} levels={[5, 6, 7, 8]} setLevel={slot.setLevel}
              highlight={index === 0} score={gameData.scoreTable[slot.id]?.[slot.level]}>
              <SkillPicker label={index + 1 + "번 스킬"} options={marbleSkillPool} value={slot.id}
                exclude={slots.filter(other => other !== slot).map(other => other.id)}
                change={slot.choose} />
            </SkillRow>
          ))}
          <Points label="2·3번 합계" value={result?.currentScore ?? null} />
        </section>
        <section className="st-card">
          <h2>결과 확률</h2>
          <div className="st-seg">
            <button aria-pressed={marbleMode === "oneMajor"} onClick={() => onMarbleModeChange("oneMajor")}>1메 확정</button>
            <button aria-pressed={marbleMode === "twoMajor"} onClick={() => onMarbleModeChange("twoMajor")}>2메 확정</button>
          </div>
          {result && <div className="st-graph" aria-hidden="true">
            {probabilities.map(({ title, value, color }) =>
              <span key={title} style={{ flex: value, backgroundColor: color }} />)}
          </div>}
          {probabilities.map(({ title, value, color }) => (
            <div className="st-row st-prob" key={title}>
              <span><i style={{ backgroundColor: color }} />{title}</span>
              <b>{result ? formatProbability(value) : "—"}</b>
            </div>
          ))}
          <p className="st-hint">{marbleMode === "oneMajor" ? "2번 메이저 확정" : "2·3번 메이저 확정"} · {result?.marbleLevelLabel ?? "Lv.5 + Lv.5"} · {mode === "hitter" ? battingSideLabel : starterHand === "left" ? "좌투" : "우투"}</p>
        </section>
      </div>
      {result && <div className="st-pair">
        <OutcomeList title="높아질 때 예시" outcomes={result.betterExamples} />
        <OutcomeList title="낮아질 때 예시" outcomes={result.worseExamples} />
      </div>}
    </>
  );
}
