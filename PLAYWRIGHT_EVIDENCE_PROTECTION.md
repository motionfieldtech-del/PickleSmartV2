# Playwright Evidence Protection

## Scope

本文件只適用於獨立 MVP 工作區的 test-only diagnostics。它不修改正式 App runtime、ActivitySessionProvider、PersistenceGate、Persistence adapter、Recovery policy、Schema、Storage Key 或 Migration。

## Config and output directory

Diagnostics 必須使用：

```text
playwright.diagnostics.config.ts
```

該 config 從 `scripts/playwright-diagnostics-guard.ts` 取得 output directory。每次執行的路徑為：

```text
artifacts/playwright-runs/<unique-run-id>/
```

`<unique-run-id>` 預設由 UTC timestamp 加上 UUID 組成；也可由 `PLAYWRIGHT_RUN_ID` 明確提供，但必須符合安全檔名規則。每一次執行只允許使用一個新的、尚不存在的 run identifier。

## Pre-run guard

Config 初始化時只進行檢查，不建立、不刪除、不清理目錄。Guard 會拒絕：

- 已存在的 output directory，即使目錄為空也拒絕。
- `test-results` 或其子目錄。
- `/home/ubuntu/picklesmart-mvp-evidence` 或其子目錄。
- 不符合安全檔名規則的 `PLAYWRIGHT_RUN_ID`。

任一條件不成立時，config initialization 直接失敗，採 fail-closed，不執行 Browser test。Guard 不應被視為已執行的測試驗證；本輪不啟動 guard 來執行 Browser test。

## Protected evidence zones

以下視為歷史證據保護區，不得作為 Playwright runner outputDir：

- `/home/ubuntu/picklesmart-mvp-evidence/`
- 既有 `/home/ubuntu/picklesmart-mvp/test-results/` 及其歷史內容
- 任何已存在的 report、log、diagnostics JSON、trace、screenshot、APK/AAB 或 checksum manifest

五個已消失的 `error-context.md` 不列為已找到，也不以任何替代檔案重建。

## Runner-managed output

只有全新的 `artifacts/playwright-runs/<run-id>/` 可由 Playwright 管理。該目錄不得存放歷史證據。`preserveOutput: "always"` 僅是附加設定，不是唯一保護機制；真正的保護是每次使用新路徑，且已存在路徑一律拒絕。

Diagnostics JSON、logs、screenshots、traces 等若要長期保留，應在測試完成後由明確的、未授權前不得執行的 evidence export 流程保存到獨立 evidence 路徑；不得把 evidence 路徑直接交給 Playwright runner 管理。

## Safe invocation example

本文件不執行以下命令；它只記錄未來的安全用法：

```bash
PLAYWRIGHT_RUN_ID="layer2-<new-unique-id>" \
  pnpm exec playwright test \
  --config=playwright.diagnostics.config.ts \
  e2e/diagnostic-activity-session-load.spec.ts
```

執行前必須再次取得 Git status、output path、evidence manifest 與 parent directory metadata。不得重用既有 run id，也不得使用 `test-results` 作為 `--output` 或 config `outputDir`。

## Stop rules

若 output path 已存在、與 protected zone 相同或為其子路徑、run id 不合法、manifest path 已存在而需要覆寫、或無法確認輸出隔離，立即停止並回報 `BLOCKED`。不得使用 `rm`、`mv`、`clean`、`reset`、`restore` 或任何覆蓋操作解決衝突。
