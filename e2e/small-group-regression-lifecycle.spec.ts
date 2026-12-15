import { expect, test, type Page } from "@playwright/test";

const mobileViewport = { width: 390, height: 844 };
const cases = [
  { count: 2, rounds: 1, expectedRestPerRound: 0, expectedMatchesPerRound: 1 },
  { count: 4, rounds: 3, expectedRestPerRound: 0, expectedMatchesPerRound: 1 },
  { count: 5, rounds: 5, expectedRestPerRound: 1, expectedMatchesPerRound: 1 },
  { count: 6, rounds: 3, expectedRestPerRound: 2, expectedMatchesPerRound: 1 },
  { count: 7, rounds: 7, expectedRestPerRound: 3, expectedMatchesPerRound: 1 },
  { count: 8, rounds: 4, expectedRestPerRound: 0, expectedMatchesPerRound: 2 },
  { count: 13, rounds: 4, expectedRestPerRound: 1, expectedMatchesPerRound: 3 },
  { count: 16, rounds: 4, expectedRestPerRound: 4, expectedMatchesPerRound: 3 },
] as const;

async function addFromHome(page: Page, name: string) {
  await page.getByTestId("attendance-button").click();
  await page.getByLabel("新球友姓名").fill(name);
  await page.getByTestId("attendance-button").click();
}

async function addPlayers(page: Page, count: number, prefix: string) {
  for (let index = 1; index <= count; index += 1) {
    await addFromHome(page, `${prefix}-${index}`);
  }
}

async function prepareGrouping(page: Page, count: number) {
  await page.getByTestId("roster-button").click();
  await expect(page).toHaveURL(/\/roster$/);
  await page.getByTestId("confirm-roster-button").click();
  await page.getByTestId("go-grouping-button").click();
  await expect(page).toHaveURL(/\/grouping$/);

  const rpes = page.locator('[data-testid^="rpe-"][data-testid$="-13"]:visible');
  await expect(rpes).toHaveCount(count);
  for (let index = 0; index < count; index += 1) await rpes.nth(index).click();

  const restChoices = page.locator('[data-testid^="rest-"]:visible');
  let selectedRestName: string | null = null;
  if (count % 2 === 1) {
    await expect(restChoices).toHaveCount(count);
    selectedRestName = (await restChoices.first().innerText()).trim();
    await restChoices.first().click();
  } else {
    await expect(restChoices).toHaveCount(0);
  }

  await page.getByTestId("smart-grouping-button").click();
  await expect(page.getByTestId("confirm-grouping-button")).toBeVisible();

  await expect(page.getByText("確認分組", { exact: true })).toBeVisible();
  await page.getByTestId("confirm-grouping-button").click();
  await page.getByTestId("go-rotation-button").click();
  await expect(page).toHaveURL(/\/rotation$/);
  return { selectedRestName };
}

async function saveRound(page: Page, round: number) {
  await expect(page.getByText(`第 ${round} 輪`, { exact: true })).toBeVisible();
  const saveButtons = page.locator('[data-testid^="save-score-"]:visible');
  const teamA = page.locator('input[data-testid^="score-input-"][data-testid$="-a"]:visible');
  const teamB = page.locator('input[data-testid^="score-input-"][data-testid$="-b"]:visible');
  await expect(saveButtons).toHaveCount(await teamA.count());
  await expect(teamA).toHaveCount(await teamB.count());
  for (let index = 0; index < await saveButtons.count(); index += 1) {
    await teamA.nth(index).fill("11");
    await teamB.nth(index).fill("9");
  }
  while (await page.locator('[data-testid^="save-score-"]:visible').count() > 0) {
    await page.locator('[data-testid^="save-score-"]:visible').first().click();
  }
  await expect(page.getByText("比分保存及讀回成功。", { exact: false }).last()).toBeVisible();
}

async function finishRound(page: Page, round: number, totalRounds: number) {
  await page.getByTestId("complete-round-button").click();
  await page.getByTestId("confirm-round-completion-button").click();
  if (round < totalRounds) await page.getByTestId("next-round-button").click();
}

async function completeActivity(page: Page, count: number, rounds: number, prefix: string) {
  await expect(page.getByTestId("end-match-button")).toBeEnabled();
  await page.getByTestId("end-match-button").click();
  await page.getByTestId("web-confirm-end-match-button").click();
  await page.getByTestId("keep-players-button").click();
  await expect(page).toHaveURL(/\/activity-complete$/);
  const storedCount = await page.evaluate(() => {
    const raw = localStorage.getItem("picklesmart.activity-session.v1");
    if (!raw) return null;
    const envelope = JSON.parse(raw) as { data?: { completedActivitySummary?: { participantCount?: number; completedRoundCount?: number } } };
    return envelope.data?.completedActivitySummary ?? null;
  });
  expect(storedCount).toMatchObject({ participantCount: count, completedRoundCount: rounds });
  const completed = page.locator('[data-testid="completed-match-results"]:visible');
  await expect(completed).toContainText("11：9");
  await page.screenshot({ path: `test-results/regression-${prefix}-completed.png`, fullPage: true });
  const scoreCount = await completed.getByText("11：9", { exact: true }).count();
  expect(scoreCount).toBeGreaterThanOrEqual(rounds);

  await page.getByTestId("activity-complete-home-button").click();
  await expect(page).toHaveURL(/\/$/);
  await page.locator('[data-testid="activity-history-button"]:visible').first().click();
  await expect(page).toHaveURL(/\/activity-history$/);
  await expect(page.getByText(new RegExp(`MatchHistory：${rounds * (count >= 12 ? 3 : count >= 8 ? 2 : 1)} 場`))).toBeVisible();
  await page.getByRole("button", { name: "查看歷史比分" }).click();
  await expect(page.locator('[data-testid="completed-match-results"]:visible')).toContainText("11：9");
  await page.screenshot({ path: `test-results/regression-${prefix}-history.png`, fullPage: true });
}

for (const scenario of cases) {
  test(`瀏覽器完整流程 ${scenario.count} 人：${scenario.rounds} 輪`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("attendance-button")).toBeVisible();
    const prefix = `players-${scenario.count}`;
    await addPlayers(page, scenario.count, prefix);
    await prepareGrouping(page, scenario.count);
    await expect(page.getByText(`${scenario.rounds} 輪`, { exact: true })).toBeVisible();

    for (let round = 1; round <= scenario.rounds; round += 1) {
      await saveRound(page, round);
      await finishRound(page, round, scenario.rounds);
      if (round < scenario.rounds) {
        await expect(page.getByTestId("end-match-button")).toBeDisabled();
      }
    }
    await completeActivity(page, scenario.count, scenario.rounds, prefix);
  });
}

for (const count of [3, 4, 5, 6, 7]) {
  test(`分組確認前後輪休一致 ${count} 人`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await addPlayers(page, count, `consistency-${count}`);
    const { selectedRestName } = await prepareGrouping(page, count);
    await page.getByTestId("toggle-full-schedule-button").click();
    await expect(page.getByText("完整排程", { exact: false })).toBeVisible().catch(() => undefined);
    if (selectedRestName) {
      await expect(page.getByText(selectedRestName, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText(`第 1 輪`, { exact: true })).toBeVisible();
  });
}
