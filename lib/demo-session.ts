import type { Player } from "./grouping";

const DEMO_SKILL_LEVELS = [3.5, 3, 3, 3.5, 2.5, 4, 3.5, 3, 2.5, 4, 3, 3.5, 3];
const DEMO_PREVIOUS_GROUPS: Array<"A" | "B"> = ["A", "B", "A", "B", "B", "A", "B", "A", "A", "B", "B", "A", "A"];

/** 僅供「示範教學」使用的 NPC 名單，不可作為正式活動資料來源。 */
export function createDemoPlayers(playerCount = 12): Player[] {
  return Array.from({ length: playerCount }, (_, index) => {
    const sequence = index + 1;
    return {
      id: `demo-${String(sequence).padStart(2, "0")}`,
      name: `玩家${String(sequence).padStart(2, "0")}`,
      skillLevel: DEMO_SKILL_LEVELS[index] ?? 3,
      gender: sequence % 2 === 0 ? "男" : "女",
      status: "已報到",
      previousGroup: DEMO_PREVIOUS_GROUPS[index] ?? "A",
    };
  });
}

export const demoPlayers = createDemoPlayers(12);
