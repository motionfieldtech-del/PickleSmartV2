import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";

import { classifyActivityLoad } from "./activity-load";
import { calculateAfs, type AfsResult } from "./afs";
import type { GroupingResult, Player } from "./grouping";
import { SMALL_GROUP_RULES, type RotationSchedule } from "./rotation";
import {
  createPendingMatchResult,
  isValidMatchResult,
  matchesCourt,
  isScheduleRoundComplete,
  type MatchResult,
} from "./match-results";
import {
  createResearchActivity,
  type ResearchActivity,
  type ResearchActivityInput,
} from "./research-types";
import * as Crypto from "expo-crypto";
import {
  canonicalJson,
  DurableWriteQueue,
  verifiedWrite,
  appendVerified,
} from "./durable-storage";
import {
  MVP_JOURNAL_KEY,
  persistCompletion,
  verifyHistory,
  type ActivityHistoryRecord,
  type CompletionAttempt,
} from "./mvp-history";
import {
  ACTIVITY_SESSION_STORAGE_KEY,
  localPersistenceAdapter,
  type PersistenceAdapter,
  PersistenceFormatError,
} from "./persistence-adapter";

export type NewPlayerDetails = Pick<Player, "name" | "skillLevel" | "gender">;
export type ActivityEndChoice = "keep" | "delete-new";
export type CompletedActivitySummary = {
  participantCount: number;
  completedRoundCount: number;
  competitionType?: "singles" | "small-group" | "doubles-rotation";
  groupingCompleted: boolean;
  status: "已完成";
  afsResult: AfsResult;
  /** Completed activity result snapshot retained after active-session reset. */
  matchResultsSnapshot: MatchResult[];
  rotationScheduleSnapshot: RotationSchedule | null;
};

export type GroupingEvidence = {
  snapshotId: string;
  revision: number;
  digest: string;
  result: GroupingResult;
  restingPlayers: Player[];
};
export type RotationEvidence = {
  snapshotId: string;
  generation: string;
  groupingDigest: string;
  digest: string;
};
export type ActivitySessionState = {
  activityId: string;
  activityDate: string;
  activityName: string;
  completedActivities: ActivityHistoryRecord[];
  groupingEvidence: GroupingEvidence | null;
  rotationEvidence: RotationEvidence | null;
  /** 本機球友資料庫；只保存正式真實球友，絕不含示範 NPC。 */
  savedPlayers: Player[];
  /** 本次正式活動參加者；首頁、正式分組與輪轉唯一讀取此清單。 */
  todayPlayers: Player[];
  /** 本次由「我要參加」建立的真實球友 ID；刪除操作只會使用此清單。 */
  newPlayerThisSessionIds: string[];
  checkedInPlayerIds: string[];
  rosterConfirmed: boolean;
  groupingConfirmed: boolean;
  completedRoundNumbers: number[];
  workflowStarted: boolean;
  restingPlayerId: string | null;
  completedActivitySummary: CompletedActivitySummary | null;
  completedResearchActivity: ResearchActivity | null;
  researchActivityConfig: ResearchActivityInput | null;
  groupingParticipantIds: string[] | null;
  rotationSchedule: RotationSchedule | null;
  matchResults: MatchResult[];
};

export type RosterConfirmationGuardMessage = {
  title: "尚未完成今日確認";
  message: "請先完成今日名單確認，才能進入下一步。";
  actionLabel: "返回今日名單";
};

/** 今日名單確認是正式流程前進的唯一條件；不以報到、RPE 或分組狀態替代。 */
export function canProceedAfterRosterConfirmation(
  session: Pick<ActivitySessionState, "rosterConfirmed">,
): boolean {
  return session.rosterConfirmed === true;
}

/** 集中管理今日名單尚未確認時的使用者提示。 */
export function getRosterConfirmationGuardMessage(): RosterConfirmationGuardMessage {
  return {
    title: "尚未完成今日確認",
    message: "請先完成今日名單確認，才能進入下一步。",
    actionLabel: "返回今日名單",
  };
}

/** 正式活動只由真實球友建立；不會載入任何示範 NPC。 */
export function createInitialActivitySession(
  initialPlayers: Player[] = [],
  savedPlayers: Player[] = [],
): ActivitySessionState {
  return {
    activityId: `activity-${Crypto.randomUUID()}`,
    activityDate: new Date().toISOString().slice(0, 10),
    activityName: "社區匹克球活動",
    completedActivities: [],
    groupingEvidence: null,
    rotationEvidence: null,
    savedPlayers: savedPlayers.map((player) => ({ ...player })),
    todayPlayers: initialPlayers.map((player) => ({ ...player })),
    newPlayerThisSessionIds: [],
    checkedInPlayerIds: [],
    rosterConfirmed: false,
    groupingConfirmed: false,
    completedRoundNumbers: [],
    workflowStarted: false,
    restingPlayerId: null,
    completedActivitySummary: null,
    completedResearchActivity: null,
    researchActivityConfig: null,
    groupingParticipantIds: null,
    rotationSchedule: null,
    matchResults: [],
  };
}

export const initialActivitySession: ActivitySessionState =
  createInitialActivitySession();

function isOfficialPlayer(value: unknown): value is Player {
  if (!value || typeof value !== "object") {
    return false;
  }
  const player = value as Partial<Player>;
  return (
    typeof player.id === "string" &&
    !player.id.startsWith("demo-") &&
    typeof player.name === "string" &&
    typeof player.skillLevel === "number" &&
    (player.gender === "男" || player.gender === "女") &&
    player.status === "已報到" &&
    typeof player.previousGroup === "string"
  );
}

function normalizePlayerActivityLoad(player: Player): Player {
  if (
    typeof player.rpe === "number" &&
    Number.isInteger(player.rpe) &&
    player.rpe >= 6 &&
    player.rpe <= 20
  ) {
    return {
      ...player,
      rpe: player.rpe,
      activityLoadLevel: classifyActivityLoad(player.rpe).loadLevel,
    };
  }

  const {
    rpe: _rpe,
    activityLoadLevel: _activityLoadLevel,
    ...withoutActivityLoad
  } = player;
  return withoutActivityLoad;
}

function stripPlayerActivityLoad(player: Player): Player {
  const {
    rpe: _rpe,
    activityLoadLevel: _activityLoadLevel,
    ...withoutActivityLoad
  } = player;
  return withoutActivityLoad;
}

/** 名單確認至少需要兩位正式球友已報到；不足時不可保留分組或輪轉進度。 */
function normalizeRosterConfirmation(
  session: ActivitySessionState,
): ActivitySessionState {
  const validTodayPlayerIds = new Set(
    session.todayPlayers.map((player) => player.id),
  );
  const checkedInPlayerIds = session.checkedInPlayerIds.filter((id) =>
    validTodayPlayerIds.has(id),
  );
  const hasMinimumRosterSize = checkedInPlayerIds.length >= 2;

  if (hasMinimumRosterSize) {
    return checkedInPlayerIds.length === session.checkedInPlayerIds.length
      ? session
      : { ...session, checkedInPlayerIds };
  }

  return {
    ...session,
    checkedInPlayerIds,
    rosterConfirmed: false,
    groupingConfirmed: false,
    completedRoundNumbers: [],
    restingPlayerId: null,
  };
}

/** 僅還原正式真實玩家資料；即使儲存內容被污染，也會捨棄示範 NPC。 */
export function restoreActivitySession(value: unknown): ActivitySessionState {
  if (!value || typeof value !== "object") {
    return createInitialActivitySession();
  }
  const stored = value as Partial<ActivitySessionState>;
  const savedPlayers = Array.isArray(stored.savedPlayers)
    ? stored.savedPlayers.filter(isOfficialPlayer).map(stripPlayerActivityLoad)
    : [];
  const todayPlayers = Array.isArray(stored.todayPlayers)
    ? stored.todayPlayers
        .filter(isOfficialPlayer)
        .map(normalizePlayerActivityLoad)
    : [];
  const validTodayPlayerIds = new Set(todayPlayers.map((player) => player.id));
  const checkedInPlayerIds = Array.isArray(stored.checkedInPlayerIds)
    ? stored.checkedInPlayerIds.filter(
        (id): id is string =>
          typeof id === "string" && validTodayPlayerIds.has(id),
      )
    : [];
  const newPlayerThisSessionIds = Array.isArray(stored.newPlayerThisSessionIds)
    ? stored.newPlayerThisSessionIds.filter(
        (id): id is string =>
          typeof id === "string" && validTodayPlayerIds.has(id),
      )
    : [];
  const completedRoundNumbers = Array.isArray(stored.completedRoundNumbers)
    ? stored.completedRoundNumbers.filter(
        (round): round is number =>
          typeof round === "number" && round >= 1 && round <= 7,
      )
    : [];
  const completedActivitySummary =
    stored.completedActivitySummary &&
    typeof stored.completedActivitySummary === "object"
      ? {
          ...(stored.completedActivitySummary as CompletedActivitySummary),
          matchResultsSnapshot: Array.isArray(
            (
              stored.completedActivitySummary as Partial<CompletedActivitySummary>
            ).matchResultsSnapshot,
          )
            ? ((
                stored.completedActivitySummary as Partial<CompletedActivitySummary>
              ).matchResultsSnapshot as MatchResult[])
            : [],
          rotationScheduleSnapshot:
            (
              stored.completedActivitySummary as Partial<CompletedActivitySummary>
            ).rotationScheduleSnapshot ?? null,
        }
      : null;

  return normalizeRosterConfirmation({
    ...stored,
    ...createInitialActivitySession(todayPlayers, savedPlayers),
    activityId: typeof stored.activityId === "string" ? stored.activityId : "",
    activityDate:
      typeof stored.activityDate === "string" ? stored.activityDate : "",
    activityName:
      typeof stored.activityName === "string"
        ? stored.activityName
        : "舊活動（日期未記錄）",
    completedActivities: stored.completedActivities ?? [],
    groupingEvidence: stored.groupingEvidence ?? null,
    rotationEvidence: stored.rotationEvidence ?? null,
    checkedInPlayerIds,
    newPlayerThisSessionIds,
    rosterConfirmed: stored.rosterConfirmed === true,
    groupingConfirmed: stored.groupingConfirmed === true,
    completedRoundNumbers,
    workflowStarted: stored.workflowStarted === true,
    restingPlayerId:
      typeof stored.restingPlayerId === "string" &&
      validTodayPlayerIds.has(stored.restingPlayerId)
        ? stored.restingPlayerId
        : null,
    completedActivitySummary,
    completedResearchActivity:
      stored.completedResearchActivity &&
      typeof stored.completedResearchActivity === "object"
        ? (stored.completedResearchActivity as ResearchActivity)
        : null,
    researchActivityConfig:
      stored.researchActivityConfig &&
      typeof stored.researchActivityConfig === "object"
        ? (stored.researchActivityConfig as ResearchActivityInput)
        : null,
    groupingParticipantIds: Array.isArray(stored.groupingParticipantIds)
      ? stored.groupingParticipantIds.filter(
          (id): id is string =>
            typeof id === "string" && validTodayPlayerIds.has(id),
        )
      : null,
    rotationSchedule:
      stored.rotationSchedule && typeof stored.rotationSchedule === "object"
        ? (stored.rotationSchedule as RotationSchedule)
        : null,
    matchResults: Array.isArray(stored.matchResults)
      ? (stored.matchResults as MatchResult[])
      : [],
  });
}

export function createGuestPlayer(
  existingPlayers: Player[],
  details: NewPlayerDetails,
): Player {
  const sequence = existingPlayers.length + 1;

  return {
    id: `guest-${Crypto.randomUUID()}`,
    name: details.name.trim(),
    skillLevel: details.skillLevel,
    gender: details.gender,
    status: "已報到",
    previousGroup: sequence % 2 === 0 ? "B" : "A",
  };
}

/** 只記錄一次報到，不改變既有 Player 資料結構。 */
export function recordCheckIn(checkedInPlayerIds: string[], playerId: string) {
  return checkedInPlayerIds.includes(playerId)
    ? checkedInPlayerIds
    : [...checkedInPlayerIds, playerId];
}

/** 主持人確認完成本輪後，才能前進到下一輪。 */
export function canEnterNextRound(
  completedRoundNumbers: number[],
  currentRoundNumber: number,
  totalRounds = 4,
) {
  return (
    currentRoundNumber < totalRounds &&
    completedRoundNumbers.includes(currentRoundNumber)
  );
}

export function getNewPlayersThisSession(session: ActivitySessionState) {
  const newPlayerIds = new Set(session.newPlayerThisSessionIds);
  return session.todayPlayers.filter((player) => newPlayerIds.has(player.id));
}

function mergeSavedPlayers(existingPlayers: Player[], playersToKeep: Player[]) {
  const existingIds = new Set(existingPlayers.map((player) => player.id));
  return [
    ...existingPlayers,
    ...playersToKeep
      .filter((player) => !existingIds.has(player.id))
      .map(stripPlayerActivityLoad),
  ];
}

/**
 * 結束正式活動的純資料轉換：今日活動清空；只有本次新增球友可被保留或刪除。
 * savedPlayers 與示範 NPC 沒有任何交集，示範資料永遠不在此函式輸入中。
 */
export function settleCompletedActivity(
  session: ActivitySessionState,
  choice: ActivityEndChoice,
) {
  const newPlayers = getNewPlayersThisSession(session);
  const savedPlayers =
    choice === "keep"
      ? mergeSavedPlayers(session.savedPlayers, newPlayers)
      : session.savedPlayers;
  const researchActivity = session.researchActivityConfig
    ? createResearchActivity(session.researchActivityConfig)
    : null;
  const summary: CompletedActivitySummary = {
    participantCount: session.todayPlayers.length,
    completedRoundCount: session.completedRoundNumbers.length,
    competitionType:
      session.rotationSchedule?.mode === "singles"
        ? "singles"
        : session.rotationSchedule?.mode === "small-group"
          ? "small-group"
          : "doubles-rotation",
    groupingCompleted: session.groupingConfirmed,
    status: "已完成",
    matchResultsSnapshot: session.matchResults.map((result) => ({
      ...result,
      teamAPlayerIds: [...result.teamAPlayerIds],
      teamBPlayerIds: [...result.teamBPlayerIds],
    })),
    rotationScheduleSnapshot: session.rotationSchedule
      ? (JSON.parse(
          JSON.stringify(session.rotationSchedule),
        ) as RotationSchedule)
      : null,
    afsResult: calculateAfs({
      activityId: researchActivity?.activityId,
      participants: session.todayPlayers.filter((player) =>
        session.checkedInPlayerIds.includes(player.id),
      ),
      schedule: session.rotationSchedule ?? undefined,
      completedRoundNumbers: session.completedRoundNumbers,
      rosterConfirmed: session.rosterConfirmed,
      groupingConfirmed: session.groupingConfirmed,
      groupingParticipantIds: session.groupingParticipantIds ?? undefined,
      activityCompleted: true,
    }),
  };
  const nextSession = createInitialActivitySession([], savedPlayers);

  return {
    nextSession: {
      ...nextSession,
      completedActivities: session.completedActivities,
      completedActivitySummary: summary,
      completedResearchActivity: researchActivity,
    },
    savedPlayers,
    summary,
    removedPlayerIds:
      choice === "delete-new" ? newPlayers.map((player) => player.id) : [],
  };
}

type ActivitySessionContextValue = ActivitySessionState & {
  newPlayersThisSession: Player[];
  beginCheckIn: () => void;
  addGuestPlayer: (details: NewPlayerDetails) => boolean;
  addSavedPlayerToActivity: (playerId: string) => boolean;
  updatePlayer: (playerId: string, details: NewPlayerDetails) => boolean;
  removeParticipant: (playerId: string) => boolean;
  setPlayerRpe: (playerId: string, rpe: number) => boolean;
  checkInPlayer: (playerId: string) => void;
  confirmRoster: () => void;
  clearGroupingConfirmation: () => void;
  confirmGrouping: (result?: GroupingResult) => Promise<boolean>;
  selectRestingPlayer: (playerId: string) => void;
  confirmRoundComplete: (roundNumber: number) => void;
  clearRoundProgress: () => void;
  completeActivity: (choice: ActivityEndChoice) => Promise<boolean>;
  configureResearchActivity: (config: ResearchActivityInput) => void;
  setGroupingParticipantIds: (ids: string[]) => void;
  setRotationSchedule: (schedule: RotationSchedule) => Promise<boolean>;
  setMatchResults: (results: MatchResult[]) => void;
  clearMatchResults: () => void;
  clearCompletedActivitySummary: () => void;
  resetWorkflow: () => void;
  setActivityName: (name: string) => void;
  flushPersistence: () => Promise<boolean>;
  retryPersistence: () => Promise<boolean>;
  isSessionRestored: boolean;
  persistenceRecoveryNeeded: boolean;
  persistenceStatus: "loading" | "saving" | "saved" | "error" | "blocked";
  persistenceMessage: string;
};

function validateSummary(value: unknown) {
  if (!value || typeof value !== "object")
    throw new PersistenceFormatError("完成摘要損毀；原件保留。");
  const summary = value as CompletedActivitySummary;
  const mode = summary.rotationScheduleSnapshot?.mode;
  const isSingles = mode === "singles";
  const isSmallGroup = mode === "small-group";
  const expectedSmallGroupRounds = isSmallGroup
    ? SMALL_GROUP_RULES[summary.participantCount as keyof typeof SMALL_GROUP_RULES]?.rounds
    : undefined;
  if (
    !Number.isInteger(summary.participantCount) ||
    (isSingles
      ? summary.participantCount !== 2 || summary.completedRoundCount !== 1
      : isSmallGroup
        ? summary.participantCount < 3 || summary.participantCount > 7 || summary.completedRoundCount !== expectedSmallGroupRounds
        : summary.participantCount < 8 || summary.participantCount > 16 || summary.completedRoundCount !== 4) ||
    summary.status !== "已完成" ||
    summary.groupingCompleted !== true ||
    !summary.afsResult ||
    !Array.isArray(summary.afsResult.ruleResults) ||
    summary.afsResult.ruleResults.some(
      (r) => !r || typeof r.ruleId !== "string" || typeof r.reason !== "string",
    )
  )
    throw new PersistenceFormatError("完成摘要不符合單打、小團體或四輪完成契約；原件保留。");
  if (
    !summary.rotationScheduleSnapshot ||
    !Array.isArray(summary.matchResultsSnapshot)
  )
    throw new PersistenceFormatError("完成摘要缺少排程/比分證據。");
  const first = summary.matchResultsSnapshot[0];
  if (!first?.activityId || !first.generation)
    throw new PersistenceFormatError(
      "舊完成比分缺 generation；不補造或重新配對。",
    );
  validateScheduleResults(
    summary.rotationScheduleSnapshot,
    summary.matchResultsSnapshot,
    first.generation,
    first.activityId,
  );
  if (
    !summary.rotationScheduleSnapshot.rounds.every((r) =>
      isScheduleRoundComplete(summary.matchResultsSnapshot, r),
    )
  )
    throw new PersistenceFormatError("完成摘要存在未完成比賽。");
}

type PersistenceDiagnosticEvent = {
  runId: string;
  stageName: string;
  event: "START" | "COMPLETE" | "ERROR";
  timestamp: string;
  elapsedMs: number;
  operationId?: string;
  persistenceStatus?: ActivitySessionContextValue["persistenceStatus"];
  errorName?: string;
  errorMessage?: string;
  stack?: string;
};

type PersistenceDiagnosticBridge = {
  enabled: true;
  runId?: string;
  emit: (event: PersistenceDiagnosticEvent) => void;
};

declare global {
  var __PICKLESMART_TEST_DIAGNOSTICS__: PersistenceDiagnosticBridge | undefined;
}

function getPersistenceDiagnosticBridge() {
  const bridge = globalThis.__PICKLESMART_TEST_DIAGNOSTICS__;
  return bridge?.enabled === true && typeof bridge.emit === "function"
    ? bridge
    : null;
}

function describeDiagnosticError(error: unknown) {
  if (error instanceof Error)
    return {
      errorName: error.name,
      errorMessage: error.message,
      stack: error.stack,
    };
  return { errorName: "UnknownError", errorMessage: String(error) };
}

function emitPersistenceDiagnostic(
  stageName: string,
  event: PersistenceDiagnosticEvent["event"],
  startedAt: number,
  details: Omit<
    Partial<PersistenceDiagnosticEvent>,
    "stageName" | "event" | "timestamp" | "elapsedMs"
  > = {},
) {
  const bridge = getPersistenceDiagnosticBridge();
  if (!bridge) return;
  try {
    bridge.emit({
      runId: bridge.runId ?? "test-only-runtime-bridge",
      stageName,
      event,
      timestamp: new Date().toISOString(),
      elapsedMs: Math.max(0, Date.now() - startedAt),
      ...details,
    });
  } catch {
    // Diagnostics must never alter the persistence result.
  }
}

async function diagnosticAwait<T>(
  stageName: string,
  operation: () => Promise<T>,
  details: Omit<
    Partial<PersistenceDiagnosticEvent>,
    | "stageName"
    | "event"
    | "timestamp"
    | "elapsedMs"
    | "errorName"
    | "errorMessage"
    | "stack"
  > = {},
) {
  const startedAt = Date.now();
  emitPersistenceDiagnostic(stageName, "START", startedAt, details);
  try {
    const value = await operation();
    emitPersistenceDiagnostic(stageName, "COMPLETE", startedAt, details);
    return value;
  } catch (error) {
    emitPersistenceDiagnostic(stageName, "ERROR", startedAt, {
      ...details,
      ...describeDiagnosticError(error),
    });
    throw error;
  }
}

function diagnosticSync<T>(
  stageName: string,
  operation: () => T,
  details: Omit<
    Partial<PersistenceDiagnosticEvent>,
    | "stageName"
    | "event"
    | "timestamp"
    | "elapsedMs"
    | "errorName"
    | "errorMessage"
    | "stack"
  > = {},
) {
  const startedAt = Date.now();
  emitPersistenceDiagnostic(stageName, "START", startedAt, details);
  try {
    const value = operation();
    emitPersistenceDiagnostic(stageName, "COMPLETE", startedAt, details);
    return value;
  } catch (error) {
    emitPersistenceDiagnostic(stageName, "ERROR", startedAt, {
      ...details,
      ...describeDiagnosticError(error),
    });
    throw error;
  }
}

export function validateStoredSession(
  value: unknown,
): asserts value is ActivitySessionState {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new PersistenceFormatError("活動內容不是物件。");
  const stored = value as ActivitySessionState;
  for (const field of [
    "savedPlayers",
    "todayPlayers",
    "checkedInPlayerIds",
    "newPlayerThisSessionIds",
    "completedRoundNumbers",
  ] as const) {
    if (!Array.isArray(stored[field]))
      throw new PersistenceFormatError(
        `活動缺少 ${field}；保留原件，不自動轉換。`,
      );
  }
  for (const list of [stored.savedPlayers, stored.todayPlayers]) {
    if (
      list.some((p) => !isOfficialPlayer(p)) ||
      new Set(list.map((p) => p.id)).size !== list.length
    )
      throw new PersistenceFormatError("球員資料損毀或 ID 重複。");
  }
  const ids = new Set(stored.todayPlayers.map((p) => p.id));
  for (const list of [
    stored.checkedInPlayerIds,
    stored.newPlayerThisSessionIds,
    stored.groupingParticipantIds ?? [],
  ]) {
    if (
      !Array.isArray(list) ||
      list.some((id) => typeof id !== "string" || !ids.has(id)) ||
      new Set(list).size !== list.length
    )
      throw new PersistenceFormatError("名單參照不完整或重複。");
  }
  if (
    stored.completedRoundNumbers.some(
      (n) => !Number.isInteger(n) || n < 1 || n > 7,
    ) ||
    new Set(stored.completedRoundNumbers).size !==
      stored.completedRoundNumbers.length
  )
    throw new PersistenceFormatError("輪次資料無效。");
  if (stored.groupingConfirmed && !stored.groupingEvidence)
    throw new PersistenceFormatError(
      "LEGACY_UNVERIFIED：舊分組缺快照，保留資料；不得重算或自動解鎖。",
    );
  if (stored.rotationSchedule && !stored.rotationEvidence)
    throw new PersistenceFormatError(
      "舊排程缺 generation 證據；狀態待人工核查，不補造、不重新配對。",
    );
  if (
    stored.matchResults?.length &&
    (!stored.rotationSchedule || !stored.rotationEvidence)
  )
    throw new PersistenceFormatError("比分缺排程身份；不得通過完成或清理。");
  if (stored.rotationSchedule)
    validateScheduleResults(
      stored.rotationSchedule,
      stored.matchResults ?? [],
      stored.rotationEvidence?.generation,
      stored.activityId,
    );
  if (stored.completedActivitySummary)
    validateSummary(stored.completedActivitySummary);
  if (
    stored.completedActivities !== undefined &&
    !Array.isArray(stored.completedActivities)
  )
    throw new PersistenceFormatError("歷史格式無效。");
  for (const record of stored.completedActivities ?? []) {
    if (
      !record ||
      typeof record.activityId !== "string" ||
      typeof record.operationId !== "string" ||
      !record.operationId.startsWith(`${record.activityId}::op_`) ||
      typeof record.generation !== "string" ||
      !Array.isArray(record.players) ||
      record.players.some((p) => !isOfficialPlayer(p)) ||
      new Set(record.players.map((p) => p.id)).size !== record.players.length ||
      !record.groupingEvidence
    )
      throw new PersistenceFormatError("歷史身份或球員資料損毀。");
    validateSummary(record.summary);
    if (
      record.summary.matchResultsSnapshot.some(
        (m) =>
          m.activityId !== record.activityId ||
          m.generation !== record.generation,
      )
    )
      throw new PersistenceFormatError("歷史活動/generation 不一致。");
  }
  if (
    new Set((stored.completedActivities ?? []).map((r) => r.operationId))
      .size !== (stored.completedActivities ?? []).length
  )
    throw new PersistenceFormatError("歷史 operationId 重複。");
}

export function validateScheduleResults(
  schedule: RotationSchedule,
  results: MatchResult[],
  generation?: string,
  activityId?: string,
) {
  if (schedule.mode === "singles") {
    const round = schedule.rounds[0];
    const court = round?.courts[0];
    if (
      schedule.rounds.length !== 1 ||
      !round ||
      round.roundNumber !== 1 ||
      schedule.rounds.some((candidate) => candidate.courts.length !== 1) ||
      !court ||
      court.courtNumber !== 1 ||
      court.players.length !== 2 ||
      !court.players.every(isOfficialPlayer) ||
      new Set(court.players.map((player) => player.id)).size !== 2 ||
      !Array.isArray(results) ||
      new Set(results.map((result) => result.matchId)).size !== results.length
    )
      throw new PersistenceFormatError("1v1 單場排程或比賽格式錯誤。");
    for (const result of results) {
      if (
        !matchesCourt(result, round, court) ||
        result.generation !== generation ||
        result.activityId !== activityId ||
        !isValidMatchResult(result)
      )
        throw new PersistenceFormatError("1v1 比分/隊伍/活動/generation 不一致；禁止重綁。");
    }
    return;
  }
  if (schedule.mode === "small-group") {
    const playerCount = schedule.smallGroupPlayerCount;
    const rule = playerCount ? SMALL_GROUP_RULES[playerCount] : undefined;
    if (!rule || schedule.rounds.length !== rule.rounds || !Array.isArray(results))
      throw new PersistenceFormatError("小團體排程或比賽格式錯誤。");
    const roster = new Set<string>();
    const partners = new Set<string>();
    for (const [index, round] of schedule.rounds.entries()) {
      const court = round.courts[0];
      const all = [...(court?.players ?? []), ...(round.restingPlayers ?? [])];
      const expectedRestingCount = rule.restCount;
      const expectedCourtSize = playerCount === 3 ? 2 : 4;
      if (
        round.roundNumber !== index + 1 ||
        round.courts.length !== 1 ||
        !court ||
        court.courtNumber !== 1 ||
        court.players.length !== expectedCourtSize ||
        (round.restingPlayers ?? []).length !== expectedRestingCount ||
        all.length !== playerCount ||
        all.some((player) => !isOfficialPlayer(player)) ||
        new Set(all.map((player) => player.id)).size !== playerCount
      )
        throw new PersistenceFormatError("小團體上場/輪休名單不完整或互斥條件不符。");
      if (index === 0) all.forEach((player) => roster.add(player.id));
      if (all.length !== roster.size || all.some((player) => !roster.has(player.id)))
        throw new PersistenceFormatError("小團體各輪參與者不一致。");
      if (playerCount >= 4) {
        const pair = court.players.map((player) => player.id);
        for (const [first, second] of [[pair[0], pair[1]], [pair[2], pair[3]]] as const) {
          const key = [first, second].sort().join("-");
          if (partners.has(key)) throw new PersistenceFormatError("同一對雙打隊友不可在活動中重複搭檔。");
          partners.add(key);
        }
      }
    }
    if (new Set(results.map((result) => result.matchId)).size !== results.length)
      throw new PersistenceFormatError("小團體比賽 ID 重複。");
    for (const result of results) {
      const round = schedule.rounds.find((candidate) => candidate.roundNumber === result.roundNumber);
      const court = round?.courts.find((candidate) => candidate.courtNumber === result.courtNumber);
      if (!round || !court || !matchesCourt(result, round, court) || result.generation !== generation || result.activityId !== activityId || !isValidMatchResult(result))
        throw new PersistenceFormatError("小團體比分/隊伍/活動/generation 不一致；禁止重綁。");
    }
    return;
  }
  if (
    !Array.isArray(schedule.rounds) ||
    schedule.rounds.length !== 4 ||
    !Array.isArray(results)
  )
    throw new PersistenceFormatError("排程或比賽格式錯誤。");
  const roster = new Set<string>();
  for (const [i, round] of schedule.rounds.entries()) {
    if (
      round.roundNumber !== i + 1 ||
      !Array.isArray(round.courts) ||
      round.courts.length < 2 ||
      round.courts.length > 3 ||
      (round.restingPlayers !== undefined &&
        !Array.isArray(round.restingPlayers))
    )
      throw new PersistenceFormatError("正式輪轉必須為完整四輪。");
    const all = [
      ...round.courts.flatMap((c) => c.players),
      ...(round.restingPlayers ?? []),
    ];
    if (
      all.some((p) => !isOfficialPlayer(p)) ||
      all.length < 8 ||
      all.length > 16 ||
      new Set(all.map((p) => p.id)).size !== all.length
    )
      throw new PersistenceFormatError("輪轉名單不完整或互斥條件不符。");
    if (i === 0) all.forEach((p) => roster.add(p.id));
    if (all.length !== roster.size || all.some((p) => !roster.has(p.id)))
      throw new PersistenceFormatError("各輪參與者不一致。");
    for (const [j, court] of round.courts.entries()) {
      if (court.courtNumber !== j + 1 || court.players.length !== 4)
        throw new PersistenceFormatError("球場排程無效。");
    }
  }
  if (new Set(results.map((r) => r.matchId)).size !== results.length)
    throw new PersistenceFormatError("比賽 ID 重複。");
  for (const result of results) {
    const round = schedule.rounds.find(
      (r) => r.roundNumber === result.roundNumber,
    );
    const court = round?.courts.find(
      (c) => c.courtNumber === result.courtNumber,
    );
    if (
      !round ||
      !court ||
      !matchesCourt(result, round, court) ||
      result.generation !== generation ||
      result.activityId !== activityId ||
      !isValidMatchResult(result)
    )
      throw new PersistenceFormatError(
        "比分/隊伍/活動/generation 不一致；禁止重綁。",
      );
  }
}

const ActivitySessionContext =
  createContext<ActivitySessionContextValue | null>(null);

export function ActivitySessionProvider({
  children,
  persistenceAdapter = localPersistenceAdapter,
}: PropsWithChildren & { persistenceAdapter?: PersistenceAdapter }) {
  const [session, setSession] = useState<ActivitySessionState>(
    createInitialActivitySession,
  );
  const current = useRef(session);
  const queue = useMemo(
    () => new DurableWriteQueue(persistenceAdapter),
    [persistenceAdapter],
  );
  const [isSessionRestored, setIsSessionRestored] = useState(false);
  const [persistenceRecoveryNeeded, setPersistenceRecoveryNeeded] =
    useState(false);
  const [persistenceStatus, setPersistenceStatus] =
    useState<ActivitySessionContextValue["persistenceStatus"]>("loading");
  const [persistenceMessage, setPersistenceMessage] = useState("");
  const locked = useRef(true);
  const busy = useRef(false);
  const pending = useRef<CompletionAttempt | null>(null);
  const load = useCallback(async () => {
    locked.current = true;
    setPersistenceStatus("loading");
    try {
      const stored = await diagnosticAwait(
        "session.read",
        () =>
          persistenceAdapter.read<ActivitySessionState>(
            ACTIVITY_SESSION_STORAGE_KEY,
          ),
        { persistenceStatus: "loading" },
      );
      if (stored) {
        // Preserve and verify the exact old envelope before permitting any additive saves.
        const originalBackup = await diagnosticAwait(
          "session.original-backup.read",
          () =>
            persistenceAdapter.read(
              "picklesmart.mvp.original-session-backup.v1",
            ),
          { persistenceStatus: "loading" },
        );
        if (!originalBackup) {
          await diagnosticAwait(
            "session.original-backup.write",
            () =>
              appendVerified(
                persistenceAdapter,
                "picklesmart.mvp.original-session-backup.v1",
                stored.data,
              ),
            { persistenceStatus: "loading" },
          );
        }
        diagnosticSync(
          "session.validate",
          () => validateStoredSession(stored.data),
          { persistenceStatus: "loading" },
        );
        const restored = diagnosticSync(
          "session.restore",
          () => restoreActivitySession(stored.data),
          { persistenceStatus: "loading" },
        );
        current.current = restored;
        setSession(restored);
        for (const record of restored.completedActivities) {
          await diagnosticAwait(
            "player-history.read-back",
            () => verifyHistory(persistenceAdapter, record),
            { operationId: record.operationId, persistenceStatus: "loading" },
          );
        }
        if (restored.groupingEvidence) {
          const digest = await diagnosticAwait(
            "grouping-snapshot.digest",
            () =>
              Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                canonicalJson({
                  result: restored.groupingEvidence!.result,
                  restingPlayers: restored.groupingEvidence!.restingPlayers,
                }),
              ),
            { persistenceStatus: "loading" },
          );
          if (digest !== restored.groupingEvidence.digest)
            throw new PersistenceFormatError("分組快照 digest 不符。");
          const original = await diagnosticAwait(
            "grouping-snapshot.reference-read",
            () =>
              persistenceAdapter.read(
                `picklesmart.mvp.grouping.${restored.groupingEvidence!.snapshotId}`,
              ),
            { persistenceStatus: "loading" },
          );
          if (
            !original ||
            canonicalJson(original.data) !==
              canonicalJson(restored.groupingEvidence)
          )
            throw new PersistenceFormatError(
              "分組不可變原件或 reference 不一致。",
            );
        }
        if (restored.rotationEvidence && restored.rotationSchedule) {
          const digest = await diagnosticAwait(
            "rotation-snapshot.digest",
            () =>
              Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                canonicalJson(restored.rotationSchedule!),
              ),
            { persistenceStatus: "loading" },
          );
          if (
            digest !== restored.rotationEvidence.digest ||
            restored.rotationEvidence.groupingDigest !==
              restored.groupingEvidence?.digest
          )
            throw new PersistenceFormatError("排程或分組關聯 digest 不符。");
          const original = await diagnosticAwait(
            "rotation-snapshot.reference-read",
            () =>
              persistenceAdapter.read(
                `picklesmart.mvp.rotation.${restored.rotationEvidence!.snapshotId}`,
              ),
            { persistenceStatus: "loading" },
          );
          if (
            !original ||
            canonicalJson(original.data) !==
              canonicalJson({
                ...restored.rotationEvidence,
                schedule: restored.rotationSchedule,
              })
          )
            throw new PersistenceFormatError(
              "排程不可變原件或 reference 不一致。",
            );
        }
      }
      const journal = await diagnosticAwait(
        "completion-journal.read",
        () => persistenceAdapter.read<CompletionAttempt>(MVP_JOURNAL_KEY),
        { persistenceStatus: "loading" },
      );
      if (
        journal &&
        (journal.data.status !== "COMMITTED" ||
          canonicalJson(journal.data.target) !== canonicalJson(current.current))
      ) {
        // A later successfully saved active session may differ from an already completed target.
        const completed = current.current.completedActivities.some(
          (r) => r.operationId === journal.data.operationId,
        );
        if (journal.data.status !== "COMMITTED" || !completed) {
          pending.current = journal.data;
          throw new PersistenceFormatError(
            "完成作業部分寫入；名單未清理。請明確重試同一 operationId。",
          );
        }
      }
      diagnosticSync(
        "load.status-transition",
        () => {
          setPersistenceRecoveryNeeded(false);
          locked.current = false;
          setPersistenceStatus("saved");
          setPersistenceMessage("本機資料已讀回；無自動清除或跨日重置。");
        },
        { persistenceStatus: "saved" },
      );
    } catch (error) {
      diagnosticSync(
        "load.status-transition",
        () => {
          setPersistenceRecoveryNeeded(true);
          setPersistenceStatus("blocked");
          setPersistenceMessage(
            error instanceof Error ? error.message : "讀取失敗；原件保留。",
          );
        },
        { persistenceStatus: "blocked", ...describeDiagnosticError(error) },
      );
    } finally {
      setIsSessionRestored(true);
    }
  }, [persistenceAdapter]);
  useEffect(() => {
    void load();
  }, [load]);

  const update = useCallback(
    (transform: (s: ActivitySessionState) => ActivitySessionState) => {
      if (locked.current || busy.current) return false;
      const next = transform(current.current);
      if (next === current.current) return false;
      current.current = next;
      setSession(next);
      setPersistenceStatus("saving");
      void queue
        .enqueue(ACTIVITY_SESSION_STORAGE_KEY, next)
        .then(() => {
          if (current.current === next) {
            setPersistenceStatus("saved");
            setPersistenceMessage("保存及讀回驗證成功。");
          }
        })
        .catch((error: unknown) => {
          locked.current = true;
          setPersistenceStatus("error");
          setPersistenceMessage(
            error instanceof Error
              ? error.message
              : "保存失敗；請重試，勿清除資料。",
          );
        });
      return true;
    },
    [queue],
  );
  const flushPersistence = useCallback(async () => {
    try {
      await queue.idle();
      return !locked.current;
    } catch {
      return false;
    }
  }, [queue]);
  const completeActivity = useCallback(
    async (choice: ActivityEndChoice) => {
      if (busy.current || (locked.current && !pending.current)) return false;
      const active = current.current;
      if (
        !pending.current &&
        active.rotationSchedule &&
        !active.rotationSchedule.rounds.every((round) =>
          isScheduleRoundComplete(active.matchResults, round),
        )
      ) {
        setPersistenceStatus("error");
        setPersistenceMessage("仍有比分未完成；請先輸入並保存每場比分。");
        return false;
      }
      busy.current = true;
      try {
        if (!pending.current) {
          await queue.idle();
          const source = current.current;
          const isSingles = source.rotationSchedule?.mode === "singles";
          const isSmallGroup = source.rotationSchedule?.mode === "small-group";
          const expectedRoundCount = isSingles
            ? 1
            : isSmallGroup
              ? SMALL_GROUP_RULES[source.todayPlayers.length as keyof typeof SMALL_GROUP_RULES]?.rounds
              : 4;
          if (
            !source.groupingConfirmed ||
            !source.groupingEvidence ||
            !source.rotationSchedule ||
            !source.rotationEvidence ||
            source.completedRoundNumbers.length !== expectedRoundCount ||
            (isSingles
              ? source.checkedInPlayerIds.length !== 2
              : isSmallGroup
                ? source.checkedInPlayerIds.length < 3 || source.checkedInPlayerIds.length > 7
                : source.checkedInPlayerIds.length < 8 || source.checkedInPlayerIds.length > 16)
          )
            throw new PersistenceFormatError(
              isSingles
                ? "1v1 正式完成需要 2 位球員、有效分組與單場完整證據。"
                : isSmallGroup
                  ? "小團體正式完成需要 3–7 人、有效分組與規定輪數完整證據。"
                  : "正式完成需要 8–16 人、有效分組與四輪完整證據。",
            );
          validateScheduleResults(
            source.rotationSchedule,
            source.matchResults,
            source.rotationEvidence.generation,
            source.activityId,
          );
          if (
            !source.rotationSchedule.rounds.every((r) =>
              isScheduleRoundComplete(source.matchResults, r),
            )
          )
            throw new PersistenceFormatError("仍有比分未完成；不得清理名單。");
          const settled = settleCompletedActivity(source, choice);
          const operationId = `${source.activityId}::op_${Crypto.randomUUID()}`;
          const record: ActivityHistoryRecord = {
            activityId: source.activityId,
            operationId,
            generation: source.rotationEvidence.generation,
            completedAt: new Date().toISOString(),
            players: JSON.parse(JSON.stringify(source.todayPlayers)),
            summary: settled.summary,
            groupingEvidence: source.groupingEvidence,
          };
          const target = {
            ...settled.nextSession,
            completedActivities: [...source.completedActivities, record],
          };
          pending.current = {
            operationId,
            status: "PREPARED",
            choice,
            source,
            target,
            record,
          };
        }
        const disk = await persistenceAdapter.read<ActivitySessionState>(
          ACTIVITY_SESSION_STORAGE_KEY,
        );
        if (
          !disk ||
          (canonicalJson(disk.data) !== canonicalJson(pending.current.source) &&
            canonicalJson(disk.data) !== canonicalJson(pending.current.target))
        )
          throw new PersistenceFormatError(
            "重試前持久化狀態與 Journal 不符；不得清理或自動解鎖。",
          );
        validateStoredSession(pending.current.source);
        validateStoredSession(pending.current.target);
        const source = pending.current.source;
        const isSingles = source.rotationSchedule?.mode === "singles";
        const isSmallGroup = source.rotationSchedule?.mode === "small-group";
        const expectedRoundCount = isSingles
          ? 1
          : isSmallGroup
            ? SMALL_GROUP_RULES[source.todayPlayers.length as keyof typeof SMALL_GROUP_RULES]?.rounds
            : 4;
        if (
          !source.rotationSchedule ||
          !source.rotationEvidence ||
          source.completedRoundNumbers.length !== expectedRoundCount ||
          !source.rotationSchedule.rounds.every((r) =>
            isScheduleRoundComplete(source.matchResults, r),
          )
        )
          throw new PersistenceFormatError("重試安全核查未通過，禁止清理。");
        if (
          pending.current.operationId !== pending.current.record.operationId ||
          !pending.current.operationId.startsWith(
            `${source.activityId}::op_`,
          ) ||
          pending.current.record.generation !==
            source.rotationEvidence.generation ||
          canonicalJson(pending.current.record.summary.matchResultsSnapshot) !==
            canonicalJson(source.matchResults) ||
          canonicalJson(pending.current.record.players) !==
            canonicalJson(source.todayPlayers)
        )
          throw new PersistenceFormatError(
            "Journal/Candidate/持久化來源不一致，禁止清理。",
          );
        await persistCompletion(persistenceAdapter, pending.current);
        current.current = pending.current.target;
        setSession(current.current);
        pending.current = null;
        locked.current = false;
        setPersistenceRecoveryNeeded(false);
        setPersistenceStatus("saved");
        setPersistenceMessage("四項完成資料各自保存及讀回成功；新活動已建立。");
        return true;
      } catch (error) {
        // 使用者尚未填完比分屬於可修正的活動驗證失敗，不應啟動 Recovery Lock。
        // Journal/storage/read-back 錯誤會在 pending.current 存在時維持 fail-closed。
        if (error instanceof PersistenceFormatError && !pending.current) {
          locked.current = false;
          setPersistenceRecoveryNeeded(false);
          setPersistenceStatus("error");
          setPersistenceMessage(error.message);
          return false;
        }
        locked.current = true;
        setPersistenceRecoveryNeeded(true);
        setPersistenceStatus("blocked");
        setPersistenceMessage(
          error instanceof Error
            ? error.message
            : "完成保存失败；今日名單保留，請重試。",
        );
        return false;
      } finally {
        busy.current = false;
      }
    },
    [persistenceAdapter, queue],
  );
  const retryPersistence = useCallback(async () => {
    if (pending.current) return completeActivity(pending.current.choice);
    if (persistenceRecoveryNeeded) {
      await load();
      return !locked.current;
    }
    try {
      await queue.retry(ACTIVITY_SESSION_STORAGE_KEY, current.current);
      locked.current = false;
      setPersistenceStatus("saved");
      setPersistenceMessage("重試與讀回驗證成功。");
      return true;
    } catch (error) {
      setPersistenceMessage(
        error instanceof Error ? error.message : "重試失敗；資料保留。",
      );
      return false;
    }
  }, [completeActivity, load, persistenceRecoveryNeeded, queue]);
  const beginCheckIn = useCallback(() => {
    update((s) => ({
      ...s,
      activityId: s.activityId || `activity-${Crypto.randomUUID()}`,
      activityDate: s.activityDate || new Date().toISOString().slice(0, 10),
      workflowStarted: true,
      completedActivitySummary: null,
    }));
  }, [update]);
  const addGuestPlayer = useCallback(
    (details: NewPlayerDetails) => {
      if (
        !details.name.trim() ||
        !Number.isFinite(details.skillLevel) ||
        details.skillLevel < 1 ||
        details.skillLevel > 5 ||
        current.current.rosterConfirmed
      )
        return false;
      const normalized = details.name.replace(/\s/g, "").toLocaleLowerCase();
      if (
        [...current.current.savedPlayers, ...current.current.todayPlayers].some(
          (p) => p.name.replace(/\s/g, "").toLocaleLowerCase() === normalized,
        )
      )
        return false;
      return update((s) => {
        const player = createGuestPlayer(
          [...s.savedPlayers, ...s.todayPlayers],
          details,
        );
        return {
          ...s,
          activityId: s.activityId || `activity-${Crypto.randomUUID()}`,
          activityDate: s.activityDate || new Date().toISOString().slice(0, 10),
          todayPlayers: [...s.todayPlayers, player],
          newPlayerThisSessionIds: recordCheckIn(
            s.newPlayerThisSessionIds,
            player.id,
          ),
          checkedInPlayerIds: recordCheckIn(s.checkedInPlayerIds, player.id),
          workflowStarted: true,
          completedActivitySummary: null,
        };
      });
    },
    [update],
  );
  const addSavedPlayerToActivity = useCallback(
    (id: string) => {
      const s = current.current;
      const player = s.savedPlayers.find((p) => p.id === id);
      if (
        s.rosterConfirmed ||
        !player ||
        s.todayPlayers.some((p) => p.id === id)
      )
        return false;
      return update((s) => ({
        ...s,
        activityId: s.activityId || `activity-${Crypto.randomUUID()}`,
        activityDate: s.activityDate || new Date().toISOString().slice(0, 10),
        todayPlayers: [...s.todayPlayers, { ...player }],
        checkedInPlayerIds: recordCheckIn(s.checkedInPlayerIds, id),
        workflowStarted: true,
        completedActivitySummary: null,
      }));
    },
    [update],
  );
  const updatePlayer = useCallback(
    (id: string, details: NewPlayerDetails) => {
      const s = current.current;
      if (
        s.rosterConfirmed ||
        !details.name.trim() ||
        !Number.isFinite(details.skillLevel) ||
        details.skillLevel < 1 ||
        details.skillLevel > 5 ||
        ![...s.savedPlayers, ...s.todayPlayers].some((p) => p.id === id)
      )
        return false;
      if (
        [...s.savedPlayers, ...s.todayPlayers].some(
          (p) =>
            p.id !== id &&
            p.name.replace(/\s/g, "").toLowerCase() ===
              details.name.replace(/\s/g, "").toLowerCase(),
        )
      )
        return false;
      const edit = (p: Player) =>
        p.id === id ? { ...p, ...details, name: details.name.trim() } : p;
      return update((s) => ({
        ...s,
        savedPlayers: s.savedPlayers.map(edit),
        todayPlayers: s.todayPlayers.map(edit),
      }));
    },
    [update],
  );
  const removeParticipant = useCallback(
    (id: string) => {
      if (current.current.rosterConfirmed) return false;
      return update((s) => ({
        ...s,
        todayPlayers: s.todayPlayers.filter((p) => p.id !== id),
        checkedInPlayerIds: s.checkedInPlayerIds.filter((p) => p !== id),
        newPlayerThisSessionIds: s.newPlayerThisSessionIds.filter(
          (p) => p !== id,
        ),
      }));
    },
    [update],
  );
  const setPlayerRpe = useCallback(
    (id: string, rpe: number) => {
      if (
        !Number.isInteger(rpe) ||
        rpe < 6 ||
        rpe > 20 ||
        current.current.groupingConfirmed
      )
        return false;
      return update((s) => ({
        ...s,
        todayPlayers: s.todayPlayers.map((p) =>
          p.id === id
            ? {
                ...p,
                rpe,
                activityLoadLevel: classifyActivityLoad(rpe).loadLevel,
              }
            : p,
        ),
      }));
    },
    [update],
  );
  const checkInPlayer = useCallback(
    (id: string) => {
      if (
        !current.current.rosterConfirmed &&
        current.current.todayPlayers.some((p) => p.id === id)
      )
        update((s) => ({
          ...s,
          checkedInPlayerIds: recordCheckIn(s.checkedInPlayerIds, id),
          workflowStarted: true,
        }));
    },
    [update],
  );
  const confirmRoster = useCallback(() => {
    update((s) => {
      const normalized = normalizeRosterConfirmation(s);
      return normalized.checkedInPlayerIds.length >= 2
        ? { ...normalized, rosterConfirmed: true, workflowStarted: true }
        : normalized;
    });
  }, [update]);
  const clearGroupingConfirmation = useCallback(() => {
    if (!current.current.groupingConfirmed)
      update((s) => ({ ...s, groupingConfirmed: false }));
  }, [update]);
  const confirmGrouping = useCallback(
    async (result?: GroupingResult) => {
      if (
        !result ||
        locked.current ||
        busy.current ||
        current.current.groupingConfirmed
      )
        return false;
      busy.current = true;
      try {
        await queue.idle();
        const s = current.current;
        if (!s.rosterConfirmed)
          throw new PersistenceFormatError("名單尚未確認。");
        if (
          s.todayPlayers
            .filter((p) => s.checkedInPlayerIds.includes(p.id))
            .some((p) => !Number.isInteger(p.rpe) || p.rpe! < 6 || p.rpe! > 20)
        )
          throw new PersistenceFormatError(
            "每位有效報到球員（包含輪休）都須先填寫 RPE 6–20。",
          );
        const members = result.groups.flatMap((g) => g.members);
        const ids = members.map((p) => p.id);
        if (
          new Set(ids).size !== ids.length ||
          ids.some((id) => !s.checkedInPlayerIds.includes(id))
        )
          throw new PersistenceFormatError("A/B 名單不完整或重複。");
        const restingPlayers = s.todayPlayers.filter(
          (p) => s.checkedInPlayerIds.includes(p.id) && !ids.includes(p.id),
        );
        const digest = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          canonicalJson({ result, restingPlayers }),
        );
        const evidence: GroupingEvidence = {
          snapshotId: `${s.activityId}::group_${Crypto.randomUUID()}`,
          revision: 1,
          digest,
          result: JSON.parse(JSON.stringify(result)),
          restingPlayers,
        };
        await appendVerified(
          persistenceAdapter,
          `picklesmart.mvp.grouping.${evidence.snapshotId}`,
          evidence,
        );
        const next = {
          ...s,
          groupingEvidence: evidence,
          groupingConfirmed: true,
          groupingParticipantIds: [...s.checkedInPlayerIds],
          workflowStarted: true,
        };
        await queue.enqueue(ACTIVITY_SESSION_STORAGE_KEY, next);
        current.current = next;
        setSession(next);
        setPersistenceStatus("saved");
        setPersistenceMessage("分組保存及讀回成功。");
        return true;
      } catch (error) {
        locked.current = true;
        setPersistenceStatus("error");
        setPersistenceMessage(
          error instanceof Error ? error.message : "分組保存失敗。",
        );
        return false;
      } finally {
        busy.current = false;
      }
    },
    [persistenceAdapter, queue],
  );
  const selectRestingPlayer = useCallback(
    (id: string) => {
      if (!current.current.groupingConfirmed)
        update((s) => ({ ...s, restingPlayerId: id }));
    },
    [update],
  );
  const confirmRoundComplete = useCallback(
    (n: number) => {
      const round = current.current.rotationSchedule?.rounds.find(
        (r) => r.roundNumber === n,
      );
      if (round && isScheduleRoundComplete(current.current.matchResults, round))
        update((s) => ({
          ...s,
          completedRoundNumbers: recordRound(s.completedRoundNumbers, n),
          workflowStarted: true,
        }));
    },
    [update],
  );
  const clearRoundProgress = useCallback(() => {
    if (!current.current.rotationEvidence)
      update((s) => ({ ...s, completedRoundNumbers: [] }));
  }, [update]);
  const configureResearchActivity = useCallback(
    (_config: ResearchActivityInput) => {},
    [],
  ); // V2 remains disabled.
  const setGroupingParticipantIds = useCallback(
    (ids: string[]) => {
      if (!current.current.groupingConfirmed)
        update((s) => ({ ...s, groupingParticipantIds: [...ids] }));
    },
    [update],
  );
  const setRotationSchedule = useCallback(
    async (schedule: RotationSchedule) => {
      const s = current.current;
      if (s.rotationEvidence)
        return canonicalJson(s.rotationSchedule) === canonicalJson(schedule);
      if (
        locked.current ||
        busy.current ||
        !s.groupingEvidence ||
        !s.groupingConfirmed
      )
        return false;
      busy.current = true;
      try {
        await queue.idle();
        validateScheduleResults(schedule, []);
        const scheduleIds = [
          ...schedule.rounds[0].courts.flatMap((c) => c.players),
          ...(schedule.rounds[0].restingPlayers ?? []),
        ]
          .map((p) => p.id)
          .sort();
        if (
          canonicalJson(scheduleIds) !==
          canonicalJson([...s.checkedInPlayerIds].sort())
        )
          throw new PersistenceFormatError("排程未涵蓋完整報到名單。");
        const generation = Crypto.randomUUID();
        const digest = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          canonicalJson(schedule),
        );
        const evidence = {
          snapshotId: `${s.activityId}::rotation_${generation}`,
          generation,
          groupingDigest: s.groupingEvidence.digest,
          digest,
        };
        await appendVerified(
          persistenceAdapter,
          `picklesmart.mvp.rotation.${evidence.snapshotId}`,
          { ...evidence, schedule },
        );
        const results = schedule.rounds.flatMap((r) =>
          r.courts.map((c) => ({
            ...createPendingMatchResult(r, c),
            generation,
            activityId: s.activityId,
          })),
        );
        const next = {
          ...s,
          rotationSchedule: schedule,
          rotationEvidence: evidence,
          matchResults: results,
        };
        await queue.enqueue(ACTIVITY_SESSION_STORAGE_KEY, next);
        current.current = next;
        setSession(next);
        setPersistenceStatus("saved");
        setPersistenceMessage("不可變排程已保存及讀回。");
        return true;
      } catch (error) {
        locked.current = true;
        setPersistenceStatus("error");
        setPersistenceMessage(
          error instanceof Error ? error.message : "排程保存失敗。",
        );
        return false;
      } finally {
        busy.current = false;
      }
    },
    [persistenceAdapter, queue],
  );
  const setMatchResults = useCallback(
    (results: MatchResult[]) => {
      const s = current.current;
      if (!s.rotationSchedule || !s.rotationEvidence) return;
      try {
        validateScheduleResults(
          s.rotationSchedule,
          results,
          s.rotationEvidence.generation,
          s.activityId,
        );
      } catch (error) {
        locked.current = true;
        setPersistenceStatus("blocked");
        setPersistenceMessage(
          error instanceof Error ? error.message : "比分不一致。",
        );
        return;
      }
      if (
        s.matchResults.some(
          (r) =>
            r.status === "completed" &&
            canonicalJson(results.find((n) => n.matchId === r.matchId)) !==
              canonicalJson(r),
        )
      )
        return;
      // 有效比分已通過完整 activity/generation/隊伍核對；若先前只是未完成比分
      // 造成的暫時阻擋，允許主持人繼續完成活動。Journal/storage 錯誤仍由 pending 流程鎖定。
      locked.current = false;
      busy.current = false;
      setPersistenceRecoveryNeeded(false);
      update((s) => ({ ...s, matchResults: results }));
    },
    [update],
  );
  const clearMatchResults = useCallback(() => {}, []); // Confirmed evidence is never discarded.
  const clearCompletedActivitySummary = useCallback(() => {
    update((s) => ({ ...s, completedActivitySummary: null }));
  }, [update]);
  const resetWorkflow = useCallback(() => {
    if (!current.current.todayPlayers.length)
      update((s) => ({
        ...createInitialActivitySession([], s.savedPlayers),
        completedActivities: s.completedActivities,
      }));
  }, [update]);
  const setActivityName = useCallback(
    (name: string) => {
      if (name.trim() && !current.current.rosterConfirmed)
        update((s) => ({
          ...s,
          activityName: name.trim(),
          workflowStarted: true,
          activityId: s.activityId || `activity-${Crypto.randomUUID()}`,
          activityDate: s.activityDate || new Date().toISOString().slice(0, 10),
        }));
    },
    [update],
  );
  const value = {
    ...session,
    newPlayersThisSession: getNewPlayersThisSession(session),
    beginCheckIn,
    addGuestPlayer,
    addSavedPlayerToActivity,
    updatePlayer,
    removeParticipant,
    setPlayerRpe,
    checkInPlayer,
    confirmRoster,
    clearGroupingConfirmation,
    confirmGrouping,
    selectRestingPlayer,
    confirmRoundComplete,
    clearRoundProgress,
    completeActivity,
    configureResearchActivity,
    setGroupingParticipantIds,
    setRotationSchedule,
    setMatchResults,
    clearMatchResults,
    clearCompletedActivitySummary,
    resetWorkflow,
    setActivityName,
    flushPersistence,
    retryPersistence,
    isSessionRestored,
    persistenceRecoveryNeeded,
    persistenceStatus,
    persistenceMessage,
  };
  return (
    <ActivitySessionContext.Provider value={value}>
      {children}
    </ActivitySessionContext.Provider>
  );
}
function recordRound(rounds: number[], n: number) {
  return rounds.includes(n) ? rounds : [...rounds, n];
}
export function useActivitySession() {
  const context = useContext(ActivitySessionContext);
  if (!context)
    throw new Error(
      "useActivitySession 必須在 ActivitySessionProvider 內使用。",
    );
  return context;
}
