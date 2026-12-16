import { useRef } from "react";
import type { ToolView } from "../types";

const shapes = {
  calc: <><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 12h.3m3.7 0h.3m3.7 0h.3M8 16.5h.3m3.7 0h.3m3.7 0h.3"/></>,
  chart: <><path d="M3 20h18M5 16v-3m6 3V9m6 7v-5M3 9l6-5 5 2 6-4m-4 0h4v4"/></>,
  team: <><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a6 5 0 0 1 14 0v1zM4 6a3 3 0 0 0 0 6m-3 7v-2q0-2 3-2M20 6a3 3 0 0 1 0 6m3 7v-2q0-2-3-2"/></>,
  compare: <path d="M4 7h16l-4-4m4 14H4l4 4"/>,
  marble: <><circle cx="12" cy="12" r="9"/><path d="M6 14Q7 8 14 6M9 18q6-1 9-8"/></>,
  bulb: <path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9ZM10 21h4M12 17v-6l-2-2m2 2 2-2"/>,
  timer: <><circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4"/></>,
  cup: <><path d="M6 3h12v7a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10"/></>,
  arrow: <><path d="M4 12h16m-6-6 6 6-6 6"/></>,
  bell: <><path d="M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zm6 3q2 3 4 0"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  person: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 5 0 0 1 16 0v2"/></>,
  bat: <><path d="m4 20 5-5q1-3 8-12a3 3 0 0 1 4 4q-9 7-12 8M3 18l3 3"/><circle cx="6" cy="6" r="3"/></>,
};

export function ToolIcon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shapes[name]}
    </svg>
  );
}

type SelectTool = (view: Exclude<ToolView, "home">) => void;
const groups = [
  ["계산 · 비교", [
    ["calculator", "스킬 점수 계산기"], ["skillCompareBeta", "고스변 점수 비교"],
    ["lineupSkill", "라인업 스킬"], ["trainingRedistribution", "훈련 재분배 확률"],
  ]],
  ["시뮬레이터", [
    ["simulator", "고스변 시뮬"], ["impactChange", "임팩트 변경 시뮬"],
    ["skillMarble", "임팩트 스킬 마블"], ["majorSkillMarble", "전구갈이"],
  ]],
  ["랭킹 · 챌린지", [
    ["ranking", "고스변 랭킹"], ["skillQuiz", "스잘알 챌린지"],
    ["game", "타자 키우기"], ["notice", "공지사항"],
  ]],
] as const;

export function ToolGroups({ onSelectView }: { onSelectView: SelectTool }) {
  return (
    <div className="tools">
      {groups.map(([name, items]) => (
        <section key={name}>
          <h3>{name}</h3>
          <div className="links">
            {items.map(([view, title]) => view === "game" ? (
              <a key={view} href="/idle-dev-game/index.html">{title}<ToolIcon name="arrow" /></a>
            ) : (
              <button key={view} onClick={() => onSelectView(view)}>{title}<ToolIcon name="arrow" /></button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function ToolMenu({ onSelectView, compact = false }: { onSelectView: SelectTool; compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="allbtn" aria-haspopup="dialog" aria-label={compact ? "전체 메뉴" : "전체 도구"}
        onClick={() => dialog.current?.showModal()}>
        <ToolIcon name="grid" />{compact ? "메뉴" : "전체 도구"}
      </button>
      <dialog ref={dialog} aria-label="전체 도구" onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="heading">
          <h2>전체 도구</h2>
          <button className="close" aria-label="닫기" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <ToolGroups onSelectView={view => {
          dialog.current?.close();
          onSelectView(view);
        }} />
      </dialog>
    </>
  );
}
