import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  canEnterNextRound,
  canProceedAfterRosterConfirmation,
  createGuestPlayer,
  createInitialActivitySession,
  recordCheckIn,
  restoreActivitySession,
  settleCompletedActivity,
  validateScheduleResults,
} from "../lib/activity-session";
import { createDemoPlayers } from "../lib/demo-session";
import { createPendingMatchResult, completeMatchResult } from "../lib/match-results";
import { createSinglesRotationSchedule, createSmallGroupRotationSchedule, createSmartRotationSchedule } from "../lib/rotation";
import type { Player } from "../lib/grouping";

function player(id: string, name = id): Player {
  return { id, name, skillLevel: 3, gender: "男", status: "已報到", previousGroup: "A" };
}

describe("Phase 2B-6 runtime flow contracts", () => {
  it("allows grouping only after roster confirmation and rotation only after grouping confirmation", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: false })).toBe(false);
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: true })).toBe(true);
    const groupingSource = readFileSync("app/grouping.tsx", "utf8");
    const rotationSource = readFileSync("app/rotation.tsx", "utf8");
    expect(groupingSource).toContain("canProceedAfterRosterConfirmation");
    expect(rotationSource).toContain("const isGroupingRouteAllowed = isRosterRouteAllowed && groupingConfirmed;");
  });

  it("blocks direct rotation navigation for each incomplete confirmation state", () => {
    const rotationSource = readFileSync("app/rotation.tsx", "utf8");
    expect(rotationSource).toContain("if (!isRosterRouteAllowed)");
    expect(rotationSource).toContain("if (!isGroupingRouteAllowed)");
    expect(rotationSource).toContain("尚未完成分組確認");
  });

  it("progresses through rounds only after the current round is confirmed", () => {
    let completedRoundNumbers: number[] = [];
    for (const roundNumber of [1, 2, 3, 4]) {
      expect(canEnterNextRound(completedRoundNumbers, roundNumber)).toBe(false);
      completedRoundNumbers = [...completedRoundNumbers, roundNumber];
      if (roundNumber < 4) expect(canEnterNextRound(completedRoundNumbers, roundNumber)).toBe(true);
    }
    expect(completedRoundNumbers).toEqual([1, 2, 3, 4]);
  });

  it("completes an activity and resets the next session workflow state", () => {
    const existing = player("saved-1", "既有球友");
    const current = {
      ...createInitialActivitySession([], [existing]),
      todayPlayers: [existing], checkedInPlayerIds: [existing.id], rosterConfirmed: true,
      groupingConfirmed: true, completedRoundNumbers: [1, 2, 3, 4], restingPlayerId: existing.id,
    };
    const settled = settleCompletedActivity(current, "keep");
    expect(settled.summary).toMatchObject({ participantCount: 1, completedRoundCount: 4, groupingCompleted: true, status: "已完成" });
    expect(settled.summary.afsResult.ruleResults).toHaveLength(12);
    expect(settled.nextSession.todayPlayers).toEqual([]);
    expect(settled.nextSession.rosterConfirmed).toBe(false);
    expect(settled.nextSession.groupingConfirmed).toBe(false);
    expect(settled.nextSession.completedRoundNumbers).toEqual([]);
    expect(settled.nextSession.restingPlayerId).toBeNull();
  });

  it("preserves completed match results and rotation schedule in the completed activity snapshot", () => {
    const players = Array.from({ length: 8 }, (_, index) => player(`p-${index + 1}`, `球友${index + 1}`));
    const schedule = createSmartRotationSchedule(players, 0);
    const pending = createPendingMatchResult(schedule.rounds[0], schedule.rounds[0].courts[0]);
    const completed = completeMatchResult(pending, "11", "8", "2026-10-04T00:00:00.000Z");
    if ("error" in completed) throw new Error(completed.error);
    const current = {
      ...createInitialActivitySession(players, []),
      checkedInPlayerIds: players.map((item) => item.id),
      rosterConfirmed: true,
      groupingConfirmed: true,
      completedRoundNumbers: [1, 2, 3, 4],
      rotationSchedule: schedule,
      matchResults: [completed],
    };
    const settled = settleCompletedActivity(current, "keep");
    expect(settled.summary.matchResultsSnapshot).toHaveLength(1);
    expect(settled.summary.matchResultsSnapshot[0]).toMatchObject({ matchId: "round-1-court-1", status: "completed", teamAScore: 11, teamBScore: 8, winnerTeam: "A" });
    expect(settled.summary.rotationScheduleSnapshot?.rounds).toHaveLength(4);
    expect(settled.nextSession.matchResults).toEqual([]);
  });

  it("保存 3 人小團體三輪比分，並將 AFS 標記為不適用", () => {
    const players = Array.from({ length: 3 }, (_, index) => player(`small-${index + 1}`, `小團體球友${index + 1}`));
    const schedule = createSmallGroupRotationSchedule(players, 0, players[0].id);
    const matchResults = schedule.rounds.map((round) => {
      const pending = createPendingMatchResult(round, round.courts[0]);
      const completed = completeMatchResult(pending, "11", "7", "2026-11-23T00:00:00.000Z");
      if ("error" in completed) throw new Error(completed.error);
      return { ...completed, activityId: "activity-small", generation: "generation-small" };
    });
    const settled = settleCompletedActivity({
      ...createInitialActivitySession(players, []),
      activityId: "activity-small",
      checkedInPlayerIds: players.map((item) => item.id),
      rosterConfirmed: true,
      groupingConfirmed: true,
      groupingParticipantIds: players.map((item) => item.id),
      completedRoundNumbers: [1, 2, 3],
      rotationSchedule: schedule,
      matchResults,
    }, "keep");

    expect(settled.summary).toMatchObject({ participantCount: 3, completedRoundCount: 3, competitionType: "small-group" });
    expect(settled.summary.matchResultsSnapshot).toHaveLength(3);
    expect(settled.summary.afsResult.status).toBe("NOT_AVAILABLE");
    expect(settled.summary.afsResult.ruleResults.every((result) => result.status === "NOT_EVALUATED" && result.reason.includes("不適用"))).toBe(true);
  });

  it("逐一驗證 2–7 人與 8/13/16 人的排程、比分、活動/generation 身份", () => {
    const cases = [2, 3, 4, 5, 6, 7, 8, 13, 16];
    cases.forEach((count) => {
      const players = Array.from({ length: count }, (_, index) => player(`contract-${count}-${index + 1}`));
      const schedule = count === 2
        ? createSinglesRotationSchedule(players)
        : count <= 7
          ? createSmallGroupRotationSchedule(players, 0, count % 2 === 1 ? players[0].id : undefined)
          : createSmartRotationSchedule(players, 0, count % 2 === 1 ? players[0].id : undefined);
      const results = schedule.rounds.flatMap((round) => round.courts.map((court) => {
        const pending = createPendingMatchResult(round, court);
        const completed = completeMatchResult(pending, "11", "9", "2026-11-23T00:00:00.000Z");
        if ("error" in completed) throw new Error(completed.error);
        return { ...completed, activityId: `activity-${count}`, generation: `generation-${count}` };
      }));
      expect(() => validateScheduleResults(schedule, results, `generation-${count}`, `activity-${count}`)).not.toThrow();
    });
  });

  it("restores valid confirmation state and normalizes invalid confirmation state", () => {
    const first = player("p-1");
    const second = player("p-2");
    const valid = restoreActivitySession({ todayPlayers: [first, second], checkedInPlayerIds: [first.id, second.id], rosterConfirmed: true, groupingConfirmed: true, completedRoundNumbers: [1, 2], restingPlayerId: first.id });
    expect(valid.rosterConfirmed).toBe(true);
    expect(valid.groupingConfirmed).toBe(true);
    expect(valid.completedRoundNumbers).toEqual([1, 2]);
    expect(valid.restingPlayerId).toBe(first.id);
    const invalid = restoreActivitySession({ todayPlayers: [first], checkedInPlayerIds: [first.id], rosterConfirmed: true, groupingConfirmed: true, completedRoundNumbers: [1, 2], restingPlayerId: first.id });
    expect(invalid.rosterConfirmed).toBe(false);
    expect(invalid.groupingConfirmed).toBe(false);
    expect(invalid.completedRoundNumbers).toEqual([]);
    expect(invalid.restingPlayerId).toBeNull();
  });

  it("keeps valid RPE data independent from flow confirmation", () => {
    const p1 = { ...player("p-1"), rpe: 13, activityLoadLevel: "L3" as const };
    const restored = restoreActivitySession({ todayPlayers: [p1], checkedInPlayerIds: [], rosterConfirmed: false, groupingConfirmed: false });
    expect(restored.todayPlayers[0]).toEqual(expect.objectContaining({ rpe: 13, activityLoadLevel: "L3" }));
    expect(restored.rosterConfirmed).toBe(false);
    expect(restored.groupingConfirmed).toBe(false);
  });

  it("keeps check-in independent until confirmRoster is explicitly applied", () => {
    const initial = createInitialActivitySession();
    const first = createGuestPlayer([], { name: "球友一", skillLevel: 3, gender: "男" });
    const second = createGuestPlayer([first], { name: "球友二", skillLevel: 3, gender: "女" });
    const checkedInPlayerIds = recordCheckIn(recordCheckIn(initial.checkedInPlayerIds, first.id), second.id);
    expect(checkedInPlayerIds).toEqual([first.id, second.id]);
    expect(initial.rosterConfirmed).toBe(false);
    expect(canProceedAfterRosterConfirmation(initial)).toBe(false);
  });

  it("keeps research feedback independent from roster and grouping confirmation", () => {
    const feedbackSource = readFileSync("app/feedback/[token].tsx", "utf8");
    expect(feedbackSource).not.toContain("rosterConfirmed");
    expect(feedbackSource).not.toContain("groupingConfirmed");
    expect(feedbackSource).toContain("useLocalSearchParams");
  });

  it("keeps Demo and Player Directory independent from the formal activity Guard", () => {
    const demoSource = readFileSync("app/demo.tsx", "utf8");
    const directorySource = readFileSync("app/player-directory.tsx", "utf8");
    expect(createDemoPlayers(12).every((demoPlayer) => demoPlayer.id.startsWith("demo-"))).toBe(true);
    expect(demoSource).not.toContain("canProceedAfterRosterConfirmation");
    expect(demoSource).not.toContain("useActivitySession");
    expect(directorySource).not.toContain("canProceedAfterRosterConfirmation");
    expect(directorySource).not.toContain("getRosterConfirmationGuardMessage");
  });
});
