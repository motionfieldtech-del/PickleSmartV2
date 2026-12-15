import { expect, test } from "@playwright/test";

const mobileViewport = { width: 390, height: 844 };

async function addFromHome(page: import("@playwright/test").Page, name: string) {
  await page.getByTestId("attendance-button").click();
  await page.getByLabel("新球友姓名").fill(name);
  await page.getByTestId("attendance-button").click();
}

async function saveCurrentRound(page: import("@playwright/test").Page) {
  const save = page.locator('[data-testid^="save-score-"]:visible');
  await expect(save).toHaveCount(1);
  await page.locator('input[data-testid^="score-input-"][data-testid$="-a"]:visible').fill("11");
  await page.locator('input[data-testid^="score-input-"][data-testid$="-b"]:visible').fill("9");
  await save.click();
  await expect(page.getByText("比分保存及讀回成功。", { exact: false })).toBeVisible();
}

async function confirmCurrentRound(page: import("@playwright/test").Page) {
  await page.getByTestId("complete-round-button").click();
  await page.getByTestId("confirm-round-completion-button").click();
}

test.describe("PickleSmart 3 人小團體完整流程", () => {
  test.use({ viewport: mobileViewport });

  test("三人報到、三輪 1v1、刷新續打、完成與歷史讀回", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("attendance-button")).toBeVisible();

    await addFromHome(page, "三人測試甲");
    await addFromHome(page, "三人測試乙");
    await addFromHome(page, "三人測試丙");

    await page.getByTestId("roster-button").click();
    await expect(page).toHaveURL(/\/roster$/);
    await page.getByTestId("confirm-roster-button").click();
    await page.getByTestId("go-grouping-button").click();
    await expect(page).toHaveURL(/\/grouping$/);

    const rpes = page.locator('[data-testid^="rpe-"][data-testid$="-13"]:visible');
    await expect(rpes).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) await rpes.nth(index).click();
    await page.locator('[data-testid^="rest-"]:visible').first().click();
    await page.getByTestId("smart-grouping-button").click();
    await page.getByTestId("confirm-grouping-button").click();
    await page.getByTestId("go-rotation-button").click();
    await expect(page).toHaveURL(/\/rotation$/);

    await expect(page.getByText("3 輪", { exact: true })).toBeVisible();
    await expect(page.getByText("第 1 輪", { exact: true })).toBeVisible();
    await saveCurrentRound(page);
    await confirmCurrentRound(page);
    await page.getByTestId("next-round-button").click();

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("第 2 輪", { exact: true })).toBeVisible();
    await saveCurrentRound(page);
    await confirmCurrentRound(page);
    await expect(page.getByTestId("end-match-button")).toBeDisabled();
    await page.getByTestId("next-round-button").click();

    await expect(page.getByText("第 3 輪", { exact: true })).toBeVisible();
    await saveCurrentRound(page);
    await confirmCurrentRound(page);
    await expect(page.getByTestId("end-match-button")).toBeEnabled();
    await page.getByTestId("end-match-button").click();
    await page.getByTestId("web-confirm-end-match-button").click();
    await page.getByTestId("keep-players-button").click();

    await expect(page).toHaveURL(/\/activity-complete$/);
    await expect(page.getByText("本次比賽已結束", { exact: true })).toBeVisible();
    await expect(page.getByText("3 輪", { exact: true })).toBeVisible();
    await expect(page.locator('[data-testid="completed-match-results"]:visible')).toContainText("11：9");
    await expect(page.locator('[data-testid="completed-match-results"]:visible').locator("text=11：9")).toHaveCount(3);
    await page.screenshot({ path: "test-results/small-group-3-completed.png", fullPage: true });

    await page.getByTestId("activity-complete-home-button").click();
    await expect(page).toHaveURL(/\/$/);
    await page.locator('[data-testid="activity-history-button"]:visible').first().click();
    await expect(page).toHaveURL(/\/activity-history$/);
    await expect(page.getByText("MatchHistory：3 場", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "查看歷史比分" }).click();
    await expect(page.locator('[data-testid="completed-match-results"]:visible')).toContainText("11：9");
    await expect(page.locator('[data-testid="completed-match-results"]:visible').locator("text=11：9")).toHaveCount(3);
    await page.screenshot({ path: "test-results/small-group-3-history.png", fullPage: true });
  });
});
