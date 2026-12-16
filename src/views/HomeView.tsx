import { ToolGroups, ToolIcon, ToolMenu } from "../components/ToolMenu";
import { useEffect, useState } from "react";
import { getCurrentSeason, getMobileHomeTopRankings } from "../lib/ranking";
import type { ToolView } from "../types";
import type { RankingCategory, RankingRow } from "../types/ranking";

type HomeViewProps = {
  onSelectView: (view: Exclude<ToolView, "home">) => void;
  homeChangeMessage: string;
  currentUserId?: string | null;
};

const features = [
  ["calc", "calculator", "스킬 점수 계산기", "점수와 사용컷 확인", "카드별 스킬 점수와 랭킹 사용컷 확인"],
  ["chart", "simulator", "고스변 시뮬", "목표 등급까지 돌리기", "목표 등급까지 스킬 변경 시뮬레이션"],
  ["team", "lineupSkill", "라인업 스킬", "선수 9명 점수 비교", "타자와 투수 9명의 스킬 점수 비교"],
  ["compare", "skillCompareBeta", "스킬 점수 비교", "변경 전후 비교", "두 스킬 조합의 점수와 등급 비교"],
  ["marble", "skillMarble", "임팩트 스킬 마블", "점수 상승 확률", "고정 1옵 기준 점수 상승 확률 확인"],
  ["bulb", "majorSkillMarble", "전구갈이", "메이저 교체 후보", "메이저 스킬 교체 후보와 점수 차이 비교"],
] as const;

const RANKING_CATEGORY_LABELS: Record<RankingCategory, string> = {
  hitter: "타자",
  pitcher_starter: "투수",
};

function formatRankScore(score: number) {
  return new Intl.NumberFormat("ko-KR", {
    maximumFractionDigits: 2,
  }).format(score);
}

// Shared with NoticeView; keep this colocated with the home announcement source.
// eslint-disable-next-line react-refresh/only-export-components
export const NOTICE_ITEMS = [
  {
    date: "2026.12.16",
    title: "PC·모바일 UI 전면 개편",
    body: [
      "홈에서 자주 쓰는 도구 6개를 바로 열 수 있습니다. 점수 비교, 시뮬레이터, 마블 화면에서는 상단 탭으로 도구를 전환할 수 있습니다.",
      "스킬 계산기 · 모바일에서 스킬을 검색하고 현재 조합과 점수를 바로 확인할 수 있습니다.",
      "점수 비교·고스변 · 두 조합의 점수와 등급을 나란히 비교하고, 고스변 시뮬에서는 목표 등급과 누적 변경 횟수를 한눈에 확인할 수 있습니다.",
      "라인업 · PC에서는 선수 목록 오른쪽에, 모바일에서는 선택한 선수 바로 아래에 편집창이 열립니다. 저장하기 전에 선수 점수와 덱 평균이 어떻게 달라지는지 확인해 보세요.",
      "마블 · 임팩트 마블은 점수가 오르거나 비슷하게 유지되거나 내려갈 확률을 그래프로 보여줍니다. 모바일 전구갈이에서는 세부 조건을 접고 ‘후보 보기’를 눌러 교체 후보로 바로 이동할 수 있습니다.",
    ].join("\n\n"),
  },
  {
    date: "2026.12.16",
    title: "메이저 스킬 마블이 ‘전구갈이’로 바뀌었어요",
    body: "바꿀 스킬 옆의 전구를 켜면 현재 레벨과 교체 후 레벨, 최대 상승 점수, 추천 후보 TOP 3를 확인할 수 있습니다. 상승·하락 비율은 동점을 제외한 후보 수 기준이며 실제 획득 확률과 다를 수 있습니다.",
  },
  {
    date: "2026.12.16",
    title: "라인업 BEST와 교체 추천 추가",
    body: "카드와 보직별 종결컷 대비 달성률이 가장 높은 선수에게 BEST 배지를 표시합니다. 목표 순위를 고르면 기준에 못 미친 선수 중 달성률이 가장 낮은 선수와 부족한 점수를 보여드립니다. 스킬을 바꿔 보고 마음에 들면 ‘덱 저장’을 눌러 주세요.",
  },
  {
    date: "2026.12.16",
    title: "투수와 타자 랭킹 사용컷 추가",
    body: "스킬 3개를 입력하면 카드와 보직에 따라 랭킹 챌린지 사용컷과 다음 목표까지의 점수 차이를 확인할 수 있습니다.",
  },
  {
    date: "2026.12.16",
    title: "골든글러브 9·10레벨 지원",
    body: "골든글러브도 스킬 점수 계산과 라인업에서 9·10레벨을 선택할 수 있습니다. 기본 레벨은 6/6/6입니다.",
  },
  {
    date: "2026.12.16",
    title: "전업 지명타자 · 연결 고리 추가",
    body: "타자 전업 지명타자와 불펜 연결 고리의 조건별 잠정 점수를 반영했습니다. 연결 고리는 팀 버프를 제외한 점수입니다.",
  },
  {
    date: "2026.11.12",
    title: "타자 스킬 백투백 홈런 추가",
    body: "랭킹 챌린지 기준 점수를 적용해 타자 스킬 백투백 홈런을 추가했습니다. 5~10레벨 점수는 각각 5.93, 8.33, 8.33, 10.92, 10.92, 13.32이며 스킬 점수 계산기와 관련 도구에서 확인할 수 있습니다.",
  },
  {
    date: "2026.10.22",
    title: "제구이론 반영 스킬점수 업데이트",
    body: "제구이론을 반영한 최신 스킬 점수표를 적용했습니다. 타자와 선발·불펜(중계·마무리) 점수를 이미지 기준으로 갱신하고, 불펜 국가대표 전용 스킬 위기탈출·타순공략을 추가했습니다. 마무리 전용 소방수 점수도 최신 기준으로 반영했습니다.",
  },
  {
    date: "2026.10.20",
    title: "신규 타자 스킬 추가: 우타해결사·클린업 트리오",
    body: "타자 스킬에 우타해결사(우타·양타·좌타)와 클린업 트리오(3·4·5번·그 외 타순)를 추가했습니다. 각 스킬의 5~10레벨 점수를 반영해 스킬 점수 계산기와 관련 도구에서 확인할 수 있습니다.",
  },
  {
    date: "2026.09.30",
    title: "슬로우스타트 스킬 점수 추가",
    body: "타자, 선발, 불펜(중계·마무리)의 슬로우스타트 스킬 점수표를 추가했습니다. 이제 스킬 점수 계산기와 관련 도구에서 최신 기준으로 확인할 수 있습니다.",
  },
  {
    date: "2026.09.16",
    title: "국가대표 훈련 재분배 기준 수정",
    body: "훈련 재분배 확률 계산기에서 국가대표 카드의 훈련 횟수를 20회에서 22회로 변경했습니다. 이에 따라 국가대표 카드의 총 분배 포인트와 상위 확률, 기대 횟수 계산이 최신 기준으로 반영됩니다.",
  },
  {
    date: "2026.09.16",
    title: "마무리 소방수 스킬 추가",
    body: "마무리 투수 전용 스킬 소방수를 점수표에 추가했습니다. 5~10레벨 점수는 각각 22.91, 25.31, 32.14, 38.98, 45.81, 52.65이며 계산기, 스킬 비교, 라인업 점수 계산에 반영됩니다.",
  },
  {
    date: "2026.09.10",
    title: "국가대표 타자 스킬 추가 및 컨택트히터 점수 수정",
    body: "국가대표 전용 타자 스킬 3종을 추가했습니다. 5/6레벨 점수는 빈틈없는타선(타순O) 17.93/23.83, 빈틈없는타선(타순X) 13.13/19.03, 국대 테이블세터 14.97/22.90입니다. 컨택트히터(타순배치O)의 5~10레벨 점수를 각각 12.20, 15.85, 18.25, 21.90, 24.30, 27.95로 수정했습니다.",
  },
  {
    date: "2026.08.28",
    title: "라인업 스킬 수동 등록 전환",
    body: "기존 화면 인식(OCR) 방식의 라인업 스킬 등록을 제거하고, 선수별 스킬을 직접 입력해 계산하는 수동 등록 방식으로 변경했습니다. 인식 오류 없이 타자/투수 라인업 스킬 점수와 확률을 같은 기준으로 확인할 수 있습니다.",
  },
  {
    date: "2026.08.24",
    title: "올스타 카드 스킬 점수 지원",
    body: "스킬 점수 계산기와 고스변 점수 비교에 올스타 카드 타입을 추가했습니다. 올스타 선택 시 기본 8/7/7 레벨과 9, 10레벨 점수 기준을 확인할 수 있습니다.",
  },
  {
    date: "2026.08.21",
    title: "스킬 마블 계산기 사용성 개선",
    body: "임팩트 스킬 마블 계산기와 메이저 스킬 마블 계산기의 모바일 선택 화면을 정리하고, 스킬 선택 후 목록 접기와 다시 선택 기능을 추가했습니다. 선봉장, 5툴플레이어, 철완처럼 조건별로 나뉘는 스킬도 실제 계산 기준에 맞게 후보와 예시에 반영되도록 조정했습니다.",
  },
  {
    date: "2026.08.20",
    title: "스킬 마블 계산기 2종 추가",
    body: "임팩트 스킬 마블 계산기와 메이저 스킬 마블 계산기를 추가했습니다. 임팩트 1옵 고정 기준 확률과 메이저 스킬 교체 후보를 선수 타입, 카드 타입, 스킬 레벨 기준으로 확인할 수 있습니다.",
  },
  {
    date: "2026.08.12",
    title: "타자 스위치히터 스킬 추가",
    body: "타자 스킬 점수표에 스위치히터(양타), 스위치히터(좌타), 스위치히터(우타)를 추가하고 계산기, 시뮬레이터, 랭킹, 수동 입력에서 같은 기준으로 사용할 수 있게 했습니다.",
  },
  {
    date: "2026.07.18",
    title: "임팩트 스킬 점수 계산 방식 개선",
    body: "임팩트 카드 계산기에서 1번 스킬과 레벨을 직접 바꿀 수 있게 하고, 1옵 포함 점수와 1옵 제외 점수를 함께 확인할 수 있도록 개선했습니다.",
  },
  {
    date: "2026.07.17",
    title: "국가대표 고스변 시뮬 스킬 풀 조정",
    body: "국가대표 카드 고스변 시뮬레이션에서 국대에이스(버프o)가 결과와 기대횟수 계산에 포함되지 않도록 제외했습니다.",
  },
  {
    date: "2026.07.17",
    title: "메인 화면 UI 개편",
    body: "대표 도구, 최근 업데이트, 고스변 랭킹 TOP3 배치를 정리하고 모바일 홈 구성을 간결하게 개선했습니다.",
  },
  {
    date: "2026.05.20",
    title: "국대에이스 점수 분리",
    body: "국대에이스 스킬을 버프 적용/미적용 항목으로 나누고, 라인업 스킬과 계산기에서 두 점수를 구분해 선택할 수 있게 했습니다.",
  },
  {
    date: "2026.05.13",
    title: "라인업 스킬 확률 표시와 복사 개선",
    body: "라인업 스킬 결과의 상위 확률을 소수점 3자리까지만 표시하고, 복사 내용에 선수별 등급과 확률도 함께 포함되도록 개선했습니다.",
  },
  {
    date: "2026.05.05",
    title: "고스변 확률 계산과 라인업 스킬 등급 표시 개선",
    body: "스킬 점수 계산기, 고스변 점수 비교, 라인업 스킬에 상위 확률과 등급 정보를 추가하고 자동롤 및 호버 UI를 다듬었습니다.",
  },
  {
    date: "2026.05.02",
    title: "라인업 스킬 공개 베타 추가",
    body: "Google 로그인 사용자에게 주 1회 타자/투수 라인업 스킬을 제공하고, 미저장 스냅샷 복구와 최근 기록 복사 기능을 추가했습니다.",
  },
  {
    date: "2026.05.02",
    title: "관리자 수동 입력 통계 세분화",
    body: "관리자 대시보드에서 공개 라인업 스킬, 스킬 수동 입력, 공개 스냅샷 저장/미저장 현황을 나눠 확인할 수 있게 했습니다.",
  },
  {
    date: "2026.05.02",
    title: "메인 화면 디자인 리뉴얼",
    body: "홈 화면 위젯 배치, 글래스모피즘 카드, 애니메이션 배경, 그라데이션 타이틀과 호버 효과를 적용했습니다.",
  },
  {
    date: "2026.05.02",
    title: "홈 화면 위젯 그룹 정리",
    body: "계산기와 시뮬레이터 위젯을 용도별로 묶고, PC와 모바일 화면에서 각 도구를 더 쉽게 구분할 수 있게 정리했습니다.",
  },
  {
    date: "2026.05.02",
    title: "관리자 수동 입력 사용량 통계 추가",
    body: "관리자 대시보드에서 라인업 스킬, 투수/타자 라인업 스킬, 고스변 점수 비교 인식 호출량과 저장 횟수를 확인할 수 있게 했습니다.",
  },
  {
    date: "2026.04.30",
    title: "스킬 점수표 업데이트",
    body: "타자 점수표를 최신 기준으로 개편하고, 투수 보직별 누락 스킬을 0점 항목까지 포함해 보강했습니다.",
  },
  {
    date: "2026.04.30",
    title: "공지사항 메뉴 추가",
    body: "업데이트 내역과 문의 저장 기능을 메인 화면에서 바로 확인할 수 있게 했습니다.",
  },
];

export default function HomeView({
  onSelectView,
  homeChangeMessage,
  currentUserId,
}: HomeViewProps) {
  void homeChangeMessage;
  const [ranking, setRanking] = useState<{
    category: RankingCategory;
    rankings: RankingRow[];
    status: "loading" | "idle" | "error";
  }>({
    category: "hitter",
    rankings: [],
    status: "loading",
  });

  useEffect(() => {
    let mounted = true;

    async function loadMobileRankings() {
      let selectedCategory: RankingCategory = "pitcher_starter";

      try {
        const season = await getCurrentSeason();
        selectedCategory = season?.competition_category ?? selectedCategory;
        const rankings = await getMobileHomeTopRankings(selectedCategory, 3);

        if (!mounted) {
          return;
        }

        setRanking({
          category: selectedCategory,
          rankings,
          status: "idle",
        });
      } catch {
        if (!mounted) {
          return;
        }

        setRanking({
          category: selectedCategory,
          rankings: [],
          status: "error",
        });
      }
    }

    void loadMobileRankings();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="hub hub-home" aria-label="v26-lab 홈">
      <div className="heading">
        <h1>주요 도구</h1>
        <ToolMenu onSelectView={onSelectView} />
      </div>
      <div className="grid">
        {features.map(([icon, view, title, short, description]) => (
          <button key={view} className={"feature feature-" + icon} onClick={() => onSelectView(view)}>
            <span className="icon"><ToolIcon name={icon} /></span>
            <span>
              <strong>{title}</strong>
              <small><span className="short">{short}</span><span className="desktop">{description}</span></small>
            </span>
            <span className="jump"><ToolIcon name="arrow" /></span>
          </button>
        ))}
      </div>
      <div className="feed">
        <section className="hub-panel">
          <div className="heading">
            <h2><ToolIcon name="bell" />최근 업데이트</h2>
            <button className="more" onClick={() => onSelectView("notice")}>더보기<ToolIcon name="arrow" /></button>
          </div>
          {NOTICE_ITEMS.slice(0, 3).map((item, index) => (
            <button className="row" key={item.title} onClick={() => onSelectView("notice")}>
              {item.title}{index === 0 && <em>NEW</em>}
              <time>{item.date.slice(5)}</time>
            </button>
          ))}
        </section>
        <section className="hub-panel">
          <div className="heading">
            <h2><ToolIcon name="cup" />고스변 {RANKING_CATEGORY_LABELS[ranking.category]} TOP 3</h2>
            <button className="more" onClick={() => onSelectView("ranking")}>참여하기<ToolIcon name="arrow" /></button>
          </div>
          {ranking.rankings.length === 0 && (
            <p className="rank-empty">{ranking.status === "loading" ? "랭킹을 불러오는 중입니다."
              : ranking.status === "error" ? "랭킹을 불러오지 못했어요." : "아직 표시할 랭킹이 없습니다."}</p>
          )}
          {ranking.rankings.map(row => (
            <button key={row.entry_id} className="row" onClick={() => onSelectView("ranking")}>
              <i className={row.rank_position === 1 ? "gold" : row.rank_position === 3 ? "bronze" : ""}>{row.rank_position}</i>
              <span className="rank-name">{row.display_name ?? "자동 닉네임"}</span>
              {currentUserId === row.user_id && <em>MY</em>}
              <small>{ranking.category === "hitter" ? "타자" : "선발"}</small>
              <b>{formatRankScore(row.current_score)}</b>
            </button>
          ))}
        </section>
      </div>
      <div className="heading"><h2>전체 도구</h2></div>
      <div className="hub-panel"><ToolGroups onSelectView={onSelectView} /></div>

      <nav className="home-site-links" aria-label="사이트 정보">
        <a href="/about">소개</a>
        <a href="/skill-score-method">스킬 점수 기준</a>
        <a href="/faq">FAQ</a>
        <a href="/privacy">개인정보처리방침</a>
        <a href="/terms">이용약관</a>
        <a href="/contact">문의</a>
      </nav>
    </main>
  );
}
