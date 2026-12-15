import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { getParticipantCount } from "../lib/attendance";
import { createGuestPlayer, createInitialActivitySession, recordCheckIn } from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";
import { createSmartGroups } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";
import { demoRotationStrategy } from "../lib/rotation";

function createTwoRealPlayers() {
  const session = createInitialActivitySession();
  const first = createGuestPlayer(session.todayPlayers, { name: "真實球友甲", skillLevel: 3, gender: "女" });
  const second = createGuestPlayer([first], { name: "真實球友乙", skillLevel: 3.5, gender: "男" });
  const todayPlayers = [first, second];
  const checkedInPlayerIds = todayPlayers.reduce((ids, player) => recordCheckIn(ids, player.id), session.checkedInPlayerIds);
  return { todayPlayers, checkedInPlayerIds };
}

describe("最終資料隔離驗收", () => {
  it("正式活動的兩位真實玩家不包含任何示範 NPC", () => {
    const { todayPlayers, checkedInPlayerIds } = createTwoRealPlayers();

    expect(getParticipantCount(todayPlayers)).toBe(2);
    expect(todayPlayers.filter((player) => checkedInPlayerIds.includes(player.id))).toHaveLength(2);
    expect(todayPlayers.every((player) => player.id.startsWith("guest-"))).toBe(true);
    expect(todayPlayers.some((player) => player.id.startsWith("demo-"))).toBe(false);
  });

  it("示範十二人完成報到、分組與四輪輪轉後，不改變正式活動兩位玩家", () => {
    const official = createTwoRealPlayers();
    const officialSnapshot = [...official.todayPlayers];
    const demoPlayers = createDemoPlayers(12);
    const grouping = createSmartGroups(demoPlayers);
    const schedule = demoRotationStrategy.createSchedule(demoPlayers, 0);

    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(official.todayPlayers).toEqual(officialSnapshot);
    expect(getParticipantCount(official.todayPlayers)).toBe(2);
  });

  it("示範十三人選一位輪休後完成十二人分組與四輪輪轉，不改變正式活動兩位玩家", () => {
    const official = createTwoRealPlayers();
    const officialSnapshot = [...official.todayPlayers];
    const demoPlayers = createDemoPlayers(13);
    const prepared = prepareGroupingPlayers(demoPlayers, demoPlayers[0].id);
    const grouping = createSmartGroups(prepared.inputPlayers);
    const schedule = demoRotationStrategy.createSchedule(prepared.inputPlayers, 0);

    expect(prepared.sourcePlayers).toHaveLength(13);
    expect(prepared.restingPlayer?.id).toBe("demo-01");
    expect(prepared.inputPlayers).toHaveLength(12);
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(official.todayPlayers).toEqual(officialSnapshot);
    expect(getParticipantCount(official.todayPlayers)).toBe(2);
  });

  it("正式活動程式碼不讀 demoPlayers，示範教學不讀正式活動 Context", () => {
    const officialSources = [
      readFileSync("app/(tabs)/index.tsx", "utf8"),
      readFileSync("app/grouping.tsx", "utf8"),
      readFileSync("app/rotation.tsx", "utf8"),
      readFileSync("lib/activity-session.tsx", "utf8"),
    ];
    const demoSource = readFileSync("app/demo.tsx", "utf8");

    expect(officialSources.every((source) => !source.includes("demoPlayers"))).toBe(true);
    expect(demoSource).toContain("createDemoPlayers");
    expect(demoSource).not.toContain("useActivitySession");
  });
});
