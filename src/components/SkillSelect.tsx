import { useMemo, useState } from "react";
import type { SkillLevel, SkillMeta, SkillScoreTable } from "../types";
import { SKILL_GRADE_COLORS, SKILL_GRADE_DARK_COLORS } from "../data/uiColors";
import { searchSkills } from "../utils/skillSearch";
import SkillSearchInput from "./SkillSearchInput";

interface SkillSelectProps {
  label: string;
  value: string;
  options: SkillMeta[];
  scoreTable: SkillScoreTable;
  level: SkillLevel;
  excludedSkillIds?: string[];
  onChange: (skillId: string) => void;
  disabled?: boolean;
  metaText?: string;
  slotNumber?: number;
  levelControl?: React.ReactNode;
  collapseOnMobileAfterSelect?: boolean;
}

function SkillSelect({
  label,
  value,
  options,
  scoreTable,
  level,
  excludedSkillIds = [],
  onChange,
  disabled = false,
  metaText,
  slotNumber,
  levelControl,
  collapseOnMobileAfterSelect = false,
}: SkillSelectProps) {
  const [keyword, setKeyword] = useState("");
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(false);

  const filteredOptions = useMemo(
    () => searchSkills(options, keyword, excludedSkillIds, scoreTable, level, value),
    [options, keyword, excludedSkillIds, scoreTable, level, value]
  );

  const selectedSkill = options.find((skill) => skill.id === value);
  const selectedGrade = selectedSkill?.grade;
  const selectedColor = selectedGrade ? SKILL_GRADE_COLORS[selectedGrade] : "#111827";
  const canCollapseSelection = collapseOnMobileAfterSelect && Boolean(selectedSkill);
  const selectedDarkColor = selectedGrade ? SKILL_GRADE_DARK_COLORS[selectedGrade] : "#b9c5d8";

  return (
    <div
      className={`skill-select ${disabled ? "disabled" : ""} ${
        canCollapseSelection && isMobileCollapsed ? "mobile-collapsed" : ""
      }`}
    >
      <div className="skill-select-head">
        <div className="skill-select-head-main">
          {slotNumber ? <span className="skill-slot-badge">{slotNumber}</span> : null}
          <h3>{label}</h3>
        </div>
        {metaText ? <span className="skill-score-pill">{metaText}</span> : null}
      </div>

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
          label={label + " 검색"}
          placeholder="스킬 검색"
          value={keyword}
          onChange={setKeyword}
          disabled={disabled}
        />
      </div>

      <div className="selected-skill-row">
        {!levelControl && <p>현재 선택:</p>}
        <span
          className="skill-grade-text"
          style={
            {
              "--skill-grade-color": selectedSkill ? selectedColor : "#7b879c",
              "--skill-grade-dark-color": selectedSkill ? selectedDarkColor : "#b9c5d8",
            } as import("react").CSSProperties
          }
        >
          {selectedSkill?.name ?? "선택 안 됨"}
        </span>
        {levelControl ?? (metaText ? <small>{metaText.replace("점수 ", "기본 점수 ")}</small> : null)}
        {canCollapseSelection ? (
          <button
            type="button"
            className="skill-select-reselect-btn"
            onClick={() => setIsMobileCollapsed(false)}
            disabled={disabled}
          >
            다시 선택
          </button>
        ) : null}
      </div>

      <div className="skill-result-list" key={level} aria-label={`Lv.${level} 점수 높은 순`}>
        {filteredOptions.length === 0 ? (
          <div className="skill-empty">검색 결과가 없습니다.</div>
        ) : (
          filteredOptions.map((skill) => {
            const color = SKILL_GRADE_COLORS[skill.grade] ?? "#111827";
            const darkColor = SKILL_GRADE_DARK_COLORS[skill.grade] ?? "#f8fbff";
            const isSelected = skill.id === value;

            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => {
                  onChange(skill.id);
                  setKeyword("");
                  if (collapseOnMobileAfterSelect) setIsMobileCollapsed(true);
                }}
                disabled={disabled}
                className={`skill-option ${isSelected ? "selected" : ""}`}
                style={
                  {
                    "--skill-option-color": color,
                    "--skill-option-dark-color": darkColor,
                  } as import("react").CSSProperties
                }
              >
                <span>{skill.name}</span>
                <small className="search-score">{scoreTable[skill.id]?.[level]?.toFixed(2) ?? "—"}</small>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export default SkillSelect;
