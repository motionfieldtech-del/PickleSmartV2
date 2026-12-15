import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");
const groupingSource = readFileSync("app/grouping.tsx", "utf8");
const rotationSource = readFileSync("app/rotation.tsx", "utf8");
const activityCompleteSource = readFileSync("app/activity-complete.tsx", "utf8");
const playerDirectorySource = readFileSync("app/player-directory.tsx", "utf8");

const mobileScreenSources = [homeSource, groupingSource, rotationSource];

describe("主要操作入口繫結", () => {
  it("首頁今日分組入口使用 roster confirmation guard", () => {
    expect(homeSource).toContain("canProceedAfterRosterConfirmation");
    expect(homeSource).toMatch(/canProceedAfterRosterConfirmation[\s\S]*router\.push\("\/grouping" as never\)/);
  });

  it("首頁輪轉排程入口使用 roster confirmation guard", () => {
    expect(homeSource).toContain("canProceedAfterRosterConfirmation");
    expect(homeSource).toMatch(/canProceedAfterRosterConfirmation[\s\S]*router\.push\("\/rotation" as never\)/);
  });

  it("首頁 Guard 被阻止時使用集中管理的提示訊息", () => {
    expect(homeSource).toContain("getRosterConfirmationGuardMessage");
  });

  it("首頁 Guard 失敗時保留返回今日名單操作", () => {
    expect(homeSource).toContain('router.push("/grouping" as never)');
    expect(homeSource).toContain("getRosterConfirmationGuardMessage");
  });

  it("首頁 Guard 接線仍以 rosterConfirmed 為唯一狀態來源", () => {
    expect(homeSource).toContain("rosterConfirmed");
    expect(homeSource).not.toContain("todayConfirmed");
  });

  it("首頁兩個正式入口都保留 router push 目標", () => {
    expect(homeSource).toContain('router.push("/grouping" as never)');
    expect(homeSource).toContain('router.push("/rotation" as never)');
  });

  it("首頁的參加、今日分組與輪轉排程入口皆已連接", () => {
    expect(homeSource).toContain('testID="attendance-button"');
    expect(homeSource).toContain("beginCheckIn()");
    expect(homeSource).toContain('router.push("/grouping" as never)');
    expect(homeSource).toContain('router.push("/rotation" as never)');
    expect(homeSource).toContain('testID="demo-tutorial-button"');
    expect(homeSource).not.toContain('router.push("/demo" as never)');
    expect(homeSource).toContain("示範功能不在本次 MVP 範圍");
    expect(homeSource).toContain('testID="feedback-button"');
    expect(homeSource).toContain("savedPlayers");
    expect(homeSource).toContain('testID="saved-players-hint"');
    expect(homeSource).toContain("已保留球友 {savedPlayers.length} 位");
    expect(homeSource).toContain("可從「球友資料」加入今日活動");
    expect(homeSource).toContain('router.push("/player-directory" as never)');
    expect(homeSource).toContain("程式開發者：陳品言");
  });

  it("首頁停用推薦查詢並保留未啟用的 V2 原始素材", () => {
    expect(homeSource).toContain("showRecommendationBanner");
    expect(homeSource).toContain('testID="recommendation-banner"');
    expect(homeSource).toContain('testID="recommendation-banner-image"');
    expect(homeSource).toContain("enabled: !isLocalOnly(), retry: false");
    expect(homeSource).toContain("showRecommendationBanner && bannerSettings.isVisible");
    expect(homeSource).toContain("bannerSettings.imageUrl");
    expect(homeSource).toContain("bannerSettings.recommendationPath");
    expect(homeSource).toContain('testID="recommendation-banner-image-content"');
    expect(homeSource).not.toContain('require("../../assets/images/pickle-smart-recommendation-banner.png")');
    expect(homeSource).toContain("resizeMode=\"contain\"");
    expect(homeSource).toContain("aspectRatio: 1672 / 941");
    expect(homeSource).toContain('testID="close-recommendation-banner"');
    expect(homeSource).toContain("setShowRecommendationBanner(false)");
    expect(homeSource).toContain('backgroundColor: "#D92D20"');
    expect(homeSource).toContain("setShowRecommendationBanner(false)");
  });

  it("今日分組頁具備智慧分組、重新分組與確認分組操作", () => {
    expect(groupingSource).toContain('testID={`checkin-${player.id}`}');
    expect(groupingSource).toContain('testID="confirm-roster-button"');
    expect(groupingSource).toContain('testID="smart-grouping-button"');
    expect(groupingSource).toContain('testID="regroup-button"');
    expect(groupingSource).toContain('testID="confirm-grouping-button"');
    expect(groupingSource).toContain('testID="go-rotation-button"');
    expect(groupingSource).toContain("setIsConfirmed(true)");
    expect(groupingSource).toContain("目前人數不足 12 人，仍可進行分組。");
    expect(groupingSource).toContain("todayPlayers.filter");
    expect(groupingSource).toContain("prepareGroupingPlayers(checkedInPlayers");
    expect(groupingSource).toContain("createSmartGroups(prepared.inputPlayers, 0)");
    expect(groupingSource).toContain('testID={`rest-${player.id}`}');
    expect(groupingSource).toContain("const hasMinimumRosterSize = checkedInPlayers.length >= 2;");
    expect(groupingSource).toContain("const isRosterConfirmed = rosterConfirmed && hasMinimumRosterSize;");
    expect(groupingSource).toContain("if (!hasMinimumRosterSize)");
    expect(groupingSource).toContain("disabled={isRosterConfirmed || !hasMinimumRosterSize}");
    expect(groupingSource).toContain("至少需要 2 位球友已報到");
    expect(groupingSource).toContain("自覺用力程度（RPE）");
    expect(groupingSource).toContain("Borg 自覺用力度量表（RPE）");
    expect(groupingSource).toContain("RPE × 10 ≈ 心率（bpm）");
    expect(groupingSource).toContain("心跳數約 130 bpm，RPE 約 13。");
    expect(groupingSource).not.toContain("heartRate");
    expect(groupingSource).not.toContain("estimatedHeartRate");
    expect(groupingSource).not.toContain("calculatedHeartRate");
    expect(groupingSource).toContain("Array.from({ length: 15 }, (_, index) => index + 6)");
    expect(groupingSource).toContain('testID={`rpe-${player.id}-${rpe}`}');
    expect(groupingSource).toContain("活動負荷：{player.activityLoadLevel}");
    expect(groupingSource).toContain("尚未填寫");
  });

  it("名單確認後仍可填寫 RPE，確認分組後才鎖定 RPE", () => {
    expect(groupingSource).toContain("groupingConfirmed");
    expect(groupingSource).toContain("disabled={groupingConfirmed}");
    expect(groupingSource).not.toContain("RpeSelector player={player} disabled={isRosterConfirmed}");
  });

  it("輪轉排程頁具備下一輪、完整排程與重新產生操作", () => {
    expect(rotationSource).toContain('testID="next-round-button"');
    expect(rotationSource).toContain('testID="complete-round-button"');
    expect(rotationSource).toContain('testID="confirm-round-completion-button"');
    expect(rotationSource).toContain('testID="toggle-full-schedule-button"');
    expect(rotationSource).toContain('testID="regenerate-rotation-button"');
    expect(rotationSource).toContain('testID="end-match-button"');
    expect(rotationSource).toContain('testID="keep-players-button"');
    expect(rotationSource).toContain('testID="delete-new-players-button"');
    expect(rotationSource).toContain('testID="confirm-delete-new-players-button"');
    expect(rotationSource).toContain('router.replace("/activity-complete" as never)');
    expect(rotationSource).toContain("const canEndMatch = groupingConfirmed;");
    expect(rotationSource).not.toContain("const canEndMatch = groupingConfirmed && Boolean(schedule);");
    expect(rotationSource).toContain('Alert.alert("結束今天的比賽？"');
    expect(rotationSource).toContain('{ text: "取消", style: "cancel" }');
    expect(rotationSource).toContain('{ text: "結束比賽", style: "destructive", onPress: () => setEndMatchStep("choices") }');
    expect(rotationSource).toContain('Platform.OS === "web"');
    expect(rotationSource).toContain('testID="web-end-match-begin-confirmation"');
    expect(rotationSource).toContain('testID="web-confirm-end-match-button"');
    expect(rotationSource).toContain("setCurrentRoundIndex(nextRoundIndex)");
    expect(rotationSource).toContain("canEnterNextRound(completedRoundNumbers");
    expect(rotationSource).toContain("createSmartRotationSchedule(checkedInPlayers, revision");
    expect(rotationSource).toContain("本輪輪休：{round.restingPlayers.map((player) => player.name).join");
    expect(rotationSource).toContain("上一輪輪休者已重新加入上場名單。");
  });

  it("活動結束摘要與球友資料畫面連接至正式活動資料，不會讀取示範 NPC", () => {
    expect(activityCompleteSource).toContain('testID="activity-complete-home-button"');
    expect(activityCompleteSource).toContain('testID="view-player-directory-button"');
    expect(activityCompleteSource).toContain('router.push("/player-directory" as never)');
    expect(playerDirectorySource).toContain("savedPlayers");
    expect(playerDirectorySource).toContain("addSavedPlayerToActivity");
    expect(activityCompleteSource).not.toContain("createDemoPlayers");
    expect(playerDirectorySource).not.toContain("createDemoPlayers");
  });

  it("活動完成頁顯示每個 AFS Rule 的完整狀態與 reason", () => {
    expect(activityCompleteSource).toContain("{item.status}");
    expect(activityCompleteSource).toContain("{item.reason}");
    expect(activityCompleteSource).toContain("目前無法產生有效 AFS");
    expect(activityCompleteSource).toContain("目前資料不足，尚無法計算有效 AFS。");
    expect(activityCompleteSource).not.toContain('"N.E."');
  });

  it("三個頁面均保留底部安全區與可捲動內容，主要操作使用大型觸控範圍", () => {
    expect(mobileScreenSources.every((source) => source.includes('<ScreenContainer edges={["top", "bottom", "left", "right"]}>'))).toBe(true);
    expect(mobileScreenSources.every((source) => source.includes("<ScrollView"))).toBe(true);
    expect(homeSource).toContain("minHeight: 62");
    expect(groupingSource).toContain("minHeight: 60");
    expect(rotationSource).toContain("minHeight: 62");
    expect(mobileScreenSources.every((source) => !source.includes('position: "absolute"'))).toBe(true);
  });
});


describe("V1.2 today activity UX wiring", () => {
  it("shows activity state and a continue action on the homepage", () => {
    expect(homeSource).toContain("workflowStarted");
    expect(homeSource).toContain('testID="activity-status-card"');
    expect(homeSource).toContain('testID="continue-activity-button"');
    expect(homeSource).toContain("今日活動進行中");
  });
  it("requires explicit score confirmation and protects completed results", () => {
    expect(rotationSource).toContain("onDraftScoreChange");
    expect(rotationSource).toContain("handleConfirmScore");
    expect(rotationSource).toContain("已有比賽結果，無法直接重新產生輪轉");
    expect(rotationSource).toContain("disabled={isLastRound || !canMoveToNextRound}");
    expect(rotationSource).toContain('testID="round-progress-card"');
  });
  it("renders completed match result snapshots", () => {
    expect(activityCompleteSource).toContain('testID="completed-match-results"');
    expect(activityCompleteSource).toContain("matchResultsSnapshot");
    expect(activityCompleteSource).toContain("逐項讀回驗證");
    expect(activityCompleteSource).not.toContain("clearCompletedActivitySummary()");
  });
});
