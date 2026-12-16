import { ToolHeading } from "../components/SkillTools";
import { useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  KakaoAdFitMobileMidBanner,
  KakaoAdFitMobileResultBanner,
  KakaoAdFitSkillScoreBanner,
} from "../components/KakaoAdFitFixedBanner";
import CalculatorView from "./CalculatorView";
import RankingChallenge from "../components/RankingChallenge";
import AdvancedSimulatorView from "./AdvancedSimulatorView";
import ImpactSimulatorView from "./ImpactSimulatorView";
import SkillMarbleCalculatorView from "./SkillMarbleCalculatorView";
import MajorSkillMarbleCalculatorView from "./MajorSkillMarbleCalculatorView";
import type { GameDataSet } from "../data/gameData";
import { RESULT_GRADE_COLORS } from "../data/uiColors";
import type { ResultGrade } from "../utils/judge";
import type { SkillMarbleMode } from "../utils/skillMarbleOdds";
import type {
  CalculatorMode,
  CardType,
  HitterBattingSide,
  HitterPositionGroup,
  PitcherStaminaRange,
  SkillLevel,
  SkillMeta,
  StarterHand,
  ToolView,
} from "../types";
import type { SkillOddsResult } from "../utils/advancedSkillOdds";
import { formatTopPercent } from "../utils/formatOdds";
import { getAdvancedSkillChangeSkillPool } from "../utils/skillChangeRollCore";

type ToolboxStageProps = {
  toolView: Exclude<ToolView, "home" | "ranking" | "skillQuiz" | "notice">;
  mode: CalculatorMode;
  hitterPositionGroup: HitterPositionGroup;
  hitterBattingSide: HitterBattingSide;
  starterHand: StarterHand;
  pitcherStaminaRange: PitcherStaminaRange;
  skillMarbleMode: SkillMarbleMode;
  cardType: CardType;
  activeCardType: CardType;
  gameData: GameDataSet | null;
  pitcherRole: string;
  resultGradeColor: string;
  judgeGrade: string;
  totalScore: number | string;
  impactTotalScoreWithFirst: number | string;
  skillOdds: SkillOddsResult | null;
  selectedSkillMeta: {
    skill1: SkillMeta | undefined;
    skill2: SkillMeta | undefined;
    skill3: SkillMeta | undefined;
  };
  rolledSkillColors: {
    skill1: string;
    skill2: string;
    skill3: string;
  };
  skillScores: {
    skill1: number | undefined;
    skill2: number | undefined;
    skill3: number | undefined;
  };
  filteredSkills: GameDataSet["skills"];
  resolvedSkill1: string;
  resolvedSkill2: string;
  resolvedSkill3: string;
  level1: SkillLevel;
  level2: SkillLevel;
  level3: SkillLevel;
  simRollCount: number;
  simAutoRollOccurrenceCount: number | null;
  targetGrade: ResultGrade;
  targetGradeOptions: Array<{ value: ResultGrade; label: string }>;
  impactSessionRollCount: number;
  impactLastSuccessRollCount: number | null;
  impactLastMessage: string;
  cardTypeOptions: Array<{ value: CardType; label: string }>;
  resultGradeGuide: Array<{ grade: ResultGrade; title: string; description: string }>;
  getSkillScoreLabel: (score: number | undefined) => string;
  setSkill1: Dispatch<SetStateAction<string>>;
  setSkill2: Dispatch<SetStateAction<string>>;
  setSkill3: Dispatch<SetStateAction<string>>;
  setLevel1: Dispatch<SetStateAction<SkillLevel>>;
  setLevel2: Dispatch<SetStateAction<SkillLevel>>;
  setLevel3: Dispatch<SetStateAction<SkillLevel>>;
  setTargetGrade: Dispatch<SetStateAction<ResultGrade>>;
  onModeChange: (nextMode: CalculatorMode) => void;
  onHitterPositionGroupChange: (nextGroup: HitterPositionGroup) => void;
  onHitterBattingSideChange: (nextSide: HitterBattingSide) => void;
  onStarterHandChange: (nextHand: StarterHand) => void;
  onPitcherStaminaRangeChange: (nextRange: PitcherStaminaRange) => void;
  onSkillMarbleModeChange: (nextMode: SkillMarbleMode) => void;
  onCardTypeChange: (nextCardType: CardType) => void;
  onReset: () => void;
  onGoHome: () => void;
  themeAction?: ReactNode;
  onRollOnce: () => void;
  onAutoRoll: () => void;
  onImpactRoll: () => void;
  resetImpactChangeSession: () => void;
};

function getModeLabel(mode: CalculatorMode): string {
  switch (mode) {
    case "hitter":
      return "타자";
    case "starter":
      return "선발";
    case "middle":
      return "중계";
    case "closer":
      return "마무리";
    default:
      return mode;
  }
}

export default function ToolboxStage({
  toolView,
  mode,
  hitterPositionGroup,
  hitterBattingSide,
  starterHand,
  pitcherStaminaRange,
  skillMarbleMode,
  cardType,
  activeCardType,
  gameData,
  pitcherRole,
  resultGradeColor,
  judgeGrade,
  totalScore,
  impactTotalScoreWithFirst,
  skillOdds,
  selectedSkillMeta,
  rolledSkillColors,
  skillScores,
  filteredSkills,
  resolvedSkill1,
  resolvedSkill2,
  resolvedSkill3,
  level1,
  level2,
  level3,
  simRollCount,
  simAutoRollOccurrenceCount,
  targetGrade,
  targetGradeOptions,
  impactSessionRollCount,
  impactLastSuccessRollCount,
  impactLastMessage,
  cardTypeOptions,
  resultGradeGuide,
  getSkillScoreLabel,
  setSkill1,
  setSkill2,
  setSkill3,
  setLevel1,
  setLevel2,
  setLevel3,
  setTargetGrade,
  onModeChange,
  onHitterPositionGroupChange,
  onHitterBattingSideChange,
  onStarterHandChange,
  onPitcherStaminaRangeChange,
  onSkillMarbleModeChange,
  onCardTypeChange,
  onReset,
  onRollOnce,
  onAutoRoll,
  onImpactRoll,
  resetImpactChangeSession,
}: ToolboxStageProps) {
  const [simulatorSetupState, setSimulatorSetupState] = useState({
    toolView,
    complete: false,
  });
  const advancedSimulatorSkills = getAdvancedSkillChangeSkillPool(filteredSkills, activeCardType);
  const simulatorSetupComplete =
    toolView === "simulator" &&
    simulatorSetupState.toolView === "simulator" &&
    simulatorSetupState.complete;
  const standardCardTypeOptions = useMemo(
    () => cardTypeOptions.filter((option) => option.value !== "allStar"),
    [cardTypeOptions]
  );
  const simulatorCardTypeOptions = toolView === "simulator" ? standardCardTypeOptions : cardTypeOptions;
  const majorMarbleCardTypeOptions =
    toolView === "majorSkillMarble" ? standardCardTypeOptions : cardTypeOptions;
  const visibleCardType = cardType === "allStar" ? activeCardType : cardType;

  const modeLabel = getModeLabel(mode);
  const hitterPositionLabel =
    mode === "hitter" ? (hitterPositionGroup === "fielder" ? "야수" : "포수") : null;
  const cardTypeLabel =
    cardTypeOptions.find((option) => option.value === activeCardType)?.label ?? activeCardType;
  const [resetKey, setResetKey] = useState(0);
  const challenge = toolView === "calculator" && gameData && activeCardType !== "allStar" ? (
    <RankingChallenge
      key={mode + activeCardType + resetKey}
      mode={mode}
      card={activeCardType}
      label={cardTypeLabel}
      table={gameData.scoreTable}
      slots={[
        { id: resolvedSkill1, level: level1, name: selectedSkillMeta.skill1?.name ?? "" },
        { id: resolvedSkill2, level: level2, name: selectedSkillMeta.skill2?.name ?? "" },
        { id: resolvedSkill3, level: level3, name: selectedSkillMeta.skill3?.name ?? "" },
      ]}
    />
  ) : null;
  const displayScore = activeCardType === "impact" ? impactTotalScoreWithFirst : totalScore;
  const pageTitle =
    toolView === "calculator"
      ? "스킬 점수 계산기"
      : toolView === "simulator"
        ? "고스변 시뮬"
        : toolView === "skillMarble"
          ? "임팩트 스킬 마블 계산기"
          : toolView === "majorSkillMarble"
            ? "전구갈이"
          : "임팩트 변경 시뮬";
  const pageClassName =
    toolView === "calculator"
      ? "calculator-page"
      : toolView === "simulator"
        ? "simulator-page"
        : toolView === "skillMarble"
          ? "skill-marble-page"
          : toolView === "majorSkillMarble"
            ? "major-skill-marble-page"
          : "impact-page";
  const scoreAtLeastPercentLabel = formatTopPercent(skillOdds?.scoreAtLeastProbability);
  const expectedRollsLabel =
    skillOdds?.expectedRollsForScoreAtLeast != null
      ? `${skillOdds.expectedRollsForScoreAtLeast.toLocaleString("ko-KR", {
          minimumFractionDigits: skillOdds.expectedRollsForScoreAtLeast < 10 ? 1 : 0,
          maximumFractionDigits: skillOdds.expectedRollsForScoreAtLeast < 10 ? 1 : 0,
        })}회`
      : "-";
  const simulatorSetupCard = (
    <>
      <div className="st-setup-head">
        <h2>고스변 시뮬 설정</h2>
      </div>

      <div className="st-setup">
        <p className="st-hint">
          먼저 조건을 고른 뒤 시뮬 화면으로 들어가요.
        </p>

        <div className="st-controls">
          <div className="control-section">
            <label>계산 대상</label>
            <div className="toggle-row toggle-row-modes">
              <button
                type="button"
                className={`toggle-btn ${mode === "hitter" ? "active" : ""}`}
                        aria-pressed={mode === "hitter"}
                onClick={() => onModeChange("hitter")}
              >
                타자              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "starter" ? "active" : ""}`}
                        aria-pressed={mode === "starter"}
                onClick={() => onModeChange("starter")}
              >
                선발
              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "middle" ? "active" : ""}`}
                        aria-pressed={mode === "middle"}
                onClick={() => onModeChange("middle")}
              >
                중계
              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "closer" ? "active" : ""}`}
                        aria-pressed={mode === "closer"}
                onClick={() => onModeChange("closer")}
              >
                마무리              </button>
            </div>
          </div>

          {mode === "hitter" && (
            <div className="control-section">
              <label>타자 구분</label>
              <div className="toggle-row">
                <button
                  type="button"
                  className={`toggle-btn ${hitterPositionGroup === "fielder" ? "active" : ""}`}
                  onClick={() => onHitterPositionGroupChange("fielder")}
                >
                  야수
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${hitterPositionGroup === "catcher" ? "active" : ""}`}
                  onClick={() => onHitterPositionGroupChange("catcher")}
                >
                  포수
                </button>
              </div>
            </div>
          )}

          <div className="control-section">
            <label>카드 타입</label>
            <div className="toggle-row toggle-row-cards">
              {simulatorCardTypeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`toggle-btn ${visibleCardType === option.value ? "active" : ""}`}
                  onClick={() => onCardTypeChange(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="control-section simulation-setup-action-section">
            <label aria-hidden="true">&nbsp;</label>
            <div className="simulation-setup-inline-action">
              <button
                type="button"
                className="st-primary"
                onClick={() => setSimulatorSetupState({ toolView: "simulator", complete: true })}
              >
                시뮬 시작
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const impactControlCard = (
    <>
      <div className="st-setup-head">
        <h2>임팩트 스킬 변경 설정</h2>
      </div>

      <div className="st-setup">


        <div className="st-controls">
          <div className="control-section">
            <label>계산 대상</label>
            <div className="toggle-row toggle-row-modes">
              <button
                type="button"
                className={`toggle-btn ${mode === "hitter" ? "active" : ""}`}
                        aria-pressed={mode === "hitter"}
                onClick={() => onModeChange("hitter")}
              >
                타자              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "starter" ? "active" : ""}`}
                        aria-pressed={mode === "starter"}
                onClick={() => onModeChange("starter")}
              >
                선발
              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "middle" ? "active" : ""}`}
                        aria-pressed={mode === "middle"}
                onClick={() => onModeChange("middle")}
              >
                중계
              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "closer" ? "active" : ""}`}
                        aria-pressed={mode === "closer"}
                onClick={() => onModeChange("closer")}
              >
                마무리              </button>
            </div>
          </div>

          {mode === "hitter" && (
            <div className="control-section">
              <label>타자 구분</label>
              <div className="toggle-row">
                <button
                  type="button"
                  className={`toggle-btn ${hitterPositionGroup === "fielder" ? "active" : ""}`}
                  onClick={() => onHitterPositionGroupChange("fielder")}
                >
                  야수
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${hitterPositionGroup === "catcher" ? "active" : ""}`}
                  onClick={() => onHitterPositionGroupChange("catcher")}
                >
                  포수
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </>
  );

  const scoreCard = challenge ? (
      <div className="cut-score">
        <div className="cut-total">
          <b>스킬 총점{activeCardType === "impact" && " · 1옵 포함"}</b>
          <strong>{typeof displayScore === "number" ? displayScore.toFixed(2) : displayScore}</strong>
        </div>
        {activeCardType === "impact" && <div className="cut-row">1옵 제외 점수<b>{totalScore}</b></div>}
        <div className="cut-odds">
          <span>획득 등급 <strong style={{ color: resultGradeColor }}>{judgeGrade}</strong></span>
          <span>상위 확률 <b>{scoreAtLeastPercentLabel}</b></span>
        </div>
        <details>
          <summary>기대 횟수 · 등급 기준</summary>
          <p className="cut-note">같은 점수 이상 획득까지 평균 {expectedRollsLabel}
            {activeCardType === "impact" ? " (1옵 제외 기준)" : " (카드별 기본 레벨 기준)"}</p>
          <div className="result-grade-guide-list">
            {resultGradeGuide.map(item => (
              <div key={item.grade} className="result-grade-guide-item">
                <strong style={{ color: RESULT_GRADE_COLORS[item.grade] }}>{item.title}</strong>
                <span>{item.description}</span>
              </div>
            ))}
          </div>
        </details>
      </div>
  ) : null;
  return (
    <div className={toolView === "calculator" ? "main-stage tool-page " + pageClassName : "st-page"}>
      {toolView !== "calculator" && <ToolHeading view={toolView} title={pageTitle} reset={() => {
        onReset();
        setResetKey(key => key + 1);
        setSimulatorSetupState({ toolView, complete: false });
      }} />}
      <main className={toolView === "calculator" ? "layout-grid calculator-layout" : "st-body"}>
        <section key={toolView === "calculator" ? "calculator" : mode + activeCardType + resetKey}
          className={toolView === "calculator" ? "calculator-shell" : "st-flow"}>
          {toolView === "calculator" ? (
            <>
              <div className="input-config-card calculator-config-card">
                <div className="panel-head">
                  <h1>스킬 점수 계산기</h1>
                  <div className="control-reset-row">
                    <button type="button" className="ghost-btn control-reset-btn" onClick={() => { onReset(); setResetKey(key => key + 1); }}>
                      <span className="control-reset-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="ui-icon">
                          <path
                            d="M12 5a7 7 0 1 1-6.56 9.47 1 1 0 1 1 1.88-.68A5 5 0 1 0 12 7h-1.59l1.3 1.29a1 1 0 1 1-1.42 1.42L6.59 6l3.7-3.71a1 1 0 0 1 1.42 1.42L10.41 5H12Z"
                            fill="currentColor"
                          />
                        </svg>
                      </span>
                      초기화
                    </button>
                  </div>
                </div>

                <div className="control-row">
                  <div className="control-section">
                    <label>계산 대상</label>
                    <div className="toggle-row toggle-row-modes">
                      <button
                        type="button"
                        className={`toggle-btn ${mode === "hitter" ? "active" : ""}`}
                        aria-pressed={mode === "hitter"}
                        onClick={() => onModeChange("hitter")}
                      >
                        타자
                      </button>
                      <button
                        type="button"
                        className={`toggle-btn ${mode === "starter" ? "active" : ""}`}
                        aria-pressed={mode === "starter"}
                        onClick={() => onModeChange("starter")}
                      >
                        선발
                      </button>
                      <button
                        type="button"
                        className={`toggle-btn ${mode === "middle" ? "active" : ""}`}
                        aria-pressed={mode === "middle"}
                        onClick={() => onModeChange("middle")}
                      >
                        중계
                      </button>
                      <button
                        type="button"
                        className={`toggle-btn ${mode === "closer" ? "active" : ""}`}
                        aria-pressed={mode === "closer"}
                        onClick={() => onModeChange("closer")}
                      >
                        마무리
                      </button>
                    </div>
                  </div>

                  <div className="control-section">
                    <label>카드 타입</label>
                    <div className="toggle-row toggle-row-cards">
                      {cardTypeOptions.map((option) => (
                        <button
                          key={option.value}
                          aria-label={option.label}
                          aria-pressed={cardType === option.value}
                          type="button"
                          className={`toggle-btn ${cardType === option.value ? "active" : ""}`}
                          onClick={() => onCardTypeChange(option.value)}
                        >
                          <span className="card-label-full">{option.label}</span>
                          <span className="card-label-short">{{ impact: "임팩", signature: "시그", goldenGlove: "골글", national: "국대", allStar: "올스타" }[option.value]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {!gameData ? (
                <div className="panel panel-main">
                  <div className="empty-box">
                    {mode === "hitter"
                      ? "데이터를 불러오지 못했습니다."
                      : `${pitcherRole} 데이터는 아직 연결 준비 중입니다.`}
                  </div>
                </div>
              ) : (
                <CalculatorView
                  key={mode + activeCardType + resetKey}
                  gameData={gameData}
                  activeCardType={activeCardType}
                  resultGradeColor={resultGradeColor}
                  judgeGrade={judgeGrade}
                  totalScore={totalScore}
                  impactTotalScoreWithFirst={impactTotalScoreWithFirst}
                  selectedSkillMeta={selectedSkillMeta}
                  rolledSkillColors={rolledSkillColors}
                  skillScores={skillScores}
                  filteredSkills={filteredSkills}
                  resolvedSkill1={resolvedSkill1}
                  resolvedSkill2={resolvedSkill2}
                  resolvedSkill3={resolvedSkill3}
                  level1={level1}
                  level2={level2}
                  level3={level3}
                  setSkill1={setSkill1}
                  setSkill2={setSkill2}
                  setSkill3={setSkill3}
                  setLevel1={setLevel1}
                  setLevel2={setLevel2}
                  setLevel3={setLevel3}
                  getSkillScoreLabel={getSkillScoreLabel}
                  mobileScore={scoreCard}
                  mobileMidAd={<KakaoAdFitMobileMidBanner enabled />}
                  pcInlineAd={<KakaoAdFitSkillScoreBanner enabled />}
                />
              )}
            </>
          ) : (
            <>
              {toolView === "simulator" ? (
                <div className="st-flow">
                  {!simulatorSetupComplete ? (
                    <>
                      {simulatorSetupCard}
                      <KakaoAdFitMobileMidBanner enabled />
                    </>
                  ) : null}
                </div>
              ) : toolView === "impactChange" ? (
                <div className="st-flow">
                  {impactControlCard}
                  <KakaoAdFitMobileMidBanner enabled />
                </div>
              ) : null}

              {!gameData ? (
                <div className="empty-box">
                  {mode === "hitter"
                    ? "데이터를 불러오지 못했습니다."
                    : `${pitcherRole} 데이터는 아직 연결 준비 중입니다.`}
                </div>
              ) : toolView === "simulator" ? (
                simulatorSetupComplete ? (
                  <div className="st-flow">
                    <AdvancedSimulatorView
                      modeLabel={modeLabel}
                      cardTypeLabel={cardTypeLabel}
                      hitterPositionLabel={hitterPositionLabel}
                      activeCardType={activeCardType}
                      percent={scoreAtLeastPercentLabel} rolls={expectedRollsLabel}
                      judgeGrade={judgeGrade}
                      totalScore={totalScore}
                      selectedSkillMeta={selectedSkillMeta}
                      skillScores={skillScores}
                      filteredSkills={advancedSimulatorSkills}
                      resolvedSkill1={resolvedSkill1}
                      resolvedSkill2={resolvedSkill2}
                      resolvedSkill3={resolvedSkill3}
                      level1={level1}
                      level2={level2}
                      level3={level3}
                      simRollCount={simRollCount}
                      simAutoRollOccurrenceCount={simAutoRollOccurrenceCount}
                      targetGrade={targetGrade}
                      targetGradeOptions={targetGradeOptions}
                      setTargetGrade={setTargetGrade}
                      setSkill1={setSkill1}
                      setLevel1={setLevel1}
                      setLevel2={setLevel2}
                      setLevel3={setLevel3}
                      onBackToSetup={() => setSimulatorSetupState({ toolView: "simulator", complete: false })}
                      onRollOnce={onRollOnce}
                      onAutoRoll={onAutoRoll}
                    />
                  </div>
                ) : null
              ) : toolView === "skillMarble" ? (
                <SkillMarbleCalculatorView
                  mode={mode}
                  hitterPositionGroup={hitterPositionGroup}
                  hitterBattingSide={hitterBattingSide}
                  starterHand={starterHand}
                  pitcherStaminaRange={pitcherStaminaRange}
                  gameData={gameData}
                  selectedSkillMeta={selectedSkillMeta}
                  filteredSkills={filteredSkills}
                  resolvedSkill1={resolvedSkill1}
                  resolvedSkill2={resolvedSkill2}
                  resolvedSkill3={resolvedSkill3}
                  level2={level2}
                  level3={level3}
                  marbleMode={skillMarbleMode}
                  setSkill1={setSkill1}
                  setSkill2={setSkill2}
                  setSkill3={setSkill3}
                  setLevel2={setLevel2}
                  setLevel3={setLevel3}
                  onModeChange={onModeChange}
                  onHitterBattingSideChange={onHitterBattingSideChange}
                  onStarterHandChange={onStarterHandChange}
                  onPitcherStaminaRangeChange={onPitcherStaminaRangeChange}
                  onMarbleModeChange={onSkillMarbleModeChange}
                />
              ) : toolView === "majorSkillMarble" ? (
                <MajorSkillMarbleCalculatorView
                  mode={mode}
                  cardType={visibleCardType}
                  cardTypeOptions={majorMarbleCardTypeOptions}
                  hitterPositionGroup={hitterPositionGroup}
                  hitterBattingSide={hitterBattingSide}
                  starterHand={starterHand}
                  pitcherStaminaRange={pitcherStaminaRange}
                  gameData={gameData}
                  filteredSkills={filteredSkills}
                  selectedSkillMeta={selectedSkillMeta}
                  resolvedSkill1={resolvedSkill1}
                  resolvedSkill2={resolvedSkill2}
                  resolvedSkill3={resolvedSkill3}
                  level1={level1}
                  level2={level2}
                  level3={level3}
                  setSkill1={setSkill1}
                  setSkill2={setSkill2}
                  setSkill3={setSkill3}
                  setLevel1={setLevel1}
                  setLevel2={setLevel2}
                  setLevel3={setLevel3}
                  onModeChange={onModeChange}
                  onHitterBattingSideChange={onHitterBattingSideChange}
                  onStarterHandChange={onStarterHandChange}
                  onPitcherStaminaRangeChange={onPitcherStaminaRangeChange}
                  onCardTypeChange={onCardTypeChange}
                />
              ) : (
                <ImpactSimulatorView
                  level1={level1}
                  percent={scoreAtLeastPercentLabel} rolls={expectedRollsLabel}
                  judgeGrade={judgeGrade}
                  totalScore={totalScore}
                  selectedSkillMeta={selectedSkillMeta}
                  skillScores={skillScores}
                  filteredSkills={filteredSkills}
                  resolvedSkill1={resolvedSkill1}
                  resolvedSkill2={resolvedSkill2}
                  resolvedSkill3={resolvedSkill3}
                  impactSessionRollCount={impactSessionRollCount}
                  impactLastSuccessRollCount={impactLastSuccessRollCount}
                  impactLastMessage={impactLastMessage}
                  level2={level2}
                  level3={level3}
                  setSkill1={setSkill1}
                  setLevel2={setLevel2}
                  setLevel3={setLevel3}
                  resetImpactChangeSession={resetImpactChangeSession}
                  onImpactRoll={onImpactRoll}
                />
              )}
            </>
          )}

        </section>

        {toolView === "calculator" && (
          <aside className={challenge ? "challenge-results" : "panel panel-result"} style={{ borderColor: resultGradeColor }}>
          {challenge ? (
            <>
              {scoreCard}
              {challenge}
              <KakaoAdFitMobileResultBanner enabled />
            </>
          ) : (
          <>
          <div className="panel-head">
            <h2>결과</h2>
          </div>

          <div className="result-hero-card" style={{ borderColor: resultGradeColor }}>
            <div className="result-hero-eyebrow">
              {activeCardType === "impact" ? "총 스킬 점수 · 1옵 포함"
                : "총 스킬 점수"}
            </div>
            <div className="result-hero-score">
              {gameData
                ? toolView === "calculator" && activeCardType === "impact"
                  ? impactTotalScoreWithFirst
                  : totalScore
                : "-"}
            </div>
            {/* <div className="result-hero-meta">
              <div className="result-hero-pill">
                <span>등급</span>
                <strong style={{ color: resultGradeColor }}>{judgeGrade}</strong>
              </div>
            </div> */}
          </div>

          {toolView === "calculator" && activeCardType === "impact" && (
            <div className="result-stat">
              <span>1옵 제외 점수</span>
              <strong>{gameData ? totalScore : "-"}</strong>
            </div>
          )}

          <KakaoAdFitMobileResultBanner enabled />

          <div className="result-stat">
            <span>{toolView === "calculator" && activeCardType === "impact" ? "등급 · 1옵 제외" : "등급"}</span>
            <strong style={{ color: resultGradeColor }}>{judgeGrade}</strong>
          </div>

          <div className="result-odds-card">
            <div className="result-odds-head">
              <span>확률</span>

            </div>
            <div className="result-odds-grid">
              <div>
                <span>상위 확률</span>
                <strong>{scoreAtLeastPercentLabel}</strong>
              </div>
              <div>
                <span>기대 횟수</span>
                <strong>{expectedRollsLabel}</strong>
              </div>
            </div>
            <p>
              {toolView === "calculator" && activeCardType === "impact"
                ? "상위 확률과 기대 횟수는 1옵 제외 점수 기준입니다."
              : "상위 확률은 카드 타입별 기본 레벨 분포에서 같은 점수 이상이 나올 확률입니다."}
            </p>
          </div>

          <div className="result-grade-guide">
            <div className="result-grade-guide-title">등급 기준</div>
            <div className="result-grade-guide-list">
              {resultGradeGuide.map((item) => (
                <div key={item.grade} className="result-grade-guide-item">
                  <strong style={{ color: RESULT_GRADE_COLORS[item.grade] }}>{item.title}</strong>
                  <span>{item.description}</span>
                </div>
              ))}
            </div>
          </div>

          </>
          )}
          </aside>
        )}
        {(toolView === "impactChange" || simulatorSetupComplete) && (
          <details className="st-guide">
            <summary>확률과 등급 기준</summary>
            <p>카드별 기본 레벨에서 같은 점수 이상이 나올 확률이에요. 임팩트는 1옵을 제외해요.</p>
            {resultGradeGuide.map(item => <div className="st-row" key={item.grade}>
              <b style={{ color: RESULT_GRADE_COLORS[item.grade] }}>{item.title}</b>{item.description}
            </div>)}
          </details>
        )}
        {toolView !== "calculator" && toolView !== "majorSkillMarble" && <KakaoAdFitMobileResultBanner enabled />}
      </main>

    </div>
  );
}







