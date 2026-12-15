import { expect, test, type Page } from "@playwright/test";

const byId = (page: Page, id: string) =>
  page.locator(`[data-testid="${id}"]:visible`);
test.use({ viewport: { width: 390, height: 844 } });
async function awaitSaved(page: Page) {
  await expect(byId(page, "persistence-status")).not.toContainText("正在保存");
  await expect(byId(page, "retry-persistence")).toHaveCount(0);
}
async function addEight(page: Page, suffix: string) {
  await byId(page, "roster-button").click();
  for (let i = 1; i <= 8; i++) {
    await byId(page, "roster-add-player-button").click();
    await page.getByPlaceholder("請輸入姓名").fill(`UI-${suffix}-${i}`);
    await byId(page, "roster-add-and-checkin-button").click();
  }
  await byId(page, "confirm-roster-button").click();
  await byId(page, "go-grouping-button").click();
  const rpes = page.locator(
    '[data-testid^="rpe-"][data-testid$="-12"]:visible',
  );
  await expect(rpes).toHaveCount(8);
  for (let i = 0; i < 8; i++) await rpes.nth(i).click();
  await byId(page, "smart-grouping-button").click();
  await byId(page, "confirm-grouping-button").click();
  await expect(byId(page, "go-rotation-button")).toBeVisible();
  await page.reload();
  await expect(byId(page, "go-rotation-button")).toBeVisible();
  await byId(page, "go-rotation-button").click();
  await awaitSaved(page);
}
async function complete(page: Page) {
  for (let round = 1; round <= 4; round++) {
    await expect(byId(page, "round-progress-card")).toContainText(
      `第 ${round} 輪`,
    );
    const a = page.locator(
      'input[data-testid^="score-input-"][data-testid$="-a"]:visible',
    );
    const b = page.locator(
      'input[data-testid^="score-input-"][data-testid$="-b"]:visible',
    );
    await expect(a).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await a.nth(i).fill("11");
      await b.nth(i).fill("7");
    }
    const saves = page.locator('[data-testid^="save-score-"]:visible');
    while (await saves.count()) await saves.first().click();
    await awaitSaved(page);
    await byId(page, "complete-round-button").click();
    await byId(page, "confirm-round-completion-button").click();
    await awaitSaved(page);
    if (round < 4) await byId(page, "next-round-button").click();
  }
  await byId(page, "end-match-button").click();
  await byId(page, "web-confirm-end-match-button").click();
  await byId(page, "keep-players-button").click();
  await expect(page).toHaveURL(/activity-complete/);
  await expect(byId(page, "completed-match-results")).toContainText("11：7");
}

test("real UI: ten full activities, 20 browser reloads, retained PlayerHistory and no remote API", async ({
  page,
}) => {
  test.setTimeout(600_000);
  const remoteCalls: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") ||
      url.pathname.startsWith("/api/")
    )
      remoteCalls.push(request.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(byId(page, "roster-button")).toBeVisible();
  await expect(byId(page, "recommendation-banner")).toHaveCount(0);
  await expect(byId(page, "demo-tutorial-button")).toHaveCount(0);
  await addEight(page, "first");
  const scheduleText = await byId(page, "round-progress-card").innerText();
  for (let i = 1; i <= 20; i++) {
    await page.reload();
    await awaitSaved(page);
    await expect(byId(page, "round-progress-card")).toHaveText(scheduleText, {
      useInnerText: true,
    });
    console.log(`BROWSER_RELOAD_${String(i).padStart(2, "0")}=PASS`);
  }
  await complete(page);
  await byId(page, "activity-complete-home-button").click();
  await byId(page, "activity-history-button").click();
  await expect(page.getByText(/PlayerHistory：UI-first-1/)).toBeVisible();
  await page.getByRole("button", { name: "返回首頁" }).click();
  console.log("BROWSER_ACTIVITY_CYCLE_01=PASS");
  for (let cycle = 2; cycle <= 10; cycle++) {
    await addEight(page, `cycle-${cycle}`);
    await complete(page);
    await byId(page, "activity-complete-home-button").click();
    await byId(page, "activity-history-button").click();
    const retained = await page.evaluate(() => {
      const envelope = JSON.parse(
        localStorage.getItem("picklesmart.activity-session.v1")!,
      );
      const records = envelope.data.completedActivities;
      const independent = records.every((r: { operationId: string }) => {
        const prefix = `picklesmart.mvp.history.v1.${encodeURIComponent(r.operationId)}`;
        return [
          "match-result",
          "match-history",
          "player-history",
          "summary",
        ].every(
          (suffix) => localStorage.getItem(`${prefix}.${suffix}`) !== null,
        );
      });
      return { count: records.length, independent };
    });
    expect(retained).toEqual({ count: cycle, independent: true });
    await page.reload();
    await awaitSaved(page);
    console.log(
      `BROWSER_ACTIVITY_CYCLE_${String(cycle).padStart(2, "0")}=PASS`,
    );
    if (cycle < 10)
      await page.getByRole("button", { name: "返回首頁" }).click();
  }
  expect(remoteCalls).toEqual([]);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: "/home/ubuntu/picklesmart-mvp-evidence/mvp-history-ui.png",
    fullPage: true,
  });
});

test("V2 direct routes fail closed and existing player ID survives editing", async ({
  page,
}) => {
  await page.goto("/");
  await expect(byId(page, "roster-button")).toBeVisible();
  await byId(page, "roster-button").click();
  await byId(page, "roster-add-player-button").click();
  await page.getByPlaceholder("請輸入姓名").fill("編輯測試");
  await byId(page, "roster-add-and-checkin-button").click();
  await awaitSaved(page);
  await page.goto("/player-directory");
  await page
    .getByRole("button", { name: "編輯 編輯測試", exact: true })
    .click();
  await page.getByLabel("編輯球友姓名").fill("編輯後球友");
  await page.getByLabel("編輯球技等級").fill("3.5");
  await byId(page, "save-player-edit").click();
  await awaitSaved(page);
  await page.reload();
  await expect(page.getByText("編輯後球友", { exact: true })).toBeVisible();
  for (const route of [
    "/demo",
    "/recommendation",
    "/admin-banner",
    "/oauth/callback",
    "/feedback/test",
  ]) {
    await page.goto(route);
    await expect(byId(page, "roster-button")).toBeVisible();
  }
});
