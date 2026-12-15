import { describe, expect, it } from "vitest";

import { classifyActivityLoad, getActivityLoadLevel } from "../lib/activity-load";

describe("PickleSmart 活動負荷分類", () => {
  it.each([
    [6, "L1"],
    [9, "L1"],
    [10, "L2"],
    [11, "L2"],
    [12, "L3"],
    [13, "L3"],
    [14, "L4"],
    [16, "L4"],
    [17, "L5"],
    [20, "L5"],
  ] as const)("RPE %s 轉換為 %s", (rpe, expectedLevel) => {
    expect(getActivityLoadLevel(rpe)).toBe(expectedLevel);
  });

  it("保留原始 RPE，並同時回傳 PickleSmart 分類與中文標籤", () => {
    expect(classifyActivityLoad(15)).toEqual({
      rpe: 15,
      loadLevel: "L4",
      label: "偏高負荷",
    });
  });

  it.each([5, 21, 12.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "拒絕非法 RPE：%s",
    (rpe) => {
      expect(() => getActivityLoadLevel(rpe)).toThrow("RPE 必須是 6 至 20 的整數。");
    },
  );
});
