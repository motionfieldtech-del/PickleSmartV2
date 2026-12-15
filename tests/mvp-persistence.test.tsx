import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, describe, expect, it } from "vitest";
import { ActivitySessionProvider, useActivitySession, validateStoredSession } from "../lib/activity-session";
import { createSmartGroups } from "../lib/grouping";
import { prepareGroupingPlayers } from "../lib/grouping-preparation";
import { createSinglesRotationSchedule, createSmartRotationSchedule } from "../lib/rotation";
import { completeMatchResult } from "../lib/match-results";
import { ACTIVITY_SESSION_STORAGE_KEY, MemoryPersistenceAdapter } from "../lib/persistence-adapter";
import { MVP_JOURNAL_KEY, type CompletionAttempt, verifyHistory } from "../lib/mvp-history";
import { appendVerified, canonicalJson, DurableWriteQueue } from "../lib/durable-storage";

type Session = ReturnType<typeof useActivitySession>;
let state: Session;
let tree: ReactTestRenderer | undefined;
function Probe() { state = useActivitySession(); return null; }
async function mount(adapter: MemoryPersistenceAdapter) {
  await act(async () => { tree = create(<ActivitySessionProvider persistenceAdapter={adapter}><Probe /></ActivitySessionProvider>); });
}
async function unmount() { if (tree) await act(async () => { tree!.unmount(); tree = undefined; }); }
afterEach(unmount);
async function mutate(fn: () => unknown) { await act(async () => { await fn(); }); }
async function makeActivity(count = 8) {
  await mutate(() => { for (let i = 0; i < count; i++) expect(state.addGuestPlayer({ name: `球友-${state.activityId}-${i}`, skillLevel: 3, gender: i % 2 ? "男" : "女" })).toBe(true); });
  await mutate(() => { for (const player of state.todayPlayers) expect(state.setPlayerRpe(player.id, 12)).toBe(true); state.confirmRoster(); });
  const rest = count % 2 ? state.todayPlayers.at(-1)!.id : undefined;
  if (rest) await mutate(() => state.selectRestingPlayer(rest));
  const prepared = prepareGroupingPlayers(state.todayPlayers, rest);
  await mutate(async () => expect(await state.confirmGrouping(createSmartGroups(prepared.inputPlayers))).toBe(true));
  await mutate(async () => expect(await state.setRotationSchedule(createSmartRotationSchedule(state.todayPlayers, 1, rest))).toBe(true));
  const complete = state.matchResults.map((pending) => {
    const result = completeMatchResult(pending, "11", "7");
    if ("error" in result) throw new Error(result.error);
    return result;
  });
  await mutate(() => state.setMatchResults(complete));
  await mutate(() => { for (let round = 1; round <= 4; round++) state.confirmRoundComplete(round); });
  await mutate(async () => expect(await state.flushPersistence()).toBe(true));
}

async function makeSinglesActivity() {
  await mutate(() => {
    for (let i = 0; i < 2; i++) {
      expect(state.addGuestPlayer({ name: `單打球友-${i}`, skillLevel: 3, gender: i ? "男" : "女" })).toBe(true);
    }
  });
  await mutate(() => {
    for (const player of state.todayPlayers) state.setPlayerRpe(player.id, 12);
    state.confirmRoster();
  });
  const prepared = prepareGroupingPlayers(state.todayPlayers);
  await mutate(async () => expect(await state.confirmGrouping(createSmartGroups(prepared.inputPlayers))).toBe(true));
  await mutate(async () => expect(await state.setRotationSchedule(createSinglesRotationSchedule(state.todayPlayers))).toBe(true));
  await mutate(() => expect(state.matchResults).toHaveLength(1));
}

class FaultAdapter extends MemoryPersistenceAdapter {
  failKey: string | null = null;
  readFailure = false;
  writes = 0;
  override async read<T>(key: string) { if (this.readFailure && key === ACTIVITY_SESSION_STORAGE_KEY) throw new Error("read unavailable"); return super.read<T>(key); }
  override async write<T>(key: string, data: T) { this.writes++; if (this.failKey && key.includes(this.failKey)) throw new Error("storage unavailable"); return super.write(key, data); }
}

describe("MVP native-independent persistence integration (not Android device E2E)", () => {
  it("canonical comparison preserves array order and rejects unsupported values", () => {
    expect(canonicalJson({ b: 2, a: "繁體中文" })).toBe('{"a":"繁體中文","b":2}');
    expect(() => canonicalJson(NaN)).toThrow();
    expect(() => canonicalJson(undefined)).toThrow();
  });
  it("immutable append supports identical retry but never overwrites conflicts", async () => {
    const adapter = new MemoryPersistenceAdapter();
    await appendVerified(adapter, "snapshot", { revision: 1 });
    await appendVerified(adapter, "snapshot", { revision: 1 });
    await expect(appendVerified(adapter, "snapshot", { revision: 2 })).rejects.toThrow();
    expect((await adapter.read("snapshot"))?.data).toEqual({ revision: 1 });
  });
  it("serializes writes and stops after failure until explicit retry", async () => {
    const adapter = new FaultAdapter(); const queue = new DurableWriteQueue(adapter);
    await Promise.all([queue.enqueue("s", { n: 1 }), queue.enqueue("s", { n: 2 })]);
    expect((await adapter.read("s"))?.data).toEqual({ n: 2 });
    adapter.failKey = "s"; await expect(queue.enqueue("s", { n: 3 })).rejects.toThrow();
    adapter.failKey = null; await expect(queue.enqueue("s", { n: 4 })).rejects.toThrow();
    await queue.retry("s", { n: 4 }); expect((await adapter.read("s"))?.data).toEqual({ n: 4 });
  });
  it("read failure locks all changes without writing an empty initial session", async () => {
    const adapter = new FaultAdapter(); adapter.readFailure = true;
    await mount(adapter);
    expect(state.persistenceRecoveryNeeded).toBe(true); expect(adapter.writes).toBe(0);
    await mutate(() => expect(state.addGuestPlayer({ name: "不得新增", skillLevel: 3, gender: "女" })).toBe(false));
    expect(adapter.writes).toBe(0);
    adapter.readFailure = false;
    await mutate(async () => expect(await state.retryPersistence()).toBe(true));
    expect(state.persistenceRecoveryNeeded).toBe(false);
  });
  it("backs up malformed data before validation and never clears it", async () => {
    const adapter = new FaultAdapter(); const bad = { savedPlayers: "bad", todayPlayers: [], checkedInPlayerIds: [] };
    adapter.setRaw(ACTIVITY_SESSION_STORAGE_KEY, { version: 1, data: bad });
    await mount(adapter); expect(state.persistenceRecoveryNeeded).toBe(true);
    expect((await adapter.read(ACTIVITY_SESSION_STORAGE_KEY))?.data).toEqual(bad);
    expect((await adapter.read("picklesmart.mvp.original-session-backup.v1"))?.data).toEqual(bad);
  });
  it("persists add/edit/remove with stable IDs, duplicate-name protection, and no history changes", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter);
    await mutate(() => expect(state.addGuestPlayer({ name: "林球友", skillLevel: 3, gender: "女" })).toBe(true));
    const id = state.todayPlayers[0].id;
    await mutate(() => expect(state.addGuestPlayer({ name: " 林 球 友 ", skillLevel: 3, gender: "女" })).toBe(false));
    await mutate(() => expect(state.updatePlayer(id, { name: "林球友修正", skillLevel: 3.5, gender: "女" })).toBe(true));
    await unmount(); await mount(adapter);
    expect(state.todayPlayers[0]).toMatchObject({ id, name: "林球友修正", skillLevel: 3.5 });
    await mutate(() => expect(state.removeParticipant(id)).toBe(true));
    await unmount(); await mount(adapter); expect(state.todayPlayers).toEqual([]);
  });
  it.each([8, 9, 10, 11, 12, 13, 14, 15, 16])("%i participants: four rounds include all players/rest and survive restore", async (count) => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter); await makeActivity(count);
    const identity = state.rotationEvidence; const schedule = canonicalJson(state.rotationSchedule); const scores = canonicalJson(state.matchResults);
    expect(state.groupingParticipantIds).toHaveLength(count);
    await unmount(); await mount(adapter);
    expect(state.persistenceRecoveryNeeded).toBe(false); expect(state.rotationEvidence).toEqual(identity);
    expect(canonicalJson(state.rotationSchedule)).toBe(schedule); expect(canonicalJson(state.matchResults)).toBe(scores);
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(true));
    expect(state.savedPlayers).toHaveLength(count); expect(state.completedActivities).toHaveLength(1); expect(state.todayPlayers).toEqual([]);
    await verifyHistory(adapter, state.completedActivities[0]);
  });
  it("2 人 1v1 缺少比分不可完成，完成後 Journal 可重開讀回比分", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter); await makeSinglesActivity();
    expect(state.matchResults[0].status).toBe("pending");
    expect(state.completedRoundNumbers).toEqual([]);
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(false));
    expect(state.todayPlayers).toHaveLength(2);
    const completed = completeMatchResult(state.matchResults[0], "11", "7");
    if ("error" in completed) throw new Error(completed.error);
    await mutate(() => state.setMatchResults([completed]));
    await mutate(() => state.confirmRoundComplete(1));
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(true));
    expect(state.completedActivities[0].summary.participantCount).toBe(2);
    expect(state.completedActivities[0].summary.completedRoundCount).toBe(1);
    await verifyHistory(adapter, state.completedActivities[0]);
    const scoreSnapshot = canonicalJson(state.completedActivities[0].summary.matchResultsSnapshot);
    await unmount(); await mount(adapter);
    expect(state.persistenceRecoveryNeeded).toBe(false);
    expect(state.completedActivities[0].summary.matchResultsSnapshot[0]).toMatchObject({ teamAScore: 11, teamBScore: 7 });
    expect(canonicalJson(state.completedActivities[0].summary.matchResultsSnapshot)).toBe(scoreSnapshot);
  });
  it("rejects cross-generation scores, holds original data, and blocks completion", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter); await makeActivity();
    const old = canonicalJson(state.matchResults);
    await mutate(() => state.setMatchResults(state.matchResults.map((r) => ({ ...r, generation: "another-generation" }))));
    expect(state.persistenceStatus).toBe("blocked"); expect(canonicalJson(state.matchResults)).toBe(old);
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(false));
    expect(state.todayPlayers).toHaveLength(8);
  });
  it("partial PlayerHistory write keeps roster; restart/retry uses original operationId exactly once", async () => {
    const adapter = new FaultAdapter(); await mount(adapter); await makeActivity();
    adapter.failKey = ".player-history";
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(false));
    const journal = (await adapter.read<CompletionAttempt>(MVP_JOURNAL_KEY))!.data;
    expect(journal.status).toBe("PREPARED"); expect(state.todayPlayers).toHaveLength(8);
    await unmount(); adapter.failKey = null; await mount(adapter);
    expect(state.persistenceRecoveryNeeded).toBe(true); expect(state.todayPlayers).toHaveLength(8);
    await mutate(async () => expect(await state.retryPersistence()).toBe(true));
    expect(state.completedActivities).toHaveLength(1); expect(state.completedActivities[0].operationId).toBe(journal.operationId);
    await verifyHistory(adapter, state.completedActivities[0]);
  });
  it("COMMITTED cleanup failure is never rolled back, explicit retry is idempotent", async () => {
    const adapter = new FaultAdapter(); await mount(adapter); await makeActivity();
    adapter.failKey = ACTIVITY_SESSION_STORAGE_KEY;
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(false));
    expect((await adapter.read<CompletionAttempt>(MVP_JOURNAL_KEY))?.data.status).toBe("COMMITTED");
    expect(state.todayPlayers).toHaveLength(8); adapter.failKey = null;
    await mutate(async () => expect(await state.retryPersistence()).toBe(true));
    expect(state.completedActivities).toHaveLength(1); expect(state.todayPlayers).toEqual([]);
  });
  it("20 provider remounts retain players/schedule/scores; these are not real App closes", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter); await makeActivity();
    const expected = canonicalJson({ players: state.todayPlayers, grouping: state.groupingEvidence, schedule: state.rotationSchedule, scores: state.matchResults });
    for (let i = 1; i <= 20; i++) {
      await unmount(); await mount(adapter);
      expect(state.persistenceRecoveryNeeded, `remount ${i}`).toBe(false);
      expect(canonicalJson({ players: state.todayPlayers, grouping: state.groupingEvidence, schedule: state.rotationSchedule, scores: state.matchResults }), `remount ${i}`).toBe(expected);
      console.log(`MODEL_REMOUNT_${String(i).padStart(2, "0")}=PASS`);
    }
  });
  it("10 full activity cycles preserve all independent PlayerHistory/MatchHistory", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter);
    for (let i = 1; i <= 10; i++) {
      await makeActivity(); await mutate(async () => expect(await state.completeActivity("keep")).toBe(true));
      await mutate(() => state.clearCompletedActivitySummary());
      expect(state.completedActivities).toHaveLength(i);
      await unmount(); await mount(adapter); expect(state.persistenceRecoveryNeeded).toBe(false);
      expect(state.completedActivities).toHaveLength(i);
      for (const record of state.completedActivities) await verifyHistory(adapter, record);
      console.log(`MODEL_ACTIVITY_CYCLE_${String(i).padStart(2, "0")}=PASS`);
    }
  });
  it("cross-day does not clear active state or history; new dates apply only to explicit new activity", async () => {
    const adapter = new MemoryPersistenceAdapter(); await mount(adapter); await makeActivity();
    const stored = (await adapter.read<Record<string, unknown>>(ACTIVITY_SESSION_STORAGE_KEY))!.data;
    await adapter.write(ACTIVITY_SESSION_STORAGE_KEY, { ...stored, activityDate: "2020-01-01" });
    await unmount(); await mount(adapter);
    expect(state.activityDate).toBe("2020-01-01"); expect(state.todayPlayers).toHaveLength(8);
    await mutate(async () => expect(await state.completeActivity("keep")).toBe(true));
    expect(state.activityDate).not.toBe("2020-01-01"); expect(state.completedActivities).toHaveLength(1);
  });
  it("legacy confirmed grouping without snapshot fails closed; missing generation is not reclassified", () => {
    expect(() => validateStoredSession({ savedPlayers: [], todayPlayers: [], checkedInPlayerIds: [], newPlayerThisSessionIds: [], completedRoundNumbers: [], groupingConfirmed: true })).toThrow(/LEGACY_UNVERIFIED/);
    expect(() => validateStoredSession({ savedPlayers: [], todayPlayers: [], checkedInPlayerIds: [], newPlayerThisSessionIds: [], completedRoundNumbers: [], rotationSchedule: {} })).toThrow(/generation/);
  });
});
