import { describe, expect, it } from "vitest";

import { completeMatchResult, createPendingMatchResult, getMatchId, isRoundComplete, validateScoreInputs } from "../lib/match-results";
import type { RotationRound } from "../lib/rotation";

const round: RotationRound = {
  roundNumber: 1,
  timeLabel: "09:00 — 09:18",
  courts: [{ courtNumber: 1, players: [
    { id: "a", name: "A", skillLevel: 3, gender: "男", status: "已報到", previousGroup: "A" },
    { id: "b", name: "B", skillLevel: 3, gender: "女", status: "已報到", previousGroup: "A" },
    { id: "c", name: "C", skillLevel: 3, gender: "男", status: "已報到", previousGroup: "B" },
    { id: "d", name: "D", skillLevel: 3, gender: "女", status: "已報到", previousGroup: "B" },
  ] }],
};

describe("match result domain", () => {
  it("creates and completes a 1v1 result with one player per team", () => {
    const singlesRound: RotationRound = {
      roundNumber: 1,
      timeLabel: "09:00 — 09:18",
      courts: [{ courtNumber: 1, players: [round.courts[0].players[0], round.courts[0].players[2]] }],
    };
    const pending = createPendingMatchResult(singlesRound, singlesRound.courts[0]);
    expect(pending.teamAPlayerIds).toHaveLength(1);
    expect(pending.teamBPlayerIds).toHaveLength(1);
    const completed = completeMatchResult(pending, "11", "7");
    if ("error" in completed) throw new Error(completed.error);
    expect(completed.status).toBe("completed");
  });

  it("creates a pending result from a court", () => {
    const result = createPendingMatchResult(round, round.courts[0]);
    expect(result.matchId).toBe("round-1-court-1");
    expect(result.status).toBe("pending");
    expect(result.teamAPlayerIds).toEqual(["a", "b"]);
    expect(result.teamBPlayerIds).toEqual(["c", "d"]);
  });

  it("requires two non-tied integer scores", () => {
    expect(validateScoreInputs("", "11").valid).toBe(false);
    expect(validateScoreInputs("11", "11").valid).toBe(false);
    expect(validateScoreInputs("11", "8")).toEqual({ valid: true, teamAScore: 11, teamBScore: 8 });
  });

  it("completes a match and records winner/loser", () => {
    const result = completeMatchResult(createPendingMatchResult(round, round.courts[0]), "11", "7", "2026-10-04T00:00:00.000Z");
    expect(result).toMatchObject({ status: "completed", teamAScore: 11, teamBScore: 7, winnerTeam: "A", loserTeam: "B" });
  });

  it("only marks a round complete when every court is completed", () => {
    const pending = createPendingMatchResult(round, round.courts[0]);
    expect(isRoundComplete([pending], 1, 1)).toBe(false);
    const completed = completeMatchResult(pending, "11", "9", "2026-10-04T00:00:00.000Z");
    if ("error" in completed) throw new Error(completed.error);
    expect(isRoundComplete([completed], 1, 1)).toBe(true);
    expect(getMatchId(4, 3)).toBe("round-4-court-3");
  });
});
