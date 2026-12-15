import {
  expect,
  test,
  type Browser,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

test.use({ viewport: { width: 390, height: 844 } });
test.setTimeout(45_000);

const layer2ArtifactDir = `/home/ubuntu/picklesmart-mvp-evidence/layer2-run-${process.env.PLAYWRIGHT_RUN_ID ?? randomUUID()}`;

type DiagnosticEvent = {
  event: string;
  timestamp: string;
  elapsedMs: number;
  testName: string;
  contextId: string;
  status?: string;
  step?: string;
  errorName?: string;
  errorMessage?: string;
  stack?: string;
  metadata?: Record<string, unknown>;
};

type RuntimeDiagnosticEvent = DiagnosticEvent & {
  runId: string;
  stageName: string;
};

type StorageMetadata = {
  origin: string;
  access: "ok" | "error";
  keyCount: number;
  keys: string[];
  valueLengths: Record<string, number>;
  error?: string;
};

function classifyPersistenceState(
  statusText: string,
  retryVisible: boolean,
  rosterVisible: boolean,
) {
  if (statusText.includes("正在讀取本機資料")) return "loading";
  if (retryVisible && statusText.includes("錯誤")) return "error";
  if (retryVisible) return "blocked";
  if (statusText.includes("正在保存")) return "saving";
  if (rosterVisible) return "ready";
  return "unknown";
}

async function readStorageMetadata(page: Page): Promise<StorageMetadata> {
  return page.evaluate(() => {
    try {
      const keys = Object.keys(window.localStorage).sort();
      const valueLengths = Object.fromEntries(
        keys.map((key) => [key, window.localStorage.getItem(key)?.length ?? 0]),
      );
      return {
        origin: window.location.origin,
        access: "ok" as const,
        keyCount: keys.length,
        keys,
        valueLengths,
      };
    } catch (error) {
      return {
        origin: window.location.origin,
        access: "error" as const,
        keyCount: 0,
        keys: [],
        valueLengths: {},
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
}

function attachRuntimeObservers(
  page: Page,
  events: DiagnosticEvent[],
  contextId: string,
  startedAt: number,
) {
  const event = (name: string, details: Partial<DiagnosticEvent> = {}) => {
    events.push({
      event: name,
      timestamp: new Date().toISOString(),
      elapsedMs: Math.round(performance.now() - startedAt),
      testName: "diagnostic-activity-session-load",
      contextId,
      ...details,
    });
  };

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    event("console_error", {
      errorName: "ConsoleError",
      errorMessage: message.text(),
      metadata: { location: message.location() },
    });
  });

  page.on("pageerror", (error) => {
    event("page_error", {
      errorName: error.name,
      errorMessage: error.message,
      stack: error.stack,
    });
  });

  page.on("requestfailed", (request) => {
    event("request_failed", {
      errorName: "RequestFailed",
      errorMessage: request.failure()?.errorText ?? "unknown request failure",
      metadata: {
        method: request.method(),
        url: new URL(request.url()).pathname,
      },
    });
  });

  return event;
}

async function installRuntimeBridge(page: Page, runId: string) {
  await page.addInitScript(
    ({ bridgeRunId }) => {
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
    { bridgeRunId: runId },
  );
}

async function readRuntimeBridgeEvents(
  page: Page,
): Promise<RuntimeDiagnosticEvent[]> {
  return page.evaluate(() => {
    const runtime = globalThis as typeof globalThis & {
      __PICKLESMART_TEST_DIAGNOSTICS_EVENTS__?: unknown[];
    };
    return (runtime.__PICKLESMART_TEST_DIAGNOSTICS_EVENTS__ ??
      []) as RuntimeDiagnosticEvent[];
  });
}

async function observePersistence(
  page: Page,
  events: DiagnosticEvent[],
  contextId: string,
  startedAt: number,
  durationMs: number,
) {
  let previousState = "unknown";
  let previousRetry = false;
  const deadline = Date.now() + durationMs;

  while (Date.now() < deadline) {
    const status = await page
      .getByTestId("persistence-status")
      .textContent()
      .catch(() => "");
    const retryVisible = await page
      .getByTestId("retry-persistence")
      .isVisible()
      .catch(() => false);
    const rosterVisible = await page
      .getByTestId("roster-button")
      .isVisible()
      .catch(() => false);
    const state = classifyPersistenceState(
      status ?? "",
      retryVisible,
      rosterVisible,
    );

    if (state !== previousState) {
      events.push({
        event: "persistence_status_changed",
        timestamp: new Date().toISOString(),
        elapsedMs: Math.round(performance.now() - startedAt),
        testName: "diagnostic-activity-session-load",
        contextId,
        status: state,
        metadata: { statusTextLength: (status ?? "").length },
      });
      previousState = state;
    }

    if (retryVisible !== previousRetry) {
      events.push({
        event: "retry_button_visibility",
        timestamp: new Date().toISOString(),
        elapsedMs: Math.round(performance.now() - startedAt),
        testName: "diagnostic-activity-session-load",
        contextId,
        status: state,
        metadata: { visible: retryVisible },
      });
      previousRetry = retryVisible;
    }

    await page.waitForTimeout(100);
  }

  const finalStatus = await page
    .getByTestId("persistence-status")
    .textContent()
    .catch(() => "");
  const finalRetryVisible = await page
    .getByTestId("retry-persistence")
    .isVisible()
    .catch(() => false);
  const finalRosterVisible = await page
    .getByTestId("roster-button")
    .isVisible()
    .catch(() => false);
  const finalState = classifyPersistenceState(
    finalStatus ?? "",
    finalRetryVisible,
    finalRosterVisible,
  );
  if (finalState === "loading" || finalState === "unknown") {
    events.push({
      event: "browser_test_timeout",
      timestamp: new Date().toISOString(),
      elapsedMs: Math.round(performance.now() - startedAt),
      testName: "diagnostic-activity-session-load",
      contextId,
      status: finalState,
      metadata: { statusTextLength: (finalStatus ?? "").length },
    });
  }
  return { finalState, finalStatus, finalRetryVisible, finalRosterVisible };
}

async function collectContext(
  page: Page,
  browser: Browser,
  events: DiagnosticEvent[],
  testInfo: TestInfo,
) {
  const contextId = randomUUID();
  const startedAt = performance.now();
  const emit = attachRuntimeObservers(page, events, contextId, startedAt);
  emit("browser_context_created", {
    metadata: { fixture: "Playwright page context" },
  });

  const runId = `layer2-${randomUUID()}`;
  await installRuntimeBridge(page, runId);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const before = await readStorageMetadata(page);
  const observed = await observePersistence(
    page,
    events,
    contextId,
    startedAt,
    10_000,
  );
  const after = await readStorageMetadata(page);

  const secondContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const secondContextId = randomUUID();
  const secondPage = await secondContext.newPage();
  const secondStartedAt = performance.now();
  const secondEmit = attachRuntimeObservers(
    secondPage,
    events,
    secondContextId,
    secondStartedAt,
  );
  secondEmit("browser_context_created", {
    metadata: { fixture: "independent context" },
  });
  await installRuntimeBridge(secondPage, `layer2-${randomUUID()}`);
  await secondPage.goto("/", { waitUntil: "domcontentloaded" });
  const secondStorage = await readStorageMetadata(secondPage);
  const secondRuntimeEvents = await readRuntimeBridgeEvents(secondPage);
  secondEmit("browser_context_closed", {
    metadata: { storageAccess: secondStorage.access },
  });
  await secondContext.close();

  emit("browser_context_closed", { metadata: { storageAccess: after.access } });
  const runtimeEvents = await readRuntimeBridgeEvents(page);
  const artifact = {
    contextId,
    secondContextId,
    origin: before.origin,
    storageBefore: before,
    storageAfter: after,
    secondContextStorage: secondStorage,
    storageChangedDuringObservation:
      JSON.stringify(before) !== JSON.stringify(after),
    contextObjectsAreDistinct: page.context() !== secondContext,
    observed,
    runtimeEvents,
    secondRuntimeEvents,
    events,
    testInfo: { title: testInfo.title, file: testInfo.file },
  };
  await mkdir(layer2ArtifactDir, { recursive: false });
  await writeFile(
    `${layer2ArtifactDir}/diagnostics.json`,
    JSON.stringify(artifact, null, 2),
    { encoding: "utf8", flag: "wx" },
  );
  await testInfo.attach("layer1-diagnostics.json", {
    body: JSON.stringify(artifact, null, 2),
    contentType: "application/json",
  });
  return artifact;
}

test("Layer 1: observe ActivitySessionProvider startup without modifying storage", async ({
  page,
  browser,
}, testInfo) => {
  const events: DiagnosticEvent[] = [];
  const artifact = await collectContext(page, browser, events, testInfo);

  expect(artifact.origin).toBe("http://127.0.0.1:8090");
  expect(artifact.storageBefore.access).toBe("ok");
  expect(artifact.storageAfter.access).toBe("ok");
  expect(artifact.contextObjectsAreDistinct).toBe(true);
  expect(artifact.storageChangedDuringObservation).toBe(false);
});
