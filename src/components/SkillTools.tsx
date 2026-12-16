import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SkillLevel, SkillMeta, ToolView } from "../types";
import { normalizeSkillBaseName } from "../utils/skillChangeRollCore";
import { SKILL_GRADE_COLORS, SKILL_GRADE_DARK_COLORS } from "../data/uiColors";
import "./SkillTools.css";

const tabs = [
  ["skillCompareBeta", "점수 비교", "skill-compare"],
  ["simulator", "고스변", "simulator"],
  ["impactChange", "임팩 일스변", "impact-change"],
  ["skillMarble", "스킬 마블", "skill-marble"],
  ["majorSkillMarble", "전구갈이", "major-skill-marble"],
] as const;

export function ToolHeading({ view, title, reset }: { view: ToolView; title: string; reset: () => void }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title + " | CPBV LAB";
    return () => { document.title = previousTitle; };
  }, [title]);

  return <>
    <nav className="st-tabs" aria-label="스킬 도구">
      {tabs.map(([key, label, path]) =>
        <a key={key} href={"/" + path + "/"} aria-current={key === view ? "page" : undefined}>{label}</a>
      )}
    </nav>
    <div className="st-row st-title">
      <h1>{title}</h1>
      <button className="st-secondary" onClick={reset}>↻ 초기화</button>
    </div>
  </>;
}

export function ScoreHero({ label, value, unit = "점", note, children }: {
  label: ReactNode; value: ReactNode; unit?: string; note: ReactNode; children: ReactNode;
}) {
  return <section className="st-hero st-row" aria-live="polite">
    <div>
      <small>{label}</small>
      <div className="st-big">{value}<span>{value !== "—" && unit}</span></div>
      <p>{note}</p>
    </div>
    <div className="st-side">{children}</div>
  </section>;
}

export function Points({ label, value }: { label: string; value: number | null }) {
  return <div className="st-row st-points">{label}<b>{value == null ? "—" : value.toFixed(2)}</b></div>;
}

export function Odds({ percent, rolls }: { percent: string; rolls: string }) {
  return <div className="st-odds">
    <div className="st-row">상위 확률<b>{percent}</b></div>
    <div className="st-row">기대 횟수<b>{rolls}</b></div>
  </div>;
}

function skillColor(skill?: SkillMeta) {
  return skill ? {
    "--skill-grade-color": SKILL_GRADE_COLORS[skill.grade],
    "--skill-grade-dark-color": SKILL_GRADE_DARK_COLORS[skill.grade],
  } as React.CSSProperties : undefined;
}

export function SkillPicker({ label, options, value, exclude = [], change, disabled }: {
  label: string; options: SkillMeta[]; value: string; exclude?: string[];
  change: (id: string) => void; disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const selected = options.find(item => item.id === value);
  const blocked = new Set(options.filter(item => exclude.includes(item.id)).map(item => normalizeSkillBaseName(item.name)));
  const term = query.replace(/\s/g, "").toLowerCase();
  const results = options.filter(item =>
    !blocked.has(normalizeSkillBaseName(item.name)) && item.name.replace(/\s/g, "").toLowerCase().includes(term)
  );
  function choose(id: string) {
    dialog.current?.close();
    change(id);
  }
  return <>
    <button className="st-picker skill-grade-text" style={skillColor(selected)} disabled={disabled}
      aria-label={label + " · " + (selected?.name ?? "스킬 선택")} aria-haspopup="dialog"
      onClick={() => { setQuery(""); dialog.current?.showModal(); search.current?.focus(); }}>
      <span>{selected?.name ?? "스킬 선택"}</span><span aria-hidden="true">⌄</span>
    </button>
    <dialog className="st-dialog" ref={dialog} aria-label={label} onClick={e => {
      if (e.target === e.currentTarget) dialog.current?.close();
    }}>
      <div>
        <div className="st-row"><h2>{label}</h2>
          <button aria-label="닫기" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <input type="search" ref={search} aria-label="스킬 검색" placeholder="스킬 이름 검색" value={query}
          onChange={e => setQuery(e.target.value)} onKeyDown={e => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && results[0]) choose(results[0].id);
          }} />
        <div className="st-options" key={query}>
          {results.map(item => <button key={item.id} className="skill-grade-text" style={skillColor(item)}
            aria-pressed={item.id === value} onClick={() => choose(item.id)}>
            {item.name}{item.id === value && " ✓"}
          </button>)}
          {!results.length && <p>검색 결과가 없습니다.</p>}
        </div>
        <button className="st-clear" disabled={!value} onClick={() => choose("")}>선택 해제</button>
      </div>
    </dialog>
  </>;
}

export function SkillRow({ index, skill, score, level, levels, setLevel, children, highlight, disabled, label }: {
  index: number; skill?: SkillMeta; score?: number; level: SkillLevel;
  levels?: SkillLevel[]; setLevel?: (level: SkillLevel) => void; children?: ReactNode;
  highlight?: boolean; disabled?: boolean; label?: string;
}) {
  return <div className={"st-slot" + (highlight ? " picked" : "")}>
    <span className="st-index">0{index + 1}</span>
    <div className="st-name">{children ?? <span className="skill-grade-text" style={skillColor(skill)}>{skill?.name ?? "—"}</span>}</div>
    {levels && setLevel ? <select value={level} aria-label={(label ?? "") + (index + 1) + "번 레벨"}
      onChange={e => setLevel(Number(e.target.value) as SkillLevel)} disabled={disabled}>
      {levels.map(n => <option key={n} value={n}>Lv.{n}</option>)}
    </select> : <small>Lv.{level}</small>}
    <b>{score?.toFixed(2) ?? "—"}</b>
  </div>;
}
