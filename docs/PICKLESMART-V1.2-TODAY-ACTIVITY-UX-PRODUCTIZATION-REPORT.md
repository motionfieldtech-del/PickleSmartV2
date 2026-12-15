# PickleSmart V1.2 — 今日活動流程 UX Productization Report

**Baseline:** `9a9dbc5632c20954eb0ee899bc11d12b92fe068e`  
**Branch:** `main`  
**Scope:** 今日活動流程產品化、比分保護、輪次 gating、活動結果 snapshot、restart recovery 與 UX 狀態提示  
**Supabase / Migration:** 未修改／未執行  
**GitHub Push:** 未執行

## 1. Audit findings

V1.2 開始時，PickleSmart 已具備 Local-first persistence 與 MatchResult 核心邏輯，但一般使用者仍需要從畫面推斷目前階段與下一步。主要風險包括：

- 首頁缺少清楚的「未開始／進行中／已完成」活動狀態。
- 已完成比賽結果可能在重新產生輪轉時被清除。
- 比分輸入可能與正式完成比賽混在同一個狀態更新流程。
- 輪次進度沒有清楚列出已完成與未完成球場。
- 活動完成後 active session reset 會清除現場資料，結果頁需要依賴 snapshot 才能完整顯示今日結果。
- restart 後需要保留正確的活動階段與比分結果。

## 2. P0 修正

### P0-1：保護已完成 MatchResult

`app/rotation.tsx` 的重新產生輪轉操作現在會先檢查 `matchResults`：

- 只要存在 `status === "completed"` 的結果，就阻擋重新產生輪轉。
- 顯示「已有比賽結果，無法直接重新產生輪轉。已完成的比賽結果會保留。」。
- 沒有清除任何已完成比分。
- 尚未完成的 pending 結果仍可在沒有 completed 結果時由既有流程清除。

### P0-2：活動完成後保留比賽結果

`CompletedActivitySummary` 擴充為保存：

- `matchResultsSnapshot: MatchResult[]`
- `rotationScheduleSnapshot: RotationSchedule | null`

`settleCompletedActivity()` 會先 deep-copy 比賽結果與輪轉排程，再清空 active session。`/activity-complete` 不會從空的 active session 重新計算，而是讀取完成活動 snapshot。

### P0-3：比分輸入與正式完成分離

比分流程現在是兩個明確步驟：

1. 使用者輸入 A 隊、B 隊比分；輸入框只更新 local draft state。
2. 使用者按「儲存比分／確認比賽結果」後才執行 validation、勝負判定與 `MatchResult = completed`。

因此，輸入第二個比分時，MatchResult 仍然是 pending；只有確認按鈕成功後才會保存 completed result。

## 3. 首頁 UX

修改 `app/(tabs)/index.tsx`：

- 使用既有 `workflowStarted`、`rosterConfirmed`、`groupingConfirmed`、`rotationSchedule`、`completedActivitySummary` 判斷活動階段。
- 新增活動狀態卡：未開始、今日名單、智慧分組、今日活動進行中、今日活動已完成。
- 提供「開始今日活動」、「確認今日名單」、「前往智慧分組」、「繼續比賽」、「查看今日結果」等 contextual action。
- restart restore 未完成時顯示「正在恢復今日活動…」。
- 保留原有 Banner、今日參加人數與主要操作入口。
- Banner 導覽保留既有推薦頁路徑，並加入安全 default fallback；Banner 的視覺與 session close 行為未改變。

## 4. 今日名單 UX

修改 `app/roster.tsx`：

- 保留既有 `todayPlayers`、`checkedInPlayerIds`、`rosterConfirmed` 狀態來源。
- 清楚顯示目前球友人數與已報到狀態。
- 保留至少 2 位已報到球友才能確認名單的既有條件。
- 確認後提供前往智慧分組的明確下一步。
- 沒有新增第二套 confirmation state。

## 5. 分組 UX

修改 `app/grouping.tsx`：

- 加強正式流程的目前階段與下一步提示。
- 保留 `lib/grouping.ts` 的既有 8–16 人演算法與資料結構。
- 保留 RPE、分組確認與 route guard 的既有責任邊界。
- 沒有修改 grouping algorithm、RPE 規則或 AFS。

## 6. 輪轉 UX

修改 `app/rotation.tsx`：

- 正式活動文案由「示範排程摘要」改為「今日輪轉排程」。
- 顯示目前第幾輪、總輪數、已完成球場數與未完成球場列表。
- 顯示每一面球場的完成／未完成狀態。
- restart 後依既有 completed-round state 定位到第一個未完成輪次。
- 返回提示改為「比賽結果會自動保存；已完成的比賽結果會保留。」。
- `next-round-button` 在本輪尚未完成時真正 disabled。
- `complete-round-button` 在仍有未完成球場時真正 disabled。
- 保留 grouping confirmation guard 與既有輪轉演算法。

## 7. 比分 UX

- 每個球場顯示 A 隊／B 隊與球員姓名。
- 使用 number-pad 輸入整數比分。
- 不接受空白、非整數或平手結果；沿用 `lib/match-results.ts` 的 validation。
- 按確認後顯示 completed 狀態、勝隊與比分。
- 已完成比賽的輸入框不可再編輯。

## 8. Round gating

目前的必要條件：

- 本輪每個球場都必須有 completed MatchResult。
- 主持人必須確認本輪完成。
- 下一輪按鈕只有在前一輪完成後才 enabled。
- 第 4 輪所有球場完成且被確認後，才可結束活動。
- 活動結束前不會因只有部分比分而提前完成。

## 9. MatchResult protection

保護範圍包括：

- completed MatchResult 不可被重新產生輪轉清除。
- active session persistence 會保存 `matchResults`。
- completed snapshot 使用既有 `MatchResult` 型別，不建立第二套結果型別。
- UI 的 draft score 與正式 MatchResult 分離。

## 10. Completed Activity Snapshot

完成活動時，`completedActivitySummary` 保存：

- 參加人數
- 完成輪數
- 分組完成狀態
- AFS 結果
- 全部 MatchResult snapshot
- 完整 RotationSchedule snapshot

active session 仍可 reset，但今日結果不會遺失。

## 11. Activity Complete Results

`app/activity-complete.tsx` 現在顯示「今日比賽結果」卡片，依序列出：

- 第 1–4 輪
- 每輪每面球場
- A 隊球員
- B 隊球員
- 比分
- 勝隊
- 尚未完成狀態（若 snapshot 中存在未完成資料）

頁面同時保留原有活動完成摘要、AFS 摘要、研究回饋與返回首頁操作。

## 12. Restart recovery

已驗證：

- restore UI 在 session 還原期間顯示「正在恢復今日活動…」。
- 已保存的 roster／grouping／rotation／round progress 會由既有 persistence adapter 還原。
- rotation 會定位到第一個未完成輪次。
- 已完成 MatchResult 會保留並鎖定。
- 完成活動摘要可在 restart 後供首頁與 activity-complete 使用。

## 13. Persistence

本次沒有替換 PersistenceAdapter，也沒有新增第二套活動狀態。沿用：

- versioned AsyncStorage envelope
- safe fallback 與 corrupted state recovery
- `ActivitySessionState` 的既有 persistence boundary
- `completedActivitySummary` 作為活動完成後的結果 snapshot

## 14. Browser E2E

完整 Browser E2E：**9 passed**。

重點 lifecycle E2E：**5 passed**，涵蓋：

- 未完成名單時直接進入 grouping／rotation 的 guard
- Banner 顯示、關閉與主要首頁操作不受阻擋
- 8 位球友完整流程：名單、分組、RPE、四輪比分、活動完成與返回首頁
- refresh 後恢復名單確認
- Research feedback、Demo、Player Directory isolation

Banner 專項：**3 passed**，涵蓋推薦頁導覽、admin authentication boundary、session reload 顯示。

## 15. Native Android

本次未重新執行 Pixel 6／Windows Maestro 驗證；依目前任務上下文，Native Android UX validation = **PENDING**。沒有修改 Native TextInput architecture、Maestro YAML、APK 或 EAS。

## 16. TypeScript

`pnpm check`：**PASS**。

## 17. Vitest

完整 Vitest（排除既有 EAS environment test）：

- **20 test files passed**
- **150 tests passed**
- **1 existing test skipped**（`tests/auth.logout.test.ts`）
- `tests/eas-auth.test.ts` 未納入本次回歸，因其需要外部 EAS 認證環境。

重點 V1.2 targeted regression：**31 tests passed**，涵蓋 lifecycle、snapshot、MatchResult 與 interaction wiring。

## 18. lint

`pnpm lint`：**PASS**，0 errors、2 warnings。

Warnings 為 `app/rotation.tsx` 既有 React Hook dependency warnings，不阻擋 build 或測試，未在本次擴大修正範圍。

## 19. build

`pnpm build`：**PASS**。

Server bundle 成功產生於 `dist/index.js`。

## 20. git diff --check

`git diff --check`：**PASS**。

## 21. Regression

確認未修改：

- `lib/grouping.ts`
- `lib/rotation.ts`
- `lib/activity-load.ts`
- `lib/afs.ts`
- `lib/afs-types.ts`
- `tests/afs.test.ts`
- Research P0 相關檔案
- `supabase/`
- migration / RLS / backend sync
- Native TextInput architecture
- Native automation architecture

AFS R02/R03/R08/R09 維持原狀並繼續由既有測試保護。

## 22. Known issues

1. Expo 依賴檢查提示目前套件版本可更新至同一 SDK 的較新 patch 版本；本次沒有升級 dependency。
2. Expo Web runtime 仍輸出 `shadow*` 與 `pointerEvents` deprecation warnings；沒有造成測試失敗。
3. lint 有 2 個 `app/rotation.tsx` React Hook dependency warnings；本次不改動非必要範圍。
4. Native Android／Pixel 6／Maestro 本次未重新驗證，狀態為 PENDING。
5. EAS authentication test 需要外部認證環境，因此維持既有排除狀態。

## Final acceptance

**PICKLESMART V1.2 = PASS（Web scope）**

Web productization、local persistence、MatchResult protection、round gating、completed activity result display、TypeScript、Vitest、lint、build 與 Browser E2E 均通過。

Native Android 狀態為 **PENDING**，不影響本次 Web scope PASS，但在宣稱完整 Native acceptance 前仍需於授權的 Pixel 6／Windows 環境重跑 Native smoke／Maestro。

**No GitHub push. No Supabase change. No migration executed.**
