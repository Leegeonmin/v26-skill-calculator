import { ToolUsageContext } from "../lib/toolUsage";
import { useContext, useEffect, useState } from "react";
import { SkillPicker, SkillRow } from "../components/SkillTools";
import { lineupTargets } from "../utils/lineupTargets";
import { TARGETS } from "../utils/rankingChallenge";
import "./LineupSkill.css";
import { KakaoAdFitMobileMidBanner } from "../components/KakaoAdFitFixedBanner";
import { getLineupSkillPlayerOdds } from "../lib/lineupOdds";
import { getLineupSkillSkillOptions } from "../lib/lineupTransform";
import { useLineupPlayerOdds } from "../lib/useLineupPlayerOdds";
import type { CardType, SkillLevel, StarterHand } from "../types";
import { getSkillLevelOptions } from "../lib/toolboxHelpers";
import type {
  LineupSkillRole,
  LineupSkillSavedUpload,
  LineupSkillSelectedPlayer,
} from "../types/lineup";
import { normalizeSkillBaseName } from "../utils/skillChangeRollCore";

type LineupSkillViewProps = {
  authenticated: boolean;
  displayName: string | null;
  uploads: LineupSkillSavedUpload[];
  uploadsLoading: boolean;
  uploadsError: string | null;
  uploadError: string | null;
  savedUpload: LineupSkillSavedUpload | null;
  draftPlayers: LineupSkillSelectedPlayer[];
  draftTotalScore: number;
  draftAverageScore: number;
  saving: boolean;
  onAddManualPlayer: (role: LineupSkillRole) => void;
  onCreateManualDeck: (role: LineupSkillRole) => void;
  onPlayerSelectedChange: (playerIndex: number, selected: boolean) => void;
  onPlayerNameChange: (playerIndex: number, playerName: string) => void;
  onPlayerCardTypeChange: (playerIndex: number, cardType: CardType) => void;
  onPlayerPositionChange: (playerIndex: number, position: string) => void;
  onPlayerStarterHandChange: (playerIndex: number, starterHand: StarterHand) => void;
  onSkillChange: (
    playerIndex: number,
    slot: number,
    skillId: string,
    skillName: string
  ) => void;
  onSkillLevelChange: (playerIndex: number, slot: number, level: SkillLevel) => void;
  onCancelDraft: () => void;
  onSaveDraft: () => void;
  onSelectSnapshot: (upload: LineupSkillSavedUpload) => void;
  onDeleteSnapshot: (uploadId: string) => void;

};

const CARD_TYPE_OPTIONS: Array<{ value: CardType; label: string }> = [
  { value: "impact", label: "임팩트" },
  { value: "signature", label: "시그니처" },
  { value: "goldenGlove", label: "골든글러브" },
  { value: "national", label: "국가대표" },
];

const CARD_TYPE_LABELS: Record<CardType, string> = {
  impact: "임팩트",
  signature: "시그니처",
  goldenGlove: "골글",
  national: "국대",
  allStar: "올스타",
};

const PITCHER_POSITION_OPTIONS = ["SP", "RP", "CP"];
const PITCHER_HAND_OPTIONS: Array<{ value: StarterHand; label: string }> = [
  { value: "right", label: "우투" },
  { value: "left", label: "좌투" },
];

function formatRole(role: LineupSkillRole): string {
  return role === "hitter" ? "타자" : "투수";
}

function formatDeckName(role: LineupSkillRole): string {
  return `${formatRole(role)} 라인업`;
}

function formatPlayerPosition(player: LineupSkillSelectedPlayer, role: LineupSkillRole): string {
  if (role === "hitter") {
    return player.position?.trim() || "타자";
  }

  const handLabel = player.starterHand === "left" ? "좌투" : "우투";
  return `${player.position ?? "SP"} / ${handLabel}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function normalizeSkillSearchText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/[★☆]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function getDuplicateSkillFamilies(player: LineupSkillSelectedPlayer): string[] {
  const familyCounts = new Map<string, number>();

  player.skills.forEach((skill) => {
    if (!skill.skillId || !skill.skillName) {
      return;
    }

    const familyName = normalizeSkillBaseName(skill.skillName);
    familyCounts.set(familyName, (familyCounts.get(familyName) ?? 0) + 1);
  });

  return [...familyCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([familyName]) => familyName);
}

function getTopPercentProgressWidth(probability: number | null | undefined): string {
  if (probability == null || !Number.isFinite(probability)) {
    return "0%";
  }

  const topPercent = Math.min(Math.max(probability * 100, 0), 100);
  return `${100 - topPercent}%`;
}

const CARD_SHARE_COLORS: Record<CardType, { accent: string; soft: string; border: string; text: string }> = {
  impact: { accent: "#0f5138", soft: "#e8f3ee", border: "#b7d4c6", text: "#0f5138" },
  signature: { accent: "#ec70a0", soft: "#fff0f6", border: "#f5bfd4", text: "#b42363" },
  goldenGlove: { accent: "#ca8a04", soft: "#fff5dc", border: "#efd28b", text: "#9a6700" },
  national: { accent: "#3872dc", soft: "#edf4ff", border: "#bdd2ff", text: "#2456b8" },
  allStar: { accent: "#7c3aed", soft: "#f3edff", border: "#d8c6ff", text: "#6d28d9" },
};

const SKILL_SHARE_COLORS: Record<string, { background: string; border: string; text: string }> = {
  amateur: { background: "#f1f5f9", border: "#cbd5e1", text: "#475569" },
  rookie: { background: "#ecfdf3", border: "#bbf7d0", text: "#15803d" },
  minor: { background: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
  major: { background: "#f5f3ff", border: "#ddd6fe", text: "#6d28d9" },
  nationalOnly: { background: "#fef2f2", border: "#fecaca", text: "#b91c1c" },
};

function drawRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
}

function drawTextEllipsis(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (context.measureText(text).width <= maxWidth) {
    context.fillText(text, x, y);
    return;
  }

  let trimmed = text;
  while (trimmed.length > 0 && context.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  context.fillText(`${trimmed}...`, x, y);
}

function fillRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string,
  strokeStyle?: string
) {
  drawRoundRect(context, x, y, width, height, radius);
  context.fillStyle = fillStyle;
  context.fill();
  if (strokeStyle) {
    context.strokeStyle = strokeStyle;
    context.lineWidth = 1;
    context.stroke();
  }
}

async function createDeckSharePngBlob(
  upload: LineupSkillSavedUpload,
  players: LineupSkillSelectedPlayer[]
): Promise<Blob> {
  await document.fonts?.ready;

  const canvas = document.createElement("canvas");
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const padding = 28;
  const headerHeight = 112;
  const gap = 12;
  const columns = 3;
  const cardWidth = 328;
  const cardHeight = 210;
  const rows = Math.max(1, Math.ceil(players.length / columns));
  const width = padding * 2 + columns * cardWidth + (columns - 1) * gap;
  const height = padding * 2 + headerHeight + rows * cardHeight + (rows - 1) * gap;
  canvas.width = width * scale;
  canvas.height = height * scale;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("카드 이미지를 만들지 못했습니다.");
  }

  context.scale(scale, scale);
  context.fillStyle = "#f8f7f3";
  context.fillRect(0, 0, width, height);
  context.textBaseline = "alphabetic";

  const roleLabel = formatDeckName(upload.role);
  context.fillStyle = "#8b928e";
  context.font = "900 11px Arial, sans-serif";
  context.fillText("LINEUP SKILL", padding, padding + 16);

  context.fillStyle = "#182331";
  context.font = "950 34px Arial, sans-serif";
  context.fillText(`${roleLabel} 상세`, padding, padding + 56);

  context.fillStyle = "#737c7b";
  context.font = "800 13px Arial, sans-serif";
  context.fillText(`${formatDate(upload.updated_at)} 수정 · ${players.length}명 표시`, padding, padding + 83);

  const statItems = [
    { label: "TOTAL", value: upload.total_score.toFixed(2) },
    { label: "AVG", value: upload.average_score.toFixed(2) },
    { label: "PLAYERS", value: `${upload.player_count}` },
  ];
  const statWidth = 112;
  statItems.forEach((item, index) => {
    const statX = width - padding - statItems.length * statWidth + index * statWidth;
    fillRoundRect(context, statX, padding + 6, statWidth - 8, 68, 12, "#fffefa", "#deddd8");
    context.fillStyle = "#8b928e";
    context.font = "900 10px Arial, sans-serif";
    context.fillText(item.label, statX + 14, padding + 29);
    context.fillStyle = index === 1 ? "#d97861" : "#182331";
    context.font = "950 22px Arial, sans-serif";
    context.fillText(item.value, statX + 14, padding + 57);
  });

  players.forEach((player, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const x = padding + column * (cardWidth + gap);
    const y = padding + headerHeight + row * (cardHeight + gap);
    const colors = CARD_SHARE_COLORS[player.cardType] ?? CARD_SHARE_COLORS.signature;
    const odds = getLineupSkillPlayerOdds(player);
    const progressPercent = Number.parseFloat(getTopPercentProgressWidth(odds?.scoreAtLeastProbability));

    fillRoundRect(context, x, y, cardWidth, cardHeight, 16, "#fffefa", colors.border);
    const gradient = context.createLinearGradient(x, y, x + cardWidth, y + cardHeight);
    gradient.addColorStop(0, colors.soft);
    gradient.addColorStop(0.5, "rgba(255, 254, 250, 0.94)");
    gradient.addColorStop(1, "#fffefa");
    drawRoundRect(context, x, y, cardWidth, cardHeight, 16);
    context.fillStyle = gradient;
    context.fill();
    context.strokeStyle = colors.border;
    context.stroke();

    context.fillStyle = colors.accent;
    context.fillRect(x, y, 4, cardHeight);

    context.fillStyle = "#a1a6a2";
    context.font = "900 12px Arial, sans-serif";
    context.fillText(String(index + 1).padStart(2, "0"), x + 18, y + 29);

    context.fillStyle = "#182331";
    context.font = "950 21px Arial, sans-serif";
    drawTextEllipsis(context, player.playerName || "-", x + 54, y + 31, 132);

    const cardLabel = CARD_TYPE_LABELS[player.cardType] ?? player.cardType;
    context.font = "900 11px Arial, sans-serif";
    const cardLabelWidth = Math.min(context.measureText(cardLabel).width + 18, 72);
    fillRoundRect(context, x + 192, y + 13, cardLabelWidth, 23, 999, colors.soft, colors.border);
    context.fillStyle = colors.text;
    drawTextEllipsis(context, cardLabel, x + 201, y + 29, cardLabelWidth - 18);

    if (odds) {
      context.font = "950 13px Arial, sans-serif";
      const tierWidth = Math.max(38, context.measureText(odds.grade).width + 18);
      fillRoundRect(context, x + cardWidth - tierWidth - 18, y + 12, tierWidth, 27, 8, colors.soft, colors.border);
      context.fillStyle = odds.gradeColor;
      context.fillText(odds.grade, x + cardWidth - tierWidth - 9, y + 30);
    }

    context.fillStyle = "#182331";
    context.font = "950 36px Arial, sans-serif";
    context.fillText(player.totalScore.toFixed(2), x + 18, y + 92);

    if (odds) {
      context.fillStyle = colors.text;
      context.font = "900 12px Arial, sans-serif";
      context.fillText(odds.topPercentLabel, x + 18, y + 113);
    }

    fillRoundRect(context, x + 145, y + 87, 160, 6, 999, "#e7e8e4");
    fillRoundRect(context, x + 145, y + 87, 160 * Math.max(0, Math.min(progressPercent, 100)) / 100, 6, 999, colors.accent);

    let chipX = x + 18;
    let chipY = y + 150;
    player.skills.forEach((skill) => {
      const skillText = `${skill.skillName ?? "스킬 미선택"} Lv.${skill.level}`;
      const skillColors = skill.grade ? SKILL_SHARE_COLORS[skill.grade] : null;
      context.font = "800 12px Arial, sans-serif";
      const chipWidth = Math.min(context.measureText(skillText).width + 18, cardWidth - 36);
      if (chipX + chipWidth > x + cardWidth - 18) {
        chipX = x + 18;
        chipY += 33;
      }
      fillRoundRect(
        context,
        chipX,
        chipY,
        chipWidth,
        27,
        7,
        skillColors?.background ?? "#f0f1ed",
        skillColors?.border ?? "#d7ddd8"
      );
      context.fillStyle = skillColors?.text ?? "#65706b";
      drawTextEllipsis(context, skillText, chipX + 9, chipY + 18, chipWidth - 18);
      chipX += chipWidth + 7;
    });
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      reject(new Error("카드 이미지를 만들지 못했습니다."));
    }, "image/png");
  });
}

async function copyDeckShareImageToClipboard(
  upload: LineupSkillSavedUpload,
  players: LineupSkillSelectedPlayer[]
): Promise<void> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("이 브라우저에서는 이미지 클립보드 복사를 지원하지 않습니다.");
  }

  const pngBlobPromise = createDeckSharePngBlob(upload, players);

  await navigator.clipboard.write([
    new ClipboardItem({
      "image/png": pngBlobPromise,
    }),
  ]);
}

function getPitcherScoreItems(player: LineupSkillSelectedPlayer): Array<{
  key: string;
  label: string;
  value: number;
  active: boolean;
}> {
  const scores = player.pitcherScores;
  if (!scores) {
    return [];
  }

  const position = player.position ?? "SP";
  const hand = player.starterHand ?? "right";

  return [
    {
      key: "starterRight",
      label: "선발 우투",
      value: scores.starterRight,
      active: position === "SP" && hand === "right",
    },
    {
      key: "starterLeft",
      label: "선발 좌투",
      value: scores.starterLeft,
      active: position === "SP" && hand === "left",
    },
    {
      key: "middle",
      label: "중계",
      value: scores.middle,
      active: position === "RP",
    },
    {
      key: "closer",
      label: "마무리",
      value: scores.closer,
      active: position === "CP",
    },
  ];
}

function PublicLineupSkillOddsBadge({ player }: { player: LineupSkillSelectedPlayer }) {
  const { odds, loading } = useLineupPlayerOdds(player);

  if (loading) {
    return (
      <div
        className="lineup-player-odds-badge public-lineup-player-odds-badge lineup-player-odds-badge-loading"
        aria-label="확률 계산 중"
      >
        <span />
        <span />
      </div>
    );
  }

  if (!odds) {
    return null;
  }

  return (
    <div className="lineup-player-odds-badge public-lineup-player-odds-badge">
      <span>
        등급 <strong style={{ color: odds.gradeColor }}>{odds.grade}</strong>
      </span>
      <span>
        {odds.basisLabel} <strong>{odds.topPercentLabel}</strong>
      </span>
    </div>
  );
}

function buildCopyText(params: {
  username: string;
  role: LineupSkillRole | null;
  averageScore: number;
  players: LineupSkillSelectedPlayer[];
}) {
  const roleLabel = params.role ? formatDeckName(params.role) : "라인업";
  const includePosition = params.role === "pitcher";
  const lines = params.players.map((player) => {
    const odds = getLineupSkillPlayerOdds(player);
    const position = player.position?.trim();
    const handLabel = player.starterHand === "left" ? "좌투" : "우투";
    const name =
      includePosition && position
        ? `${player.playerName}(${position}/${handLabel})`
        : player.playerName;
    const resultLabel = odds ? ` / 등급 ${odds.grade} / ${odds.basisLabel} ${odds.topPercentLabel}` : "";
    return `${name} : ${player.totalScore.toFixed(2)}점${resultLabel}`;
  });

  return [
    `[${params.username}]님의 ${roleLabel} 스킬 기록`,
    `평균 : ${params.averageScore.toFixed(2)} 점`,
    "-----------",
    ...lines,
  ].join("\n");
}

export default function LineupSkillView({
  authenticated,
  displayName,
  uploads,
  uploadsLoading,
  uploadsError,
  uploadError,
  savedUpload,
  draftPlayers,
  draftTotalScore,
  draftAverageScore,
  saving,
  onAddManualPlayer,
  onCreateManualDeck,
  onPlayerSelectedChange,
  onPlayerNameChange,
  onPlayerCardTypeChange,
  onPlayerPositionChange,
  onPlayerStarterHandChange,
  onSkillChange,
  onSkillLevelChange,
  onCancelDraft,
  onSaveDraft,
  onSelectSnapshot,
  onDeleteSnapshot,

}: LineupSkillViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [wide,setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 900px)");
    const sync = () => setWide(media.matches);
    media.addEventListener("change",sync);
    return () => media.removeEventListener("change",sync);
  },[]);
  const trackToolUse = useContext(ToolUsageContext);
  const [goal, setGoal] = useState(2);
  const [sortLow, setSortLow] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const [deckFilter, setDeckFilter] = useState<LineupSkillRole | null>(null);
  const [deckQuery, setDeckQuery] = useState("");
  const editing = draftPlayers.length > 0;
  const saved = uploads.filter(upload => upload.is_saved);
  const pendingUploads = uploads.filter(upload => !upload.is_saved);
  const selectedPlayers = draftPlayers.filter(player => player.selected);
  const draftRole = draftPlayers[0]?.calculatorMode === "hitter" ? "hitter" : "pitcher";
  const role = editing ? draftRole : deckFilter ?? saved[0]?.role ?? "pitcher";
  const upload = saved.find(item => item.role === role);
  const roster = editing ? draftPlayers : upload?.selected_players ?? [];
  const total = editing ? draftTotalScore : upload?.total_score ?? 0;
  const average = editing ? draftAverageScore : upload?.average_score ?? 0;
  const { rows, best, weak, met, eligible } = lineupTargets(roster, goal);
  const term = normalizeSkillSearchText(deckQuery);
  const visible = rows.filter(({player}) => !term ||
    [player.playerName, formatPlayerPosition(player, role), ...player.skills.map(skill => skill.skillName)]
      .some(text => normalizeSkillSearchText(text).includes(term)));
  if (sortLow) visible.sort((a,b) => (a.ratio ?? Infinity) - (b.ratio ?? Infinity));
  const players = visible.map(row => row.player);
  const current = visible.find(row => row.index === focus) ?? visible[0];

  useEffect(() => {
    if (!savedUpload) return;
    const timer = window.setTimeout(() => setSaveMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [savedUpload]);

  function startDeck() {
    switchDeck(role);
    onCreateManualDeck(role);
  }

  function selectPlayer(index: number | null) {
    setFocus(index);
    if (!editing && upload && index !== null) trackToolUse("load_lineup");
    if (!wide && index !== null) requestAnimationFrame(() => {
      document.querySelector(".ld-entry:has(.ld-editor)")?.scrollIntoView({ block: "start" });
    });
  }

  function switchDeck(next: LineupSkillRole) {
    if (next !== role && saved.some(item => item.role === next)) trackToolUse("load_lineup");
    setDeckFilter(next);
    setValidationMessage(null);
    setFocus(null);
    setDeckQuery("");
    setSortLow(false);
  }

  function change(update: () => void) {
    if (!editing && upload) { onSelectSnapshot(upload); setDeckQuery(""); }
    setDeckFilter(role);
    setFocus(current.index);
    setValidationMessage(null);
    update();
    trackToolUse("edit_lineup");
  }

  function cancel() {
    setValidationMessage(null);
    setDeckFilter(role);
    onCancelDraft();
  }

  function save() {
    if (!validateDraft()) return;
    setDeckFilter(role);
    setDeckQuery("");
    setSaveMessage("라인업이 저장되었습니다.");
    onSaveDraft();
  }

  const validateDraft = () => {
    if (selectedPlayers.length !== 9) {
      setValidationMessage("라인업은 무조건 9명을 모두 선택해야 저장할 수 있습니다.");
      return false;
    }

    if (selectedPlayers.some((player) => !player.playerName.trim())) {
      setValidationMessage("선수 이름을 입력해주세요.");
      return false;
    }

    if (selectedPlayers.some((player) => player.skills.some((skill) => !skill.skillId))) {
      setValidationMessage("비어 있는 스킬을 먼저 선택해주세요.");
      return false;
    }

    const duplicatedPlayer = selectedPlayers.find((player) => getDuplicateSkillFamilies(player).length > 0);
    if (duplicatedPlayer) {
      setValidationMessage(
        `${duplicatedPlayer.playerName}의 ${getDuplicateSkillFamilies(duplicatedPlayer).join(", ")} 계열 스킬은 중복 등록할 수 없습니다.`
      );
      return false;
    }

    setValidationMessage(null);
    return true;
  };

  const copyDraft = async () => {
    if (!validateDraft()) return;

    await navigator.clipboard.writeText(
      buildCopyText({
        username: displayName ?? "Google 사용자",
        role: draftRole,
        averageScore: draftAverageScore,
        players: selectedPlayers,
      })
    );
    setCopiedId("draft");
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  const copyVisibleDeck = async (
    upload: LineupSkillSavedUpload,
    players: LineupSkillSelectedPlayer[]
  ) => {
    const averageScore =
      players.length > 0
        ? players.reduce((sum, player) => sum + player.totalScore, 0) / players.length
        : upload.average_score;

    await navigator.clipboard.writeText(
      buildCopyText({
        username: displayName ?? "Google 사용자",
        role: upload.role,
        averageScore,
        players,
      })
    );
    setCopiedId(`detail-${upload.id}`);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  const copyVisibleDeckImage = async (
    upload: LineupSkillSavedUpload,
    players: LineupSkillSelectedPlayer[]
  ) => {
    try {
      await copyDeckShareImageToClipboard(upload, players);
      setValidationMessage(null);
      setCopiedId(`image-${upload.id}`);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch (error) {
      setValidationMessage(
        error instanceof Error ? error.message : "카드 이미지를 클립보드에 복사하지 못했습니다."
      );
    }
  };

  function editor() {
    const {player, index, gap, cut, note} = current;
    const options = getLineupSkillSkillOptions(player);
    const original = upload?.selected_players.find(p => p.sourceRow === player.sourceRow);
    const before = original?.totalScore ?? 0;
    const diff = Number((player.totalScore - before).toFixed(2));
    return <fieldset className="ld-editor" disabled={saving} key={player.sourceRow}>
      <div className="st-row"><h2>선수 편집</h2><small>{formatRole(role)} · {index+1} / {rows.length}</small></div>
      <div className="ld-fields">
        <label>선수 이름<input value={player.playerName} onChange={e => change(() => onPlayerNameChange(index,e.target.value))} /></label>
        <label>카드 타입<select value={player.cardType} onChange={e => change(() => onPlayerCardTypeChange(index,e.target.value as CardType))}>
          {player.cardType === "allStar" && <option value="allStar">올스타</option>}
          {CARD_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select></label>
        {role === "pitcher" && <>
          <label>보직<select value={player.position ?? "SP"} onChange={e => change(() => onPlayerPositionChange(index,e.target.value))}>
            {PITCHER_POSITION_OPTIONS.map(pos => <option key={pos}>{pos}</option>)}
          </select></label>
          <label>투구손<select value={player.starterHand ?? "right"} onChange={e => change(() => onPlayerStarterHandChange(index,e.target.value as StarterHand))}>
            {PITCHER_HAND_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select></label>
        </>}
      </div>
      {(rows.length !== 9 || !player.selected) && <label><input type="checkbox" checked={player.selected}
        onChange={e => change(() => onPlayerSelectedChange(index,e.target.checked))}/> 라인업 포함</label>}
      <div>
        <div className="st-row"><b>보유 스킬</b><small>레벨별 점수</small></div>
        {player.skills.map((skill,i) => <SkillRow index={i} key={skill.slot} level={skill.level} levels={getSkillLevelOptions(player.cardType)}
          setLevel={level => change(() => onSkillLevelChange(index,skill.slot,level))} score={skill.skillId ? skill.score : undefined}>
          <SkillPicker label={player.playerName+" "+skill.slot+"번 스킬"} options={options} value={skill.skillId ?? ""}
            exclude={player.skills.filter(other => other.slot !== skill.slot).map(other => other.skillId ?? "")}
            change={id => change(() => onSkillChange(index,skill.slot,id,options.find(o => o.id===id)?.name ?? ""))}/>
        </SkillRow>)}
      </div>
      {role === "pitcher" && <div className="ld-positions">{getPitcherScoreItems(player).map(item =>
        <button key={item.key} aria-pressed={item.active} onClick={() => change(() => {
          if (item.key.startsWith("starter")) {
            onPlayerPositionChange(index,"SP");
            onPlayerStarterHandChange(index,item.key === "starterLeft" ? "left" : "right");
          } else onPlayerPositionChange(index,item.key === "middle" ? "RP" : "CP");
        })}>{item.label}<b>{item.value.toFixed(2)}</b></button>)}</div>}
      <div className="ld-preview" aria-live="polite">
        <div className="st-row"><small>선수 점수</small><b style={{color:diff<0?"var(--st-red)":"var(--st-green)"}}>{diff>0?"+":""}{diff.toFixed(2)}</b></div>
        <div className="st-row">{before.toFixed(2)} → <strong>{player.totalScore.toFixed(2)}점</strong></div>
        <div className="st-row"><small>덱 평균</small><b>{average.toFixed(2)}점</b></div>
        <div className="st-row"><small>{TARGETS[goal]} 기준 {cut}</small><b>{!cut?"기준 없음":gap===null?"입력 중":gap>0?gap.toFixed(2)+"점 부족":"목표 달성"}</b></div>
        {note && <small>{note}</small>}
        <PublicLineupSkillOddsBadge player={player}/>
      </div>
      {validationMessage && <p role="alert" className="modal-error">{validationMessage}</p>}
      <div className="st-actions">
        {editing && <button className="st-secondary" onClick={cancel}>편집 취소</button>}
        {rows.length>1 && <button className="st-secondary" onClick={() => {setDeckQuery("");selectPlayer((index+1)%rows.length)}}>다음 선수</button>}
        {editing && <button className="st-primary" onClick={save}>{saving?"저장 중":"덱 저장"}</button>}
      </div>
    </fieldset>;
  }

  return <main className="st-page ld-page">
    <div className="st-row">
      <h1>내 라인업</h1>
      <div className="st-seg">{(["hitter","pitcher"] as const).map(next =>
        <button key={next} aria-pressed={role===next} disabled={editing && role!==next} onClick={() => switchDeck(next)}>{formatRole(next)}</button>)}</div>
    </div>
    {uploadsLoading && <p>기록을 불러오는 중입니다.</p>}
    {(uploadsError || uploadError) && <p role="alert" className="modal-error">{uploadsError || uploadError}</p>}
    {saveMessage && savedUpload && <p role="status" className="ld-success">{saveMessage}</p>}
    {rows.length ? <>
      <section className="st-hero st-row" aria-live="polite">
        <div><small>{formatRole(role)} 덱 총점</small><div><strong>{total.toFixed(2)}</strong> 점</div></div>
        <div><small>덱 평균</small><b>{average.toFixed(2)}</b></div>
        <div><small>{TARGETS[goal]} 달성</small><b>{eligible ? `${met} / ${eligible}` : "—"}</b></div>
      </section>
      <div className="st-row ld-target-label">
        <b id="ld-target-title">목표 랭킹 선택</b>
        <small>선수별 목표컷과의 점수 차이</small>
      </div>
      <div className="st-seg" role="group" aria-labelledby="ld-target-title">{TARGETS.map((target,i)=>
        <button key={target} aria-pressed={goal===i} onClick={()=>setGoal(i)}>{target}</button>)}</div>
      <div className="ld-grid">
        <section className="ld-list">
          <div className="ld-heading">
            <div className="st-row"><h2>{formatDeckName(role)}</h2><button className="ld-sort" aria-pressed={sortLow} onClick={()=>setSortLow(!sortLow)}>
              {sortLow?"↑ 종결 달성률순":role==="hitter"?"타순 ⇅":"등록순 ⇅"}</button></div>
            <small>BEST는 종결컷 대비 달성률 1위, 교체 추천은 목표 미달 선수 중 종결컷 대비 달성률이 가장 낮은 선수예요.</small>
            {eligible === roster.length && met === eligible && <small className="ld-success">전원 {TARGETS[goal]} 목표 달성</small>}
            {eligible < roster.length && <small>입력 중이거나 목표컷이 없는 선수는 달성 집계에서 제외해요.</small>}
            {!editing && <input type="search" aria-label="라인업 검색" placeholder="선수·보직·스킬 검색" value={deckQuery} onChange={e=>{setDeckQuery(e.target.value);setFocus(null)}}/>}
          </div>
          {!visible.length && <p className="ld-heading">검색 결과가 없습니다.</p>}
          {visible.flatMap((row, position) => {
            const {player:p,index,gap} = row;
            const active = wide ? row === current : focus === index;
            const entry = <div key={p.sourceRow} className="ld-entry">
              <button className={"ld-player"+(row===best?" ld-best":row===weak?" ld-weak":"")+(active?" ld-active":"")}
                aria-expanded={active} onClick={()=>selectPlayer(active && !wide?null:index)}>
                <span className="ld-pos">{role==="pitcher"?p.position:(index+1)+"번"}</span>
                <span className="ld-name">
                  {row===best && <span className="ld-gem"><svg width="17" height="16" viewBox="0 0 24 20" aria-hidden="true">
                    <path fill="#fff" d="M1 7 6 1H18L23 7 12 19Z"/><path fill="#71ecff" d="M1 7 6 1 9 7 12 19Z"/>
                    <path fill="#ed8ffc" d="M23 7 18 1 15 7 12 19Z"/><path fill="#b8a1ff" d="M9 7H15L12 19Z"/>
                    <path fill="#86beff" d="M6 1H18L12 5Z"/></svg>BEST</span>}
                  {row===weak && <span className="ld-flag">↻ 교체 추천</span>}
                  <span>{p.playerName || "이름 미입력"}<em>{CARD_TYPE_LABELS[p.cardType]}</em></span>
                  <small>{p.skills.map(s=><span key={s.slot}>{s.skillId?s.skillName+" "+s.level:"미선택"}</span>)}</small>
                </span>
                <span className="ld-number"><strong>{p.totalScore.toFixed(2)}</strong>
                  <small className={gap === null ? "" : gap > 0 ? "ld-short" : "ld-met"}>
                    {!p.selected ? "제외" : !row.complete ? "입력 중" : gap === null ? "기준 없음"
                      : gap > 0 ? "−" + gap.toFixed(2) + "점 부족"
                      : gap < 0 ? "달성 +" + (-gap).toFixed(2) + "점" : "목표 달성"}
                  </small>
                </span>
              </button>
              {active && !wide && editor()}
            </div>;
            return position === 2 && visible.length > 3
              ? [entry, <KakaoAdFitMobileMidBanner key="lineup-mid" enabled />]
              : [entry];
          })}
        </section>
        {wide && current && editor()}
      </div>
      <div className="ld-foot">
        {editing ? <>
          <small>편집 중 · 덱 저장 시 {formatRole(role)} 기록을 갱신합니다.</small>
          {rows.length<9 && <button onClick={()=>onAddManualPlayer(role)}>1명 추가</button>}
          <button onClick={()=>void copyDraft()}>{copiedId==="draft"?"복사됨":"점수 복사"}</button>
          <button disabled={saving} onClick={cancel}>취소</button><button disabled={saving} onClick={save}>덱 저장</button>
        </> : upload && <>
          <small>{formatDate(upload.updated_at)} 수정</small>
          <button onClick={startDeck}>새로 작성</button>
          <button disabled={!players.length} onClick={()=>void copyVisibleDeck(upload,players)}>{copiedId==="detail-"+upload.id?"복사됨":"점수 복사"}</button>
          <button disabled={!players.length} onClick={()=>void copyVisibleDeckImage(upload,players)}>{copiedId==="image-"+upload.id?"복사됨":"이미지 공유"}</button>
        </>}
      </div>
      {validationMessage && <p className="modal-error">{validationMessage}</p>}
    </> : !uploadsLoading && <section className="st-card ld-empty">
      <h2>{formatDeckName(role)} 등록</h2>
      <p>{role==="pitcher"?"선발 5명 · 중계 3명 · 마무리 1명":"1번부터 9번 타자까지"}의 스킬을 입력해 보세요.</p>
      <button className="st-primary" onClick={startDeck}>9명 등록 시작</button>
    </section>}
          {!editing && pendingUploads.length > 0 && (
            <section className="public-lineup-panel">
              <div className="lineup-section-head">
                <div>
                  <h2>저장되지 않은 라인업 기록</h2>
                  <span>기존 라인업에서 넘어온 임시 기록입니다. 열어서 라인업 기록으로 저장하세요.</span>
                </div>
              </div>
              <div className="public-lineup-saved-list">
                {pendingUploads.map((upload) => (
                  <div key={upload.id} className="public-lineup-snapshot-row">
                    <button
                      type="button"
                      className="public-lineup-saved-row public-lineup-review-row"
                      onClick={() => {
                        onSelectSnapshot(upload);
                        trackToolUse("load_lineup");
                        switchDeck(upload.role);
                      }}
                    >
                      <strong>{formatDeckName(upload.role)} 임시 기록</strong>
                      <span>{formatDate(upload.created_at)}</span>
                      <em>편집하기</em>
                    </button>
                    <button
                      type="button"
                      className="public-lineup-snapshot-delete"
                      aria-label={`${formatRole(upload.role)} 스냅샷 삭제`}
                      onClick={() => {
                        if (window.confirm("이 임시 기록을 삭제할까요?")) {
                          onDeleteSnapshot(upload.id);
                        }
                      }}
                    >
                      삭제
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

    <p className="st-hint">{authenticated?"Google 계정":"이 브라우저"}에 투수와 타자 라인업을 각각 1개씩 저장해요.</p>
  </main>;
}
