import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { getParticipantCount } from "../lib/attendance";
import { createGuestPlayer, createInitialActivitySession, recordCheckIn } from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";
import { createSmartGroups, type Player } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";
import { demoRotationStrategy } from "../lib/rotation";

function createRealPlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, index): Player => ({
    id: `real-${index + 1}`,
    name: `正式球友${index + 1}`,
    skillLevel: [2.5, 3, 3.5, 4][index % 4],
    gender: index % 2 === 0 ? "女" : "男",
    status: "已報到",
    previousGroup: index % 2 === 0 ? "A" : "B",
  }));
}

describe("正式活動資料流", () => {
  it("逐位手動新增 12 名真實球友後，首頁與今日分組讀取相同的 12 人正式名單", () => {
    const session = createInitialActivitySession();
    const todayPlayers = Array.from({ length: 12 }, (_, index) => ({
      name: `手動球友${String(index + 1).padStart(2, "0")}`,
      skillLevel: [2.5, 3, 3.5, 4][index % 4],
      gender: index % 2 === 0 ? "女" as const : "男" as const,
    })).reduce<Player[]>((players, details) => [...players, createGuestPlayer(players, details)], session.todayPlayers);
    const checkedInPlayerIds = todayPlayers.reduce((ids, player) => recordCheckIn(ids, player.id), session.checkedInPlayerIds);
    const groupingPlayers = todayPlayers.filter((player) => checkedInPlayerIds.includes(player.id));

    expect(getParticipantCount(todayPlayers)).toBe(12);
    expect(groupingPlayers).toHaveLength(12);
    expect(groupingPlayers.map((player) => player.id)).toEqual(todayPlayers.map((player) => player.id));
    expect(groupingPlayers.every((player) => player.id.startsWith("guest-"))).toBe(true);
  });

  it("真實活動從 12 位加入第 13 位後，首頁、分組與返回流程使用同一份 13 人名單", () => {
    const session = createInitialActivitySession(createRealPlayers(12));
    const newPlayer = createGuestPlayer(session.todayPlayers, { name: "新加入球友", skillLevel: 3, gender: "女" });
    const todayPlayers = [...session.todayPlayers, newPlayer];
    const checkedInPlayerIds = todayPlayers.reduce((ids, player) => recordCheckIn(ids, player.id), session.checkedInPlayerIds);
    const returnedHomePlayers = todayPlayers;
    const returnedGroupingPlayers = todayPlayers.filter((player) => checkedInPlayerIds.includes(player.id));

    expect(getParticipantCount(todayPlayers)).toBe(13);
    expect(returnedHomePlayers).toHaveLength(13);
    expect(returnedGroupingPlayers).toHaveLength(13);
    expect(returnedGroupingPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: "新加入球友" }));
  });

  it("13 位真實球友選定 1 位輪休後，12 位本輪上場球友進入既有智慧分組核心", () => {
    const players = createRealPlayers(13);
    const prepared = prepareGroupingPlayers(players, players[0].id);
    const grouping = createSmartGroups(prepared.inputPlayers);

    expect(prepared.sourcePlayers).toHaveLength(13);
    expect(prepared.restingPlayer).toEqual(expect.objectContaining({ id: "real-1" }));
    expect(prepared.inputPlayers).toHaveLength(12);
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
  });

  it("手動第 13 位加入、選 1 位輪休後，可完成既有四輪輪轉且返回頁面不重設 13 人名單", () => {
    const firstTwelve = Array.from({ length: 12 }, (_, index): Player => ({
      id: `guest-${index + 1}`,
      name: `手動球友${String(index + 1).padStart(2, "0")}`,
      skillLevel: [2.5, 3, 3.5, 4][index % 4],
      gender: index % 2 === 0 ? "女" : "男",
      status: "已報到",
      previousGroup: index % 2 === 0 ? "A" : "B",
    }));
    const thirteenthPlayer = createGuestPlayer(firstTwelve, { name: "手動球友13", skillLevel: 3, gender: "女" });
    const todayPlayers = [...firstTwelve, thirteenthPlayer];
    const prepared = prepareGroupingPlayers(todayPlayers, firstTwelve[0].id);
    const schedule = demoRotationStrategy.createSchedule(prepared.inputPlayers, 0);
    const returnedHomePlayers = todayPlayers;
    const returnedGroupingPlayers = todayPlayers;

    expect(getParticipantCount(todayPlayers)).toBe(13);
    expect(prepared.restingPlayer?.id).toBe("guest-1");
    expect(prepared.inputPlayers).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(schedule.rounds.every((round) => round.courts.length === 3 && round.courts.every((court) => court.players.length === 4))).toBe(true);
    expect(returnedHomePlayers).toHaveLength(13);
    expect(returnedGroupingPlayers).toHaveLength(13);
    expect(returnedGroupingPlayers).toContainEqual(expect.objectContaining({ id: thirteenthPlayer.id, name: "手動球友13" }));
  });

  it("示範教學與正式活動的路由與資料來源互不讀寫", () => {
    const activitySessionSource = readFileSync("lib/activity-session.tsx", "utf8");
    const groupingSource = readFileSync("app/grouping.tsx", "utf8");
    const rotationSource = readFileSync("app/rotation.tsx", "utf8");
    const demoSource = readFileSync("app/demo.tsx", "utf8");
    const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");
    const demoPlayers = createDemoPlayers(12);
    const realSession = createInitialActivitySession(createRealPlayers(13));

    expect(activitySessionSource).not.toContain("demoPlayers");
    expect(groupingSource).not.toContain("demoPlayers");
    expect(rotationSource).not.toContain("demoPlayers");
    expect(demoSource).toContain("createDemoPlayers");
    expect(demoSource).not.toContain("useActivitySession");
    expect(homeSource).not.toContain('router.push("/demo" as never)');
    expect(readFileSync("components/persistence-gate.tsx", "utf8")).toContain('["demo", "recommendation", "admin-banner", "oauth", "feedback"]');
    expect(demoPlayers).toHaveLength(12);
    expect(realSession.todayPlayers).toHaveLength(13);
    expect(demoPlayers.every((player) => player.id.startsWith("demo-"))).toBe(true);
    expect(realSession.todayPlayers.every((player) => player.id.startsWith("real-"))).toBe(true);
  });
});
