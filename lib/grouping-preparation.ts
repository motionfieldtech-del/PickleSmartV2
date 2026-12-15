import type { Player } from "./grouping";

export type PreparedGrouping = {
  sourcePlayers: Player[];
  inputPlayers: Player[];
  restingPlayers: Player[];
  restingPlayer: Player | null;
};

function getRestCount(playerCount: number) {
  if (playerCount <= 12) {
    return playerCount % 2 === 0 ? 0 : 1;
  }
  if (playerCount === 13) {
    return 1;
  }
  if (playerCount >= 14 && playerCount <= 16) {
    return playerCount - 12;
  }
  if (playerCount < 2) {
    return 0;
  }
  return 0;
}

/**
 * 將已報到名單準備為既有兩組等量分組核心可接受的偶數輸入。
 * 8–13 人維持既有單一輪休者手動選擇；14–16 人自動安排足夠的輪休者，
 * 讓 12 位球友進入既有智慧分組核心。
 */
export function prepareGroupingPlayers(players: Player[], restingPlayerId?: string): PreparedGrouping {
  if (players.length < 2) {
    throw new Error("請至少完成 2 位球員報到後，再進行示範分組。");
  }

  const restCount = getRestCount(players.length);
  if (restCount === 0) {
    return { sourcePlayers: [...players], inputPlayers: [...players], restingPlayers: [], restingPlayer: null };
  }

  const isAutomaticMultipleRest = players.length >= 14 && players.length <= 16;
  const selectedIndex = restingPlayerId ? players.findIndex((player) => player.id === restingPlayerId) : isAutomaticMultipleRest ? 0 : -1;
  if (selectedIndex < 0) {
    throw new Error("目前人數為奇數，請先選擇 1 位本輪輪休球員。");
  }

  const restingPlayers = Array.from(
    { length: restCount },
    (_, offset) => players[(selectedIndex + offset) % players.length],
  );
  const restingIds = new Set(restingPlayers.map((player) => player.id));

  return {
    sourcePlayers: [...players],
    inputPlayers: players.filter((player) => !restingIds.has(player.id)),
    restingPlayers,
    restingPlayer: restingPlayers[0] ?? null,
  };
}
