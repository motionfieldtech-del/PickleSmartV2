# PickleSmart V1 Privacy Policy Content Specification

**文件性質:** Privacy Policy 草案規格，不是法律意見，也不是已發布的正式隱私政策。  
**盤點日期:** 2026-10-05  
**產品版本:** PickleSmart V1，version `0.1.0`  
**Android package:** `com.app.picklesmart`  
**Production scope:** Core V1 local-first；Banner／Recommendation／Demo 為 optional；Auth、OAuth、Research、Admin、Supabase、Cloud Sync 為 Deferred。

> 任何正式發布前的公司／組織名稱、support email、privacy URL、地址、電話、法定負責人與資料保護窗口，均標記為 **OWNER INPUT REQUIRED**，本文件不自行填寫。

## 1. App purpose

PickleSmart 是社區匹克球活動管理 App，Core V1 用於：

- 建立與管理今日球友名單。
- 記錄報到狀態。
- 輸入球技程度、性別與活動後 RPE。
- 產生智慧分組與輪轉排程。
- 記錄比賽比分與 MatchResult。
- 顯示活動完成結果。
- 在同一裝置保存活動狀態，使活動可於 App 重啟後恢復。

Core V1 的產品架構是 **免登入、local-first、以裝置本機保存活動資料**。

## 2. Current V1 production scope

### Core V1

- Homepage
- Player／saved player directory
- Roster／check-in
- Grouping
- Rotation
- MatchResult／score
- Activity Complete／Activity Result
- Local Persistence／Restart Recovery

### Optional V1

- Recommendation Banner
- Recommendation page
- Demo mode

### Excluded from current V1 policy scope

以下是 deferred／future scope，不應被描述為目前 V1 已提供的服務：

- Auth／OAuth account service
- Required API／tRPC backend for activity operation
- Research feedback formal collection
- Admin Banner management for general users
- Supabase
- Cloud Sync
- Cross-device backup／restore
- AI service
- Advertising SDK
- Analytics SDK
- Crash reporting SDK

## 3. Data collected and entered in Core V1

### 3.1 Player-provided activity data

Core V1 可能由主持人或使用者輸入：

- Player name
- Skill level
- Gender
- Check-in status
- Activity／roster workflow status
- RPE，範圍為 6–20
- Grouping data
- Rotation data
- MatchResult
- Team A／Team B score
- Activity completion status
- Activity result summary

這些資料用於活動管理、分組、輪轉、比分與活動結果顯示。

### 3.2 Local persistence metadata

App 會保存必要的本機活動狀態 metadata，例如：

- Persistence envelope version
- Activity session storage key
- Session restore state
- Saved player list
- Today player list
- Checked-in player IDs
- Roster／grouping／round completion flags
- Rotation schedule snapshot
- MatchResult snapshot

這些 metadata 用於資料恢復與確保流程狀態一致，不是使用者帳號資料。

### 3.3 Not collected by current Core V1 source

目前 source/configuration 未找到 Core V1 主動收集以下資料的實作：

- Device identifier
- Precise location
- Contacts
- Photos
- Camera input
- Microphone recording
- Advertising ID
- Analytics events
- Crash reports

## 4. Local storage

### 4.1 ActivitySessionState

`lib/activity-session.tsx` 的 `ActivitySessionState` 保存：

- `savedPlayers`
- `todayPlayers`
- `newPlayerThisSessionIds`
- `checkedInPlayerIds`
- `rosterConfirmed`
- `groupingConfirmed`
- `completedRoundNumbers`
- `workflowStarted`
- `restingPlayerId`
- `completedActivitySummary`
- `completedResearchActivity`／`researchActivityConfig` 欄位（僅 prototype／deferred research flow）
- `groupingParticipantIds`
- `rotationSchedule`
- `matchResults`

Core activity data 透過 `lib/persistence-adapter.ts` 使用 AsyncStorage，key 為：

`picklesmart.activity-session.v1`

資料以 versioned JSON envelope 保存。格式損壞或版本不相容時，App 會使用 safe fallback，避免直接信任損壞資料。

### 4.2 Other local storage

- Language preference：`picklesmart.language`，使用 AsyncStorage。
- Optional native auth session token：Expo SecureStore；不屬於 Core V1 必要流程。
- Optional native auth user info：Expo SecureStore；不屬於 Core V1 必要流程。
- Optional web auth user info：browser localStorage；不屬於 Core V1 必要流程。
- Optional web auth cookie：由 server auth path 使用；不屬於 Core V1 必要流程。
- Research prototype activity／submission keys：AsyncStorage；不屬於 current ordinary V1。

### 4.3 Local-first limitation

目前 source 沒有 cloud backup、automatic cross-device sync 或跨手機 activity history。

因此：

- Uninstall App 可能使本機資料遺失。
- Clear App Data 可能使本機資料遺失。
- 更換手機不會自動帶入原裝置的活動／球友資料。
- 清除或重置活動資料後，已清除內容可能無法恢復。
- 使用者應自行依裝置作業系統的備份能力管理裝置資料；App 目前沒有自己的 cloud backup。

## 5. Data transmission and sharing

### 5.1 Core V1 activity data

Core V1 的活動操作不需要 server round-trip：

- Player name：Core activity path 不傳送到 server。
- Skill level：Core activity path 不傳送到 server。
- Gender：Core activity path 不傳送到 server。
- Check-in status：Core activity path 不傳送到 server。
- RPE：Core activity path 不傳送到 server。
- Grouping／Rotation：Core activity path 不傳送到 server。
- MatchResult／Score：Core activity path 不傳送到 server。
- Activity completion／result：Core activity path 不傳送到 server。

因此：

> **Core V1 = local storage only for ordinary activity data.**

### 5.2 Optional Banner／Recommendation

| Optional feature | Data transmitted | Purpose | Failure behavior |
|---|---|---|---|
| Homepage Banner | Banner query request metadata；source 沒有將 player name、score、RPE 或活動結果作為 query input 的證據 | 取得推薦 Banner 設定 | 必須 fail-soft；不能阻塞核心活動流程 |
| Recommendation page | Banner query；另有 optional auth-me request | 顯示推薦內容，並依 auth state 顯示管理入口 | 需要 server/API 才能完整顯示；不應修改 local ActivitySession |
| Admin Banner | Auth session／admin request、Banner query、Banner update payload | Admin 更新 Banner 設定 | Deferred；只應對 authenticated admin 開放 |

目前沒有證據顯示 Banner／Recommendation server path 會取得 Core V1 的 player、score、RPE 或 grouping payload。

### 5.3 Optional Auth／OAuth

Auth／OAuth 不是 Core V1 必要流程。若使用者主動進入該 optional path，可能處理：

- OAuth identity
- openId
- name
- email
- login method
- session token
- last signed-in metadata

這些資料會進入 optional auth storage／server auth path，並不代表 Core V1 活動資料會自動上傳。

### 5.4 Third-party services

目前可由 source/configuration 確認的 optional service categories：

- Expo SecureStore：optional native auth token／user info local storage。
- Backend OAuth／auth endpoints：optional auth path。
- Backend tRPC Banner endpoints：optional Banner／Recommendation／Admin path。
- Public image storage URL：optional Banner content retrieval。

目前 V1 source 未確認已使用：

- Advertising SDK
- Analytics SDK
- Crash reporting SDK
- Supabase runtime
- Cloud sync
- AI service in Core V1

## 6. Permissions

### Current release configuration

P0-7 permission cleanup 後，resolved Android configuration 為：

```json
"permissions": []
```

目前 release configuration 不包含：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

`expo-audio` 與 `expo-video` 也已從 current release 的 Expo plugins 與 direct dependencies 移除。Core V1 沒有 notification、microphone recording、voice input、audio processing 或 video playback flow。

### Historical audit record

P0-7 cleanup 前曾由 `app.config.ts` 明確設定 `POST_NOTIFICATIONS`，並由 `expo-audio` plugin 產生 `RECORD_AUDIO` 與 `MODIFY_AUDIO_SETTINGS`。這些 permission 與 dependency 僅保留在 P0-7／P0-8 audit 文件中作為歷史證據，不代表目前 release configuration。

## 7. Data retention

目前沒有 cloud account 或 Core V1 server-side activity database，因此 Core V1 activity data 的 retention 主要由本機資料存在時間決定：

- 保留到使用者刪除、重置、清除 App data 或 uninstall。
- ActivitySession 可能保留目前活動與 completed activity summary，直到 app flow 清除或重置。
- Saved player data 依使用者在活動結束流程的保留選擇保存於本機。
- Optional auth data 依 SecureStore／web storage 與 server auth lifecycle 處理；目前 Core V1 不要求此資料。
- Server log retention policy 尚未由本專案設定，需由 backend／hosting owner 提供並標記為 OWNER INPUT REQUIRED。

## 8. Data deletion and reset

目前不新增 account deletion API 或 server-side deletion API。

可確認的資料移除方式：

1. 使用 App 既有活動完成／reset flow，清除目前活動 session 或 completed summary 的產品資料。
2. 使用作業系統的 **Clear App Data**，移除 App 本機儲存資料。
3. **Uninstall App**，通常會移除該 App 的本機資料；實際行為受平台與備份設定影響。
4. Optional auth path 可透過既有 logout flow 移除 session token／user info local storage；這不等同於刪除 server account。

目前沒有：

- Cloud account deletion flow
- Server-side Core V1 activity deletion API
- Cross-device deletion propagation
- Formal account deletion request flow

## 9. Device change limitation

Core V1 不會自動把活動、球友、比分或 RPE 同步到新手機。

使用者更換裝置後：

- 原裝置的 local data 不會自動出現在新裝置。
- 目前沒有 cloud backup／restore。
- 若原裝置資料已清除或 App 已移除，App 本身沒有 recovery mechanism。

## 10. Children's privacy and age scope

目前尚未完成正式 age rating、target audience 或兒童資料政策決策。

**OWNER INPUT REQUIRED：**

- 是否將 App 限定為成人／社區成人活動使用。
- 是否允許未成年人使用。
- 是否需要 parental consent 或額外兒童資料處理限制。
- Google Play target audience 與 content rating 的正式答案。

在 owner 決策前，正式 privacy policy 不應宣稱兒童可使用或不可使用。

## 11. Security

目前可確認的安全措施：

- Core activity data 不需登入，不透過 Core V1 API 傳輸。
- Native optional auth token 使用 Expo SecureStore。
- Production logging hardening 已移除 token、user object、OAuth callback 與 raw response details 的不必要 logging。
- Persistence adapter 對 JSON 損壞／版本不相容提供 safe fallback。
- Demo NPC 與正式活動資料在 ActivitySession source 中隔離。

目前尚未完成：

- Production AAB signing／release validation。
- Formal privacy policy publication。
- Server log retention／deletion policy。
- Cross-device privacy model。
- Supabase／RLS security model。
- Formal account deletion process。

## 12. Contact and support

以下全部需要 owner 提供，禁止自行虛構：

- **Developer／organization name:** OWNER INPUT REQUIRED
- **Support email:** OWNER INPUT REQUIRED
- **Privacy policy URL:** OWNER INPUT REQUIRED
- **App support URL:** OWNER INPUT REQUIRED
- **Data/privacy contact method:** OWNER INPUT REQUIRED
- **Data deletion request contact:** OWNER INPUT REQUIRED

## 13. Future services explicitly excluded from current V1

本文件不將以下未實作或 deferred capabilities 描述為目前 V1 功能：

- Supabase
- Cloud Sync
- Cross-device research database
- AI service
- Advertising network／Advertising SDK
- Future OAuth provider or account service
- Formal Research P0 data collection backend
- Notification delivery
- Audio recording／speech processing
- Video playback as a Core V1 feature
- Analytics and crash reporting

## 14. Source evidence index

| Evidence | Finding |
|---|---|
| `lib/activity-session.tsx` | ActivitySessionState、player／RPE／grouping／rotation／MatchResult／completion fields |
| `lib/persistence-adapter.ts` | AsyncStorage key `picklesmart.activity-session.v1`、versioned envelope、safe parse failure |
| `lib/_core/auth.ts` | Optional SecureStore／web localStorage auth storage |
| `app/(tabs)/index.tsx` | Core activity navigation plus optional Banner tRPC query |
| `app/roster.tsx` | Local roster／check-in flow |
| `app/grouping.tsx` | Local RPE／grouping flow |
| `app/rotation.tsx` | Local rotation／score flow |
| `app/activity-complete.tsx` | Local activity result／MatchResult／AFS display |
| `app/recommendation.tsx` | Optional Banner and auth-me API usage |
| `app/admin-banner.tsx` | Deferred authenticated admin Banner API usage |
| `lib/trpc.ts` | Optional `/api/trpc` client |
| `app.config.ts` | Android permission and optional plugin declarations |
| `lib/research-feedback-repository.ts` | Research-only AsyncStorage prototype, excluded from ordinary V1 |

## 15. Privacy policy readiness

**Privacy Policy Content Specification = COMPLETE**

正式發布前仍需 owner 提供：

1. Developer／organization identity。
2. Support email。
3. Privacy policy URL。
4. Support URL。
5. Data deletion contact and process。
6. Age scope／target audience。
7. Server log retention policy。
8. Final legal review。

**不要將本規格文件直接視為已發布的法律隱私政策。**
