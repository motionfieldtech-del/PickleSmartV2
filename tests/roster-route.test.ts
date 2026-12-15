import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  canProceedAfterRosterConfirmation,
  createInitialActivitySession,
  recordCheckIn,
} from "../lib/activity-session";

const rosterSource = readFileSync("app/roster.tsx", "utf8");
const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");

describe("Phase 2B-7 formal roster route", () => {
  it("provides a dedicated roster route without a roster-confirmation route guard", () => {
    expect(rosterSource).toContain("export default function RosterScreen");
    expect(rosterSource).toContain('testID="roster-route"');
    expect(rosterSource).not.toContain("canProceedAfterRosterConfirmation");
    expect(rosterSource).toContain('router.replace("/" as never)');
  });

  it("uses the existing confirmRoster lifecycle and confirmation control", () => {
    expect(rosterSource).toContain("confirmRoster");
    expect(rosterSource).toContain('testID="confirm-roster-button"');
    expect(rosterSource).toContain("normalizeRosterConfirmation");
  });

  it("keeps fewer than two checked-in players from confirmation", () => {
    const session = createInitialActivitySession();
    expect(canProceedAfterRosterConfirmation(session)).toBe(false);
    expect(recordCheckIn([], "guest-1")).toEqual(["guest-1"]);
    expect(rosterSource).toContain("checkedInPlayers.length < 2");
  });

  it("allows the existing confirmation API after two checked-in players", () => {
    expect(rosterSource).toContain("checkedInPlayers.length >= 2");
    expect(rosterSource).toContain("confirmRoster()");
  });

  it("keeps RPE and check-in separate from roster confirmation", () => {
    expect(rosterSource).toContain("checkInPlayer");
    expect(rosterSource).not.toContain("setPlayerRpe");
    expect(rosterSource).not.toContain("todayConfirmed");
    expect(rosterSource).not.toContain("rosterReady");
  });

  it("adds a dedicated Home entry to /roster", () => {
    expect(homeSource).toContain('router.push("/roster" as never)');
    expect(homeSource).toContain('testID="roster-button"');
  });

  it("keeps new-player entry on Home and removes the duplicate roster form", () => {
    expect(homeSource).toContain('testID="attendance-button"');
    expect(homeSource).toContain("addGuestPlayer");
    expect(homeSource).toContain("新球友已加入並完成報到");
    expect(rosterSource).not.toContain('testID="roster-add-player-button"');
    expect(rosterSource).not.toContain('testID="roster-add-and-checkin-button"');
    expect(rosterSource).not.toContain("新增今日球友");
    expect(rosterSource).not.toContain("handleAddGuest");
    expect(rosterSource).toContain("addSavedPlayerToActivity");
    expect(rosterSource).toContain("checkInPlayer");
    expect(rosterSource).toContain('testID="confirm-roster-button"');
    expect(rosterSource).toContain('testID="go-grouping-button"');
  });
});
