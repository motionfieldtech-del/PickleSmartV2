import { describe, expect, it } from "vitest";

import { createGuestPlayer } from "../lib/activity-session";
import { createSmartGroups, type Player } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";

function buildRosterWithNewPlayer(totalPlayers: number): { players: Player[]; newPlayer: Player } {
  const existingPlayers: Player[] = Array.from({ length: totalPlayers - 1 }, (_, index): Player => ({
    id: `real-${index + 1}`,
    name: `真實球友${index + 1}`,
    skillLevel: [2.5, 3, 3.5, 4][index % 4],
    gender: index % 2 === 0 ? "女" : "男",
    status: "已報到" as const,
    previousGroup: index % 2 === 0 ? "A" : "B",
  }));
  const newPlayer = createGuestPlayer(existingPlayers, {
    name: `新球友${totalPlayers}`,
    skillLevel: 3,
    gender: "女",
  });
  return { players: [...existingPlayers, newPlayer], newPlayer };
}

describe("十至十三人分組資料流", () => {
  it.each([
    { totalPlayers: 10, expectedGroupSize: 5 },
    { totalPlayers: 11, expectedGroupSize: 5 },
    { totalPlayers: 12, expectedGroupSize: 6 },
    { totalPlayers: 13, expectedGroupSize: 6 },
  ])("$totalPlayers 人時，新球友存在於共享名單與智慧分組輸入", ({ totalPlayers, expectedGroupSize }) => {
    const { players, newPlayer } = buildRosterWithNewPlayer(totalPlayers);
    const prepared = prepareGroupingPlayers(
      players,
      totalPlayers % 2 === 0 ? undefined : players[0].id,
    );

    expect(prepared.sourcePlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(prepared.inputPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(prepared.inputPlayers).toHaveLength(totalPlayers % 2 === 0 ? totalPlayers : totalPlayers - 1);

    const result = createSmartGroups(prepared.inputPlayers);
    const groupedPlayers = result.groups.flatMap((group) => group.members);
    expect(groupedPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: newPlayer.name }));
    expect(result.groups[0].members).toHaveLength(expectedGroupSize);
    expect(result.groups[1].members).toHaveLength(expectedGroupSize);

    if (totalPlayers % 2 !== 0) {
      expect(prepared.restingPlayer).toEqual(expect.objectContaining({ id: players[0].id }));
    } else {
      expect(prepared.restingPlayer).toBeNull();
    }
  });
});

describe("十四至十六人自動輪休分組", () => {
  it.each([
    { totalPlayers: 14, expectedRestCount: 2 },
    { totalPlayers: 15, expectedRestCount: 3 },
    { totalPlayers: 16, expectedRestCount: 4 },
  ])("$totalPlayers 人時自動安排 $expectedRestCount 位輪休，12 位進入分組核心", ({ totalPlayers, expectedRestCount }) => {
    const players = Array.from({ length: totalPlayers }, (_, index): Player => ({
      id: `large-${index + 1}`,
      name: `大型名單${index + 1}`,
      skillLevel: [2.5, 3, 3.5, 4][index % 4],
      gender: index % 2 === 0 ? "女" : "男",
      status: "已報到",
      previousGroup: index % 2 === 0 ? "A" : "B",
    }));

    const prepared = prepareGroupingPlayers(players);
    const result = createSmartGroups(prepared.inputPlayers);
    const groupedIds = result.groups.flatMap((group) => group.members.map((player) => player.id));

    expect(prepared.sourcePlayers).toHaveLength(totalPlayers);
    expect(prepared.restingPlayers).toHaveLength(expectedRestCount);
    expect(prepared.restingPlayer?.id).toBe(players[0].id);
    expect(prepared.inputPlayers).toHaveLength(12);
    expect(new Set(groupedIds).size).toBe(12);
    expect(groupedIds).not.toContain(players[0].id);
    expect(prepared.restingPlayers.every((player) => !groupedIds.includes(player.id))).toBe(true);
  });
});
