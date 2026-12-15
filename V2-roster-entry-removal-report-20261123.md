# PickleSmart V−2 方案 A — roster 新增入口調整報告

日期：2026-11-23（台灣時間）  
修改副本：`/home/ubuntu/PickleSmart-V2-fix-20261122`  
隔離 Web export：`/home/ubuntu/PickleSmart-V2-fix-20261122-web-dist-20261123`  
既有 8096 預覽：未覆蓋、未修改

## 修改內容

### `app/roster.tsx`

移除今日名單／報到頁面的：

- 「新增今日球友」按鈕。
- 展開後新增表單與姓名輸入欄。
- `isJoinFormOpen`、`guestName` 狀態。
- `canAddGuest` 與 `handleAddGuest` 事件。
- `TextInput` 及表單專用樣式。
- `roster-add-player-button` 與 `roster-add-and-checkin-button` test IDs。

保留：

- 已保留球友的「加入活動」。
- 個別球友報到／已報到狀態。
- 確認今日球員。
- 前往今日分組。
- 既有方案 A 1v1 單場、比分保存、Completion Journal、多人四輪與 Banner 修正。

### `app/(tabs)/index.tsx`

未修改首頁既有新增流程：

1. 點擊「我要參加」開啟新增表單。
2. 輸入姓名與球技／性別資料。
3. 呼叫 `addGuestPlayer`。
4. 新球友自動標示為已報到。
5. 首頁顯示成功提示與更新後人數。

### `tests/roster-route.test.ts`

新增回歸斷言，確認：

- 首頁仍有 `attendance-button` 與 `addGuestPlayer`。
- roster 頁沒有兩個舊新增按鈕 test IDs。
- roster 頁沒有「新增今日球友」或 `handleAddGuest`。
- 已保留球友、個別報到、確認名單及前往分組接線仍存在。

## 自動化測試

| 項目 | 結果 |
|---|---|
| TypeScript `pnpm exec tsc --noEmit` | PASS |
| 目標回歸測試 | PASS：4 files、53 tests |
| 完整 Vitest | PASS：23 files、190 tests passed、1 skipped |
| Web export | PASS |

輸出檔：

- `/home/ubuntu/terminal_full_output/v2-roster-tsc-20261123.txt`
- `/home/ubuntu/terminal_full_output/v2-roster-targeted-20261123.txt`
- `/home/ubuntu/terminal_full_output/v2-roster-full-vitest-2026-11-22_16-27-37.txt`
- `/home/ubuntu/terminal_full_output/v2-roster-web-export-20261123.txt`

## 隔離 Web 人工驗收

預覽網址：

https://8097-ie8fhicm4n0ayswpbesr9-625d47f3.sg2.manus.computer/

使用新埠 8097，未覆蓋既有 8096。

### 驗收結果

1. **首頁「我要參加」表單：PASS**  
   點擊「我要參加」後出現「新增今日球友」表單與姓名輸入欄。

2. **首頁新增並自動報到：PASS**  
   輸入測試名稱「測試球友甲」後送出，首頁顯示今日已加入 1 位球友，並顯示「新球友已加入並完成報到」。

3. **今日名單／報到沒有新增入口：PASS**  
   進入 `/roster` 後頁面只顯示「測試球友甲」、`已報到`、移除及確認名單；未出現「新增今日球友」、新增按鈕、姓名輸入欄或加入並報到表單。

4. **新球友出現在今日名單並已報到：PASS**  
   `/roster` 顯示「目前 1 位球友 · 已報到：1 / 1」及「測試球友甲／3.0 級 · 女／已報到」。

截圖證據：

- 首頁新增表單：[8097 首頁新增表單](/home/ubuntu/screenshots/8097-ie8fhicm4n0aysw_2026-11-22_16-28-33_8799.webp)
- 首頁新增成功：[8097 首頁新增成功](/home/ubuntu/screenshots/8097-ie8fhicm4n0aysw_2026-11-22_16-28-48_3776.webp)
- roster 無新增入口且球友已報到：[8097 roster 驗收](/home/ubuntu/screenshots/8097-ie8fhicm4n0aysw_2026-11-22_16-28-57_2087.webp)

## 限制與未執行事項

- 僅修改方案 A 獨立副本。
- 僅使用隔離 Web 預覽與測試資料。
- 未修改原始 V−2、既有 8096 預覽、GitHub、Supabase 或正式 App。
- 未執行 commit、push、merge、EAS build 或正式部署。
