export type ResearchCondition = "traditional" | "smart";
export type ConsentStatus = "not_collected" | "consented" | "declined";
export type QuestionnaireStatus = "prototype" | "configured";

export type ResearchParticipant = {
  id: string;
  participantCode: string;
  siteCode: string;
  consentStatus: ConsentStatus;
};

export type ResearchActivity = {
  activityId: string;
  siteCode: string;
  condition: ResearchCondition;
  activityDate: string;
  sessionNumber: number;
  feedbackToken: string;
  researchBatch: string;
};

export type ResearchActivityInput = Omit<ResearchActivity, "feedbackToken"> & {
  feedbackToken?: string | null;
};

export type ResearchSession = {
  participantId: string;
  activityId: string;
  sessionNumber: number;
  siteCode: string;
  condition: ResearchCondition;
  activityDate: string;
};

export type ResearchFeedbackAnswers = Record<string, string>;

export type PostActivityFeedback = {
  participantId: string;
  activityId: string;
  sessionNumber: number;
  siteCode: string;
  condition: ResearchCondition;
  rpe: number;
  activityLoadLevel: string;
  feedbackAnswers: ResearchFeedbackAnswers;
  submittedAt: string;
  questionnaireVersion: string;
  questionnaireStatus: QuestionnaireStatus;
};

export type FeedbackActivityRecord = {
  activity: ResearchActivity;
  submittedParticipantIds: string[];
};

/** 正式題目尚未接入；此 definition 僅描述可插入題目的 contract。 */
export type ResearchQuestionnaireDefinition = {
  version: string;
  status: QuestionnaireStatus;
  questions: Array<{
    key: string;
    type: "rpe" | "scale" | "text";
    required: boolean;
  }>;
};

export const PROTOTYPE_QUESTIONNAIRE: ResearchQuestionnaireDefinition = {
  version: "v3",
  status: "prototype",
  questions: [
    { key: "rpe", type: "rpe", required: true },
    { key: "other", type: "text", required: false },
  ],
};

function randomHex(length: number) {
  const alphabet = "0123456789abcdef";
  let value = "";
  for (let index = 0; index < length; index += 1) {
    value += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return value;
}

export function createOpaqueId(prefix: string) {
  const webUuid = typeof globalThis.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : null;
  return `${prefix}-${webUuid ?? `${Date.now().toString(36)}-${randomHex(24)}`}`;
}

export function createFeedbackToken() {
  return createOpaqueId("feedback");
}

export function createResearchActivity(input: ResearchActivityInput): ResearchActivity {
  if (!input.activityId || !input.siteCode || !input.researchBatch || !input.activityDate || !Number.isInteger(input.sessionNumber)) {
    throw new Error("研究活動必須明確提供 activityId、siteCode、condition、activityDate、sessionNumber 與 researchBatch。");
  }
  return {
    ...input,
    feedbackToken: input.feedbackToken ?? createFeedbackToken(),
  };
}

export function buildFeedbackUrl(token: string, origin?: string) {
  const base = origin ?? (typeof window !== "undefined" ? window.location.origin : "https://picklesmart.example.com");
  return `${base.replace(/\/$/, "")}/feedback/${encodeURIComponent(token)}`;
}

export function isValidRpe(value: number) {
  return Number.isInteger(value) && value >= 6 && value <= 20;
}

export function getSubmissionKey(activityId: string, participantId: string) {
  return `${activityId}:${participantId}`;
}
