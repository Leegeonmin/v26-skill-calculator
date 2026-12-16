import { KakaoAdFitMobileResultBanner, KakaoAdFitSkillScoreBanner } from "../components/KakaoAdFitFixedBanner";
import { useRollPreview } from "../components/useRollPreview";
import { SimulationSkills } from "../components/SimulationSkills";
import { ScoreHero, SkillPicker, Odds } from "../components/SkillTools";
import { gradeRank, getSkillLevelOptions } from "../lib/toolboxHelpers";
import type { CardType, SkillLevel, SkillMeta } from "../types";
import type { ResultGrade } from "../utils/judge";

type SelectedSkillMetaMap = {
  skill1?: SkillMeta;
  skill2?: SkillMeta;
  skill3?: SkillMeta;
};

interface AdvancedSimulatorViewProps {
  modeLabel: string;
  cardTypeLabel: string;
  hitterPositionLabel?: string | null;
  activeCardType: CardType;
  percent: string;
  rolls: string;
  judgeGrade: string;
  totalScore: number | string;
  selectedSkillMeta: SelectedSkillMetaMap;
  skillScores: {
    skill1?: number;
    skill2?: number;
    skill3?: number;
  };
  filteredSkills: SkillMeta[];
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
  setTargetGrade: (grade: ResultGrade) => void;
  setSkill1: (skillId: string) => void;
  setLevel1: (level: SkillLevel) => void;
  setLevel2: (level: SkillLevel) => void;
  setLevel3: (level: SkillLevel) => void;
  onBackToSetup: () => void;
  onRollOnce: () => void;
  onAutoRoll: () => void;
}

export default function AdvancedSimulatorView({
  modeLabel,
  cardTypeLabel,
  hitterPositionLabel,
  activeCardType,
  percent,
  rolls,
  judgeGrade,
  totalScore,
  selectedSkillMeta,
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
  setTargetGrade,
  setSkill1,
  setLevel1,
  setLevel2,
  setLevel3,
  onBackToSetup,
  onRollOnce,
  onAutoRoll,
}: AdvancedSimulatorViewProps) {
  const { preview, roll } = useRollPreview(filteredSkills);
  const done = simRollCount > 0 && !preview;
  const fixed = activeCardType === "impact";
  const reached = done && targetGradeOptions.some(o => o.value === judgeGrade) &&
    gradeRank(judgeGrade as ResultGrade) >= gradeRank(targetGrade);
  const blocked = !!preview || (fixed && !resolvedSkill1);
  return <>
    <div className="st-row st-context">
      <span>{[modeLabel, hitterPositionLabel, cardTypeLabel].filter(Boolean).join(" · ")}</span>
      <button className="st-secondary" disabled={!!preview} onClick={onBackToSetup}>설정 변경</button>
    </div>
    <ScoreHero label={fixed ? "2·3번 합계" : "현재 조합 점수"}
      value={done ? Number(totalScore).toFixed(2) : "—"}
      note={preview ? "변경 중…" : "누적 " + simRollCount.toLocaleString() + "회" +
        (simAutoRollOccurrenceCount ? " · 이번 자동 변경 " + simAutoRollOccurrenceCount.toLocaleString() + "회" : "")}>
      <small>획득 등급</small>
      <strong>{done ? judgeGrade : "—"}</strong>
      <span className="st-badge">{reached ? "목표 달성" : targetGrade + " 등급 목표"}</span>
    </ScoreHero>
    <KakaoAdFitSkillScoreBanner enabled />
    <div className="st-pair">
      <section className="st-card">
        <div className="st-row st-head"><h2>현재 스킬</h2>
          {fixed && <span className="st-chip">1번 고정</span>}
        </div>
        <SimulationSkills preview={preview} fixed={fixed} done={done} meta={selectedSkillMeta}
          scores={skillScores} levels={[level1, level2, level3]} setters={[setLevel1, setLevel2, setLevel3]}
          options={getSkillLevelOptions(activeCardType)} />
        {fixed && <p className="st-hint">점수와 등급은 고정 1옵을 제외한 기준이에요.</p>}
      </section>
      <KakaoAdFitMobileResultBanner enabled />
      <section className="st-card">
        <h2>시뮬 설정</h2>
        {fixed && <div className="st-lock">고정 1옵
          <SkillPicker label="임팩트 고정 스킬" disabled={!!preview} value={resolvedSkill1}
            options={filteredSkills} exclude={[resolvedSkill2, resolvedSkill3]} change={setSkill1} />
        </div>}
        <p className="st-hint">목표 등급</p>
        <div className="st-seg">
          {targetGradeOptions.map(option => <button key={option.value} disabled={!!preview}
            aria-pressed={targetGrade === option.value} onClick={() => setTargetGrade(option.value)}>
            {option.value}
          </button>)}
        </div>
        <Odds percent={done ? percent : "—"} rolls={done ? rolls : "—"} />
        <div className="st-actions">
          <button className="st-secondary" onClick={() => roll(onRollOnce, 640)} disabled={blocked}>1회 변경</button>
          <button className="st-primary" onClick={() => roll(onAutoRoll)} disabled={blocked}>
            {preview ? "변경 중…" : "목표까지 자동 변경"}
          </button>
        </div>
      </section>
    </div>
  </>;
}
