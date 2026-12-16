import { useState } from "react";
import type { CalculatorMode, CardType, SkillLevel, SkillScoreTable, StarterHand } from "../types";
import { evaluateChallenge, getChallengeCriteria, TARGETS } from "../utils/rankingChallenge";
import "./RankingChallenge.css";

interface Props {
  card: CardType;
  mode: CalculatorMode;
  label: string;
  slots: { id: string; name: string; level: SkillLevel }[];
  table: SkillScoreTable;
}

export default function RankingChallenge({ mode, card, label, slots, table }: Props) {
  const [manual, setManual] = useState(false);
  const [hand, setHand] = useState<StarterHand>("right");
  const criteria = getChallengeCriteria(mode, card, slots[0].id, hand);
  const partial = criteria?.cuts.length === 1;
  const canBoost = card !== "national" && !partial;
  const result = criteria ? evaluateChallenge(criteria.cuts, slots, table, canBoost && !manual) : null;
  const version = mode === "hitter" ? "타자 v1.2" : mode === "starter" ? "선발 v1.0 후보"
    : (mode === "middle" ? "중계" : "마무리") + " v1.1 후보";
  const next = result?.stages[result.reached];
  const heading = !result ? "" : result.reached === 4 ? "종결 기준 충족"
    : result.reached ? TARGETS[result.reached - 1] + " 기준 충족" : "3000위 기준 미달";

  return (
    <section className="ranking-cut">
      <div className="cut-heading">
        <h3>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3h12v7a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10"/>
          </svg>
          랭킹 챌린지 사용컷
        </h3>
        <b>{label}</b>
      </div>
      {criteria?.note && slots[0].id && (
        <div className="cut-row">
          <span>{criteria.note}</span>
          {criteria.chooseHand && (
            <select aria-label="소방수 투구 방향" value={hand} onChange={e => setHand(e.target.value as StarterHand)}>
              <option value="right">우투</option>
              <option value="left">좌투</option>
            </select>
          )}
        </div>
      )}
      {!criteria ? (
        <p className="cut-note">이 보직과 카드 조합은 등록된 사용컷이 없어요.</p>
      ) : !result ? (
        <p className="cut-note">{slots.some(slot => !slot.id)
          ? card === "impact" && mode !== "hitter"
            ? "고정 1옵을 먼저 선택해 주세요. 스킬 3개를 입력하면 사용컷을 확인할 수 있어요."
            : "스킬 3개를 선택하면 달성한 기준과 다음 목표를 확인할 수 있어요."
          : "점수가 없는 레벨이 있어요. 스킬 레벨을 확인해 주세요."}</p>
      ) : (
        <>
          <div className="cut-hero" role="status">
            <strong>{heading}</strong>
            {next ? (
              <p>{TARGETS[result.reached]}까지 {result.auto && result.reached >= 2 ? "포특 반영 후 " : ""}
                <b>{(next.cut - next.score / 100).toFixed(2)}점</b> 부족해요.</p>
            ) : <p>{TARGETS[result.reached - 1]} 기준 {result.stages[result.reached - 1].cut}점을 달성했어요.</p>}
          </div>
          <ol className="cut-track">
            {TARGETS.map((target, i) => (
              <li key={target} className={result.stages[i]?.met ? "met" : ""} aria-current={result.reached === i + 1 ? "step" : undefined}>
                <span aria-label={!result.stages[i] ? "기준 없음" : result.stages[i].met ? "달성" : "미달"}>{result.stages[i]?.met ? "✓" : ""}</span>
                <b>{target}</b><small>{result.stages[i] ? result.stages[i].cut + "점" : "—"}</small>
              </li>
            ))}
          </ol>
          <details open>
            <summary>{result.auto ? "포특 반영 점수" : "입력 점수 기준"}</summary>
            {result.auto ? [1, 2, 3].map(i => (
              <div className="cut-row" key={i}>
                <span>{i === 1 ? "3000위 · 1000위　포특 미적용" :
                  TARGETS[i] + "　" + result.ranked.slice(0, i - 1).map(skill =>
                    skill.name + (skill.gain ? " +1" : " (점수 유지)")
                  ).join(" · ")}</span>
                <b>{(result.stages[i].score / 100).toFixed(2)}</b>
              </div>
            )) : (
              <p className="cut-note">{card === "national" ? "국가대표는 포특 없이 전용 기준을 적용해요." : "모든 구간에서 입력한 점수를 그대로 비교해요."}</p>
            )}
            {result.auto && result.ranked.slice(0, 2).some(skill => !skill.gain) &&
              <p className="cut-note">다음 레벨 점수가 없거나 같으면 현재 점수를 유지해요.</p>}
          </details>
          {canBoost && (
            <label className="cut-manual">
              <input type="checkbox" checked={manual} onChange={e => setManual(e.target.checked)} />
              포특이 이미 포함된 레벨이에요
            </label>
          )}
          {card === "impact" && mode === "hitter" && <p className="cut-note">{(table[slots[0].id]?.[slots[0].level] ?? 0) < 18 && <b>1옵이 18점 미만이에요. </b>}임팩트 기준은 고정 1옵 18점 이상을 가정해요.</p>}
          {card === "impact" && (mode === "middle" || mode === "closer") &&
            <p className="cut-note">3000위는 6종 평균 타협컷 42점입니다.</p>}
          <p className="cut-note">랭킹 챌린지 {version} · 실제 순위와 다를 수 있어요.</p>
        </>
      )}
    </section>
  );
}
