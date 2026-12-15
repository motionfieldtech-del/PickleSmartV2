import AsyncStorage from "@react-native-async-storage/async-storage";

import { createFeedbackToken as makeFeedbackToken, getSubmissionKey, type PostActivityFeedback, type ResearchActivity, type ResearchParticipant } from "./research-types";

export type ParticipantValidation = { valid: boolean; participant: ResearchParticipant | null };

export interface ResearchFeedbackRepository {
  createActivity(activity: ResearchActivity): Promise<ResearchActivity>;
  createFeedbackToken(activityId: string): Promise<string>;
  getFeedbackActivityByToken(token: string): Promise<ResearchActivity | null>;
  validateParticipant(activityId: string, participantCode: string): Promise<ParticipantValidation>;
  submitFeedback(feedback: PostActivityFeedback): Promise<{ accepted: boolean; duplicate: boolean }>;
  checkDuplicateSubmission(activityId: string, participantId: string): Promise<boolean>;
}

/** 正式 adapter 可接 Supabase RPC/API；UI 不直接依賴 Supabase SDK。 */
export interface ResearchFeedbackService {
  createActivity(activity: ResearchActivity): Promise<ResearchActivity>;
  createFeedbackToken(activityId: string): Promise<string>;
  getFeedbackActivityByToken(token: string): Promise<ResearchActivity | null>;
  validateParticipant(activityId: string, participantCode: string): Promise<ParticipantValidation>;
  submitFeedback(feedback: PostActivityFeedback): Promise<{ accepted: boolean; duplicate: boolean }>;
  checkDuplicateSubmission(activityId: string, participantId: string): Promise<boolean>;
}

/** Supabase runtime 尚未接線；此 adapter 明確保留正式 service 注入點。 */
export class SupabaseResearchFeedbackRepository implements ResearchFeedbackRepository {
  constructor(private readonly service: ResearchFeedbackService) {}
  createActivity(activity: ResearchActivity) { return this.service.createActivity(activity); }
  createFeedbackToken(activityId: string) { return this.service.createFeedbackToken(activityId); }
  getFeedbackActivityByToken(token: string) { return this.service.getFeedbackActivityByToken(token); }
  validateParticipant(activityId: string, participantCode: string) { return this.service.validateParticipant(activityId, participantCode); }
  submitFeedback(feedback: PostActivityFeedback) { return this.service.submitFeedback(feedback); }
  checkDuplicateSubmission(activityId: string, participantId: string) { return this.service.checkDuplicateSubmission(activityId, participantId); }
}

const ACTIVITY_KEY = "picklesmart.research.feedback.activities.v1";
const SUBMISSIONS_KEY = "picklesmart.research.feedback.submissions.v1";

async function readActivities(): Promise<ResearchActivity[]> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVITY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeActivities(activities: ResearchActivity[]) {
  await AsyncStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities));
}

async function readSubmissions(): Promise<PostActivityFeedback[]> {
  try {
    const raw = await AsyncStorage.getItem(SUBMISSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export class LocalResearchFeedbackRepository implements ResearchFeedbackRepository {
  async createActivity(activity: ResearchActivity) {
    const activities = await readActivities();
    await writeActivities([...activities.filter((item) => item.activityId !== activity.activityId), activity]);
    return activity;
  }

  async createFeedbackToken(activityId: string) {
    const activities = await readActivities();
    const activity = activities.find((item) => item.activityId === activityId);
    if (!activity) throw new Error("找不到可建立回饋 token 的研究活動。");
    if (!activity.feedbackToken) {
      activity.feedbackToken = makeFeedbackToken();
      await writeActivities(activities);
    }
    return activity.feedbackToken;
  }

  async getFeedbackActivityByToken(token: string) {
    const activities = await readActivities();
    return activities.find((activity) => activity.feedbackToken === token) ?? null;
  }

  async validateParticipant(activityId: string, participantCode: string): Promise<ParticipantValidation> {
    const activity = (await readActivities()).find((item) => item.activityId === activityId);
    const valid = Boolean(activity && /^P\d{3,}$/.test(participantCode.trim().toUpperCase()));
    return {
      valid,
      participant: valid ? { id: `local-${participantCode.toUpperCase()}`, participantCode: participantCode.toUpperCase(), siteCode: activity!.siteCode, consentStatus: "consented" } : null,
    };
  }

  async checkDuplicateSubmission(activityId: string, participantId: string) {
    const key = getSubmissionKey(activityId, participantId);
    return (await readSubmissions()).some((item) => getSubmissionKey(item.activityId, item.participantId) === key);
  }

  async submitFeedback(feedback: PostActivityFeedback) {
    if (await this.checkDuplicateSubmission(feedback.activityId, feedback.participantId)) return { accepted: false, duplicate: true };
    const submissions = await readSubmissions();
    await AsyncStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([...submissions, feedback]));
    return { accepted: true, duplicate: false };
  }
}

export const researchFeedbackRepository = new LocalResearchFeedbackRepository();
