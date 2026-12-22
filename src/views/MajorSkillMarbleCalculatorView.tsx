import { useToolResult } from "../lib/toolUsage";
import { useEffect, useMemo } from "react";
import { useFormState } from "../components/useFormState";
import "./MajorMarble.css";
import { SkillRow, SkillPicker, ScoreHero } from "../components/SkillTools";
import { KakaoAdFitSkillScoreBanner, KakaoAdFitMobileMidBanner } from "../components/KakaoAdFitFixedBanner";
import type {
  CalculatorMode,
  CardType,
  HitterBattingSide,
  HitterPositionGroup,
  PitcherStaminaRange,
  SkillLevel,
  SkillMeta,
  StarterHand,
} from "../types";
import type { GameDataSet } from "../data/gameData";
import { getDefaultLevels, getSkillLevelOptions } from "../lib/toolboxHelpers";
import { normalizeSkillBaseName } from "../utils/skillChangeRollCore";
import {
  isPitcherStaminaSkillEligible,
  PITCHER_STAMINA_RANGE_OPTIONS,
} from "../utils/pitcherSkillFilters";
import {
  HITTER_FIVE_TOOL_RANGE_OPTIONS,
  HITTER_TABLE_SETTER_RUN_OPTIONS,
  isHitterConditionalSkillEligible,
  type HitterFiveToolRange,
  type HitterTableSetterRunRange,
} from "../utils/hitterSkillFilters";

interface MajorSkillMarbleCalculatorViewProps {
  formKey: string;
  mode: CalculatorMode;
  cardType: CardType;
  cardTypeOptions: Array<{ value: CardType; label: string }>;
  hitterPositionGroup: HitterPositionGroup;
  hitterBattingSide: HitterBattingSide;
  starterHand: StarterHand;
  pitcherStaminaRange: PitcherStaminaRange;
  gameData: GameDataSet;
  filteredSkills: SkillMeta[];
  selectedSkillMeta: {
    skill1: SkillMeta | undefined;
    skill2: SkillMeta | undefined;
    skill3: SkillMeta | undefined;
  };
  resolvedSkill1: string;
  resolvedSkill2: string;
  resolvedSkill3: string;
  level1: SkillLevel;
  level2: SkillLevel;
  level3: SkillLevel;
  setSkill1: (skillId: string) => void;
  setSkill2: (skillId: string) => void;
  setSkill3: (skillId: string) => void;
  setLevel1: (level: SkillLevel) => void;
  setLevel2: (level: SkillLevel) => void;
  setLevel3: (level: SkillLevel) => void;
  onModeChange: (nextMode: CalculatorMode) => void;
  onHitterBattingSideChange: (nextSide: HitterBattingSide) => void;
  onStarterHandChange: (nextHand: StarterHand) => void;
  onPitcherStaminaRangeChange: (nextRange: PitcherStaminaRange) => void;
  onCardTypeChange: (nextCardType: CardType) => void;
}

type ChangeSlot = 1 | 2 | 3;

type CandidateSkill = {
  skill: SkillMeta;
  score: number;
};

function formatScore(score: number) {
  return score.toLocaleString("ko-KR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function isCatcherLead(skill: SkillMeta) {
  return normalizeSkillBaseName(skill.name) === "포수리드";
}

function isWorkhorse(skill: SkillMeta) {
  return skill.name.replace(/\s+/g, "").startsWith("마당쇠");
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
  const nonCatcherLeadSkills = skills.filter((skill) => !isCatcherLead(skill));

  if (mode !== "hitter") {
    return nonCatcherLeadSkills.filter((skill) => {
      if (mode === "starter" && isWorkhorse(skill)) {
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

  return nonCatcherLeadSkills.filter((skill) => {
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

function getSkillScore(gameData: GameDataSet, skillId: string, level: SkillLevel) {
  return gameData.scoreTable[skillId]?.[level] ?? 0;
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

function getSlotData(input: {
  slot: ChangeSlot;
  selectedSkillMeta: MajorSkillMarbleCalculatorViewProps["selectedSkillMeta"];
  resolvedSkill1: string;
  resolvedSkill2: string;
  resolvedSkill3: string;
  level1: SkillLevel;
  level2: SkillLevel;
  level3: SkillLevel;
}) {
  if (input.slot === 1) {
    return {
      skill: input.selectedSkillMeta.skill1,
      skillId: input.resolvedSkill1,
      level: input.level1,
    };
  }
  if (input.slot === 2) {
    return {
      skill: input.selectedSkillMeta.skill2,
      skillId: input.resolvedSkill2,
      level: input.level2,
    };
  }

  return {
    skill: input.selectedSkillMeta.skill3,
    skillId: input.resolvedSkill3,
    level: input.level3,
  };
}

export default function MajorSkillMarbleCalculatorView({
  formKey,
  mode,
  cardType,
  cardTypeOptions,
  hitterBattingSide,
  starterHand,
  pitcherStaminaRange,
  gameData,
  filteredSkills,
  selectedSkillMeta,
  resolvedSkill1,
  resolvedSkill2,
  resolvedSkill3,
  level1,
  level2,
  level3,
  setSkill1,
  setSkill2,
  setSkill3,
  setLevel1,
  setLevel2,
  setLevel3,
  onModeChange,
  onHitterBattingSideChange,
  onStarterHandChange,
  onPitcherStaminaRangeChange,
  onCardTypeChange,
}: MajorSkillMarbleCalculatorViewProps) {
  const [preferredSlot, setPreferredSlot] = useFormState<ChangeSlot>(formKey, 1);
  const [tableSetterRunRange, setTableSetterRunRange] =
    useFormState<HitterTableSetterRunRange>(formKey, "142-plus");
  const [fiveToolRange, setFiveToolRange] = useFormState<HitterFiveToolRange>(formKey, "275-299");
  const skillLevelOptions = useMemo(() => getSkillLevelOptions(cardType), [cardType]);
  const skillPool = useMemo(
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

  useEffect(() => {
    const nextSkill1 = getFilteredSkillReplacement(selectedSkillMeta.skill1, skillPool);
    const nextSkill2 = getFilteredSkillReplacement(selectedSkillMeta.skill2, skillPool);
    const nextSkill3 = getFilteredSkillReplacement(selectedSkillMeta.skill3, skillPool);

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
    resolvedSkill1,
    resolvedSkill2,
    resolvedSkill3,
    selectedSkillMeta.skill1,
    selectedSkillMeta.skill2,
    selectedSkillMeta.skill3,
    setSkill1,
    setSkill2,
    setSkill3,
    skillPool,
  ]);

  const slots = [
    { number: 1, id: resolvedSkill1, skill: selectedSkillMeta.skill1, level: level1, choose: setSkill1, setLevel: setLevel1 },
    { number: 2, id: resolvedSkill2, skill: selectedSkillMeta.skill2, level: level2, choose: setSkill2, setLevel: setLevel2 },
    { number: 3, id: resolvedSkill3, skill: selectedSkillMeta.skill3, level: level3, choose: setSkill3, setLevel: setLevel3 },
  ] as const;
  const changeSlot = slots[preferredSlot - 1].skill?.grade === "major"
    ? preferredSlot : slots.find(slot => slot.skill?.grade === "major")?.number ?? 1;
  const changeSlotData = getSlotData({
    slot: changeSlot,
    selectedSkillMeta,
    resolvedSkill1,
    resolvedSkill2,
    resolvedSkill3,
    level1,
    level2,
    level3,
  });
  const currentScore =
    changeSlotData.skillId && changeSlotData.skill?.grade === "major"
      ? getSkillScore(gameData, changeSlotData.skillId, changeSlotData.level)
      : null;
  useToolResult("calculate", currentScore !== null
    ? [mode, cardType, changeSlot, resolvedSkill1, resolvedSkill2, resolvedSkill3, level1, level2, level3, currentScore].join("/")
    : null);
  const marbleResultLevel = getDefaultLevels(cardType)[changeSlot - 1];
  const candidates = useMemo<CandidateSkill[]>(() => {
    if (currentScore == null) {
      return [];
    }

    const selectedBaseNames = [selectedSkillMeta.skill1, selectedSkillMeta.skill2, selectedSkillMeta.skill3].map(
      (skill) => (skill ? normalizeSkillBaseName(skill.name) : "")
    );
    const otherSlotBaseNames = new Set(
      selectedBaseNames.filter((baseName, index) => baseName && index !== changeSlot - 1)
    );

    return skillPool
      .filter((skill) => {
        if (skill.grade !== "major") {
          return false;
        }
        if (skill.id === changeSlotData.skillId) {
          return false;
        }
        if (otherSlotBaseNames.has(normalizeSkillBaseName(skill.name))) {
          return false;
        }

        return gameData.scoreTable[skill.id]?.[marbleResultLevel] != null;
      })
      .map((skill) => ({
        skill,
        score: getSkillScore(gameData, skill.id, marbleResultLevel),
      }))
      .filter((candidate) => candidate.score !== currentScore);
  }, [
    changeSlot,
    changeSlotData.skillId,
    currentScore,
    gameData,
    marbleResultLevel,
    selectedSkillMeta.skill1,
    selectedSkillMeta.skill2,
    selectedSkillMeta.skill3,
    skillPool,
  ]);
  const higherSkills = candidates
    .filter((candidate) => candidate.score > (currentScore ?? 0))
    .sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name));
  const lowerSkills = candidates
    .filter((candidate) => candidate.score < (currentScore ?? 0))
    .sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name));
  const [preferLower, setPreferLower] = useFormState(formKey, false);
  const lower = lowerSkills.length > 0 && (preferLower || higherSkills.length === 0);
  const shown = lower ? lowerSkills : higherSkills;
  const upPercent = candidates.length ? 100 * higherSkills.length / candidates.length : 0;
  const maxDelta = Math.max(0.01, ...candidates.map(item => Math.abs(item.score - (currentScore ?? 0))));
  const hand = mode === "hitter" ? {left:"좌타",right:"우타",switch:"양타"}[hitterBattingSide]
    : starterHand === "left" ? "좌투" : "우투";
  const conditions = mode === "hitter"
    ? [HITTER_TABLE_SETTER_RUN_OPTIONS.find(o => o.value === tableSetterRunRange)?.label,
       "5툴 " + HITTER_FIVE_TOOL_RANGE_OPTIONS.find(o => o.value === fiveToolRange)?.label]
    : [PITCHER_STAMINA_RANGE_OPTIONS.find(o => o.value === pitcherStaminaRange)?.label];
  return (
    <>
      <section className="st-controls bulb-controls">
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
          <label>카드 타입</label>
          <div className="toggle-row toggle-row-cards">
            {cardTypeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`toggle-btn ${cardType === option.value ? "active" : ""}`}
                onClick={() => onCardTypeChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <details key={formKey}>
          <summary>세부 조건 <span>{[hand,...conditions].join(" · ")}</span></summary>
          <div className="bulb-settings">
        <div className="control-section">
          <label>{mode === "hitter" ? "타석" : "투구손"}</label>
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
                좌투
              </button>
              <button
                type="button"
                className={`toggle-btn ${starterHand === "right" ? "active" : ""}`}
                onClick={() => onStarterHandChange("right")}
              >
                우투
              </button>
            </div>
          )}
        </div>

        {mode !== "hitter" && (
          <div className="control-section">
            <label>지구력 구간</label>
            <select
              className="skill-marble-filter-select" aria-label="지구력 구간"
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
                aria-label="선봉장 주루" value={tableSetterRunRange}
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
                aria-label="5툴 주수" value={fiveToolRange}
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
          </div>
        </details>
      </section>
      <KakaoAdFitSkillScoreBanner enabled />
      <div className="bulb-summary">
        <ScoreHero label={currentScore == null ? "변경 대상" : changeSlot + "번 · " + changeSlotData.skill?.name}
          value={currentScore == null ? "—" : formatScore(currentScore)}
          note={currentScore == null ? "보유한 메이저 스킬을 선택해 주세요." :
            "현재 Lv." + changeSlotData.level + " → 교체 후 Lv." + marbleResultLevel}>
          <small>최대 상승</small>
          <strong className="bulb-gain">{currentScore == null ? "—" : higherSkills.length
            ? "+" + formatScore(higherSkills[0].score - currentScore) + "점" : "없음"}</strong>
          {currentScore != null && <p>전체 후보 {candidates.length}개</p>}
        </ScoreHero>
      </div>
      <div className="st-pair bulb-pair">
        <section className="st-card" key={formKey}>
          <div className="st-row">
            <h2>보유 스킬</h2>
            {currentScore != null && <a className="bulb-jump" href="#bulb-results">후보 보기 ↓</a>}
          </div>
          <p className="st-hint">바꿀 메이저 스킬 옆의 전구를 켜세요.</p>
          {slots.map(({ id, level, choose, setLevel, skill, number }) => {
            const active = changeSlot === number && currentScore != null;
            return <div className={"bulb-slot" + (active ? " lit" : "")} key={number}>
              <button className="bulb-switch" disabled={skill?.grade !== "major"} aria-pressed={active}
                aria-label={number + "번 " + (skill?.name ?? "스킬") + " 변경 대상으로 선택"}
                onClick={() => { setPreferredSlot(number); setPreferLower(false); }}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  {active && <path d="M12 1v1M3 4l1.5 1.5M21 4l-1.5 1.5M1 11h2M21 11h2"/>}
                  <path fill={active ? "#ffcf37" : "none"} d="M9 17c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7Z"/>
                  <path d="M10 20h4M11 22h2"/>
                </svg>{number}번
              </button>
              <SkillRow index={number - 1} level={level} levels={skillLevelOptions}
                setLevel={setLevel} score={gameData.scoreTable[id]?.[level]}>
                <SkillPicker label={number + "번 스킬"} options={skillPool} value={id}
                  exclude={slots.filter(other => other.number !== number).map(other => other.id)}
                  change={next => {
                    choose(next);
                    if (skillPool.find(item => item.id === next)?.grade === "major") {
                      setPreferredSlot(number);
                      setPreferLower(false);
                    }
                  }} />
              </SkillRow>
            </div>;
          })}
          {candidates.length > 0 && <div className="bulb-distribution">
            <div className="st-row"><b>후보 비율</b><small>동점 제외</small></div>
            <div className="bulb-track"><div style={{width: upPercent + "%"}} /></div>
            <div className="st-row">
              <b className="st-positive">상승 {upPercent.toFixed(1)}%</b>
              <b className="st-negative">하락 {(100-upPercent).toFixed(1)}%</b>
            </div>
            <small>후보 수 기준이며 실제 획득 확률과 다를 수 있어요.</small>
          </div>}
        </section>
        <KakaoAdFitMobileMidBanner enabled />
        <section className="st-card" id="bulb-results">
          <div className="st-row"><h2>교체 후보</h2><span className="st-chip">교체 후 Lv.{marbleResultLevel}</span></div>
          <div className="st-seg">
            <button aria-pressed={!lower} disabled={!higherSkills.length} onClick={() => setPreferLower(false)}>상승 {higherSkills.length}</button>
            <button aria-pressed={lower} disabled={!lowerSkills.length} onClick={() => setPreferLower(true)}>하락 {lowerSkills.length}</button>
          </div>
          {currentScore == null ? <p className="st-hint">메이저 스킬을 선택하면 교체 후 점수를 비교할 수 있어요.</p>
            : !candidates.length ? <p className="st-hint">동점을 제외한 후보가 없어요.</p>
            : <>
              {!higherSkills.length && <p className="st-hint">상승 후보가 없어 하락 후보를 표시해요.</p>}
              <div className="st-candidate bulb-caption">
                <strong>{lower ? "하락 후보" : "상승 후보 · TOP " + Math.min(3, shown.length)}</strong>
                <span>점수</span><span>증감</span>
              </div>
              <div className="st-candidates" key={[changeSlotData.skillId,lower,currentScore,marbleResultLevel].join("-")}>
                {shown.map(({skill, score}, i) => {
                  const delta = score - currentScore;
                  const top = !lower && i < 3;
                  return <div className={"st-candidate bulb-item" + (top ? " bulb-top" : "")} key={skill.id}>
                    <div>
                      <strong>{top && <span>{i+1}</span>}{skill.name}</strong>
                      <div className="bulb-meter" aria-hidden="true">
                        <div style={{width: Math.abs(delta) / maxDelta * 100 + "%", background: lower ? "var(--bulb-red)" : "var(--bulb-green)"}} />
                      </div>
                    </div>
                    <b>{formatScore(score)}</b>
                    <b className={lower ? "st-negative" : "st-positive"}>{lower ? "" : "+"}{formatScore(delta)}</b>
                  </div>;
                })}
              </div>
            </>}
        </section>
      </div>
    </>
  );
}
