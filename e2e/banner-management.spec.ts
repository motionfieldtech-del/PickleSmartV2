import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });
test("MVP homepage never loads a remote recommendation banner", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (request) => { const url = new URL(request.url()); if (url.pathname.startsWith("/api/") || !["127.0.0.1", "localhost"].includes(url.hostname)) calls.push(request.url()); });
  await page.goto("/");
  await expect(page.getByTestId("roster-button")).toBeVisible();
  await expect(page.getByTestId("recommendation-banner")).toHaveCount(0);
  expect(calls).toEqual([]);
});
test("reload does not re-enable disabled V2 recommendation", async ({ page }) => {
  await page.goto("/"); await expect(page.getByTestId("roster-button")).toBeVisible();
  await page.reload(); await expect(page.getByTestId("roster-button")).toBeVisible();
  await expect(page.getByTestId("recommendation-banner")).toHaveCount(0);
});
test("direct admin route is blocked before authentication or query effects", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/")) calls.push(request.url()); });
  await page.goto("/admin-banner");
  await expect(page.getByTestId("roster-button")).toBeVisible();
  await expect(page.getByTestId("save-banner-settings-button")).toHaveCount(0);
  expect(calls).toEqual([]);
});
