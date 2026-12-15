# PickleSmart 部署授權狀態

## Expo 網頁登入

已確認使用者可登入 Expo Dashboard，帳號團隊頁為 `kobes0513s-teami`，並顯示一個現有專案。現有專案連結的 Expo Project ID 為 `f61e2a23-a4f4-41e8-952e-2123eeacc417`。

## 雲端 EAS CLI 狀態

沙箱端 `eas whoami` 與 `eas init --id …` 均回報目前 bearer token 無效，因此尚不能連結專案或建立 iOS Build。使用者的 iPhone Safari／Expo 網頁登入不會自動傳遞到雲端沙箱的 EAS CLI。

## 安全授權入口

Expo Dashboard 的 Access Tokens 頁為：

`https://expo.dev/accounts/kobes0513s-teami/settings/access-tokens`

該頁目前顯示 **Add robot**，可建立 robot user 與 access token 供自動化部署使用。權杖應只透過安全輸入欄位設定為 `EXPO_TOKEN`，不可貼入對話。建立後須以 Expo 使用者端點驗證；目前兩次驗證均未通過。

## 2026-08-24：瀏覽器 OAuth 與專案連結診斷

已改用 EAS CLI 的官方瀏覽器 OAuth 流程，並成功驗證為 `kobes0513`；CLI 可列出個人帳號及 `kobes0513s-teami` 團隊的 Owner 身分，因此不再依賴任何手動複製的 bearer token。

依使用者核准，動態 `app.config.ts` 已加入 `extra.eas.projectId = f61e2a23-a4f4-41e8-952e-2123eeacc417`。設定可由 Expo 正常解析，但 EAS 回報該 Project ID 的遠端 slug 與本機 `picklesmart` 不相符，故尚未視為連結成功，未開始 Build。

瀏覽器檢查顯示個人帳號 `kobes0513` 的 Overview 目前沒有可見專案；先前已確認該 Project ID 位於團隊 `kobes0513s-teami`，下一步應查核團隊下此 Project ID 的精確 slug 與擁有者，再決定是否需要調整本機部署識別設定。此步驟不涉及 App 功能或業務邏輯變更。

## 2026-08-24：正確專案建立與預建置驗證

團隊下原有 Project ID 的遠端 slug 為 `app`，不符合 PickleSmart 的固定 slug，因此維持不使用。依使用者明確同意，已在 `kobes0513s-teami` 建立新的 Expo 專案 `@kobes0513s-teami/picklesmart`，其 Project ID 為 `012ca2bb-fcb1-46b4-a40e-382c32c25bb7`。動態 `app.config.ts` 已僅加入必要的 `owner` 與此新的 `extra.eas.projectId`；EAS `project:info` 已回傳完全相符的專案名稱與 ID。

建置前已在 `EXPO_TOKEN` 未設定的情況下完成 `pnpm check`，並完成非權杖測試集：37 項通過、1 項既有認證測試跳過。暫不將 token 端點測試視為失敗，因部署已改由已驗證的 EAS CLI 瀏覽器 OAuth session 處理。

## 2026-08-24：首次 iOS Build 的 Apple 簽署阻礙

已依使用者授權嘗試建立 `production` iOS EAS Build。EAS 已成功辨識專案、初始化遠端 iOS build number 為 `1`，但未建立遠端 iOS 簽署憑證，且非互動模式無法進一步設定憑證，因此未建立任何成功的 Build。

Expo 團隊的「Android & iOS credentials」頁面目前顯示沒有 Apple Distribution Certificate、App Store Connect API Key 或 Apple Team。另已開啟 App Store Connect，頁面尚未登入。下一步需由使用者在已開啟的 Apple 頁面完成 Apple ID 登入與必要的雙重驗證；若尚未加入 Apple Developer Program，則必須先由帳號擁有者完成加入後才能設定簽署與 TestFlight。
