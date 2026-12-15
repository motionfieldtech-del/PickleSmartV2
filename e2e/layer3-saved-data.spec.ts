import { expect, test, type Page, type TestInfo } from "@playwright/test";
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

type DiagnosticEvent = {
  runId?: string;
  stageName?: string;
  event: string;
  timestamp: string;
  elapsedMs?: number;
  errorName?: string;
  errorMessage?: string;
  stack?: string;
  persistenceStatus?: string;
};

const RUN_ID =
  process.env.PLAYWRIGHT_RUN_ID ??
  `layer3-${new Date().toISOString().replace(/[-:.TZ]/g, "")}-${randomUUID().slice(0, 12)}`;
const EVIDENCE_DIR = `/home/ubuntu/picklesmart-mvp-evidence/${RUN_ID}`;
const SESSION_KEY = ACTIVITY_SESSION_STORAGE_KEY;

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

function makePlayer(index: number): Player {
  return {
    id: `fixture-player-${String(index + 1).padStart(2, "0")}`,
    name: `測試球友${index + 1}`,
    skillLevel: 3 + (index % 3) * 0.5,
    gender: index % 2 === 0 ? "女" : "男",
    status: "已報到",
    previousGroup: index % 2 === 0 ? "A" : "B",
    rpe: 12,
  };
}

function makeSchedule(players: Player[]) {
  const indexes = [
    [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
    ],
    [
      [4, 5, 8, 9],
      [0, 1, 10, 11],
      [2, 3, 6, 7],
    ],
    [
      [0, 2, 4, 6],
      [1, 3, 8, 10],
      [5, 7, 9, 11],
    ],
    [
      [0, 4, 8, 11],
      [1, 5, 9, 10],
      [2, 3, 6, 7],
    ],
  ] as const;
  return {
    rounds: indexes.map((courts, roundIndex) => ({
      roundNumber: (roundIndex + 1) as 1 | 2 | 3 | 4,
      timeLabel: `fixture-round-${roundIndex + 1}`,
      courts: courts.map((court, courtIndex) => ({
        courtNumber: (courtIndex + 1) as 1 | 2 | 3,
        players: court.map((index) => players[index]),
      })),
    })),
    repeatPartnerCount: 0,
    minimumCourtVariety: 1,
  };
}

function makeFixture() {
  const activityId = "fixture-activity-layer3";
  const generation = "fixture-generation-layer3";
  const players = Array.from({ length: 12 }, (_, index) => makePlayer(index));
  const groupingResult = {
    groups: [
      {
        id: "A" as const,
        label: "第 1 組",
        members: players.slice(0, 6),
        averageSkill:
          players
            .slice(0, 6)
            .reduce((sum, player) => sum + player.skillLevel, 0) / 6,
        femaleCount: 3,
        maleCount: 3,
      },
      {
        id: "B" as const,
        label: "第 2 組",
        members: players.slice(6),
        averageSkill:
          players.slice(6).reduce((sum, player) => sum + player.skillLevel, 0) /
          6,
        femaleCount: 3,
        maleCount: 3,
      },
    ] as const,
    repeatCount: 0,
  };
  const restingPlayers: Player[] = [];
  const groupingEvidence = {
    snapshotId: `${activityId}::group_fixture-layer3`,
    revision: 1,
    digest: digest({ result: groupingResult, restingPlayers }),
    result: groupingResult,
    restingPlayers,
  };
  const rotationSchedule = makeSchedule(players);
  const rotationEvidence = {
    snapshotId: `${activityId}::rotation_${generation}`,
    generation,
    groupingDigest: groupingEvidence.digest,
    digest: digest(rotationSchedule),
  };
  const matchResults = rotationSchedule.rounds.flatMap((round) =>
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
  const summary = {
    participantCount: 12,
    completedRoundCount: 4,
    groupingCompleted: true,
    status: "已完成" as const,
    afsResult: {
      ruleResults: [{ ruleId: "fixture-rule", reason: "synthetic fixture" }],
    },
    matchResultsSnapshot: matchResults,
    rotationScheduleSnapshot: rotationSchedule,
  };
  const operationId = `${activityId}::op_fixture-layer3`;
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
    activityName: "Layer 3 合成活動",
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
    rotationSchedule,
    matchResults,
  };
  const historyBase = `picklesmart.mvp.history.v1.${encodeURIComponent(operationId)}`;
  const envelope = (data: unknown) => ({ version: 1, data });
  const storage: Record<string, string> = {
    [SESSION_KEY]: JSON.stringify(envelope(session)),
    [`picklesmart.mvp.grouping.${groupingEvidence.snapshotId}`]: JSON.stringify(
      envelope(groupingEvidence),
    ),
    [`picklesmart.mvp.rotation.${rotationEvidence.snapshotId}`]: JSON.stringify(
      envelope({ ...rotationEvidence, schedule: rotationSchedule }),
    ),
    [`${historyBase}.match-result`]: JSON.stringify(
      envelope({ activityId, generation, operationId, results: matchResults }),
    ),
    [`${historyBase}.match-history`]: JSON.stringify(
      envelope({ activityId, generation, operationId, results: matchResults }),
    ),
    [`${historyBase}.player-history`]: JSON.stringify(
      envelope({ activityId, generation, operationId, players }),
    ),
    [`${historyBase}.summary`]: JSON.stringify(envelope(record)),
  };
  return { activityId, generation, operationId, session, storage };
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

async function readRuntimeEvents(page: Page): Promise<DiagnosticEvent[]> {
  return page.evaluate(() => {
    const runtime = globalThis as typeof globalThis & {
      __PICKLESMART_TEST_DIAGNOSTICS_EVENTS__?: unknown[];
    };
    return (runtime.__PICKLESMART_TEST_DIAGNOSTICS_EVENTS__ ??
      []) as DiagnosticEvent[];
  });
}

test("Layer 3: synthetic saved session, history, grouping and rotation references", async ({
  page,
}, testInfo: TestInfo) => {
  const fixture = makeFixture();
  await mkdir(EVIDENCE_DIR, { recursive: false });
  await writeFile(
    `${EVIDENCE_DIR}/fixture.json`,
    JSON.stringify(fixture, null, 2),
    { encoding: "utf8", flag: "wx" },
  );
  await installFixture(page, fixture.storage, RUN_ID);

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const before = await page.evaluate(() => ({
    keyCount: Object.keys(localStorage).length,
    keys: Object.keys(localStorage).sort(),
  }));
  await expect(page.getByTestId("persistence-status")).toContainText(
    "本機資料已讀回",
    { timeout: 20_000 },
  );
  const statusText = await page.getByTestId("persistence-status").textContent();
  const after = await storageMetadata(page);
  const events = await readRuntimeEvents(page);
  const artifact = {
    fixtureId: "F02-F06-valid-saved-session",
    runId: RUN_ID,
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
  await testInfo.attach("layer3-diagnostics.json", {
    body: JSON.stringify(artifact, null, 2),
    contentType: "application/json",
  });
  expect(statusText).toContain("本機資料已讀回");
  expect(events.filter((event) => event.event === "ERROR")).toHaveLength(0);
  expect(
    events.some(
      (event) =>
        event.stageName === "session.read" && event.event === "COMPLETE",
    ),
  ).toBe(true);
  expect(
    events.some(
      (event) =>
        event.stageName === "session.validate" && event.event === "COMPLETE",
    ),
  ).toBe(true);
  expect(
    events.some(
      (event) =>
        event.stageName === "grouping-snapshot.reference-read" &&
        event.event === "COMPLETE",
    ),
  ).toBe(true);
  expect(
    events.some(
      (event) =>
        event.stageName === "rotation-snapshot.reference-read" &&
        event.event === "COMPLETE",
    ),
  ).toBe(true);
  expect(after.keyCount).toBeGreaterThanOrEqual(before.keyCount);
});
