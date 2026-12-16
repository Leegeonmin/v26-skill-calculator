import { convertQwertyToHangul } from "es-hangul";
import type { SkillLevel, SkillMeta, SkillScoreTable } from "../types";
import { normalizeSkillBaseName } from "./skillChangeRollCore";

export function searchSkills(
  options: SkillMeta[],
  keyword: string,
  excludedIds: string[],
  table: SkillScoreTable,
  level: SkillLevel,
  selectedId?: string
) {
  const term = keyword.replace(/\s/g, "");
  const excluded = new Set(options
    .filter(skill => excludedIds.includes(skill.id))
    .map(skill => normalizeSkillBaseName(skill.name)));

  return options.filter(skill => {
    if (skill.id !== selectedId && excluded.has(normalizeSkillBaseName(skill.name))) return false;
    if (!term) return true;
    const name = skill.name.replace(/\s/g, "");
    // Keep abbreviations such as FA searchable after keyboard conversion.
    return name.includes(term) || (/[a-z]/i.test(name) && convertQwertyToHangul(name).includes(term));
  }).sort((a, b) => {
    const left = table[a.id]?.[level] ?? -Infinity;
    const right = table[b.id]?.[level] ?? -Infinity;
    return right - left || a.name.localeCompare(b.name, "ko");
  });
}
