import type { LineupSkillSelectedPlayer } from "../types/lineup";
import { getChallengeCriteria } from "./rankingChallenge";

export function lineupTargets(players: LineupSkillSelectedPlayer[], goal: number) {
  const rows = players.map((player, index) => {
    const fixed = player.skills.find(skill => skill.slot === 1);
    const criteria = getChallengeCriteria(player.calculatorMode, player.cardType,
      fixed?.skillId ?? "", player.starterHand ?? "right");
    const complete = player.selected && player.skills.length === 3 && player.skills.every(skill => skill.skillId);
    const cut = criteria?.cuts[goal];
    const final = criteria?.cuts[3];
    const ratio = complete && final ? player.totalScore / final : null;
    const gap = complete && cut ? Number((cut - player.totalScore).toFixed(2)) : null;
    return { player, index, complete, cut, ratio, gap, note: criteria?.note };
  });
  const ranked = rows.filter(row => row.ratio !== null)
    .sort((a,b) => (b.ratio ?? 0) - (a.ratio ?? 0));
  const best = ranked[0];
  const weak = ranked.slice(1).reverse().find(row => row.gap !== null && row.gap > 0);
  const eligible = rows.filter(row => row.gap !== null);
  return { rows, best, weak, eligible: eligible.length, met: eligible.filter(row => (row.gap ?? 1) <= 0).length };
}
