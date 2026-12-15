import { describe, expect, it } from "vitest";

import {
  canProceedAfterRosterConfirmation,
  getRosterConfirmationGuardMessage,
} from "../lib/activity-session";

type GuardSession = {
  rosterConfirmed: boolean;
  groupingConfirmed?: boolean;
  checkedInPlayerIds?: string[];
  todayPlayers?: Array<{ id: string; rpe?: number }>;
};

describe("roster confirmation guard", () => {
  it("blocks when rosterConfirmed is false", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: false } as GuardSession)).toBe(false);
  });

  it("returns the centralized guard message", () => {
    expect(getRosterConfirmationGuardMessage()).toEqual({
      title: "尚未完成今日確認",
      message: "請先完成今日名單確認，才能進入下一步。",
      actionLabel: "返回今日名單",
    });
  });

  it("allows proceeding when rosterConfirmed is true", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: true } as GuardSession)).toBe(true);
  });

  it("does not treat completed RPE as roster confirmation", () => {
    expect(
      canProceedAfterRosterConfirmation({
        rosterConfirmed: false,
        todayPlayers: [{ id: "guest-1", rpe: 12 }],
      } as GuardSession),
    ).toBe(false);
  });

  it("does not treat checked-in players as roster confirmation", () => {
    expect(
      canProceedAfterRosterConfirmation({
        rosterConfirmed: false,
        checkedInPlayerIds: ["guest-1", "guest-2"],
      } as GuardSession),
    ).toBe(false);
  });

  it("does not block a confirmed roster and confirmed grouping", () => {
    expect(
      canProceedAfterRosterConfirmation({
        rosterConfirmed: true,
        groupingConfirmed: true,
      } as GuardSession),
    ).toBe(true);
  });
});
