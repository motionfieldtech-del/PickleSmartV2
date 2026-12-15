import { expect, test } from "@playwright/test";

test("Expo Web root route loads in Chromium", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.getByText("PickleSmart", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("今日活動", { exact: true })).toBeVisible();
  await expect(page).not.toHaveTitle(/error|not found/i);
});
