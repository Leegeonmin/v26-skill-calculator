import { useEffect, useMemo, type ReactNode } from "react";
import { useFormState } from "../components/useFormState";
import { useCalculatorAd } from "../lib/useCalculatorAd";
import { KakaoAdFitMobileMidBanner } from "../components/KakaoAdFitFixedBanner";
import SkillSelect from "../components/SkillSelect";
import type { GameDataSet } from "../data/gameData";
import type { CardType, SkillLevel, SkillMeta } from "../types";
import { SKILL_GRADE_COLORS, SKILL_GRADE_DARK_COLORS } from "../data/uiColors";
import { getSkillLevelOptions } from "../lib/toolboxHelpers";
import { searchSkills } from "../utils/skillSearch";
import SkillSearchInput from "../components/SkillSearchInput";

type SelectedSkillMetaMap = {
  skill1?: SkillMeta;
  skill2?: SkillMeta;
  skill3?: SkillMeta;
};

type MobileSkillDraft = {
  id: string;
  level: SkillLevel;
};

interface CalculatorViewProps {
  formKey: string;
  gameData: GameDataSet;
  activeCardType: CardType;
  resultGradeColor: string;
  judgeGrade: string;
  totalScore: number | string;
  impactTotalScoreWithFirst: number | string;
  selectedSkillMeta: SelectedSkillMetaMap;
  rolledSkillColors: {
    skill1: string;
    skill2: string;
    skill3: string;
  };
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
  setSkill1: (skillId: string) => void;
  setSkill2: (skillId: string) => void;
  setSkill3: (skillId: string) => void;
  setLevel1: (level: SkillLevel) => void;
  setLevel2: (level: SkillLevel) => void;
  setLevel3: (level: SkillLevel) => void;
  getSkillScoreLabel: (score: number | undefined) => string;
  pcInlineAd?: ReactNode;
  mobileScore?: ReactNode;
}

function getMobileDefaultLevel(cardType: CardType, selectedCount: number): SkillLevel {
  if (cardType === "allStar") {
    return selectedCount === 0 ? 8 : 7;
  }

  if (cardType === "goldenGlove") {
    return 6;
  }

  return selectedCount === 0 ? 6 : 5;
}

export default function CalculatorView({
  formKey,
  gameData,
  activeCardType,
  resultGradeColor,
  judgeGrade,
  totalScore,
  impactTotalScoreWithFirst,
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
  setSkill1,
  setSkill2,
  setSkill3,
  setLevel1,
  setLevel2,
  setLevel3,
  getSkillScoreLabel,
  pcInlineAd,
  mobileScore,
}: CalculatorViewProps) {
  const skillLevelOptions = useMemo(() => getSkillLevelOptions(activeCardType), [activeCardType]);
  const currentSkills = useMemo(
    () =>
      [
        {
          id: resolvedSkill1,
          level: level1,
          meta: selectedSkillMeta.skill1,
          score: skillScores.skill1,
          color: rolledSkillColors.skill1,
        },
        {
          id: resolvedSkill2,
          level: level2,
          meta: selectedSkillMeta.skill2,
          score: skillScores.skill2,
          color: rolledSkillColors.skill2,
        },
        {
          id: resolvedSkill3,
          level: level3,
          meta: selectedSkillMeta.skill3,
          score: skillScores.skill3,
          color: rolledSkillColors.skill3,
        },
      ].filter((skill) => skill.id && skill.meta),
    [
      level1,
      level2,
      level3,
      resolvedSkill1,
      resolvedSkill2,
      resolvedSkill3,
      rolledSkillColors.skill1,
      rolledSkillColors.skill2,
      rolledSkillColors.skill3,
      selectedSkillMeta.skill1,
      selectedSkillMeta.skill2,
      selectedSkillMeta.skill3,
      skillScores.skill1,
      skillScores.skill2,
      skillScores.skill3,
    ]
  );
  const [mobileKeyword, setMobileKeyword] = useFormState(formKey, "");

  useEffect(() => {
    if (skillLevelOptions.includes(level1)) {
      return;
    }

    setLevel1(getMobileDefaultLevel(activeCardType, 0));
  }, [activeCardType, level1, setLevel1, skillLevelOptions]);

  useEffect(() => {
    if (skillLevelOptions.includes(level2)) {
      return;
    }

    setLevel2(getMobileDefaultLevel(activeCardType, 1));
  }, [activeCardType, level2, setLevel2, skillLevelOptions]);

  useEffect(() => {
    if (skillLevelOptions.includes(level3)) {
      return;
    }

    setLevel3(getMobileDefaultLevel(activeCardType, 2));
  }, [activeCardType, level3, setLevel3, skillLevelOptions]);

  const mobileExcludedIds = useMemo(
    () => currentSkills.map((skill) => skill.id),
    [currentSkills]
  );

  const nextLevel = getMobileDefaultLevel(activeCardType, currentSkills.length);
  const mobileSearchResults = useMemo(
    () => searchSkills(filteredSkills, mobileKeyword, mobileExcludedIds, gameData.scoreTable, nextLevel),
    [filteredSkills, mobileKeyword, mobileExcludedIds, gameData.scoreTable, nextLevel]
  );

  const shouldShowMobileBuilder = currentSkills.length < 3;
  const { eligible, above, unit } = useCalculatorAd(!shouldShowMobileBuilder);
  const mobileMidAd = <KakaoAdFitMobileMidBanner enabled={eligible} unit={unit} />;

  const applyMobileSkills = (nextSkills: MobileSkillDraft[]) => {
    const [skillA, skillB, skillC] = nextSkills;

    setSkill1(skillA?.id ?? "");
    setLevel1(skillA?.level ?? getMobileDefaultLevel(activeCardType, 0));
    setSkill2(skillB?.id ?? "");
    setLevel2(skillB?.level ?? getMobileDefaultLevel(activeCardType, 1));
    setSkill3(skillC?.id ?? "");
    setLevel3(skillC?.level ?? getMobileDefaultLevel(activeCardType, 2));
  };

  const handleMobileAdd = (id: string) => {
    if (!shouldShowMobileBuilder) return;
    applyMobileSkills([...currentSkills, { id, level: nextLevel }]);
    setMobileKeyword("");
  };

  const handleMobileRemove = (index: number) => {
    const nextSkills = currentSkills.filter((_, currentIndex) => currentIndex !== index);
    applyMobileSkills(nextSkills);
  };

  return (
    <>
      {above && mobileMidAd}
      {shouldShowMobileBuilder && (
        <div className="mobile-calc-builder" key={formKey}>
          <div className="mobile-calc-search">
            <div className="calc-search-head"><strong>스킬 선택 · Lv.{nextLevel} 점수순</strong><span>{currentSkills.length} / 3</span></div>
            <div className="skill-search-wrap">
              <span className="skill-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="ui-icon">
                  <path
                    d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0-2a8 8 0 1 0 4.9 14.33l4.38 4.39 1.42-1.42-4.39-4.38A8 8 0 0 0 10 2Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <SkillSearchInput
                label="스킬 검색"
                placeholder="스킬 이름을 검색하세요"
                value={mobileKeyword}
                onChange={setMobileKeyword}
              />
            </div>

            <div className="mobile-calc-search-results" key={currentSkills.length}>
              {mobileSearchResults.length === 0 ? (
                <div className="skill-empty">검색 결과가 없습니다.</div>
              ) : (
                mobileSearchResults.map((skill) => {
                  const color = SKILL_GRADE_COLORS[skill.grade] ?? "#111827";
                  const darkColor = SKILL_GRADE_DARK_COLORS[skill.grade] ?? "#f8fbff";

                  return (
                    <button
                      key={skill.id}
                      type="button"
                      className="mobile-skill-search-option skill-grade-text"
                      style={
                        {
                          "--skill-grade-color": color,
                          "--skill-grade-dark-color": darkColor,
                        } as import("react").CSSProperties
                      }
                      onClick={() => handleMobileAdd(skill.id)}
                    >
                      <span>{skill.name}</span>
                      <small className="search-score">{gameData.scoreTable[skill.id]?.[nextLevel]?.toFixed(2) ?? "—"}</small>
                      <span aria-hidden="true">＋</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {pcInlineAd}
      {!above && mobileMidAd}
      <div className={mobileScore ? "mobile-live-summary cut-combo" : "mobile-live-summary"}>
        <div className="mobile-live-summary-head">
          <strong>{mobileScore ? "현재 조합" : "현재 결과"}</strong>
          {!mobileScore && <span style={{ color: resultGradeColor }}>{judgeGrade}</span>}
        </div>
        {!mobileScore && <div className="mobile-live-summary-stats">
          {activeCardType === "impact" ? (
            <>
              <div>1옵 포함 {gameData ? impactTotalScoreWithFirst : "-"}</div>
              <div>1옵 제외 {gameData ? totalScore : "-"}</div>
            </>
          ) : (
            <div>점수 {gameData ? totalScore : "-"}</div>
          )}
        </div>}
        <div className="mobile-current-skill-list">
          {currentSkills.length === 0 ? (
            <div className="mobile-current-skill-empty">등록된 스킬이 없습니다.</div>
          ) : (
            currentSkills.map((skill, index) => (
              <div key={`${skill.id}-${index}`} className="mobile-current-skill-item">
                <div className="mobile-current-skill-copy">
                  <strong
                    className="skill-grade-text"
                    style={{
                      "--skill-grade-color": skill.color,
                      "--skill-grade-dark-color": skill.meta && SKILL_GRADE_DARK_COLORS[skill.meta.grade],
                    } as React.CSSProperties}
                  >
                    {skill.meta?.name}
                  </strong>
                </div>
                <select
                  aria-label={skill.meta?.name + " 레벨"}
                  value={skill.level}
                  onChange={e => {
                    const slot = [resolvedSkill1, resolvedSkill2, resolvedSkill3].indexOf(skill.id);
                    [setLevel1, setLevel2, setLevel3][slot](Number(e.target.value) as SkillLevel);
                  }}
                >
                  {skillLevelOptions.map(level => <option key={level} value={level}>Lv.{level}</option>)}
                </select>
                <b>{skill.score?.toFixed(2) ?? "-"}</b>
                <button
                  type="button"
                  className="mobile-current-skill-remove"
                  onClick={() => handleMobileRemove(index)}
                  aria-label={`${skill.meta?.name} 삭제`}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
        {mobileScore}
      </div>
      <div className="skill-grid" key={"skills:" + formKey}>
        {[
          { id: resolvedSkill1, level: level1, setLevel: setLevel1, setSkill: setSkill1, score: skillScores.skill1 },
          { id: resolvedSkill2, level: level2, setLevel: setLevel2, setSkill: setSkill2, score: skillScores.skill2 },
          { id: resolvedSkill3, level: level3, setLevel: setLevel3, setSkill: setSkill3, score: skillScores.skill3 },
        ].map((slot, index, slots) => (
          <div key={index} className="skill-col">
            <SkillSelect
              label={"스킬 " + (index + 1)}
              value={slot.id}
              options={filteredSkills}
              scoreTable={gameData.scoreTable}
              level={slot.level}
              slotNumber={index + 1}
              excludedSkillIds={slots.filter(other => other !== slot).map(other => other.id)}
              onChange={slot.setSkill}
              metaText={getSkillScoreLabel(slot.score)}
              levelControl={
                <select
                  aria-label={"스킬 " + (index + 1) + " 레벨"}
                  value={slot.level}
                  onChange={e => slot.setLevel(Number(e.target.value) as SkillLevel)}
                >
                  {skillLevelOptions.map(level => <option key={level} value={level}>Lv.{level}</option>)}
                </select>
              }
            />
          </div>
        ))}
      </div>
    </>
  );
}
