import { describe, expect, it } from "vitest";

import { createInitialActivitySession } from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";
import { createSmartGroups } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";
import { demoRotationStrategy } from "../lib/rotation";

describe("示範教學與真實活動資料隔離", () => {
  it("示範十二名 NPC 可完成分組與四輪輪轉，且不建立正式活動球員", () => {
    const realSession = createInitialActivitySession();
    const demoPlayers = createDemoPlayers(12);
    const grouping = createSmartGroups(demoPlayers);
    const schedule = demoRotationStrategy.createSchedule(demoPlayers, 0);

    expect(demoPlayers.every((player) => player.id.startsWith("demo-"))).toBe(true);
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(realSession.todayPlayers).toEqual([]);
  });

  it("示範十三人輪休後以十二名 NPC 分組，不影響正式活動名單", () => {
    const realSession = createInitialActivitySession();
    const demoPlayers = createDemoPlayers(13);
    const prepared = prepareGroupingPlayers(demoPlayers, demoPlayers[0].id);
    const grouping = createSmartGroups(prepared.inputPlayers);
    const schedule = demoRotationStrategy.createSchedule(prepared.inputPlayers, 0);

    expect(prepared.sourcePlayers).toHaveLength(13);
    expect(prepared.restingPlayer?.id).toBe("demo-01");
    expect(grouping.groups.flatMap((group) => group.members)).toHaveLength(12);
    expect(schedule.rounds).toHaveLength(4);
    expect(realSession.todayPlayers).toHaveLength(0);
  });
});
