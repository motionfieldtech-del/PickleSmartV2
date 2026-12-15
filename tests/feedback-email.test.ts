import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { buildFeedbackEmail, FEEDBACK_RECIPIENT, validateFeedbackForm } from "../lib/feedback-email";

const feedbackSource = readFileSync("app/problem-feedback.tsx", "utf8");
const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");
const layoutSource = readFileSync("app/_layout.tsx", "utf8");

describe("problem feedback email flow", () => {
  it("registers the page and homepage entry without touching the activity flow", () => {
    expect(layoutSource).toContain('<Stack.Screen name="problem-feedback" />');
    expect(homeSource).toContain('router.push("/problem-feedback" as never)');
    expect(homeSource).toContain('testID="problem-feedback-button"');
  });

  it("exposes venue, problem, optional suggestion, and send controls", () => {
    expect(feedbackSource).toContain('testID="feedback-venue-input"');
    expect(feedbackSource).toContain('testID="feedback-problem-input"');
    expect(feedbackSource).toContain('testID="feedback-suggestion-input"');
    expect(feedbackSource).toContain('testID="send-feedback-button"');
  });

  it("requires venue and problem but allows an empty suggestion", () => {
    expect(validateFeedbackForm({ venue: "", problem: "問題", suggestion: "" })).toEqual({
      valid: false,
      field: "venue",
      message: "請先填寫場館。",
    });
    expect(validateFeedbackForm({ venue: "球館", problem: "", suggestion: "" })).toEqual({
      valid: false,
      field: "problem",
      message: "請先描述您遇到的問題。",
    });
    expect(validateFeedbackForm({ venue: "球館", problem: "問題", suggestion: "" })).toEqual({ valid: true });
  });

  it("builds an encoded mailto with the required recipient, subject, and body", () => {
    const email = buildFeedbackEmail({ venue: "PK Park", problem: "無法加入球友", suggestion: "希望增加提示" });
    expect(email.recipient).toBe(FEEDBACK_RECIPIENT);
    expect(email.subject).toBe("[PickleSmart 問題回饋] PK Park");
    expect(email.body).toContain("場館：\nPK Park");
    expect(email.body).toContain("問題：\n無法加入球友");
    expect(email.body).toContain("建議：\n希望增加提示");
    expect(email.url).toContain(`mailto:${FEEDBACK_RECIPIENT}?subject=`);
    expect(email.url).toContain("%5BPickleSmart%20%E5%95%8F%E9%A1%8C%E5%9B%9E%E9%A5%8B%5D");
  });

  it("does not persist feedback data or add backend submission code", () => {
    expect(feedbackSource).not.toContain("AsyncStorage");
    expect(feedbackSource).not.toContain("supabase");
    expect(feedbackSource).not.toContain("trpc.");
    expect(feedbackSource).toContain("Linking.openURL(email.url)");
  });

  it("provides a no-mail-app fallback without claiming the email was sent", () => {
    expect(feedbackSource).toContain("目前裝置沒有可使用的郵件 App");
    expect(feedbackSource).toContain("已開啟郵件 App，請確認內容後寄出。");
    expect(feedbackSource).not.toContain("問題已送出");
  });
});
