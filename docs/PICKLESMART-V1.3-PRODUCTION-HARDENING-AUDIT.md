# PickleSmart V1.3 — Production Hardening Audit

**Audit type:** Read-only Production / Google Play Store readiness audit  
**Audit date:** 2026-10-05  
**Baseline:** `main@b5992401f562e00da6a31a2faf4855fdb44ca4eb`  
**Baseline commit:** `feat: productize today activity flow`  
**Scope:** Expo／React Native 設定、Android release readiness、signing、權限、環境、debug、local-first persistence、privacy／Data Safety 與 Store 缺件盤點  
**Code changes:** None  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Executive summary

PickleSmart V1.2 的 Web Scope 維持 PASS，V1.2 的 MatchResult、比分確認、逐場 round gating、活動完成 snapshot、restart recovery 與 regenerate protection 未在本次 audit 中修改。

本次 audit 的結論是：**目前尚未達到 Android Production / Google Play Store Ready**。主要 blocker 不在現有分組或輪轉 domain logic，而在正式 release artifact、Android versioning、production signing、production API/environment、隱私與商店申報資料尚未形成可驗證的 release package。

目前較準確的產品定位仍是：

> **Local-first、單一裝置、主持人主導的 PickleSmart V1 MVP。**

目前程式碼沒有證據顯示 Supabase runtime 已接線，也沒有證據顯示正式跨裝置同步已完成。若要以 local-first 產品上架，必須在商店說明與產品 UX 中明確揭露資料主要保存於本機、清除 App／更換裝置可能造成資料遺失，以及目前沒有跨裝置活動同步。

## 2. Current baseline and workspace

| 項目 | 結果 |
|---|---|
| Branch | `main` |
| HEAD | `b5992401f562e00da6a31a2faf4855fdb44ca4eb` |
| Baseline verification | PASS |
| App source modified during audit | NO |
| Supabase touched | NO |
| Migration executed | NO |
| GitHub push | NO |
| Existing untracked files | Sprint 1.1 Native report、V1.2 Native blocked report；本 audit 另建立本報告 |

## 3. Production architecture

### 3.1 Client and runtime

- Expo SDK 54、React Native 0.81、Expo Router 6、React 19。
- Android／iOS bundle identifier 均由 `com.app.picklesmart` 解析。
- Root layout 使用 `ActivitySessionProvider`、`AppLanguageProvider`、`ThemeProvider`、React Query／tRPC 與 Safe Area。
- 活動核心資料使用 `ActivitySessionState`，透過 versioned `AsyncStorage` envelope 保存。
- Auth native path 使用 `expo-secure-store` 保存 session token 與 user info；web path 使用 cookie／localStorage。
- tRPC client 的 API URL 來自 `EXPO_PUBLIC_API_BASE_URL`；未設定時只有 Web sandbox hostname derivation，native 沒有固定 production API fallback。

### 3.2 Local-first boundary

`lib/persistence-adapter.ts` 明確使用 `AsyncStorage`，提供 version 1 envelope、格式錯誤處理與 safe fallback。此設計支持同一裝置的 restart recovery，但不提供跨手機同步、cloud source of truth、活動歷史或多人協作。

Research feedback 也仍是 local repository；`SupabaseResearchFeedbackRepository` 是 service abstraction，source 明確標記 Supabase runtime 尚未接線。這不是本次要修正的項目，並維持為 POST-V1／研究專案範圍。

## 4. Android configuration audit

### 4.1 Resolved configuration

由 `pnpm exec expo config --json` 唯讀解析：

| 項目 | 實際值 | 判定 |
|---|---|---|
| App name | `PickleSmart` | READY candidate |
| Slug | `picklesmart` | PASS |
| Owner | `kobes0513s-teami` | 已設定 |
| Android package | `com.app.picklesmart` | READY candidate |
| iOS bundle identifier | `com.app.picklesmart` | READY candidate |
| Version | `0.1.0` | NEEDS WORK |
| Explicit versionCode | 未在 `app.config.ts` 設定 | P0 blocker for release governance |
| EAS project ID | `012ca2bb-fcb1-46b4-a40e-382c32c25bb7` | READY candidate |
| minSdkVersion | 24 | 需在正式 target／Play policy check 中確認 |
| New architecture | enabled | 需在 release artifact 驗證 |
| Orientation | portrait | 已設定 |
| Icon | `assets/images/icon.png` | asset exists; store-size review pending |
| Adaptive icon | foreground/background/monochrome configured | asset exists; visual review pending |
| Splash | configured via `expo-splash-screen` | asset exists; device review pending |
| Web output | static | Web-specific |

### 4.2 Android package and versioning

Package name 已固定為 `com.app.picklesmart`，與既有 Android 驗收上下文一致。Production version 為 `0.1.0`，但 source 沒有明確 versionCode；`eas.json` 設定 `cli.appVersionSource = remote` 且 production profile 使用 `autoIncrement: true`。

這可作為 EAS 版本管理候選方案，但在建立正式 AAB 前仍需 owner 確認 remote app version state、首個 versionCode、升級策略與 release channel。不能只憑 source 宣稱 Play-ready。

## 5. EAS, AAB and signing readiness

### 5.1 EAS configuration

目前 `eas.json`：

- `preview`: internal distribution、Android APK。
- `production`: `autoIncrement: true`，未明確寫出 Android `buildType`；Expo Android production 預設目標可作為 AAB 候選，但尚未實際產生或驗證 AAB。
- `submit.production`: 空設定，沒有本次可驗證的 Play submission metadata。

### 5.2 Signing

Repository 唯讀盤點沒有找到：

- `.jks`
- `.keystore`
- `credentials.json`
- `.p12`
- `.pem`
- Google service signing artifact
- `android/` native project

`.gitignore` 有忽略 `*.jks`、`*.p12`、`*.pem` 等敏感檔案，這是正確的 repository hygiene，但不等於 EAS production credentials 已存在或可用。

**PRODUCTION SIGNING = BLOCKED / NOT VERIFIED**

需要由 project owner 決定並在 EAS／secure credential storage 中確認：

-正式 keystore
- alias
- password
- credential ownership
- secure backup／recovery
- Google Play App Signing 與 upload key 邊界

本次沒有產生 keystore、沒有讀取密碼、沒有建立 credentials，也沒有執行 EAS build。

### 5.3 AAB readiness

**AAB readiness = BLOCKED pending release evidence**。

阻塞原因：production signing、versionCode、production environment、AAB artifact、clean install／upgrade／offline／restart validation 尚未完成。這不是 domain logic blocker；是 release engineering blocker。

## 6. Permission audit

Resolved Expo config 顯示 Android permissions：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

`POST_NOTIFICATIONS` 在 `app.config.ts` 明確宣告，但本次 source audit 未找到實際 notification scheduling／notification response flow。

`expo-audio` plugin 也在 `app.config.ts`，並產生 microphone permission；但 app／lib 中未找到實際 `expo-audio` 使用。`expo-video` plugin 的 background playback／picture-in-picture 也未找到對應 production UI flow。

這些權限／plugin 目前應列為 **P0 release review**：

1. 若 V1 不使用通知、錄音或影片播放，應在後續明確決策後移除不必要的 permission/plugin。
2. 若保留，必須有實際使用情境、runtime permission UX、Play Console Data Safety／permission disclosure 與 privacy policy 對應。
3. 本次不直接修改，因為需要產品 owner 決定是否保留 audio/video/notification scope。

未發現 camera、location 或 contacts 使用與 permission declaration。

## 7. Production environment and network audit

### 7.1 API base URL

`constants/oauth.ts` 的 `getApiBaseUrl()` 行為：

- 優先使用 `EXPO_PUBLIC_API_BASE_URL`。
- Web sandbox 才會將 `8081-...` hostname 推導為 `3000-...`。
- Native 若沒有 `EXPO_PUBLIC_API_BASE_URL`，fallback 為空字串，不能視為正式 production API endpoint。

因此必須在 release build plan 中確認：

- production API base URL
- HTTPS certificate／domain
- OAuth portal/server URL
- CORS／cookie／deep-link 行為
- native auth callback
- backend availability without local Metro/server
- production secrets 只在 server／EAS environment，不進 Git 或 client bundle

目前沒有證據證明正式 Android release 可在沒有電腦、Metro、localhost 或 ADB reverse 的情況下完成帳戶／server-backed flow。Local-first core flow 本身不依賴 server，但 Banner／auth／admin API 等功能仍有 server dependency。

### 7.2 External links and data transmission

實際檢查到的外部／server interaction 包含：

- OAuth API／portal。
- tRPC API。
- Banner settings server API。
- Manus file storage 公開 Banner URL。
- Research feedback QR URL contract。
- Server-side Manus Forge／LLM／storage／notification helpers存在於 backend code，但未確認一般活動 core flow 會呼叫它們。

目前沒有證據顯示 analytics SDK、advertising SDK、crash reporting SDK、camera、location 或 contacts SDK 已接入。

## 8. Production debug audit

### 8.1 Console and sensitive logging

在 production-capable app／lib 路徑中發現多處 `console.log`／`console.error`，例如：

- `lib/_core/auth.ts`
- `lib/_core/api.ts`
- `hooks/use-auth.ts`
- `app/oauth/callback.tsx`
- `lib/theme-provider.tsx`
- `lib/_core/manus-runtime.ts`

部分 log 會輸出：

- session token 存在狀態與前 20 字元 prefix
- user info object，可能包含 name、email、openId
- API URL、response status、headers 與 OAuth callback parameters
- auth response details

目前沒有看到完整 token 被直接輸出的證據，但 production build 不應依賴 console log 作為診斷策略，且 token prefix／user object／callback query logging 仍屬 P1 privacy/security hardening 項目。

### 8.2 Development／demo／test routes

已盤點 routes：

- 正式活動：`roster`、`grouping`、`rotation`、`activity-complete`
- 本機球友：`player-directory`
- Optional demo：`demo`
- Development theme lab：`dev/theme-lab`
- Research prototype：`feedback/[token]`
- Admin banner：`admin-banner`
- Recommendation：`recommendation`
- OAuth callback：`oauth/callback`

`demo` 與正式活動已有 isolation intent；不可因為 route 名稱含 demo/test 就直接刪除。後續 release plan 必須決定：

- Demo 是否 production-visible optional feature。
- `dev/theme-lab` 是否應從 production bundle／route tree 排除。
- Research route 是否保留為 prototype、以何種 feature flag／access boundary 暴露。
- Admin route 是否只能在 authenticated admin procedure 成功後使用。

### 8.3 Mock data

正式活動與 demo NPC 有分離邏輯；沒有發現正式活動直接載入 demo NPC 的證據。現有測試 mock 主要位於 tests。`lib/research-feedback-repository.ts` 的 LocalResearchFeedbackRepository 是 prototype/local fallback，不應誤標為 production research backend。

## 9. Local persistence and recovery audit

### 9.1 Strengths

- Activity session 使用 versioned AsyncStorage envelope。
- 格式錯誤、JSON 損壞與不相容版本有明確錯誤處理。
- 活動狀態包含 roster、grouping、rotation、RPE、round completion、MatchResult 與 completed activity snapshot。
- V1.2 Web regression 已驗證 score confirmation、round gating、activity result snapshot 與 restart-related behavior。
- AFS、grouping、rotation、Research P0 與 Supabase 未因本次 audit 修改。

### 9.2 Store-readiness gaps

仍需 release artifact／device 驗證：

- fresh install。
- app upgrade from previous version。
- background／resume。
- force-close／relaunch。
- OS process kill。
- corrupted state recovery。
- low storage／AsyncStorage failure。
- clear app data／uninstall data-loss behavior。
- offline behavior與 UI fallback。
- production build 不依賴 Metro／localhost／ADB reverse。

若 local-first release 繼續維持，產品必須決策並揭露：

- 資料保存範圍。
- 備份與還原能力。
- 刪除活動／球友資料方式。
- 更換裝置後資料不會自動出現。
- 清除 App data 會造成的資料遺失。

## 10. Privacy / Data Safety audit

依目前實際程式行為，可能處理的資料包括：

| Data | Current behavior | Storage / transfer | Store implication |
|---|---|---|---|
| 球友姓名 | 正式活動新增／保存 | AsyncStorage local | 需列入 privacy／Data Safety decision |
| 程度、性別、報到與活動狀態 | activity session | AsyncStorage local | 需說明 local storage 與 deletion |
| RPE、活動負荷、比分與活動結果 | activity session／completed snapshot | AsyncStorage local | 可能屬 health/fitness-related context，需 owner 決定申報分類 |
| OAuth user name、email、openId | auth flow | SecureStore／web localStorage，並與 backend auth 互動 | 需 privacy policy、account lifecycle 與 data deletion 說明 |
| Research participant／feedback prototype | LocalResearchFeedbackRepository | AsyncStorage local | Research-only prototype，非正式跨裝置收案 |
| Banner setting | server API | backend／public image URL | 需 backend privacy/security與 admin access review |
| Analytics | 未找到 SDK | none observed | 不應宣稱使用 analytics |
| Advertising SDK | 未找到 SDK | none observed | Banner 是 app content／recommendation，不等於 ad SDK |
| Crash reporting | 未找到 SDK | none observed | release monitoring 缺件 |
| Location／camera／contacts | 未找到實際使用 | none observed | 不應申報為目前功能 |
| Microphone／audio | plugin 宣告，但未找到實際功能使用 | permission risk | 需移除或有明確理由 |
| Notifications | permission 宣告，但未找到實際 flow | permission risk | 需移除或有明確理由 |

目前 Supabase 明確為 **NOT CONNECTED / NOT TOUCHED**；不可把 repository abstraction 或 SQL prototype 描述成已使用 Supabase。

## 11. Store asset checklist

| Google Play item | Status | Evidence |
|---|---|---|
| App name | PARTIAL | `PickleSmart` in app config；listing copy 未形成正式文件 |
| Short description | MISSING | 未找到正式 listing metadata |
| Full description | MISSING | 未找到正式 listing metadata |
| App icon | READY candidate | local icon asset exists；store size／visual review pending |
| Adaptive icon | READY candidate | foreground／background／monochrome assets exist |
| Feature graphic | MISSING | 未找到可驗證素材 |
| Screenshots | MISSING | 未找到正式 store screenshot package |
| Privacy policy URL | MISSING | 未找到正式 URL |
| Data Safety answers | MISSING | 未形成可提交答案 |
| App category | MISSING | 未決策 |
| Content rating | MISSING | 未完成問卷 |
| Target audience | MISSING | 未決策／未完成申報 |
| Contact email | MISSING | 未找到 listing support contact |
| Support information | MISSING | 未形成 support URL／流程 |
| Release AAB | BLOCKED | 未建立／未驗證 |
| Signing | BLOCKED | 未驗證 |
| Internal／closed testing | MISSING | 未驗證 |

## 12. P0 blockers

### P0-1 — Production signing not verified

需要 owner 在 EAS／Google Play App Signing 中確認正式 keystore、alias、密碼保管、upload key 與 recovery。不可由本次 audit 自行生成。

### P0-2 — No verified production AAB

尚無 production AAB artifact，也沒有 clean install、upgrade、signing identity、Play internal test evidence。

### P0-3 — VersionCode and release version policy not locked

`version = 0.1.0` 存在，但 source 沒有明確 versionCode；EAS remote autoIncrement 尚未以實際 production project state 驗證。

### P0-4 — Production environment/API contract not verified

Native API base URL、OAuth server、production secrets、server availability、deep link callback 與無 Metro 啟動行為尚未完成 release verification。

### P0-5 — Privacy policy and Google Play Data Safety package missing

目前保存姓名、活動資料、RPE、比分與 auth user information；隱私政策、資料保留／刪除說明與 Data Safety 答案尚未形成正式交付物。

### P0-6 — Permission scope not justified

Notification、microphone/audio permissions 由 config/plugin 產生，但目前未找到對應的 V1 user-facing feature flow。需 owner 決策保留或移除，不能直接提交商店。

## 13. P1 hardening items

1. 移除或 gate production console logging，特別是 token prefix、user object、OAuth callback、API headers／URL。
2. 建立 production error boundary、可讀錯誤頁與 offline／server unavailable fallback。
3. 確認 admin-banner route 的 production authorization、role assignment、auditability 與 unauthorized UX。
4. 決定 demo、theme-lab、research feedback routes 的 production exposure policy。
5. 完成 local-first data disclosure、delete/reset、backup／restore與資料遺失 UX。
6. 建立 release device matrix：fresh install、upgrade、restart、force-close、offline、permission、small／large screen。
7. 建立 crash／support monitoring decision；目前未找到 crash reporting service。
8. 完成 icon／adaptive icon／splash 的實機與 Play asset dimension review。
9. 確認 Expo SDK 54 dependency patch compatibility，並在 owner approval 後再處理版本升級，不於本 audit 自動升級。

## 14. P2 / future / explicitly deferred

下列項目本次不執行，並維持 POST-V1 / FUTURE：

- Supabase runtime integration。
- Cloud sync、cross-device sync。
- 新增登入系統或重做 auth。
- AFS research threshold／博士研究功能。
- Research database、RLS migration、formal collection。
- 新增支付、Advertising SDK、AI API、social features。
- iOS production build。
- 修改 grouping／rotation algorithm、MatchResult、RPE 或 ActivitySession core logic。

## 15. Recommended implementation order

### Phase 1 — Owner decisions

1. 確認 V1 是否繼續以 local-first 單裝置產品上架。
2. 決定 audio、video、notification permission 是否為 V1 必要功能。
3. 決定 demo、research route、admin route 的 production exposure。
4. 確認 privacy policy owner、support email、target audience、category 與 content rating。

### Phase 2 — Release engineering

1. 完成 production API／OAuth environment contract。
2. 確認 EAS project、remote version state、versionCode policy。
3. 由 owner 管理正式 signing／Google Play App Signing。
4. 建立第一個 production AAB；不提交商店前先做 internal／closed testing。
5. 執行 clean install、upgrade、offline、restart、force-close 與 data-loss validation。

### Phase 3 — Store compliance

1. 完成 privacy policy URL、Data Safety、support information。
2. 產生手機 screenshots、feature graphic 與 listing copy。
3. 完成 content rating、target audience、category 與 contact metadata。
4. 依實際 runtime permission 決定 Android permission declaration。

### Phase 4 — P1 hardening

1. 清理或集中 production logs。
2. 完成 error／offline UX與 release monitoring。
3. 實機驗證 auth deep link、admin access、Banner API與 local-only fallback。
4. Native Android final validation 通過後，才評估 store internal testing。

## 16. Final status

### Production readiness

**NOT READY FOR GOOGLE PLAY PRODUCTION SUBMISSION**

### Signing

**PRODUCTION SIGNING = BLOCKED / NOT VERIFIED**

### AAB

**AAB READINESS = BLOCKED PENDING SIGNING, VERSIONING AND PRODUCTION ENVIRONMENT**

### Supabase

**NOT CONNECTED / NOT TOUCHED**

### Migration

**NOT EXECUTED**

### V1.2 domain logic

MatchResult、score confirmation、round gating、activity completion、result snapshot、restart recovery 與 regenerate protection 在本次 audit 中未修改；目前 audit 沒有發現 production configuration 已直接改變其 domain behavior 的證據。

## 17. Audit conclusion

**V1.3 Production Hardening Audit 完成。**

### P0

- Production signing 未驗證。
- Production AAB 未建立／驗證。
- versionCode／release version policy 未鎖定。
- Production API／OAuth environment 未驗證。
- Privacy policy／Data Safety／support store package 缺件。
- Notification 與 microphone/audio permission scope 未決策。

### P1

- Production debug logging 需清理。
- Error／offline／crash monitoring 需補強。
- Demo／research／theme-lab／admin route exposure 需決策與驗證。
- Local-first data-loss、delete、backup disclosure 需產品化。
- Native release matrix與正式裝置驗收仍待完成。

### P2 / deferred

- Supabase、cloud sync、new research capabilities、AFS research threshold、payment、ads、AI、social、iOS production build。

本次沒有修改 App source、沒有建立 production build、沒有接觸 Supabase、沒有執行 migration、沒有 push GitHub。等待下一步明確授權後，才進入 P0 implementation 或 signing／store preparation。
