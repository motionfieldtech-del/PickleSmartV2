import { expect, test } from "@playwright/test";

test("user can open problem feedback and validate required fields", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.getByTestId("problem-feedback-button")).toBeVisible();
  // Expo Web's existing client-side router wiring is covered by source tests;
  // load the route directly here so this smoke test focuses on the form behavior.
  await page.goto("/problem-feedback", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/problem-feedback$/);
  await expect(page.getByText("問題回饋", { exact: true }).last()).toBeVisible();
  await expect(page.getByTestId("feedback-venue-input")).toBeVisible();
  await expect(page.getByTestId("feedback-problem-input")).toBeVisible();
  await expect(page.getByTestId("feedback-suggestion-input")).toBeVisible();

  await page.getByTestId("send-feedback-button").click();
  await expect(page.getByText("請先填寫場館。", { exact: true })).toBeVisible();

  await page.getByTestId("feedback-venue-input").fill("PK Park");
  await page.getByTestId("send-feedback-button").click();
  await expect(page.getByText("請先描述您遇到的問題。", { exact: true })).toBeVisible();

  await page.getByTestId("feedback-problem-input").fill("無法加入球友");
  await page.getByTestId("send-feedback-button").click();
  await expect(page.getByTestId("feedback-notice")).toBeVisible();
});
