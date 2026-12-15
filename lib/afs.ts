import type { Player } from "./grouping";
import type { RotationSchedule } from "./rotation";

export type AfsRuleStatus = "PASS" | "FAIL" | "NOT_EVALUATED";
export type AfsOverallStatus = "AVAILABLE" | "NOT_AVAILABLE";
export type AfsStatisticMethod = "mean" | "median";

export type AfsRuleResult = {
  ruleId: `R${string}`;
  name: string;
  category: "負荷適配" | "輪轉適配" | "公平性適配" | "系統執行適配";
  status: AfsRuleStatus;
  reason: string;
  metrics: Record<string, number | string | boolean | null>;
  evaluated: boolean;
};

export type AfsPairMetric = {
  playerA: string;
  playerB: string;
  count: number;
  rounds: number[];
};

export type AfsMetrics = {
  partnerPairs: AfsPairMetric[];
  opponentPairs: AfsPairMetric[];
  opponentDiversityRate: number | null;
};

export type AfsEvaluationInput = {
  activityId?: string;
  participants?: Player[];
  schedule?: RotationSchedule;
  completedRoundNumbers?: number[];
  rosterConfirmed?: boolean;
  groupingConfirmed?: boolean;
  groupingParticipantIds?: string[];
  activityCompleted?: boolean;
  rpeRule02Threshold?: number;
  overallLoadStatisticMethod?: AfsStatisticMethod;
  partnerRepeatThreshold?: number;
  opponentDiversityThreshold?: number;
};

export type AfsResult = {
  activityId: string | null;
  calculatedAt: string;
  afsScore: number | null;
  status: AfsOverallStatus;
  passCount: number;
  failCount: number;
  notEvaluatedCount: number;
  evaluatedCount: number;
  ruleResults: AfsRuleResult[];
  metrics: AfsMetrics;
};

export function calculateAfs(input: AfsEvaluationInput): AfsResult {
  const metrics: AfsMetrics = {
    partnerPairs: [],
    opponentPairs: [],
    opponentDiversityRate: null,
  };
  const participantCount = input.participants?.length;
  const isSmallGroup = input.schedule?.mode === "small-group";
  const isFormalActivity = participantCount !== undefined && participantCount >= 8 && participantCount <= 16;
  if (isSmallGroup) {
    const rules = [
      ["R01", "參與人數適配", "負荷適配"], ["R02", "個人 RPE 適配", "負荷適配"],
      ["R03", "整體負荷適配", "負荷適配"], ["R04", "每輪上場人數", "輪轉適配"],
      ["R05", "四輪輪轉完整性", "輪轉適配"], ["R06", "休息安排適配", "輪轉適配"],
      ["R07", "個人休息次數平衡", "公平性適配"], ["R08", "搭檔重複控制", "公平性適配"],
      ["R09", "對手多樣性適配", "公平性適配"], ["R10", "分組完整性", "系統執行適配"],
      ["R11", "活動流程完整性", "系統執行適配"], ["R12", "活動順利完成", "系統執行適配"],
    ].map(([id, name, category]) => rule(id as AfsRuleResult["ruleId"], name, category as AfsRuleResult["category"], "NOT_EVALUATED", "小團體賽不適用 AFS 研究指標"));
    return {
      activityId: input.activityId ?? null,
      calculatedAt: new Date().toISOString(),
      afsScore: null,
      status: "NOT_AVAILABLE",
      passCount: 0,
      failCount: 0,
      notEvaluatedCount: rules.length,
      evaluatedCount: 0,
      ruleResults: rules,
      metrics,
    };
  }
  const rules = [
    participantCountRule(input),
    rpeRangeRule(input),
    overallLoadRule(input),
    roundPlayerCountRule(input),
    roundCompletenessRule(input),
    restArrangementRule(input),
    restFairnessRule(input),
    partnerRule(input, metrics),
    opponentRule(input, metrics),
    groupingRule(input),
    workflowRule(input),
    completionRule(input),
  ];
  const passCount = rules.filter((rule) => rule.status === "PASS").length;
  const failCount = rules.filter((rule) => rule.status === "FAIL").length;
  const notEvaluatedCount = rules.length - passCount - failCount;
  const evaluatedCount = passCount + failCount;
  return {
    activityId: input.activityId ?? null,
    calculatedAt: new Date().toISOString(),
    afsScore: evaluatedCount === 0 || !isFormalActivity ? null : Math.round((passCount / evaluatedCount) * 10000) / 100,
    status: evaluatedCount === 0 || !isFormalActivity ? "NOT_AVAILABLE" : "AVAILABLE",
    passCount,
    failCount,
    notEvaluatedCount,
    evaluatedCount,
    ruleResults: rules,
    metrics,
  };
}

function rule(ruleId: AfsRuleResult["ruleId"], name: string, category: AfsRuleResult["category"], status: AfsRuleStatus, reason: string, metrics: AfsRuleResult["metrics"] = {}): AfsRuleResult {
  return { ruleId, name, category, status, reason, metrics, evaluated: status !== "NOT_EVALUATED" };
}

function participantCountRule(input: AfsEvaluationInput) {
  if (!input.participants) return rule("R01", "參與人數適配", "負荷適配", "NOT_EVALUATED", "缺少參與人數資料");
  const count = input.participants.length;
  return rule("R01", "參與人數適配", "負荷適配", count >= 8 && count <= 16 ? "PASS" : "FAIL", count >= 8 && count <= 16 ? "參與人數符合 8–16 人正式範圍" : "參與人數不在 8–16 人正式範圍", { participantCount: count });
}

function rpeRangeRule(input: AfsEvaluationInput) {
  if (!input.participants?.length) return rule("R02", "個人 RPE 適配", "負荷適配", "NOT_EVALUATED", "缺少完整 RPE 資料");
  const values = input.participants.map((player) => player.rpe);
  if (values.some((value) => value === undefined)) return rule("R02", "個人 RPE 適配", "負荷適配", "NOT_EVALUATED", "缺少完整 RPE 資料");
  const within = values.filter((value) => value !== undefined && value >= 11 && value <= 15).length;
  if (input.rpeRule02Threshold === undefined) return rule("R02", "個人 RPE 適配", "負荷適配", "NOT_EVALUATED", "尚未設定研究判定門檻", { participantsWithinResearchRange: within, participantCount: values.length, researchRangeMin: 11, researchRangeMax: 15 });
  const ratio = within / values.length;
  return rule("R02", "個人 RPE 適配", "負荷適配", ratio >= input.rpeRule02Threshold ? "PASS" : "FAIL", `RPE 11–15 比例 ${ratio}`, { participantsWithinResearchRange: within, participantCount: values.length, ratio, threshold: input.rpeRule02Threshold, researchRangeMin: 11, researchRangeMax: 15 });
}

function overallLoadRule(input: AfsEvaluationInput) {
  if (!input.participants?.length) return rule("R03", "整體負荷適配", "負荷適配", "NOT_EVALUATED", "缺少完整 RPE 資料");
  const values = input.participants.map((player) => player.rpe);
  if (values.some((value) => value === undefined)) return rule("R03", "整體負荷適配", "負荷適配", "NOT_EVALUATED", "缺少完整 RPE 資料");
  const numericValues = values.filter((value): value is number => value !== undefined);
  if (!input.overallLoadStatisticMethod) return rule("R03", "整體負荷適配", "負荷適配", "NOT_EVALUATED", "尚未設定正式統計判定方法", { allRpeValues: values.join(","), researchRangeMin: 10, researchRangeMax: 16 });
  const statistic = input.overallLoadStatisticMethod === "mean" ? numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length : median(numericValues);
  const status = statistic >= 10 && statistic <= 16 ? "PASS" : "FAIL";
  return rule("R03", "整體負荷適配", "負荷適配", status, `${input.overallLoadStatisticMethod}=${statistic}`, { statistic, statisticMethod: input.overallLoadStatisticMethod, researchRangeMin: 10, researchRangeMax: 16 });
}

function roundPlayerCountRule(input: AfsEvaluationInput) {
  if (!input.participants || !input.schedule) return rule("R04", "每輪上場人數", "輪轉適配", "NOT_EVALUATED", "缺少完整輪轉資料");
  const count = input.participants.length;
  const expectedCourts = count <= 11 ? 2 : 3;
  const expectedActive = count <= 11 ? 8 : 12;
  const valid = input.schedule.rounds.length === 4 && input.schedule.rounds.every((round) => round.courts.length === expectedCourts && round.courts.every((court) => court.players.length === 4) && round.courts.flatMap((court) => court.players).length === expectedActive);
  return rule("R04", "每輪上場人數", "輪轉適配", valid ? "PASS" : "FAIL", valid ? "每輪球場與上場人數符合正式規則" : "每輪球場或上場人數不符合正式規則", { expectedCourts, expectedActive });
}

function roundCompletenessRule(input: AfsEvaluationInput) {
  if (!input.completedRoundNumbers) return rule("R05", "四輪輪轉完整性", "輪轉適配", "NOT_EVALUATED", "缺少 round completion data");
  const valid = [1, 2, 3, 4].every((round) => input.completedRoundNumbers?.includes(round));
  return rule("R05", "四輪輪轉完整性", "輪轉適配", valid ? "PASS" : "FAIL", valid ? "四輪全部完成" : "四輪尚未全部完成");
}

function restArrangementRule(input: AfsEvaluationInput) {
  if (!input.schedule) return rule("R06", "休息安排適配", "輪轉適配", "NOT_EVALUATED", "缺少完整輪轉資料");
  const resting = input.schedule.rounds.map((round) => new Set((round.restingPlayers ?? []).map((player) => player.id)));
  const noConsecutive = resting.slice(1).every((current, index) => [...current].every((id) => !resting[index].has(id)));
  const previousReturn = resting.slice(1).every((current, index) => [...resting[index]].every((id) => !current.has(id)));
  return rule("R06", "休息安排適配", "輪轉適配", noConsecutive && previousReturn ? "PASS" : "FAIL", noConsecutive && previousReturn ? "無連續輪休且前輪輪休者已回場" : "休息安排違反輪轉條件");
}

function restFairnessRule(input: AfsEvaluationInput) {
  if (!input.schedule || !input.participants) return rule("R07", "個人休息次數平衡", "公平性適配", "NOT_EVALUATED", "缺少完整輪轉資料");
  const counts = new Map(input.participants.map((player) => [player.id, 0]));
  input.schedule.rounds.forEach((round) => (round.restingPlayers ?? []).forEach((player) => counts.set(player.id, (counts.get(player.id) ?? 0) + 1)));
  const values = [...counts.values()];
  const balanced = values.length > 0 && Math.max(...values) - Math.min(...values) <= 1;
  return rule("R07", "個人休息次數平衡", "公平性適配", balanced ? "PASS" : "FAIL", balanced ? "休息次數差異不超過 1" : "休息次數未符合目前公平性規則", { minRestCount: Math.min(...values), maxRestCount: Math.max(...values) });
}

function partnerRule(input: AfsEvaluationInput, metrics: AfsMetrics) {
  if (!input.schedule) return rule("R08", "搭檔重複控制", "公平性適配", "NOT_EVALUATED", "缺少搭檔配對資料");
  metrics.partnerPairs = countPairs(input.schedule, false);
  const maxPartnerRepeatCount = metrics.partnerPairs.reduce((max, pair) => Math.max(max, pair.count), 0);
  if (input.partnerRepeatThreshold === undefined) {
    return rule("R08", "搭檔重複控制", "公平性適配", "NOT_EVALUATED", "尚未設定正式搭檔重複門檻", { pairCount: metrics.partnerPairs.length, maxPartnerRepeatCount });
  }
  const status = maxPartnerRepeatCount <= input.partnerRepeatThreshold ? "PASS" : "FAIL";
  return rule("R08", "搭檔重複控制", "公平性適配", status, `最大搭檔重複次數 ${maxPartnerRepeatCount}`, { pairCount: metrics.partnerPairs.length, maxPartnerRepeatCount, threshold: input.partnerRepeatThreshold });
}

function opponentRule(input: AfsEvaluationInput, metrics: AfsMetrics) {
  if (!input.schedule) return rule("R09", "對手多樣性適配", "公平性適配", "NOT_EVALUATED", "缺少對手配對資料");
  if (input.schedule.mode === "singles") {
    metrics.opponentPairs = [];
    metrics.opponentDiversityRate = null;
    return rule("R09", "對手多樣性適配", "公平性適配", "NOT_EVALUATED", "1v1 單場不適用雙打對手多樣性指標");
  }
  metrics.opponentPairs = countPairs(input.schedule, true);
  const allPossible = new Set(input.schedule.rounds.flatMap((round) => round.courts.flatMap((court) => court.players.map((player) => player.id)))).size;
  const distinct = metrics.opponentPairs.filter((pair) => pair.count > 0).length;
  metrics.opponentDiversityRate = allPossible > 1 ? distinct / ((allPossible * (allPossible - 1)) / 2) : null;
  if (input.opponentDiversityThreshold === undefined) return rule("R09", "對手多樣性適配", "公平性適配", "NOT_EVALUATED", "尚未設定正式 ODR threshold", { opponentPairCount: metrics.opponentPairs.length, distinctOpponentPairs: distinct, opponentDiversityRate: metrics.opponentDiversityRate });
  const status = (metrics.opponentDiversityRate ?? 0) >= input.opponentDiversityThreshold ? "PASS" : "FAIL";
  return rule("R09", "對手多樣性適配", "公平性適配", status, `ODR=${metrics.opponentDiversityRate}`, { opponentDiversityRate: metrics.opponentDiversityRate, threshold: input.opponentDiversityThreshold });
}

function groupingRule(input: AfsEvaluationInput) {
  if (!input.participants || input.groupingParticipantIds === undefined) return rule("R10", "分組完整性", "系統執行適配", "NOT_EVALUATED", "缺少分組資料");
  const grouped = new Set(input.groupingParticipantIds);
  const valid = input.participants.every((player) => grouped.has(player.id));
  return rule("R10", "分組完整性", "系統執行適配", valid ? "PASS" : "FAIL", valid ? "所有正式參與者都有分組" : "有正式參與者沒有分組");
}

function workflowRule(input: AfsEvaluationInput) {
  if (input.rosterConfirmed === undefined || input.groupingConfirmed === undefined || !input.completedRoundNumbers) return rule("R11", "活動流程完整性", "系統執行適配", "NOT_EVALUATED", "缺少必要活動流程資料");
  if (input.schedule?.mode === "singles") return rule("R11", "活動流程完整性", "系統執行適配", "NOT_EVALUATED", "1v1 單場不適用四輪流程指標");
  const valid = input.rosterConfirmed && input.groupingConfirmed && [1, 2, 3, 4].every((round) => input.completedRoundNumbers?.includes(round));
  return rule("R11", "活動流程完整性", "系統執行適配", valid ? "PASS" : "FAIL", valid ? "今日名單、分組與四輪流程完整" : "活動流程尚未完整");
}

function completionRule(input: AfsEvaluationInput) {
  if (input.activityCompleted === undefined || !input.completedRoundNumbers) return rule("R12", "活動順利完成", "系統執行適配", "NOT_EVALUATED", "缺少活動完成資料");
  if (input.schedule?.mode === "singles") return rule("R12", "活動順利完成", "系統執行適配", "NOT_EVALUATED", "1v1 單場不適用四輪活動完成指標");
  const valid = input.activityCompleted && [1, 2, 3, 4].every((round) => input.completedRoundNumbers?.includes(round));
  return rule("R12", "活動順利完成", "系統執行適配", valid ? "PASS" : "FAIL", valid ? "四輪活動與活動完成狀態皆已完成" : "活動未完整完成");
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function countPairs(schedule: RotationSchedule, opponents: boolean): AfsPairMetric[] {
  const pairs = new Map<string, AfsPairMetric>();
  schedule.rounds.forEach((round) => round.courts.forEach((court) => {
    const teams = opponents && court.players.length === 4 ? [[court.players[0], court.players[1]], [court.players[2], court.players[3]]] : [court.players];
    if (opponents) {
      const [firstTeam, secondTeam] = teams;
      if (!secondTeam) return;
      firstTeam.forEach((first) => secondTeam.forEach((second) => addPair(pairs, first.id, second.id, round.roundNumber)));
    } else {
      court.players.forEach((first, index) => court.players.slice(index + 1).forEach((second) => addPair(pairs, first.id, second.id, round.roundNumber)));
    }
  }));
  return [...pairs.values()];
}

function addPair(pairs: Map<string, AfsPairMetric>, first: string, second: string, round: number) {
  const [playerA, playerB] = [first, second].sort();
  const key = `${playerA}:${playerB}`;
  const existing = pairs.get(key);
  if (existing) { existing.count += 1; existing.rounds.push(round); return; }
  pairs.set(key, { playerA, playerB, count: 1, rounds: [round] });
}
