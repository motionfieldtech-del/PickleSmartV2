export type Gender = "女" | "男";

import type { ActivityLoadLevel } from "./activity-load";

export type Player = {
  id: string;
  name: string;
  skillLevel: number;
  gender: Gender;
  status: "已報到";
  previousGroup: "A" | "B";
  /** Optional raw Borg-style RPE entered for the current activity. */
  rpe?: number;
  /** Derived PickleSmart activity-load classification; never entered directly by users. */
  activityLoadLevel?: ActivityLoadLevel;
};

export type SmartGroup = {
  id: "A" | "B";
  label: string;
  members: Player[];
  averageSkill: number;
  femaleCount: number;
  maleCount: number;
};

export type GroupingResult = {
  groups: [SmartGroup, SmartGroup];
  repeatCount: number;
};

type Candidate = {
  groupA: Player[];
  groupB: Player[];
  score: number;
  repeatCount: number;
  signature: string;
};

function combinations<T>(items: T[], size: number, start = 0, current: T[] = []): T[][] {
  if (current.length === size) {
    return [current];
  }

  const results: T[][] = [];
  for (let index = start; index <= items.length - (size - current.length); index += 1) {
    results.push(...combinations(items, size, index + 1, [...current, items[index]]));
  }
  return results;
}

function averageSkill(members: Player[]) {
  return members.reduce((sum, player) => sum + player.skillLevel, 0) / members.length;
}

function countGender(members: Player[], gender: Gender) {
  return members.filter((player) => player.gender === gender).length;
}

function buildGroup(id: "A" | "B", members: Player[]): SmartGroup {
  return {
    id,
    label: id === "A" ? "第 1 組" : "第 2 組",
    members: [...members].sort((first, second) => second.skillLevel - first.skillLevel || first.name.localeCompare(second.name)),
    averageSkill: averageSkill(members),
    femaleCount: countGender(members, "女"),
    maleCount: countGender(members, "男"),
  };
}

function evaluateCandidate(groupA: Player[], groupB: Player[]): Candidate {
  const skillDifference = Math.abs(averageSkill(groupA) - averageSkill(groupB));
  const genderDifference = Math.abs(countGender(groupA, "女") - countGender(groupB, "女"));
  const repeatCount =
    groupA.filter((player) => player.previousGroup === "A").length +
    groupB.filter((player) => player.previousGroup === "B").length;
  const signature = groupA.map((player) => player.id).join("-");

  return {
    groupA,
    groupB,
    repeatCount,
    signature,
    // 人數由固定的兩組等量組合保證；排序時先重視球技、再兼顧混合組隊與歷史組別。
    score: skillDifference * 100 + genderDifference * 10 + repeatCount,
  };
}

/**
 * 使用本機示範資料產生兩組人數相同、球技與性別組成盡量平均的分組。
 * variant 用於「重新分組」時選擇另一個同樣高分的候選結果，不會呼叫資料庫或後端。
 */
export function createSmartGroups(players: Player[], variant = 0): GroupingResult {
  if (players.length < 2 || players.length % 2 !== 0) {
    throw new Error("示範分組需要偶數位球員。");
  }

  const groupSize = players.length / 2;
  const candidates = combinations(players, groupSize)
    // 將第一位球員固定在 A 組，排除 A/B 對調後的鏡像重複結果。
    .filter((groupA) => groupA.some((player) => player.id === players[0].id))
    .map((groupA) => {
      const memberIds = new Set(groupA.map((player) => player.id));
      return evaluateCandidate(groupA, players.filter((player) => !memberIds.has(player.id)));
    })
    .sort((first, second) => first.score - second.score || first.signature.localeCompare(second.signature));

  const candidateWindow = candidates.slice(0, Math.min(8, candidates.length));
  const selected = candidateWindow[variant % candidateWindow.length];

  return {
    groups: [buildGroup("A", selected.groupA), buildGroup("B", selected.groupB)],
    repeatCount: selected.repeatCount,
  };
}
