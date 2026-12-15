import type { ActivitySessionState, ActivityEndChoice, CompletedActivitySummary } from "./activity-session";
import type { Player } from "./grouping";
import type { PersistenceAdapter } from "./persistence-adapter";
import { PersistenceFormatError, ACTIVITY_SESSION_STORAGE_KEY } from "./persistence-adapter";
import { appendVerified, canonicalJson, verifiedWrite } from "./durable-storage";

export const MVP_JOURNAL_KEY = "picklesmart.mvp.completion-journal.v1";
export type ActivityHistoryRecord = {
  activityId: string;
  operationId: string;
  generation: string;
  completedAt: string;
  players: Player[];
  summary: CompletedActivitySummary;
  groupingEvidence: ActivitySessionState["groupingEvidence"];
};
export type CompletionAttempt = {
  operationId: string;
  status: "PREPARED" | "COMMITTED";
  choice: ActivityEndChoice;
  source: ActivitySessionState;
  target: ActivitySessionState;
  record: ActivityHistoryRecord;
};

/** Each independent source is read back in full. No cross-key atomicity is claimed. */
export async function persistCompletion(adapter: PersistenceAdapter, attempt: CompletionAttempt): Promise<void> {
  const current = await adapter.read<CompletionAttempt>(MVP_JOURNAL_KEY);
  if (current?.data.operationId === attempt.operationId && canonicalJson(current.data.record) !== canonicalJson(attempt.record)) {
    throw new PersistenceFormatError("同一 operationId 的完成內容衝突，需人工核查。");
  }
  if (current?.data.operationId !== attempt.operationId && current?.data.status === "PREPARED") {
    throw new PersistenceFormatError("上一筆完成作業尚未核查；不得開始另一筆。");
  }
  if (current?.data.operationId !== attempt.operationId || current.data.status !== "COMMITTED") {
    await verifiedWrite(adapter, MVP_JOURNAL_KEY, { ...attempt, status: "PREPARED" });
  }
  const key = `picklesmart.mvp.history.v1.${encodeURIComponent(attempt.operationId)}`;
  const identity = { activityId: attempt.record.activityId, generation: attempt.record.generation, operationId: attempt.operationId };
  await appendVerified(adapter, `${key}.match-result`, { ...identity, results: attempt.record.summary.matchResultsSnapshot });
  await appendVerified(adapter, `${key}.match-history`, { ...identity, results: attempt.record.summary.matchResultsSnapshot });
  await appendVerified(adapter, `${key}.player-history`, { ...identity, players: attempt.record.players });
  await appendVerified(adapter, `${key}.summary`, attempt.record);
  // COMMITTED is durable before clearing the active roster. Never roll it back.
  await verifiedWrite(adapter, MVP_JOURNAL_KEY, { ...attempt, status: "COMMITTED" });
  await verifiedWrite(adapter, ACTIVITY_SESSION_STORAGE_KEY, attempt.target);
}

export async function verifyHistory(adapter: PersistenceAdapter, record: ActivityHistoryRecord) {
  const key = `picklesmart.mvp.history.v1.${encodeURIComponent(record.operationId)}`;
  const identity = { activityId: record.activityId, generation: record.generation, operationId: record.operationId };
  const expected = [
    ["match-result", { ...identity, results: record.summary.matchResultsSnapshot }],
    ["match-history", { ...identity, results: record.summary.matchResultsSnapshot }],
    ["player-history", { ...identity, players: record.players }],
    ["summary", record],
  ] as const;
  for (const [suffix, value] of expected) {
    const actual = await adapter.read(`${key}.${suffix}`);
    if (!actual || canonicalJson(actual.data) !== canonicalJson(value)) throw new PersistenceFormatError("歷史來源遺失或不一致；停止保存，不清除資料。");
  }
}
