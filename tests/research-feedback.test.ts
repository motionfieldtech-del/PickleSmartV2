import { beforeEach, describe, expect, it, vi } from "vitest";

const mockStorage = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => mockStorage.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockStorage.set(key, value); },
  },
}));

import { createFeedbackToken, createResearchActivity, buildFeedbackUrl, getSubmissionKey, isValidRpe, type PostActivityFeedback, type ResearchActivity } from "../lib/research-types";
import { settleCompletedActivity, createInitialActivitySession, createGuestPlayer } from "../lib/activity-session";
import { LocalResearchFeedbackRepository, SupabaseResearchFeedbackRepository, type ResearchFeedbackService } from "../lib/research-feedback-repository";

const activityInput = {
  activityId: "activity-research-001",
  siteCode: "SITE_A",
  condition: "traditional" as const,
  activityDate: "2026-09-23",
  sessionNumber: 3,
  researchBatch: "batch-2026-A",
};

function makeSession() {
  const initial = createInitialActivitySession();
  const first = createGuestPlayer([], { name: "研究球友甲", skillLevel: 2.5, gender: "男" });
  const second = createGuestPlayer([first], { name: "研究球友乙", skillLevel: 3, gender: "女" });
  return {
    ...initial,
    todayPlayers: [first, second],
    checkedInPlayerIds: [first.id, second.id],
    newPlayerThisSessionIds: [first.id, second.id],
    rosterConfirmed: true,
    groupingConfirmed: true,
    completedRoundNumbers: [1, 2, 3, 4],
    researchActivityConfig: activityInput,
  };
}

describe("research feedback P0", () => {
  beforeEach(() => mockStorage.clear());
  it("requires explicit activity metadata and creates an opaque token", () => {
    const activity = createResearchActivity(activityInput);
    expect(activity.activityId).toBe("activity-research-001");
    expect(activity.siteCode).toBe("SITE_A");
    expect(activity.condition).toBe("traditional");
    expect(activity.sessionNumber).toBe(3);
    expect(activity.feedbackToken).toMatch(/^feedback-/);
    expect(() => createResearchActivity({} as never)).toThrow();
    expect(createFeedbackToken()).not.toBe(createFeedbackToken());
  });

  it("builds a token-only feedback URL", () => {
    const url = buildFeedbackUrl("feedback-secret-token", "https://research.example.test/");
    expect(url).toBe("https://research.example.test/feedback/feedback-secret-token");
    expect(url).not.toContain("participant");
    expect(url).not.toContain("P001");
  });

  it("validates the existing RPE 6–20 range", () => {
    expect(isValidRpe(6)).toBe(true);
    expect(isValidRpe(20)).toBe(true);
    expect(isValidRpe(5)).toBe(false);
    expect(isValidRpe(21)).toBe(false);
    expect(isValidRpe(6.5)).toBe(false);
  });

  it("creates research metadata only from explicit configuration", () => {
    const settled = settleCompletedActivity(makeSession(), "keep");
    expect(settled.nextSession.completedResearchActivity).toMatchObject(activityInput);
    expect(settled.nextSession.completedResearchActivity?.feedbackToken).toMatch(/^feedback-/);
    expect(settled.summary.completedRoundCount).toBe(4);
    expect(settled.nextSession.todayPlayers).toHaveLength(0);
    expect(settled.nextSession.researchActivityConfig).toBeNull();
  });

  it("does not create a fake research activity without configuration", () => {
    const session = { ...makeSession(), researchActivityConfig: null };
    const settled = settleCompletedActivity(session, "delete-new");
    expect(settled.nextSession.completedResearchActivity).toBeNull();
    expect(settled.removedPlayerIds).toHaveLength(2);
  });

  it("uses activityId + participantId as the duplicate key", () => {
    expect(getSubmissionKey("activity-1", "P001")).toBe("activity-1:P001");
    expect(getSubmissionKey("activity-1", "P001")).toBe(getSubmissionKey("activity-1", "P001"));
    expect(getSubmissionKey("activity-1", "P001")).not.toBe(getSubmissionKey("activity-2", "P001"));
  });

  it("completes the local mock flow with participant validation and duplicate protection", async () => {
    const repository = new LocalResearchFeedbackRepository();
    const activity = await repository.createActivity(createResearchActivity(activityInput));
    expect((await repository.getFeedbackActivityByToken(activity.feedbackToken))?.activityId).toBe(activity.activityId);
    expect((await repository.validateParticipant(activity.activityId, "P001")).valid).toBe(true);
    expect((await repository.validateParticipant(activity.activityId, "not-a-code")).valid).toBe(false);
    const feedback: PostActivityFeedback = {
      participantId: "P001",
      activityId: activity.activityId,
      sessionNumber: activity.sessionNumber,
      siteCode: activity.siteCode,
      condition: activity.condition,
      rpe: 12,
      activityLoadLevel: "L3",
      feedbackAnswers: { other: "" },
      submittedAt: new Date().toISOString(),
      questionnaireVersion: "v3",
      questionnaireStatus: "prototype",
    };
    expect(await repository.submitFeedback(feedback)).toEqual({ accepted: true, duplicate: false });
    expect(await repository.submitFeedback(feedback)).toEqual({ accepted: false, duplicate: true });
  });

  it("allows the formal repository adapter to be replaced by an injected service", async () => {
    const activity: ResearchActivity = createResearchActivity(activityInput);
    const feedback: PostActivityFeedback = {
      participantId: "P001",
      activityId: activity.activityId,
      sessionNumber: activity.sessionNumber,
      siteCode: activity.siteCode,
      condition: activity.condition,
      rpe: 12,
      activityLoadLevel: "L3",
      feedbackAnswers: { other: "" },
      submittedAt: new Date().toISOString(),
      questionnaireVersion: "v3",
      questionnaireStatus: "prototype",
    };
    const service: ResearchFeedbackService = {
      createActivity: async (value) => value,
      createFeedbackToken: async () => activity.feedbackToken,
      getFeedbackActivityByToken: async () => activity,
      validateParticipant: async () => ({ valid: true, participant: { id: "p-1", participantCode: "P001", siteCode: "SITE_A", consentStatus: "consented" } }),
      submitFeedback: async () => ({ accepted: true, duplicate: false }),
      checkDuplicateSubmission: async () => false,
    };
    const repository = new SupabaseResearchFeedbackRepository(service);
    expect(await repository.validateParticipant(activity.activityId, "P001")).toMatchObject({ valid: true });
    expect(await repository.submitFeedback(feedback)).toEqual({ accepted: true, duplicate: false });
  });
});
