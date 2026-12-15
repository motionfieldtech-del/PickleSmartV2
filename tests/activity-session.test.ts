import { describe, expect, it } from "vitest";

import { canEnterNextRound, createGuestPlayer, createInitialActivitySession, getNewPlayersThisSession, recordCheckIn, restoreActivitySession, settleCompletedActivity } from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";
import { createSmartGroups, type Player } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";
import { createThirteenPlayerRotationSchedule, demoRotationStrategy } from "../lib/rotation";

function existingPlayer(): Player {
  return { id: "saved-1", name: "既有球友", skillLevel: 3, gender: "男", status: "已報到", previousGroup: "A" };
}

describe("V0.2 現場作業狀態", () => {
  it("同一位球員只能記錄一次報到", () => {
    const firstCheckIn = recordCheckIn([], "p01");
    expect(firstCheckIn).toEqual(["p01"]);
    expect(recordCheckIn(firstCheckIn, "p01")).toEqual(["p01"]);
  });

  it("建立新球友時保留既有 Player 欄位，並可寫入共享今日名單與報到 ID", () => {
    const session = createInitialActivitySession();
    const guest = createGuestPlayer(session.todayPlayers, { name: "周球友", skillLevel: 3.5, gender: "男" });
    const todayPlayers = [...session.todayPlayers, guest];
    const checkedInPlayerIds = recordCheckIn(session.checkedInPlayerIds, guest.id);

    expect(todayPlayers).toContainEqual(expect.objectContaining({ id: guest.id, name: "周球友", status: "已報到" }));
    expect(checkedInPlayerIds).toContain(guest.id);
  });

  it("主持人確認完成本輪前，不可進入下一輪", () => {
    expect(canEnterNextRound([], 1)).toBe(false);
    expect(canEnterNextRound([1], 1)).toBe(true);
    expect(canEnterNextRound([4], 4)).toBe(false);
  });

  it("不同輪次必須各自完成確認才可繼續推進", () => {
    expect(canEnterNextRound([1], 2)).toBe(false);
    expect(canEnterNextRound([1, 2], 2)).toBe(true);
  });

  it("結束比賽選擇保留時，本次新增球友進入本機球友資料且下一場今日名單清空", () => {
    const initial = createInitialActivitySession();
    const newPlayer = createGuestPlayer(initial.todayPlayers, { name: "新球友", skillLevel: 3.5, gender: "女" });
    const session = { ...initial, todayPlayers: [newPlayer], newPlayerThisSessionIds: [newPlayer.id], checkedInPlayerIds: [newPlayer.id], groupingConfirmed: true, completedRoundNumbers: [1, 2, 3, 4] };
    const settled = settleCompletedActivity(session, "keep");

    expect(getNewPlayersThisSession(session)).toContainEqual(expect.objectContaining({ id: newPlayer.id }));
    expect(settled.savedPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: "新球友" }));
    expect(settled.nextSession.todayPlayers).toEqual([]);
    expect(settled.nextSession.checkedInPlayerIds).toEqual([]);
    expect(settled.nextSession.newPlayerThisSessionIds).toEqual([]);
    expect(settled.summary).toMatchObject({ participantCount: 1, completedRoundCount: 4, groupingCompleted: true, status: "已完成" });
    expect(settled.summary.afsResult.ruleResults).toHaveLength(12);
  });

  it("結束比賽選擇刪除時，只刪除本次新增球友，既有球友與示範 NPC 不受影響", () => {
    const existing = existingPlayer();
    const initial = createInitialActivitySession([], [existing]);
    const newPlayer = createGuestPlayer([existing], { name: "本次新球友", skillLevel: 2.5, gender: "女" });
    const session = { ...initial, todayPlayers: [existing, newPlayer], newPlayerThisSessionIds: [newPlayer.id], checkedInPlayerIds: [existing.id, newPlayer.id], groupingConfirmed: true };
    const demoPlayers = createDemoPlayers(12);
    const settled = settleCompletedActivity(session, "delete-new");

    expect(settled.removedPlayerIds).toEqual([newPlayer.id]);
    expect(settled.savedPlayers).toEqual([existing]);
    expect(settled.savedPlayers).not.toContainEqual(expect.objectContaining({ id: newPlayer.id }));
    expect(demoPlayers).toHaveLength(12);
    expect(demoPlayers.every((player) => player.id.startsWith("demo-"))).toBe(true);
    expect(settled.nextSession.todayPlayers).toEqual([]);
  });

  it("刪除本次新增球友不會刪除由球友資料庫加入活動的既有球友", () => {
    const existing = existingPlayer();
    const initial = createInitialActivitySession([], [existing]);
    const session = { ...initial, todayPlayers: [existing], checkedInPlayerIds: [existing.id], groupingConfirmed: true };
    const settled = settleCompletedActivity(session, "delete-new");

    expect(getNewPlayersThisSession(session)).toEqual([]);
    expect(settled.removedPlayerIds).toEqual([]);
    expect(settled.savedPlayers).toEqual([existing]);
  });

  it("還原裝置端資料時會排除任何示範 NPC，正式活動只保留真實球友", () => {
    const existing = existingPlayer();
    const demoPlayer = createDemoPlayers(12)[0];
    const restored = restoreActivitySession({
      savedPlayers: [existing, demoPlayer],
      todayPlayers: [existing, demoPlayer],
      checkedInPlayerIds: [existing.id, demoPlayer.id],
      newPlayerThisSessionIds: [demoPlayer.id],
      rosterConfirmed: true,
      groupingConfirmed: true,
      completedRoundNumbers: [1, 2, 3, 4],
      workflowStarted: true,
      restingPlayerId: demoPlayer.id,
    });

    expect(restored.savedPlayers).toEqual([existing]);
    expect(restored.todayPlayers).toEqual([existing]);
    expect(restored.checkedInPlayerIds).toEqual([existing.id]);
    expect(restored.newPlayerThisSessionIds).toEqual([]);
    expect(restored.restingPlayerId).toBeNull();
  });

  it("還原活動資料時會保留原始 RPE 並重新推導正確的 L1–L5", () => {
    const player = { ...existingPlayer(), rpe: 15, activityLoadLevel: "L1" as const };
    const restored = restoreActivitySession({ todayPlayers: [player], checkedInPlayerIds: [player.id] });

    expect(restored.todayPlayers[0]).toEqual(expect.objectContaining({ rpe: 15, activityLoadLevel: "L4" }));
  });

  it("結束活動保留球友時不把本次活動 RPE 帶入下一場球友資料庫", () => {
    const player = { ...existingPlayer(), rpe: 12, activityLoadLevel: "L3" as const };
    const settled = settleCompletedActivity({
      ...createInitialActivitySession([], []),
      todayPlayers: [player],
      newPlayerThisSessionIds: [player.id],
      checkedInPlayerIds: [player.id],
      groupingConfirmed: true,
    }, "keep");

    expect(settled.savedPlayers[0]).not.toHaveProperty("rpe");
    expect(settled.savedPlayers[0]).not.toHaveProperty("activityLoadLevel");
  });

  it("還原空白或僅一位已報到的舊活動時，會撤銷不合法的名單確認與後續進度", () => {
    const player = existingPlayer();
    const emptyRestored = restoreActivitySession({
      rosterConfirmed: true,
      groupingConfirmed: true,
      completedRoundNumbers: [1, 2],
      workflowStarted: true,
    });
    const onePlayerRestored = restoreActivitySession({
      todayPlayers: [player],
      checkedInPlayerIds: [player.id],
      rosterConfirmed: true,
      groupingConfirmed: true,
      completedRoundNumbers: [1],
      restingPlayerId: player.id,
    });

    [emptyRestored, onePlayerRestored].forEach((restored) => {
      expect(restored.rosterConfirmed).toBe(false);
      expect(restored.groupingConfirmed).toBe(false);
      expect(restored.completedRoundNumbers).toEqual([]);
      expect(restored.restingPlayerId).toBeNull();
    });
  });

  it("正式活動由十二人加入第十三人後，可輪休、完成四輪，並在結束時選擇保留或刪除本次新增球友", () => {
    const initial = createInitialActivitySession();
    const players: Player[] = [];
    for (let index = 0; index < 13; index += 1) {
      players.push(createGuestPlayer(players, { name: `真實球友${index + 1}`, skillLevel: 2.5 + (index % 4) * 0.5, gender: index % 2 === 0 ? "女" : "男" }));
    }
    const prepared = prepareGroupingPlayers(players, players[12].id);
    const grouping = createSmartGroups(prepared.inputPlayers);
    const schedule = createThirteenPlayerRotationSchedule(players, players[12].id, 0);
    const session = {
      ...initial,
      todayPlayers: players,
      newPlayerThisSessionIds: players.map((player) => player.id),
      checkedInPlayerIds: players.map((player) => player.id),
      groupingConfirmed: true,
      restingPlayerId: players[12].id,
      completedRoundNumbers: schedule.rounds.map((round) => round.roundNumber),
    };
    const keepResult = settleCompletedActivity(session, "keep");
    const deleteResult = settleCompletedActivity(session, "delete-new");

    expect(prepared.sourcePlayers).toHaveLength(13);
    expect(prepared.inputPlayers).toHaveLength(12);
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(keepResult.savedPlayers).toHaveLength(13);
    expect(keepResult.nextSession.todayPlayers).toHaveLength(0);
    expect(deleteResult.savedPlayers).toHaveLength(0);
    expect(deleteResult.removedPlayerIds).toHaveLength(13);
  });

  it("10 人正式活動可新增、報到、分為兩組各 5 人並在完成分組後結束比賽", () => {
    const initial = createInitialActivitySession();
    const players: Player[] = [];
    for (let index = 0; index < 10; index += 1) {
      players.push(createGuestPlayer(players, {
        name: `十人球友${index + 1}`,
        skillLevel: 2.5 + (index % 4) * 0.5,
        gender: index % 2 === 0 ? "女" : "男",
      }));
    }
    const checkedInPlayerIds = players.reduce((ids, player) => recordCheckIn(ids, player.id), initial.checkedInPlayerIds);
    const grouping = createSmartGroups(players);
    const settled = settleCompletedActivity({
      ...initial,
      todayPlayers: players,
      newPlayerThisSessionIds: players.map((player) => player.id),
      checkedInPlayerIds,
      rosterConfirmed: true,
      groupingConfirmed: true,
    }, "keep");

    expect(checkedInPlayerIds).toHaveLength(10);
    expect(grouping.groups).toHaveLength(2);
    expect(grouping.groups.every((group) => group.members.length === 5)).toBe(true);
    expect(settled.summary).toMatchObject({ participantCount: 10, completedRoundCount: 0, groupingCompleted: true, status: "已完成" });
    expect(settled.summary.afsResult.status).toBe("AVAILABLE");
    expect(settled.savedPlayers).toHaveLength(10);
    expect(settled.nextSession.todayPlayers).toEqual([]);
  });

  it("12 位真實球友可分為兩組各 6 人，並完成每輪 3 場、每場 4 人的四輪輪轉", () => {
    const players: Player[] = [];
    for (let index = 0; index < 12; index += 1) {
      players.push(createGuestPlayer(players, {
        name: `十二人球友${index + 1}`,
        skillLevel: 2.5 + (index % 4) * 0.5,
        gender: index % 2 === 0 ? "女" : "男",
      }));
    }
    const grouping = createSmartGroups(players);
    const schedule = demoRotationStrategy.createSchedule(players, 0);

    expect(grouping.groups).toHaveLength(2);
    expect(grouping.groups.every((group) => group.members.length === 6)).toBe(true);
    expect(schedule.rounds).toHaveLength(4);
    schedule.rounds.forEach((round) => {
      expect(round.courts).toHaveLength(3);
      expect(round.courts.every((court) => court.players.length === 4)).toBe(true);
      expect(new Set(round.courts.flatMap((court) => court.players.map((player) => player.id))).size).toBe(12);
    });
    expect(canEnterNextRound([], 1)).toBe(false);
    expect(canEnterNextRound([1], 1)).toBe(true);
    expect(canEnterNextRound([1, 2, 3, 4], 4)).toBe(false);
  });

  it("MVP 核心流程可從新增、報到、十三人輪休、四輪完成到保留球友並在下一場手動重新加入", () => {
    const initial = createInitialActivitySession();
    const players: Player[] = [];
    for (let index = 0; index < 13; index += 1) {
      const player = createGuestPlayer(players, {
        name: `現場球友${index + 1}`,
        skillLevel: 2.5 + (index % 4) * 0.5,
        gender: index % 2 === 0 ? "女" : "男",
      });
      players.push(player);
    }
    const checkedInPlayerIds = players.reduce((ids, player) => recordCheckIn(ids, player.id), initial.checkedInPlayerIds);
    const prepared = prepareGroupingPlayers(players, players[12].id);
    const grouping = createSmartGroups(prepared.inputPlayers);
    const schedule = createThirteenPlayerRotationSchedule(players, players[12].id, 0);
    const settled = settleCompletedActivity({
      ...initial,
      todayPlayers: players,
      newPlayerThisSessionIds: players.map((player) => player.id),
      checkedInPlayerIds,
      rosterConfirmed: true,
      groupingConfirmed: true,
      restingPlayerId: players[12].id,
      completedRoundNumbers: schedule.rounds.map((round) => round.roundNumber),
    }, "keep");
    const nextActivityPlayers = [{ ...settled.savedPlayers[0] }];

    expect(checkedInPlayerIds).toHaveLength(13);
    expect(prepared.sourcePlayers).toHaveLength(13);
    expect(prepared.restingPlayer?.id).toBe(players[12].id);
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(settled.savedPlayers).toHaveLength(13);
    expect(new Set(settled.savedPlayers.map((player) => player.id)).size).toBe(13);
    expect(settled.nextSession.todayPlayers).toEqual([]);
    expect(nextActivityPlayers).toEqual([settled.savedPlayers[0]]);
    expect(nextActivityPlayers.every((player) => !player.id.startsWith("demo-"))).toBe(true);
  });
});
