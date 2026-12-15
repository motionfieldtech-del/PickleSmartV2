import { describe, expect, it } from "vitest";

import { createDemoPlayers } from "../lib/demo-session";
import { createSmartRotationSchedule } from "../lib/rotation";
import { calculateAfs, type AfsEvaluationInput } from "../lib/afs";

function inputFor(count: number, overrides: Partial<AfsEvaluationInput> = {}): AfsEvaluationInput {
  const participants = createDemoPlayers(count).map((player, index) => ({ ...player, rpe: 11 + (index % 5) }));
  const schedule = count >= 8 && count <= 16 ? createSmartRotationSchedule(participants, 0) : undefined;
  return {
    activityId: "activity-test",
    participants,
    schedule,
    completedRoundNumbers: schedule ? [1, 2, 3, 4] : [],
    rosterConfirmed: true,
    groupingConfirmed: true,
    groupingParticipantIds: participants.map((player) => player.id),
    activityCompleted: true,
    ...overrides,
  };
}

describe("AFS v0.1", () => {
  it("returns all 12 rules and PASS for directly evaluable 8-player activity", () => {
    const result = calculateAfs(inputFor(8));
    expect(result.ruleResults).toHaveLength(12);
    expect(result.ruleResults[0]).toMatchObject({ ruleId: "R01", status: "PASS" });
    expect(result.ruleResults[3]).toMatchObject({ ruleId: "R04", status: "PASS" });
    expect(result.ruleResults[4]).toMatchObject({ ruleId: "R05", status: "PASS" });
    expect(result.ruleResults[9]).toMatchObject({ ruleId: "R10", status: "PASS" });
    expect(result.afsScore).not.toBeNull();
  });

  it("supports 12 and 16 participants without changing rotation", () => {
    expect(calculateAfs(inputFor(12)).ruleResults[0].status).toBe("PASS");
    expect(calculateAfs(inputFor(16)).ruleResults[0].status).toBe("PASS");
  });

  it("fails the participant-count rule outside 8–16", () => {
    expect(calculateAfs(inputFor(7, { schedule: undefined })).ruleResults[0]).toMatchObject({ status: "FAIL" });
    expect(calculateAfs(inputFor(17, { schedule: undefined })).ruleResults[0]).toMatchObject({ status: "FAIL" });
  });

  it("does not invent Rule 02, Rule 03 or Rule 09 thresholds", () => {
    const result = calculateAfs(inputFor(8));
    expect(result.ruleResults[1]).toMatchObject({ ruleId: "R02", status: "NOT_EVALUATED" });
    expect(result.ruleResults[2]).toMatchObject({ ruleId: "R03", status: "NOT_EVALUATED" });
    expect(result.ruleResults[7]).toMatchObject({ ruleId: "R08", status: "NOT_EVALUATED" });
    expect(result.ruleResults[8]).toMatchObject({ ruleId: "R09", status: "NOT_EVALUATED" });
  });

  it("returns NOT_EVALUATED for missing required data rather than guessing", () => {
    const result = calculateAfs(inputFor(8, {
      participants: undefined,
      schedule: undefined,
      completedRoundNumbers: undefined,
      groupingParticipantIds: undefined,
    }));
    expect(result.ruleResults.every((rule) => rule.status === "NOT_EVALUATED" || rule.ruleId === "R01")).toBe(true);
    expect(result.afsScore).toBeNull();
  });

  it("does not count NOT_EVALUATED rules in the denominator", () => {
    const result = calculateAfs(inputFor(8));
    expect(result.evaluatedCount).toBe(result.passCount + result.failCount);
    expect(result.afsScore).toBe(Math.round((result.passCount / result.evaluatedCount) * 10000) / 100);
  });

  it("returns no fake zero when all rules are NOT_EVALUATED", () => {
    const result = calculateAfs({ activityId: "empty" });
    expect(result.afsScore).toBeNull();
    expect(result.status).toBe("NOT_AVAILABLE");
  });

  it("detects incomplete rounds and missing grouping", () => {
    const result = calculateAfs(inputFor(8, { completedRoundNumbers: [1, 2], groupingParticipantIds: [] }));
    expect(result.ruleResults[4]).toMatchObject({ status: "FAIL" });
    expect(result.ruleResults[9]).toMatchObject({ status: "FAIL" });
    expect(result.ruleResults[10]).toMatchObject({ status: "FAIL" });
  });

  it("exposes partner and opponent pair metrics without hard-coding research thresholds", () => {
    const result = calculateAfs(inputFor(8));
    expect(result.metrics.partnerPairs.length).toBeGreaterThan(0);
    expect(result.metrics.opponentPairs.length).toBeGreaterThan(0);
    expect(Math.max(...result.metrics.opponentPairs.map((pair) => pair.count))).toBeGreaterThan(1);
    expect(result.metrics.opponentDiversityRate).toBeGreaterThanOrEqual(0);
    expect(result.metrics.opponentDiversityRate).toBeLessThanOrEqual(1);
  });

  it("can evaluate configurable Rule 02 and Rule 03 only when parameters are supplied", () => {
    const result = calculateAfs(inputFor(8, {
      rpeRule02Threshold: 0.8,
      overallLoadStatisticMethod: "mean",
    }));
    expect(result.ruleResults[1].status).toBe("PASS");
    expect(result.ruleResults[2].status).toBe("PASS");
  });

  it("evaluates Rule 08 only when a partner repeat threshold is supplied", () => {
    const result = calculateAfs(inputFor(8, { partnerRepeatThreshold: 3 }));
    expect(result.ruleResults[7].status).toBe("PASS");
    expect(result.metrics.partnerPairs.every((pair) => pair.rounds.length === pair.count)).toBe(true);
  });
});
