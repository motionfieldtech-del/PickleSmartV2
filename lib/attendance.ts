import type { Player } from "./grouping";

/** 首頁人數一律由共享今日名單推導，不再維護獨立的 UI 計數器。 */
export function getParticipantCount(players: Player[]) {
  return players.length;
}
