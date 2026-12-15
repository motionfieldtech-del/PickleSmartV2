import { describe, expect, it } from "vitest";

import { getParticipantCount } from "../lib/attendance";
import { createGuestPlayer } from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";

describe("活動參加名單", () => {
  it("首頁人數由共享今日名單推導，新增球友後會由 12 變為 13", () => {
    const existingRealPlayers = createDemoPlayers(12).map((player, index) => ({ ...player, id: `real-${index + 1}`, name: `真實球友${index + 1}` }));
    const newPlayer = createGuestPlayer(existingRealPlayers, { name: "林新球友", skillLevel: 3, gender: "女" });
    const todayPlayers = [...existingRealPlayers, newPlayer];

    expect(getParticipantCount(todayPlayers)).toBe(13);
    expect(todayPlayers).toContainEqual(expect.objectContaining({ id: newPlayer.id, name: "林新球友" }));
  });
});
