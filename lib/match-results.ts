import type { CourtAssignment, RotationRound } from "./rotation";

export type MatchTeam = "A" | "B";
export type MatchStatus = "pending" | "completed";

export type MatchResult = {
  matchId: string;
  activityId?: string;
  generation?: string;
  roundNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  courtNumber: 1 | 2 | 3;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
  teamAScore: number | null;
  teamBScore: number | null;
  winnerTeam: MatchTeam | null;
  loserTeam: MatchTeam | null;
  status: MatchStatus;
  completedAt: string | null;
};

export type ScoreValidation =
  | { valid: true; teamAScore: number; teamBScore: number }
  | { valid: false; error: string };

export function getMatchId(roundNumber: number, courtNumber: number) {
  return `round-${roundNumber}-court-${courtNumber}`;
}

export function createPendingMatchResult(round: RotationRound, court: CourtAssignment): MatchResult {
  const teamSize = court.players.length === 2 ? 1 : 2;
  return {
    matchId: getMatchId(round.roundNumber, court.courtNumber),
    roundNumber: round.roundNumber,
    courtNumber: court.courtNumber,
    teamAPlayerIds: court.players.slice(0, teamSize).map((player) => player.id),
    teamBPlayerIds: court.players.slice(teamSize, teamSize * 2).map((player) => player.id),
    teamAScore: null,
    teamBScore: null,
    winnerTeam: null,
    loserTeam: null,
    status: "pending",
    completedAt: null,
  };
}

export function validateScoreInputs(teamAInput: string, teamBInput: string): ScoreValidation {
  const a = teamAInput.trim();
  const b = teamBInput.trim();
  if (!a || !b) return { valid: false, error: "請輸入兩隊比分。" };
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return { valid: false, error: "比分必須為整數。" };
  const teamAScore = Number(a);
  const teamBScore = Number(b);
  if (!Number.isSafeInteger(teamAScore) || !Number.isSafeInteger(teamBScore)) return { valid: false, error: "比分必須為有效整數。" };
  if (teamAScore < 0 || teamBScore < 0) return { valid: false, error: "比分不可小於 0。" };
  if (teamAScore === teamBScore) return { valid: false, error: "兩隊比分不可相同。" };
  return { valid: true, teamAScore, teamBScore };
}

export function completeMatchResult(
  pending: MatchResult,
  teamAInput: string,
  teamBInput: string,
  completedAt = new Date().toISOString(),
): MatchResult | { error: string } {
  if (pending.status === "completed") return pending;
  const validation = validateScoreInputs(teamAInput, teamBInput);
  if (!validation.valid) return validation;
  const winnerTeam: MatchTeam = validation.teamAScore > validation.teamBScore ? "A" : "B";
  return {
    ...pending,
    teamAScore: validation.teamAScore,
    teamBScore: validation.teamBScore,
    winnerTeam,
    loserTeam: winnerTeam === "A" ? "B" : "A",
    status: "completed",
    completedAt,
  };
}

export function isRoundComplete(matchResults: MatchResult[], roundNumber: number, courtCount: number) {
  return Array.from({ length: courtCount }, (_, index) => getMatchId(roundNumber, index + 1))
    .every((matchId) => matchResults.some((result) => result.matchId === matchId && result.status === "completed"));
}

export function mergeMatchResult(matchResults: MatchResult[], nextResult: MatchResult) {
  const existingIndex = matchResults.findIndex((result) => result.matchId === nextResult.matchId);
  if (existingIndex < 0) return [...matchResults, nextResult];
  return matchResults.map((result, index) => (index === existingIndex ? nextResult : result));
}

export function matchesCourt(result: MatchResult, round: RotationRound, court: CourtAssignment) {
  const teamSize = court.players.length === 2 ? 1 : 2;
  return result.matchId === getMatchId(round.roundNumber, court.courtNumber)
    && result.roundNumber === round.roundNumber && result.courtNumber === court.courtNumber
    && JSON.stringify(result.teamAPlayerIds) === JSON.stringify(court.players.slice(0, teamSize).map((p) => p.id))
    && JSON.stringify(result.teamBPlayerIds) === JSON.stringify(court.players.slice(teamSize, teamSize * 2).map((p) => p.id));
}
export function isValidMatchResult(result: MatchResult) {
  const isSingles = result?.teamAPlayerIds?.length === 1 && result?.teamBPlayerIds?.length === 1;
  const isDoubles = result?.teamAPlayerIds?.length === 2 && result?.teamBPlayerIds?.length === 2;
  if (!result || !Array.isArray(result.teamAPlayerIds) || !Array.isArray(result.teamBPlayerIds) || (!isSingles && !isDoubles) || new Set([...result.teamAPlayerIds, ...result.teamBPlayerIds]).size !== (isSingles ? 2 : 4)) return false;
  if (result.status === "pending") return result.teamAScore === null && result.teamBScore === null && result.winnerTeam === null && result.loserTeam === null && result.completedAt === null;
  if (result.status !== "completed" || !Number.isSafeInteger(result.teamAScore) || !Number.isSafeInteger(result.teamBScore) || result.teamAScore! < 0 || result.teamBScore! < 0 || result.teamAScore === result.teamBScore || typeof result.completedAt !== "string" || !Number.isFinite(Date.parse(result.completedAt))) return false;
  const winner = result.teamAScore! > result.teamBScore! ? "A" : "B";
  return result.winnerTeam === winner && result.loserTeam === (winner === "A" ? "B" : "A");
}
export function isScheduleRoundComplete(results: MatchResult[], round: RotationRound) {
  return round.courts.every((court) => results.some((r) => matchesCourt(r, round, court) && isValidMatchResult(r) && r.status === "completed"));
}
