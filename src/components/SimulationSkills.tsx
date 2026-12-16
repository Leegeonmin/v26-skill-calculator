import type { SkillLevel, SkillMeta } from "../types";
import { SkillRow } from "./SkillTools";

export function SimulationSkills({ preview, fixed, done, meta, scores, levels, setters, options }: {
  preview: SkillMeta[] | null;
  fixed: boolean;
  done: boolean;
  meta: { skill1?: SkillMeta; skill2?: SkillMeta; skill3?: SkillMeta };
  scores: { skill1?: number; skill2?: number; skill3?: number };
  levels: SkillLevel[];
  setters: (((level: SkillLevel) => void) | undefined)[];
  options: SkillLevel[];
}) {
  return (["skill1", "skill2", "skill3"] as const).map((key, i) => {
    const locked = fixed && i === 0;
    return <SkillRow key={key} index={i} highlight={locked} level={levels[i]}
      skill={locked ? meta[key] : preview ? preview[i] : done ? meta[key] : undefined}
      score={locked || (done && !preview) ? scores[key] : undefined}
      disabled={!!preview} levels={options} setLevel={locked ? undefined : setters[i]} />;
  });
}
