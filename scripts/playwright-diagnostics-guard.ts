import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, sep } from "node:path";

// Playwright loads TypeScript config through its CommonJS-compatible loader.
// Use the module directory rather than import.meta so the guard can run before
// Playwright's own output cleanup task without changing project module mode.
const repoRoot = resolve(__dirname, "..");
const protectedEvidenceRoot = resolve(repoRoot, "../picklesmart-mvp-evidence");
const legacyOutputDir = resolve(repoRoot, "test-results");
const artifactsRoot = resolve(repoRoot, "artifacts");
const runLocksRoot = resolve(artifactsRoot, "playwright-runs", ".locks");

function normalizeRunId(value: string | undefined) {
  const runId = value?.trim();
  if (!runId)
    return `${new Date()
      .toISOString()
      .replace(/[^0-9]/g, "")
      .slice(0, 14)}-${randomUUID()}`;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{7,127}$/.test(runId)) {
    throw new Error(
      "PLAYWRIGHT_RUN_ID must be 8-128 safe filename characters.",
    );
  }
  return runId;
}

function assertFreshEmptyDirectory(path: string, label: string) {
  assertNoSymlinkComponents(path);
  if (existsSync(path)) {
    let entries: string[] = [];
    try {
      entries = readdirSync(path);
    } catch (error) {
      throw new Error(
        `${label} exists but cannot be inspected: ${String(error)}`,
      );
    }
    const runnerReload =
      entries.length === 1 &&
      (entries[0].startsWith(".last-run") ||
        entries[0].startsWith(".playwright-artifacts-"));
    if (runnerReload) return true;
    throw new Error(
      `${label} already exists (${entries.length} entries); refusing to run rather than risk overwrite or cleanup: ${path}; entries=${JSON.stringify(entries)}`,
    );
  }
  if (path === legacyOutputDir || path.startsWith(`${legacyOutputDir}/`)) {
    throw new Error(
      `Refusing to use legacy Playwright output directory: ${path}`,
    );
  }
  if (
    path === protectedEvidenceRoot ||
    path.startsWith(`${protectedEvidenceRoot}/`)
  ) {
    throw new Error(
      `Refusing to use protected evidence directory as Playwright outputDir: ${path}`,
    );
  }
  return false;
}

function assertNoSymlinkComponents(path: string) {
  const absolutePath = resolve(path);
  const components = absolutePath.split(sep);
  let current = components[0] || sep;
  for (const component of components.slice(1)) {
    current =
      current === sep
        ? `${current}${component}`
        : `${current}${sep}${component}`;
    if (existsSync(current) && lstatSync(current).isSymbolicLink()) {
      throw new Error(
        `Refusing diagnostics output path containing symlink component: ${current}`,
      );
    }
  }
}

function assertNoCliOutputOverride() {
  const override = process.argv.find(
    (argument) => argument === "--output" || argument.startsWith("--output="),
  );
  if (override) {
    throw new Error(
      `Refusing Playwright output override (${override}); use the guarded config outputDir only.`,
    );
  }
}

export function createDiagnosticsOutputDir() {
  assertNoCliOutputOverride();
  const runId = normalizeRunId(process.env.PLAYWRIGHT_RUN_ID);
  const outputDir = resolve(artifactsRoot, "playwright-runs", runId);
  const runLockPath = resolve(runLocksRoot, `${runId}.lock`);
  assertNoSymlinkComponents(runLocksRoot);
  if (existsSync(runLockPath) && !existsSync(outputDir)) {
    throw new Error(
      `diagnostics run lock already exists; refusing to reuse run ID: ${runId}`,
    );
  }
  const alreadyReserved = assertFreshEmptyDirectory(
    outputDir,
    "diagnostics outputDir",
  );
  // Playwright may load the config twice before its runner creates .last-run.json.
  // Reserve the new run outside outputDir; stale paths and test artifacts never
  // satisfy this check, while the runner may manage the new output directory.
  if (!alreadyReserved) {
    mkdirSync(runLocksRoot, { recursive: true });
    writeFileSync(runLockPath, `${process.pid}\n`, { flag: "wx" });
    mkdirSync(outputDir, { recursive: false });
  }
  return { runId, outputDir };
}

const diagnostics = createDiagnosticsOutputDir();
export const diagnosticsRunId = diagnostics.runId;
export const diagnosticsOutputDir = diagnostics.outputDir;
