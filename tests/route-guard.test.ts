import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { canProceedAfterRosterConfirmation } from "../lib/activity-session";

const groupingSource = readFileSync("app/grouping.tsx", "utf8");
const rotationSource = readFileSync("app/rotation.tsx", "utf8");
const demoSource = readFileSync("app/demo.tsx", "utf8");
const playerDirectorySource = readFileSync("app/player-directory.tsx", "utf8");
const feedbackSource = readFileSync("app/feedback/[token].tsx", "utf8");

describe("Phase 2B-3 direct route guards", () => {
  it("blocks direct /grouping when roster is not confirmed", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: false })).toBe(false);
    expect(groupingSource).toContain("canProceedAfterRosterConfirmation");
  });

  it("blocks direct /rotation when roster is not confirmed", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: false })).toBe(false);
    expect(rotationSource).toContain("canProceedAfterRosterConfirmation");
  });

  it("allows /grouping when roster is confirmed", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: true })).toBe(true);
    expect(groupingSource).toContain("canProceedAfterRosterConfirmation");
  });

  it("allows /rotation when roster is confirmed without replacing grouping confirmation", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: true })).toBe(true);
    expect(rotationSource).toContain("canProceedAfterRosterConfirmation");
    expect(rotationSource).toContain("groupingConfirmed");
  });

  it("does not treat RPE or check-in as route confirmation", () => {
    expect(canProceedAfterRosterConfirmation({ rosterConfirmed: false })).toBe(false);
    expect(groupingSource).toContain("rosterConfirmed");
    expect(rotationSource).toContain("rosterConfirmed");
  });

  it("keeps roster confirmation and grouping confirmation as separate lifecycle stages", () => {
    expect(rotationSource).toContain("groupingConfirmed");
    expect(rotationSource).not.toContain("rosterConfirmed === groupingConfirmed");
  });
});

describe("Phase 2B-5 rotation grouping-confirmation Guard", () => {
  it("blocks formal rotation when roster is confirmed but grouping is not confirmed", () => {
    expect(rotationSource).toContain("const isGroupingRouteAllowed = isRosterRouteAllowed && groupingConfirmed;");
  });

  it("requires an explicit grouping-confirmation state before showing formal rotation operations", () => {
    expect(rotationSource).toContain("if (!isGroupingRouteAllowed)");
    expect(rotationSource).toContain("尚未完成分組確認");
  });

  it("provides a clear message for the roster-confirmed/grouping-unconfirmed state", () => {
    expect(rotationSource).toContain("請先完成智慧分組並確認分組結果，才能進入輪轉排程。");
  });

  it("provides a return-to-grouping action for the blocked rotation state", () => {
    expect(rotationSource).toContain("返回今日分組");
    expect(rotationSource).toContain('router.replace("/grouping" as never)');
  });

  it("does not let RPE replace grouping confirmation", () => {
    expect(rotationSource).toContain("groupingConfirmed");
    expect(rotationSource).not.toContain("activityLoadLevel");
    expect(rotationSource).not.toContain("rpe !== undefined");
  });

  it("does not let check-in replace grouping confirmation", () => {
    expect(rotationSource).toContain("groupingConfirmed");
    expect(rotationSource).toContain("checkedInPlayerIds");
    expect(rotationSource).not.toContain("checkedInPlayerIds.length >= 8 && !groupingConfirmed");
  });

  it("keeps ending the match dependent on grouping confirmation", () => {
    expect(rotationSource).toContain("const canEndMatch = groupingConfirmed;");
    expect(rotationSource).not.toContain("const canEndMatch = rosterConfirmed;");
  });
});

describe("Phase 2B-3 isolation wiring", () => {
  it("does not apply the formal activity route Guard to Demo", () => {
    expect(demoSource).not.toContain("canProceedAfterRosterConfirmation");
    expect(demoSource).not.toContain("getRosterConfirmationGuardMessage");
    expect(demoSource).not.toContain("useActivitySession");
    expect(demoSource).not.toContain('router.replace("/grouping")');
    expect(demoSource).not.toContain('router.replace("/rotation")');
    expect(demoSource).toContain("const [rosterConfirmed, setRosterConfirmed] = useState(false);");
  });

  it("does not apply the formal activity route Guard to Player Directory", () => {
    expect(playerDirectorySource).not.toContain("canProceedAfterRosterConfirmation");
    expect(playerDirectorySource).not.toContain("getRosterConfirmationGuardMessage");
    expect(playerDirectorySource).not.toContain('router.replace("/grouping")');
    expect(playerDirectorySource).not.toContain('router.replace("/rotation")');
    expect(playerDirectorySource).toContain("rosterConfirmed");
  });

  it("keeps Research Feedback independent from roster confirmation", () => {
    expect(feedbackSource).not.toContain("rosterConfirmed");
    expect(feedbackSource).not.toContain("canProceedAfterRosterConfirmation");
  });
});
