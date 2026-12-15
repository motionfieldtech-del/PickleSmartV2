export const FEEDBACK_RECIPIENT = "motionfieldtech@gmail.com";

export type FeedbackForm = {
  venue: string;
  problem: string;
  suggestion: string;
};

export type FeedbackValidation =
  | { valid: true }
  | { valid: false; field: "venue" | "problem"; message: string };

export function validateFeedbackForm(input: FeedbackForm): FeedbackValidation {
  if (!input.venue.trim()) {
    return { valid: false, field: "venue", message: "請先填寫場館。" };
  }
  if (!input.problem.trim()) {
    return { valid: false, field: "problem", message: "請先描述您遇到的問題。" };
  }
  return { valid: true };
}

export function buildFeedbackEmail(input: FeedbackForm) {
  const venue = input.venue.trim();
  const problem = input.problem.trim();
  const suggestion = input.suggestion.trim();
  const subject = `[PickleSmart 問題回饋] ${venue}`;
  const body = [
    "PickleSmart 問題回饋",
    "",
    `場館：\n${venue}`,
    "",
    `問題：\n${problem}`,
    "",
    `建議：\n${suggestion}`,
    "",
    "---",
    "PickleSmart V1",
    "使用者問題回饋",
  ].join("\n");

  return {
    recipient: FEEDBACK_RECIPIENT,
    subject,
    body,
    url: `mailto:${FEEDBACK_RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}
