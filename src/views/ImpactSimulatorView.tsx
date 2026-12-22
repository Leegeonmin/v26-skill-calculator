import { KakaoAdFitMobileResultBanner, KakaoAdFitSkillScoreBanner } from "../components/KakaoAdFitFixedBanner";
import { useRollPreview } from "../components/useRollPreview";
import { SimulationSkills } from "../components/SimulationSkills";
import { ScoreHero, SkillPicker, Odds, Points } from "../components/SkillTools";
import type { SkillLevel, SkillMeta } from "../types";

type SelectedSkillMetaMap = {
  skill1?: SkillMeta;
  skill2?: SkillMeta;
  skill3?: SkillMeta;
};

interface ImpactSimulatorViewProps {
  formKey: string;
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
  impactSessionRollCount: number;
  impactLastSuccessRollCount: number | null;
  impactLastMessage: string;
  level1: SkillLevel;
  level2: SkillLevel;
  level3: SkillLevel;
  setSkill1: (skillId: string) => void;
  setLevel2: (level: SkillLevel) => void;
  setLevel3: (level: SkillLevel) => void;
  resetImpactChangeSession: () => void;
  onImpactRoll: () => void;
}

export default function ImpactSimulatorView({
  formKey,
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
  impactSessionRollCount,
  impactLastSuccessRollCount,
  impactLastMessage,
  level1,
  level2,
  level3,
  setSkill1,
  setLevel2,
  setLevel3,
  resetImpactChangeSession,
  onImpactRoll,
}: ImpactSimulatorViewProps) {
  const { preview, roll } = useRollPreview(filteredSkills, formKey);
  const done = impactSessionRollCount > 0 && !preview;
  return <>
    <ScoreHero label="2·3번 합계" value={done ? Number(totalScore).toFixed(2) : "—"}
      note={preview ? "변경 중…" : "고정 1옵 제외 · 누적 " + impactSessionRollCount.toLocaleString() + "회"}>
      <small>이번 변경 시도</small>
      <strong>{done && impactLastSuccessRollCount != null ? impactLastSuccessRollCount.toLocaleString() + "회" : "—"}</strong>
    </ScoreHero>
    <KakaoAdFitSkillScoreBanner enabled />
    <div className="st-pair">
      <section className="st-card">
        <div className="st-row st-head">
          <h2>변경 결과</h2>
          {done && <span className="st-chip">{impactLastSuccessRollCount !== null ? "2메이저 · " : ""}{judgeGrade}</span>}
        </div>
        <SimulationSkills preview={preview} fixed done={done} meta={selectedSkillMeta} scores={skillScores}
          levels={[level1, level2, level3]} setters={[undefined, setLevel2, setLevel3]} options={[5,6,7,8]} />
        <Points label="1옵 포함 총점" value={done ? Number(totalScore) + (skillScores.skill1 ?? 0) : null} />
      </section>
      <KakaoAdFitMobileResultBanner enabled />
      <section className="st-card">
        <h2>고정 스킬 설정</h2>
        <p className="st-hint">1옵을 유지하고 2·3번만 변경해요.</p>
        <div className="st-lock">1번 고정
          <SkillPicker key={formKey} label="고정 스킬 1" value={resolvedSkill1} options={filteredSkills}
            exclude={[resolvedSkill2, resolvedSkill3]} disabled={!!preview}
            change={id => { setSkill1(id); resetImpactChangeSession(); }} />
        </div>
        <div className="st-actions">
          <button className="st-primary" disabled={!resolvedSkill1 || !!preview} onClick={() => roll(onImpactRoll)}>
            {preview ? "변경 중…" : "2·3번 모두 메이저까지 변경"}
          </button>
        </div>
        {done && <><p className="st-hint">{impactLastMessage}</p>
          <Odds percent={percent} rolls={rolls} />
          <small>확률과 기대 횟수는 고스변 2·3번 합계 기준입니다.</small></>}
      </section>
    </div>
  </>;
}
