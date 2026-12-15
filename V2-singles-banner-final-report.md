# PickleSmart V−2 方案 A 最終修正與驗收報告

日期：2026-11-22（台灣時間）  
基準來源：`/home/ubuntu/PickleSmart-code-only-20261120`  
指定 source ZIP：`/home/ubuntu/picklesmart-history-audit-202611/`  
`recovery-v1-20261121-171200/three-version-isolation-20261122/deliverables/PickleSmart-V2-Previous-Candidate-source.zip`  
指定 ZIP SHA-256：`92e5717dd25a67eda82007886e413cfe6f85c1cff364c0dbd6377c5e4a2ebd3c`  
本輪唯一修改副本：`/home/ubuntu/PickleSmart-V2-fix-20261122`

## 結論摘要

Owner 核准的方案 A 已在獨立副本完成：2 位球友建立 **1v1 單場**，每隊 1 人、1 round、1 court；兩隊比分都存在、為非負整數且不平分時，才可按「結束比賽」。完成流程透過 Completion Journal 保存，重新建立 Provider 後可讀回完成摘要與比分。缺比分、負數、非整數或平分均不能完成。既有 8–16 人四輪流程維持回歸通過。

未執行：commit、push、merge、EAS build、部署、正式 migration、覆蓋既有預覽或操作正式資料。

## 修改檔案

- `lib/rotation.ts`：新增 `RotationSchedule.mode === "singles"` 與 `createSinglesRotationSchedule()`；2 人產生 1 round、1 court、每隊 1 人。
- `lib/match-results.ts`：比分驗證同時支援 1v1 與原有 2v2；保留非負整數、非平分及勝者規則。
- `lib/activity-session.tsx`：完成摘要、排程結果驗證、完成協調流程、Recovery Lock、Completion Journal 前置驗證與重開讀回契約支援 1v1。
- `lib/afs.ts`：修正 1v1 對手多樣性計算的四人雙打假設；單打 AFS 指標以 `NOT_EVALUATED` 表示，overall 為 `NOT_AVAILABLE`，不偽造雙打 PASS。
- `app/rotation.tsx`：2 人時建立單打排程，顯示每隊單一球員，只有有效比分後才啟用結束操作。
- `app/activity-complete.tsx`：顯示完成輪數、比分及結果。
- `app/(tabs)/index.tsx`：保留 Banner 修正、local-only 安全預設、Banner 顯示／關閉／互動 wiring。
- `tests/rotation.test.ts`：單打排程及多人四輪回歸。
- `tests/match-results.test.ts`：1v1 與 2v2 比分驗證。
- `tests/mvp-persistence.test.tsx`：缺比分阻擋、有效完成、Journal 保存、Provider remount 讀回、多人持久化回歸。
- `tests/interaction-wiring.test.ts`、`tests/banner-management.test.ts`：Banner 與首頁互動 wiring 及安全預設測試。

## 根因與修正

原流程將 2 人情境帶入原本為 8–16 人四輪雙打設計的排程與結果契約，造成沒有適用的四人雙打配置，完成條件無法成立；AFS 對手多樣性計算也曾直接假設每個 court 有第二隊，1v1 時會對不存在的資料呼叫 `forEach`。修正方式是新增獨立 `singles` 資料契約，不放寬多人契約，也不把單打資料偽裝成雙打資料。Completion Journal 在任何不可逆清理前仍必須成功寫入並 read-back 驗證；保存失敗時維持原資料及 Recovery Lock。

## 自動化測試結果

| 項目 | 結果 | 證據 |
|---|---|---|
| TypeScript `pnpm exec tsc --noEmit` | **PASS** | `/home/ubuntu/terminal_full_output/v2-tsc-20261122-final.txt`；exit 0、無錯誤輸出 |
| Vitest 完整回歸 | **PASS** | 23 test files passed；189 tests passed；1 skipped；0 failed |
| 2 人 1v1 排程 | **PASS** | `tests/rotation.test.ts` |
| 有效比分可完成 | **PASS** | `tests/mvp-persistence.test.tsx` |
| 缺少比分不可完成 | **PASS** | `tests/mvp-persistence.test.tsx` |
| Completion Journal 保存 | **PASS** | `tests/mvp-persistence.test.tsx` |
| Provider remount 後完成摘要／比分可讀 | **PASS** | `tests/mvp-persistence.test.tsx` |
| 8–16 人四輪及跨 generation fail-closed 回歸 | **PASS** | 完整 Vitest |
| Web export | **PASS** | `expo export --platform web` exit 0；產物：`/home/ubuntu/PickleSmart-V2-fix-20261122-web-dist` |
| Prettier `--check` | **FAIL（格式檢查）** | 12 個修改檔案有既有／現存格式差異；未執行 `--write`，避免無關大範圍變更。輸出：`/home/ubuntu/terminal_full_output/v2-prettier-final.txt` |

完整 Vitest 輸出：`/home/ubuntu/terminal_full_output/v2-vitest-final-2026-11-22_15-47-45.txt`。

## 隔離 Web 預覽與 Banner 人工證據

預覽來源為獨立副本 export 產物，不是既有 `/home/ubuntu/picklesmart` 預覽；使用新埠 8096：

**預覽網址：** https://8096-ie8fhicm4n0ayswpbesr9-625d47f3.sg2.manus.computer/

| 操作 | 結果 | 證據 |
|---|---|---|
| 首頁顯示 Banner | **PASS** | 首頁抽取內容包含「PickleSmart 精選推薦」及 Banner 圖片；截圖：`/home/ubuntu/screenshots/8096-ie8fhicm4n0aysw_2026-11-22_15-49-04_7379.webp` |
| 點擊 Banner／查看推薦 | **NOT VERIFIED** | 隔離瀏覽器已執行 click；同頁未觀察到 URL 變化或可讀提示，故不宣稱導向成功。 |
| 關閉 Banner | **PASS** | click 後「關閉精選推薦」元素及 Banner 圖片從頁面內容消失；截圖：`/home/ubuntu/screenshots/8096-ie8fhicm4n0aysw_2026-11-22_15-49-23_7376.webp` |

第一次直接啟動 Expo dev server 因 CLI 的非 ASCII HTTP header `ByteString` 錯誤退出；未影響既有埠。改用獨立副本的 Web export 加新埠靜態服務後成功，故 Browser 只驗證 export 產物。

## AFS 限制

1v1 不具備雙打四輪 AFS 所需的對手多樣性、partner rotation 等條件，因此相關指標為 `NOT_EVALUATED`，overall 為 `NOT_AVAILABLE`。這是明確的不適用狀態，不是 1v1 的正式 AFS PASS。

## Owner 手動驗收步驟

1. 開啟上方隔離預覽網址，確認首頁 Banner 顯示。
2. 以兩位測試球友進入今日活動／分組，確認產生 1v1、單場、每隊 1 人。
3. 在沒有完整比分時確認「結束比賽」不可完成。
4. 輸入例如 Team A `11`、Team B `7`，確認可按「結束比賽」。
5. 完成後重新整理或重新開啟，確認完成狀態、完成輪數 1、participantCount 2 及比分仍可讀。
6. 點擊 Banner 的主要推薦區域，確認實際導向／提示（本次隔離瀏覽器未能觀察到可驗證結果，請 Owner 特別驗證）。
7. 點擊 Banner `×`，確認 Banner 消失；重新整理後依產品預期確認是否維持關閉狀態。
8. 另用 8–16 位測試球友跑既有四輪流程，確認沒有退化。

## 最終狀態分類

- 1v1 核心程式與自動化驗證：**PASS**
- Completion Journal 保存與重開讀回：**PASS**
- 多人四輪回歸：**PASS**
- Web export：**PASS**
- Banner 顯示：**PASS**
- Banner 關閉：**PASS**
- Banner 點擊後實際導向／提示：**NOT VERIFIED**
- Browser 完整 1v1 端到端人工驗收：**NOT VERIFIED**
- Prettier check：**FAIL（格式差異；未影響上述測試結果）**
- Stable／正式可發布：**NOT CLAIMED**
