# PickleSmart V−2 兩項問題修正與測試報告

**調查/修正模式：** Manus Lite、獨立副本  
**原始來源：** `/home/ubuntu/PickleSmart-code-only-20261120`  
**修正副本：** `/home/ubuntu/PickleSmart-V2-fix-20261122`  
**原始來源未修改：** 是  
**Git commit/push/merge/build/deploy：** 均未執行  

## 1. 來源確認

訊息指定的 ZIP 路徑 `01-source-backups/PickleSmart-V2-Previous-Candidate-source.zip` 在目前檔案系統不存在；但在既有隔離保存目錄找到同名來源 ZIP：

`/home/ubuntu/picklesmart-history-audit-202611/recovery-v1-20261121-171200/three-version-isolation-20261122/deliverables/PickleSmart-V2-Previous-Candidate-source.zip`

其 SHA-256 為：

`92e5717dd25a67eda82007886e413cfe6f85c1cff364c0dbd6377c5e4a2ebd3c`

與 Owner 指定值一致，因此以 `/home/ubuntu/PickleSmart-code-only-20261120` 作為本輪來源，並複製到全新獨立副本。來源副本 manifest 位於：

`/home/ubuntu/PickleSmart-V2-fix-20261122/.audit/source-copy-manifest.sha256`

## 2. 問題一：廣告未顯示

### 根因

V−2 使用 local-only staging policy：

- `constants/runtime-policy.ts:3–5`：只要 `extra.appVariant !== "production"`，`isLocalOnly()` 就回傳 `true`。
- `app/(tabs)/index.tsx:64`：遠端 Banner query 在 local-only 模式停用，這本身是正確的安全限制。
- 原始 `app/(tabs)/index.tsx:71`：`showRecommendationBanner` 初始值為 `!isLocalOnly()`，local-only 時為 `false`。
- 原始 `app/(tabs)/index.tsx:269`：渲染條件還額外要求 `!isLocalOnly()`。

結果是：local-only staging 既不查詢遠端資料，也永遠不渲染既有的 `DEFAULT_BANNER_SETTINGS`；即使 `shared/banner.ts` 已提供安全預設 Banner，使用者仍看不到版位。

### 修正

只修改獨立副本：

`app/(tabs)/index.tsx`

1. 將 `showRecommendationBanner` 的初始值改為 `true`。
2. 移除渲染條件中的 `!isLocalOnly()`。
3. 保留 `bannerQuery` 的 `enabled: !isLocalOnly(), retry: false`，因此 staging 不會恢復任何遠端 API 或正式廣告資源存取。
4. local-only 時使用既有 `DEFAULT_BANNER_SETTINGS` 作為模擬/安全預設內容。
5. 原有關閉 Banner 及進入 `/recommendation` 的互動保留。

對應測試：

`tests/banner-management.test.ts`

將原先「MVP startup 隱藏 Banner」的斷言改為「local-only MVP 使用安全預設 Banner 顯示」，沒有改變遠端存取限制。

### 結果

**PASS（程式與測試層級）**

- TypeScript：PASS，`pnpm check`
- Banner 測試：PASS，5 tests passed
- 測試確認：預設設定、推薦路徑、關閉互動、管理者路由與安全遠端 gating 均存在。

**NOT VERIFIED（實際廣告服務層級）**

- 尚未在 iPhone Safari 或 Android 實機驗證實際圖片下載。
- 尚未連接正式廣告帳號或正式遠端 Banner API。
- 本輪驗證的是 local-only staging 的版位、預設模擬內容與導航流程，不代表正式廣告投放已驗收。

## 3. 問題二：2 人比賽完成後無法結束

### 最小重現

使用兩位具備既有 `Player` 結構的測試球友呼叫：

`createSmartRotationSchedule(players, 0)`

實際結果：

`Error: 智慧輪轉排程需要 8 至 16 位已報到球員。`

### 根因證據

目前 V−2 不是單一「結束比賽」按鈕錯誤，而是產品流程契約不包含 2 人：

1. `lib/rotation.ts:92–99` 的 `createSmartRotationSchedule()` 對少於 8 人直接拋錯。
2. `app/rotation.tsx:131` 的 `isRotationReady` 只接受 8–16 人。
3. `app/rotation.tsx:159` 的 `canEndMatch` 要求：
   - `groupingConfirmed`
   - 已建立排程
   - 四輪均在 `completedRoundNumbers`
   - 每輪所有球場均有 completed match result
4. `lib/activity-session.tsx:1055–1065` 的 `completeActivity()` 再次要求 8–16 位、有效分組、有效排程及四輪證據。
5. `lib/activity-session.tsx:479–518` 的完成摘要驗證也要求 `participantCount` 8–16、`completedRoundCount === 4` 及完整比分證據。
6. `lib/match-results.ts:98–105` 的每場結果模型要求 Team A 與 Team B 各 2 位球員，共 4 位球員。

因此 2 人雖然可以通過分組頁面的「至少 2 位」名單確認門檻，但進入輪轉/完成契約後沒有合法的 2 人排程，`結束比賽` 不會成為可用流程。

### 本輪處理結果

**BLOCKED — 未修改。**

這個問題必須先由 Owner 決定 2 人比賽規則，否則直接放寬 `canEndMatch` 或 `completeActivity` 會破壞 fail-closed、Completion Journal 與比分完整性。

本輪沒有：

- 放寬 8–16 人門檻。
- 偽造四輪或比分證據。
- 讓 2 人跳過 Journal。
- 讓按鈕表面啟用但在完成時刪除資料。
- 修改原始 V−2。

### 需要 Owner 決定的規則

請在後續修正前選擇一種明確契約：

**方案 A：2 人單打單場**

- 一場 1v1。
- 需要讓 `CourtAssignment`、`MatchResult`、比分驗證、完成摘要與 Journal 支援每隊 1 人。
- 需要決定是否仍保留四輪，或改為單場完成。

**方案 B：2 人單打四輪**

- 四輪各一場 1v1，可各輪保存比分。
- 需要擴充輪轉排程、每隊 1 人結果模型、四輪完成與歷史摘要。
- 需要定義輪替/換邊規則；目前既有 2v2 模型不能直接套用。

**方案 C：2 人不屬於正式活動**

- 2 人只能作為分組/教學或測試資料。
- 不啟用正式「結束比賽」與 Completion Journal。
- 這會保留目前規則，但不能滿足「2 人正式比賽完成」需求。

不建議以「只把 `canEndMatch` 改成允許 2 人」作為修復，因為後續 `completeActivity()`、摘要驗證與 Journal 仍會拒絕，或迫使程式產生不完整完成資料。

## 4. 回歸測試

獨立修正副本執行結果：

| 測試 | 結果 |
|---|---:|
| TypeScript `pnpm check` | PASS |
| `tests/banner-management.test.ts` | PASS，5/5 |
| `tests/route-guard.test.ts` | PASS，16/16 |
| `tests/activity-session.test.ts` | PASS，15/15 |
| `tests/rotation.test.ts` | PASS，6/6 |
| `tests/match-results.test.ts` | PASS，4/4 |
| `tests/mvp-persistence.test.tsx` | PASS，22/22 |
| 相關回歸合計 | PASS，63/63 |
| 2 人排程最小重現 | EXPECTED FAIL/BLOCKED，明確拋出 8–16 人錯誤 |
| iPhone/Android 實機 | NOT VERIFIED |
| Browser E2E | 本輪未執行 |
| 正式廣告服務 | NOT VERIFIED |

既有回歸測試通過不代表 2 人正式活動已通過驗收；它們主要覆蓋 8–16 人輪轉、四輪完成與持久化契約。

## 5. 修改檔案

獨立副本中本輪修改：

- `/home/ubuntu/PickleSmart-V2-fix-20261122/app/(tabs)/index.tsx`
- `/home/ubuntu/PickleSmart-V2-fix-20261122/tests/banner-management.test.ts`
- `/home/ubuntu/PickleSmart-V2-fix-20261122/V2-two-issue-fix-report.md`
- `/home/ubuntu/PickleSmart-V2-fix-20261122/.audit/source-copy-manifest.sha256`

原始 V−2 `/home/ubuntu/PickleSmart-code-only-20261120` 未修改。

## 6. Owner 驗收步驟

### 廣告修正

1. 使用獨立副本建立測試 Web/原生執行環境，不要使用既有正式預覽。
2. 在 local-only staging 開啟首頁。
3. 確認看到「PickleSmart 精選推薦」Banner。
4. 確認點擊 Banner 可進入 `/recommendation`。
5. 確認點擊關閉後 Banner 隱藏。
6. 確認沒有連接正式廣告帳號或遠端資料庫。

目前程式與單元測試已 PASS，但尚未宣稱 Owner 實機驗收通過。

### 2 人流程

在 Owner 選擇方案 A、B 或 C 前，不執行修正、不建立新的正式流程、不宣稱通過。

## 7. 狀態

- 廣告未顯示：**已在獨立副本修正；程式/單元測試 PASS；實機與正式廣告 NOT VERIFIED。**
- 2 人完成後無法結束：**根因已確認；因涉及正式比賽規則，暫停修改，等待 Owner 選擇 2 人完成契約。**
- V−2 原始來源：**保留不變。**
- GitHub、Supabase、正式 App、正式廣告帳號、既有測試站：**未操作。**
