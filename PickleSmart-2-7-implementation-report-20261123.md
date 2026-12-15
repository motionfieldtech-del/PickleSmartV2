# PickleSmart 2–7 人智慧分組與輪轉隔離驗收報告

日期：2026-11-23（台灣時間）

## 來源與安全範圍

本次修改僅位於 `/home/ubuntu/PickleSmart-2-7-20261123`。來源為 annotated tag `picklesmart-v2-final-20261123`，目前仍為 detached HEAD，基準 HEAD 為 `fd49613934976548ae9d7f22fccb13aa17b8a655`。GitHub、main、dev、tag、8097 預覽、正式資料庫與正式資料均未修改。本副本工作樹為未提交修改，沒有 commit、push、merge、reset、clean 或正式部署。

新的 Web export 位於 `web-export-20261123`，以 8098 提供靜態預覽；localStorage origin 與 8097 不同。

## 已實作內容

- `lib/rotation.ts`：新增 3–7 人 `small-group` 排程模式、規則表及回溯配對搜尋。
  - 3 人：3 輪 1v1，固定涵蓋 A-B、A-C、B-C，每輪 2 人上場、1 人輪休。
  - 4 人：3 輪 2v2。
  - 5 人：5 輪，每輪 1 人輪休。
  - 6 人：3 輪，每輪 2 人輪休。
  - 7 人：7 輪，每輪 3 人輪休。
  - 4–7 人避免連續輪休，並避免雙打隊友重複搭檔。
- `lib/match-results.ts`：比分 round number 支援至第 7 輪；仍沿用兩個不相等的非負整數規則。
- `lib/activity-session.tsx`：小團體摘要、完成輪數、排程／activity ID／generation／比分身份驗證、Journal 完成契約與歷史讀回支援 3–7 人。
- `lib/activity-session.tsx`：修正 `validateStoredSession` 將完成輪次錯誤限制為 1–4 的問題，現在允許 1–7；此修正使 5 人第 5 輪及 7 人第 5–7 輪完成後可正常讀回。
- `lib/afs.ts`：小團體摘要的 AFS 以 `NOT_AVAILABLE`、所有規則 `NOT_EVALUATED`，原因標示「小團體賽不適用 AFS 研究指標」。
- `app/rotation.tsx`：2–7 人依報到人數選擇排程；顯示實際輪數、上場／輪休說明；所有預定輪次比分保存且主持人確認後才可結束；無排程時不顯示誤導性的「已是最後一輪」。
- `tests/rotation.test.ts`、`tests/runtime-flow.test.ts`：新增 3–7 人規則、比分身份、完成摘要與 AFS 不適用測試。
- `e2e/small-group-3-lifecycle.spec.ts`：新增 390×844 三人實際瀏覽器流程及完賽／歷史截圖。

## 自動化測試結果

| 項目 | 結果 |
|---|---|
| TypeScript `pnpm exec tsc --noEmit` | PASS |
| Vitest | PASS：23 test files passed、194 tests passed、1 skipped、0 failed |
| 2–7 人排程規則 | PASS：輪數、上場／輪休數、公平性、無連續輪休、雙打隊友不重複 |
| 3 人 A-B／A-C／B-C | PASS |
| 2、3、4、5、6、7、8、13、16 人 schedule／score／activityId／generation contract | PASS |
| 小團體完成摘要、三場比分快照、AFS 不適用 | PASS |
| 缺少比分、平分、其他排程／generation／activityId 的既有 guard contract | 已由既有測試覆蓋並通過；本次未新增瀏覽器負向案例 |
| Expo Web export | PASS：`web-export-20261123`，17 個 static routes 建立成功 |

## 實際瀏覽器驗收結果

使用隔離 Playwright Chromium、viewport 390×844、測試資料，實際執行：

`pnpm exec playwright test e2e/small-group-3-lifecycle.spec.ts --project=chromium`

結果：**PASS：1 passed**。

已實際驗證：首頁「我要參加」新增三名球友並自動報到；名單確認、RPE、奇數人輪休選擇、分組確認；三輪 1v1；第一輪完成後重新整理續打；第二輪完成後「結束比賽」仍 disabled；第三輪比分保存並主持人確認後啟用「結束比賽」；完成頁與活動歷史均讀回三場 11：9 比分。

追加使用同一隔離副本、同一 390×844 瀏覽器尺寸及每案例獨立測試資料，執行：

`pnpm exec playwright test e2e/small-group-regression-lifecycle.spec.ts --project=chromium --workers=1 --grep '瀏覽器完整流程'`

結果：**PASS：8 passed**。

| 人數 | 預期輪數 | 瀏覽器完賽 | 最後一輪前結束按鈕 disabled | 完成後歷史比分讀回 |
|---:|---:|---|---|---|
| 2 | 1 | PASS | 不適用（單場） | PASS |
| 3 | 3 | PASS | PASS | PASS |
| 4 | 3 | PASS | PASS | PASS |
| 5 | 5 | PASS | PASS | PASS |
| 6 | 3 | PASS | PASS | PASS |
| 7 | 7 | PASS | PASS | PASS |
| 8 | 4 | PASS | PASS | PASS |
| 13 | 4 | PASS | PASS | PASS |
| 16 | 4 | PASS | PASS | PASS |

另執行 `分組確認前後輪休一致`，結果：**PASS：5 passed（3、4、5、6、7 人）**。驗收包含分組確認前的首輪輪休選擇、確認分組、進入輪轉並檢查首輪球友／輪休資訊可見且一致。

## 本輪發現並修正的缺陷

首次逐一瀏覽器驗收時，5 人在第 5 輪、7 人在第 5–7 輪完成後，活動進入 fail-closed，畫面顯示「輪次資料無效」及「資料尚未驗證，暫停修改與完成活動」。根因是 `validateStoredSession` 仍以 `n > 4` 拒絕第 5–7 輪。最小修正為允許 `1–7`，未放寬其他 activity、generation、比分或 Journal 驗證。修正後 5 人與 7 人均重新完整通過，並在最終 8 案例批次再次通過。

### 瀏覽器截圖

- [3 人完賽畫面](./test-results/small-group-3-completed.png)
- [3 人歷史比分讀回畫面](./test-results/small-group-3-history.png)

## 尚未驗證與限制

- 4、5、6、7 人已各自完成完整瀏覽器完賽與歷史讀回；2、8、13、16 人也已完成本次隔離副本的瀏覽器回歸。
- 保存／讀回失敗與 retry 去重已有既有 persistence 測試通過；本次瀏覽器流程未故意注入 Storage failure，因此 Storage failure 的實際瀏覽器注入仍未驗證。
- 本輪已驗證瀏覽器流程與測試資料，不代表 Owner 的 iPhone Safari 人工驗收或 Stable 核准。
- 目前沒有宣稱 Stable，也沒有宣稱已通過 Owner 的完整人工驗收。

## 隔離 Web 預覽

- [PickleSmart 2–7 人隔離 Web 預覽（8098）](https://8098-ie8fhicm4n0ayswpbesr9-625d47f3.sg2.manus.computer/)

預覽來源明確為本副本的 Web export，不是 8097，也不是 GitHub 遠端更新。預覽只供測試，不連接正式資料庫；請使用新的測試資料。
