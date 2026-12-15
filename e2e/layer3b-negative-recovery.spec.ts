import { expect, test, type Page } from "@playwright/test";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

import { ACTIVITY_SESSION_STORAGE_KEY } from "../lib/persistence-adapter";
import { MVP_JOURNAL_KEY } from "../lib/mvp-history";

test.use({ viewport: { width: 390, height: 844 } });
test.setTimeout(60_000);

type Player = {
  id: string;
  name: string;
  skillLevel: number;
  gender: "男" | "女";
  status: "已報到";
  previousGroup: "A" | "B";
  rpe: number;
};

type CaseId =
  | "J01-prepared-journal"
  | "J02-committed-journal"
  | "D01-missing-required-field"
  | "D02-digest-mismatch"
  | "D03-reference-missing"
  | "G01-generation-mismatch"
  | "M01-player-history-missing"
  | "M02-grouping-snapshot-missing"
  | "M03-rotation-snapshot-missing";

type DiagnosticEvent = {
  runId?: string;
  stageName?: string;
  event: "START" | "COMPLETE" | "ERROR";
  timestamp: string;
  elapsedMs?: number;
  errorName?: string;
  errorMessage?: string;
  stack?: string;
  persistenceStatus?: string;
};

type Fixture = {
  caseId: CaseId;
  activityId: string;
  operationId: string;
  storage: Record<string, string>;
  expectedStatus: "saved" | "blocked";
  expectedMessage: string;
  mutation: string;
};

const CASE_ID = process.env.L3B_CASE as CaseId | undefined;
const RUN_ID =
  process.env.PLAYWRIGHT_RUN_ID ??
  `layer3b-${new Date().toISOString().replace(/[-:.TZ]/g, "")}-${randomUUID().slice(0, 12)}`;
const EVIDENCE_DIR = `/home/ubuntu/picklesmart-mvp-evidence/${RUN_ID}`;
const SESSION_KEY = ACTIVITY_SESSION_STORAGE_KEY;

const CASES: CaseId[] = [
  "J01-prepared-journal",
  "J02-committed-journal",
  "D01-missing-required-field",
  "D02-digest-mismatch",
  "D03-reference-missing",
  "G01-generation-mismatch",
  "M01-player-history-missing",
  "M02-grouping-snapshot-missing",
  "M03-rotation-snapshot-missing",
];

if (!CASE_ID || !CASES.includes(CASE_ID)) {
  throw new Error(`L3B_CASE must be one of: ${CASES.join(", ")}`);
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string")
    return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value))
    return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object)
      .sort()
      .filter((key) => object[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`)
      .join(",")}}`;
  }
  throw new Error("Unsupported canonical JSON value");
}

function digest(value: unknown) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function envelope(data: unknown) {
  return JSON.stringify({ version: 1, data });
}

function makePlayer(index: number): Player {
  return {
    id: `fixture-l3b-player-${String(index + 1).padStart(2, "0")}`,
    name: `Layer3B合成球友${index + 1}`,
    skillLevel: 3 + (index % 3) * 0.5,
    gender: index % 2 === 0 ? "女" : "男",
    status: "已報到",
    previousGroup: index % 2 === 0 ? "A" : "B",
    rpe: 12,
  };
}

function makeBaseFixture(): {
  activityId: string;
  operationId: string;
  session: any;
  storage: Record<string, string>;
  groupingKey: string;
  rotationKey: string;
  playerHistoryKey: string;
} {
  const activityId = "fixture-l3b-activity";
  const generation = "fixture-l3b-generation-1";
  const operationId = `${activityId}::op_fixture-l3b`;
  const players = Array.from({ length: 8 }, (_, index) => makePlayer(index));
  const rounds = Array.from({ length: 4 }, (_, index) => ({
    roundNumber: (index + 1) as 1 | 2 | 3 | 4,
    timeLabel: `Layer3B round ${index + 1}`,
    courts: [
      {
        courtNumber: 1 as const,
        players: [players[0], players[1], players[2], players[3]],
      },
      {
        courtNumber: 2 as const,
        players: [players[4], players[5], players[6], players[7]],
      },
    ],
  }));
  const schedule = { rounds, repeatPartnerCount: 0, minimumCourtVariety: 1 };
  const results = rounds.flatMap((round) =>
    round.courts.map((court) => ({
      matchId: `round-${round.roundNumber}-court-${court.courtNumber}`,
      activityId,
      generation,
      roundNumber: round.roundNumber,
      courtNumber: court.courtNumber,
      teamAPlayerIds: court.players.slice(0, 2).map((player) => player.id),
      teamBPlayerIds: court.players.slice(2, 4).map((player) => player.id),
      teamAScore: 11,
      teamBScore: 7,
      winnerTeam: "A" as const,
      loserTeam: "B" as const,
      status: "completed" as const,
      completedAt: "2026-11-18T00:00:00.000Z",
    })),
  );
  const groupingResult = {
    groups: [
      {
        id: "A" as const,
        label: "Layer3B A",
        members: players.slice(0, 4),
        averageSkill: 3.5,
        femaleCount: 2,
        maleCount: 2,
      },
      {
        id: "B" as const,
        label: "Layer3B B",
        members: players.slice(4),
        averageSkill: 3.5,
        femaleCount: 2,
        maleCount: 2,
      },
    ],
    repeatCount: 0,
  };
  const groupingEvidence = {
    snapshotId: `${activityId}::group_snapshot_1`,
    revision: 1,
    digest: digest({ result: groupingResult, restingPlayers: [] }),
    result: groupingResult,
    restingPlayers: [],
  };
  const rotationEvidence = {
    snapshotId: `${activityId}::rotation_${generation}`,
    generation,
    groupingDigest: groupingEvidence.digest,
    digest: digest(schedule),
  };
  const summary = {
    participantCount: 8,
    completedRoundCount: 4,
    groupingCompleted: true,
    status: "已完成" as const,
    afsResult: { ruleResults: [{ ruleId: "l3b-rule", reason: "synthetic" }] },
    matchResultsSnapshot: results,
    rotationScheduleSnapshot: schedule,
  };
  const record = {
    activityId,
    operationId,
    generation,
    completedAt: "2026-11-18T00:00:00.000Z",
    players,
    summary,
    groupingEvidence,
  };
  const session = {
    activityId,
    activityDate: "2026-11-18",
    activityName: "Layer 3B 合成異常活動",
    completedActivities: [record],
    groupingEvidence,
    rotationEvidence,
    savedPlayers: players,
    todayPlayers: players,
    newPlayerThisSessionIds: [],
    checkedInPlayerIds: players.map((player) => player.id),
    rosterConfirmed: true,
    groupingConfirmed: true,
    completedRoundNumbers: [1, 2, 3, 4],
    workflowStarted: true,
    restingPlayerId: null,
    completedActivitySummary: null,
    completedResearchActivity: null,
    researchActivityConfig: null,
    groupingParticipantIds: players.map((player) => player.id),
    rotationSchedule: schedule,
    matchResults: results,
  };
  const historyBase = `picklesmart.mvp.history.v1.${encodeURIComponent(operationId)}`;
  const groupingKey = `picklesmart.mvp.grouping.${groupingEvidence.snapshotId}`;
  const rotationKey = `picklesmart.mvp.rotation.${rotationEvidence.snapshotId}`;
  const playerHistoryKey = `${historyBase}.player-history`;
  const storage: Record<string, string> = {
    [SESSION_KEY]: envelope(session),
    [groupingKey]: envelope(groupingEvidence),
    [rotationKey]: envelope({ ...rotationEvidence, schedule }),
    [`${historyBase}.match-result`]: envelope({
      activityId,
      generation,
      operationId,
      results,
    }),
    [`${historyBase}.match-history`]: envelope({
      activityId,
      generation,
      operationId,
      results,
    }),
    [playerHistoryKey]: envelope({
      activityId,
      generation,
      operationId,
      players,
    }),
    [`${historyBase}.summary`]: envelope(record),
  };
  return {
    activityId,
    operationId,
    session,
    storage,
    groupingKey,
    rotationKey,
    playerHistoryKey,
  };
}

function makeCase(caseId: CaseId): Fixture {
  const base = makeBaseFixture();
  const storage = { ...base.storage };
  let expectedStatus: Fixture["expectedStatus"] = "blocked";
  let expectedMessage = "";
  let mutation = "";

  if (caseId === "J01-prepared-journal") {
    storage[MVP_JOURNAL_KEY] = envelope({
      operationId: base.operationId,
      status: "PREPARED",
      choice: "keep",
      source: base.session,
      target: base.session,
      record: base.session.completedActivities[0],
    });
    expectedMessage = "完成作業部分寫入";
    mutation = "新增 PREPARED Journal；未變更 Session 或 history。";
  } else if (caseId === "J02-committed-journal") {
    storage[MVP_JOURNAL_KEY] = envelope({
      operationId: base.operationId,
      status: "COMMITTED",
      choice: "keep",
      source: base.session,
      target: base.session,
      record: base.session.completedActivities[0],
    });
    expectedStatus = "saved";
    expectedMessage = "本機資料已讀回";
    mutation = "新增 target 與 current Session 完全相同的 COMMITTED Journal。";
  } else if (caseId === "D01-missing-required-field") {
    const { todayPlayers: _todayPlayers, ...invalid } = base.session;
    storage[SESSION_KEY] = envelope(invalid);
    expectedMessage = "活動缺少 todayPlayers";
    mutation = "移除 Session 必要欄位 todayPlayers。";
  } else if (caseId === "D02-digest-mismatch") {
    const invalid = {
      ...base.session,
      groupingEvidence: {
        ...base.session.groupingEvidence,
        digest: "digest-mismatch",
      },
    };
    storage[SESSION_KEY] = envelope(invalid);
    expectedMessage = "分組快照 digest 不符";
    mutation =
      "只修改 Session 內 GroupingSnapshot digest；未修改 immutable reference。";
  } else if (caseId === "D03-reference-missing") {
    delete storage[base.groupingKey];
    expectedMessage = "分組不可變原件或 reference 不一致";
    mutation = "移除 GroupingSnapshot immutable reference key。";
  } else if (caseId === "G01-generation-mismatch") {
    const invalid = {
      ...base.session,
      rotationEvidence: {
        ...base.session.rotationEvidence,
        generation: "fixture-l3b-generation-2",
      },
    };
    storage[SESSION_KEY] = envelope(invalid);
    expectedMessage = "比分/隊伍/活動/generation 不一致";
    mutation =
      "只修改 Session rotationEvidence.generation；未補造新 generation。";
  } else if (caseId === "M01-player-history-missing") {
    delete storage[base.playerHistoryKey];
    expectedMessage = "歷史來源遺失或不一致";
    mutation = "移除 PlayerHistory read-back key。";
  } else if (caseId === "M02-grouping-snapshot-missing") {
    delete storage[base.groupingKey];
    expectedMessage = "分組不可變原件或 reference 不一致";
    mutation = "移除 GroupingSnapshot read-back key。";
  } else if (caseId === "M03-rotation-snapshot-missing") {
    delete storage[base.rotationKey];
    expectedMessage = "排程不可變原件或 reference 不一致";
    mutation = "移除 RotationSnapshot read-back key。";
  }

  return {
    caseId,
    activityId: base.activityId,
    operationId: base.operationId,
    storage,
    expectedStatus,
    expectedMessage,
    mutation,
  };
}

async function storageMetadata(page: Page) {
  return page.evaluate(() => {
    const keys = Object.keys(localStorage).sort();
    return {
      origin: location.origin,
      keyCount: keys.length,
      keys,
      valueLengths: Object.fromEntries(
        keys.map((key) => [key, localStorage.getItem(key)?.length ?? 0]),
      ),
    };
  });
}

async function installFixture(
  page: Page,
  storage: Record<string, string>,
  runId: string,
) {
  await page.addInitScript(
    ({ values, bridgeRunId }) => {
      for (const [key, value] of Object.entries(values))
        localStorage.setItem(key, value);
      const runtime = globalThis as typeof globalThis & {
        __PICKLESMART_TEST_DIAGNOSTICS__?: {
          enabled: true;
          runId: string;
          emit: (event: unknown) => void;
        };
        __PICKLESMART_TEST_DIAGNOSTICS_EVENTS__?: unknown[];
      };
      runtime.__PICKLESMART_TEST_DIAGNOSTICS_EVENTS__ = [];
      runtime.__PICKLESMART_TEST_DIAGNOSTICS__ = {
        enabled: true,
        runId: bridgeRunId,
        emit: (event: unknown) =>
          runtime.__PICKLESMART_TEST_DIAGNOSTICS_EVENTS__?.push(event),
      };
    },
    { values: storage, bridgeRunId: runId },
  );
}

async function readEvents(page: Page): Promise<DiagnosticEvent[]> {
  return page.evaluate(() => {
    const runtime = globalThis as typeof globalThis & {
      __PICKLESMART_TEST_DIAGNOSTICS_EVENTS__?: unknown[];
    };
    return (runtime.__PICKLESMART_TEST_DIAGNOSTICS_EVENTS__ ??
      []) as DiagnosticEvent[];
  });
}

test(`Layer 3B: ${CASE_ID}`, async ({ page }) => {
  const fixture = makeCase(CASE_ID!);
  await mkdir(EVIDENCE_DIR, { recursive: false });
  await writeFile(
    `${EVIDENCE_DIR}/fixture.json`,
    JSON.stringify(fixture, null, 2),
    { encoding: "utf8", flag: "wx" },
  );
  await installFixture(page, fixture.storage, RUN_ID);
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const before = await storageMetadata(page);
  const statusLocator = page.getByTestId("persistence-status");
  await expect(statusLocator).toContainText(fixture.expectedMessage, {
    timeout: 20_000,
  });
  const statusText = await statusLocator.textContent();
  const after = await storageMetadata(page);
  const events = await readEvents(page);
  const artifact = {
    fixtureId: fixture.caseId,
    runId: RUN_ID,
    expectedStatus: fixture.expectedStatus,
    mutation: fixture.mutation,
    before,
    after,
    statusText,
    events,
    origin: after.origin,
  };
  await writeFile(
    `${EVIDENCE_DIR}/diagnostics.json`,
    JSON.stringify(artifact, null, 2),
    { encoding: "utf8", flag: "wx" },
  );
  await test.info().attach("layer3b-diagnostics.json", {
    body: JSON.stringify(artifact, null, 2),
    contentType: "application/json",
  });

  expect(statusText).toContain(fixture.expectedMessage);
  // ERROR presence is an observed diagnostic fact, not a fixture pass criterion:
  // Journal mismatch is raised outside a diagnosticAwait stage, while validation
  // and reference failures are emitted by their guarded stage.
  expect(events.every((event) => event.runId === RUN_ID)).toBe(true);
  const allowedAddedKeys = before.keys.includes(
    "picklesmart.mvp.original-session-backup.v1",
  )
    ? []
    : ["picklesmart.mvp.original-session-backup.v1"];
  expect(after.keys).toEqual(
    [...new Set([...before.keys, ...allowedAddedKeys])].sort(),
  );
});
