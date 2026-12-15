# PickleSmart V1.3 — P0-3 Privacy / Store Scope / Production Logging Audit

**Audit date:** 2026-10-05  
**Baseline:** `main@b5992401f562e00da6a31a2faf4855fdb44ca4eb`  
**Scope:** V1 production scope、privacy data inventory、Google Play Data Safety 準備、local-first data、Android permission decision preparation、expo-video audit、production logging hardening  
**AAB:** NOT BUILT  
**Production signing / keystore:** NOT CREATED  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Baseline and change boundary

本階段只處理 P0-3 指定範圍。沒有新增功能、沒有刪除 route、沒有建立 AAB、沒有建立 keystore，也沒有修改 Supabase／migration。

### 本次實際修改檔案

僅修改 production logging，且只移除／改為不帶 raw payload 的敏感診斷輸出：

- `app/oauth/callback.tsx`
- `hooks/use-auth.ts`
- `lib/_core/api.ts`
- `lib/_core/auth.ts`
- `server/_core/oauth.ts`
- `server/_core/sdk.ts`
- `server/_core/storageProxy.ts`
- `server/db.ts`

### 明確未修改

- `lib/activity-session.tsx`
- `lib/persistence-adapter.ts`
- `lib/grouping.ts`
- `lib/rotation.ts`
- `lib/match-results.ts`
- `lib/afs.ts`
- `lib/afs-types.ts`
- `app/roster.tsx`
- `app/grouping.tsx`
- `app/rotation.tsx`
- `supabase/`
- migration／schema
- `app.config.ts`
- `package.json`
- `eas.json`

## 2. Production scope classification

分類定義：

- **A — V1 必須保留**
- **B — V1 可保留**
- **C — V1 暫不公開**
- **D — Development only**

| Feature | Route / source | V1 是否需要 | API dependency | Login dependency | Offline | 建議分類 |
|---|---|---:|---:|---:|---:|---|
| Homepage | `app/(tabs)/index.tsx` | Yes | Optional Banner query | No | Core actions yes | A |
| Player / saved players | `app/player-directory.tsx` | Yes | No | No | Yes | A |
| Today activity / roster | `app/roster.tsx` | Yes | No | No | Yes | A |
| Grouping | `app/grouping.tsx` | Yes | No | No | Yes | A |
| Rotation | `app/rotation.tsx` | Yes | No | No | Yes | A |
| MatchResult / score | `lib/match-results.ts`, `app/rotation.tsx` | Yes | No | No | Yes | A |
| Activity complete | `app/activity-complete.tsx` | Yes | No | No | Yes | A |
| Banner | homepage + `shared/banner.ts` | Optional | Yes, tRPC query with fallback | No | Fallback candidate; requires validation | B |
| Recommendation | `app/recommendation.tsx` | Optional | Yes | Optional admin auth | Partially | B |
| Demo | `app/demo.tsx` | Optional | No | No | Yes | B; owner decision |
| Research feedback | `app/feedback/[token].tsx` | Not required by ordinary V1 | Local repository / prototype | No | Local prototype only | C |
| Theme Lab | `app/dev/theme-lab.tsx` | No | No | No | Yes | D |
| Admin Banner | `app/admin-banner.tsx` | Not end-user core | Yes | Yes, admin check | No | C; admin-only |
| Auth | `hooks/use-auth.ts`, `lib/_core/auth.ts` | Optional shell | Yes | N/A | Native token cache only | B |
| OAuth | `constants/oauth.ts`, `app/oauth/callback.tsx` | Optional shell | Yes | N/A | No | B |
| API / tRPC | `lib/trpc.ts`, `server/routers.ts` | Optional features | Yes | Endpoint-dependent | No | B |

### Scope conclusion

推薦正式 V1 production scope：

- **Core V1:** Homepage、Player、Today Activity／Roster、Grouping、Rotation、MatchResult、Activity Complete。
- **Optional V1:** Banner、Recommendation、Demo、Auth／OAuth，前提是 production API、權限與離線 fallback 已驗證。
- **Deferred / temporarily unpublished:** Research feedback、Admin Banner，除非已完成正式權限、privacy、跨裝置與研究資料治理決策。
- **Development only:** Theme Lab 與 development tooling。

本次沒有刪除或封鎖任何 route；以上是 production scope recommendation，不是 implementation。

## 3. Route inventory and runtime evidence

### Core routes

核心活動 route 均透過 `useActivitySession()` 讀寫本機 `ActivitySessionState`。活動核心狀態由 `lib/persistence-adapter.ts` 透過 AsyncStorage 保存，沒有直接呼叫 Supabase。

核心路徑：

`Homepage → Roster → Grouping → Rotation → MatchResult → Activity Complete`

### Peripheral routes

- `app/recommendation.tsx`：Banner query；也有 admin editor 導入口，但 admin route 本身使用 authenticated user／role gate。
- `app/admin-banner.tsx`：使用 tRPC、`auth.me` 與 Banner mutation；不應視為一般使用者功能。
- `app/demo.tsx`：獨立的 Demo／NPC flow，需維持與正式活動 isolation。
- `app/feedback/[token].tsx`：Research P0 prototype；使用 participant code、RPE 與 local repository，不應被誤稱為正式 cloud research collection。
- `app/dev/theme-lab.tsx`：development-only candidate。
- `app/oauth/callback.tsx`：OAuth callback route，不是 local-first 活動核心必要流程。

## 4. Privacy data inventory

以下只依目前 source 行為盤點，不把未來 Supabase、AI、Advertising 或 cloud sync 算入目前 V1。

| Data type | Collected? | Stored? | Storage location | Sent to server? | Shared with third party? | V1 required? | Evidence / purpose |
|---|---:|---:|---|---:|---:|---:|---|
| Player name | Yes when entered | Yes | AsyncStorage activity session / saved players | No for core flow | No observed | Yes | roster、player directory、grouping display |
| Skill level | Yes | Yes | AsyncStorage | No for core flow | No observed | Yes | grouping input |
| Gender | Yes | Yes | AsyncStorage | No for core flow | No observed | Yes | grouping input |
| Check-in / roster state | Yes | Yes | AsyncStorage | No for core flow | No observed | Yes | activity lifecycle |
| RPE | Optional | Yes | AsyncStorage in player/session | No for core flow | No observed | Yes for existing activity UX; not required to start core activity | grouping／activity load |
| Grouping result | Yes after grouping | Yes | AsyncStorage activity session | No | No observed | Yes | activity flow |
| Rotation schedule | Yes after grouping | Yes | AsyncStorage activity session | No | No observed | Yes | rotation |
| Match results / scores | Yes after score entry | Yes | AsyncStorage and completed snapshot | No | No observed | Yes | MatchResult／activity complete |
| Activity result summary | Yes after completion | Yes | AsyncStorage completed snapshot | No | No observed | Yes | completion screen |
| OAuth name/email/openId | Only if OAuth is used | Yes | Native SecureStore; web localStorage/cookies; server user DB when API auth runs | Yes on auth paths | OAuth provider / backend path | No for local core | Auth user identity |
| OAuth tokens / session token | Only if auth is used | Yes | Native SecureStore; web cookie/session path | Yes on auth paths | Auth backend | No for local core | authenticated optional paths |
| Participant code / research feedback | Research route only | Yes | AsyncStorage local research repository | No in current repository | No observed | No for ordinary V1 | Research prototype |
| Research RPE / feedback | Research route only | Yes | AsyncStorage local research repository | No in current repository | No observed | No for ordinary V1 | Research prototype |
| Banner settings | Homepage query | Server-backed config | Backend DB/API; image public URL | Yes when query runs | Public image storage / backend | No for core activity | Recommendation content |
| IP address | Not explicitly collected by app code | Server may technically observe request metadata | Server infrastructure if API used | Possibly at transport layer | Not intentionally shared by app | No | No app-level field or SDK found |
| Cookies | Web auth path | Browser cookie jar | Web browser/backend domain | Yes on auth requests | Backend auth server | No for local core | Web auth session |
| Device identifiers | No app-level collection found | No app-level storage found | None observed | No app-level transfer found | No | No | No analytics/device SDK found |
| Analytics data | No SDK found | No | None observed | No | No | No | No analytics integration found |
| Crash data | No SDK found | No | None observed | No | No | No | Monitoring not integrated |

## 5. Local-first data inventory

### Stored locally

`ActivitySessionState`／versioned AsyncStorage envelope currently can contain：

- `savedPlayers`
- `todayPlayers`
- check-in state
- `rosterConfirmed`
- `groupingConfirmed`
- RPE／activity load values
- grouping snapshot
- rotation schedule
- completed round numbers
- match results
- completed activity summary／MatchResult snapshot

Research local repository separately stores research activity、feedback submission 與 token-related prototype data in AsyncStorage keys.

### Delete / reset behavior

目前 source 有活動結束後的 settle／reset 行為，也有清除 completed activity summary 的 flow；但沒有一個已驗證的、面向一般使用者的「清除所有本機資料」設定頁，也沒有 cloud backup／restore。

產品限制：

- 換手機不會自動帶入本機資料。
- Uninstall 或清除 App data 可能使本機資料遺失。
- 沒有 cloud backup。
- 沒有 Supabase sync。
- 沒有跨裝置 activity history。

這些限制必須在 privacy policy、help／support copy 與 store disclosure 中明確決策；本次沒有增加 cloud sync。

## 6. Google Play Data Safety preparation

以下是提交前準備表，不是已提交至 Google Play Console 的答案。

| Data type | Collected? | Stored? | Shared? | Purpose | Required? | Current V1 evidence |
|---|---:|---:|---:|---|---:|---|
| Name / basic user-provided player information | Yes | Yes, local | No observed | roster、player directory、grouping | Core required | AsyncStorage activity session |
| Fitness / activity information (RPE, load, scores, activity result) | Yes | Yes, local | No observed | activity adaptation／match history | Existing V1 flow | ActivitySession、RPE、MatchResult |
| Account info (name/email/openId) | Optional auth path | Yes when auth used | Backend auth path | account authentication | Not required by local core | OAuth、auth API、user DB |
| Identifiers (session token / participant code) | Optional auth/research path | SecureStore or local research repository | Auth backend only when auth path used | session／research prototype | Not required by local core | Auth and Research source |
| App activity / diagnostics | No analytics SDK found | No app-level store | No observed | None currently | No | No analytics/crash SDK |
| Device or location data | No | No | No | None | No | No source evidence |

**尚不能直接宣稱的項目：**

- 不能宣稱「不收集任何資料」，因為姓名、活動資料與 optional auth data 會被保存。
- 不能把 local-only storage 誤述為 cloud backup。
- 不能把 Research local prototype 誤述為正式研究 server collection。
- 不能把 Banner public image URL 誤述為 advertising SDK。

正式商店申報前仍需 owner 確認：privacy policy URL、data deletion contact、account deletion requirement（若開放 OAuth）、是否將 RPE／activity data 分類為 health／fitness-related、以及 optional API path 的 server logging／retention policy。

## 7. Production logging audit and changes

### 7.1 Sensitive findings

原本發現的敏感／不必要 log 包含：

- session token prefix
- Authorization header added／token presence diagnostics
- OAuth code、state、session token、callback URL
- user object、name、email、openId
- API response headers、Set-Cookie
- raw API error response body
- server raw exception object、storage backend response body

### 7.2 Changes applied

本次只做 logging hardening，沒有變更認證、API、storage、navigation 或 business logic：

- `lib/_core/auth.ts`：移除 token prefix、user object 與 storage success／failure payload logs。
- `lib/_core/api.ts`：移除 API URL、Authorization、response headers、Set-Cookie、raw error response、token prefix logs。
- `hooks/use-auth.ts`：移除 user、email、cached user、token prefix 與 state detail logs；保留原有 error state 更新。
- `app/oauth/callback.tsx`：移除 callback code/state/URL、session token、user object 與 raw callback error logs；保留 user-facing status/error flow。
- `server/_core/oauth.ts`：保留事件類型，但移除 raw exception payload。
- `server/_core/sdk.ts`：移除 OAuth baseURL log，移除 session verification raw error payload。
- `server/_core/storageProxy.ts`：保留 HTTP status，移除 Forge raw response body／exception payload。
- `server/db.ts`：移除 database raw exception payload，保留 generic operational event。

### 7.3 Not changed

- `lib/_core/manus-runtime.ts` 仍有 preview iframe safe-area diagnostic log；此 log 不包含 user、token、cookie 或 API response，分類為 development／preview diagnostic。
- Server generic operational logs 尚未導入 structured logger；這是 P1 future hardening，不在本次 scope。

## 8. Android permission audit

| Permission | Source | Actual V1 use | Required? | Removal risk | Recommendation |
|---|---|---|---:|---|---|
| `POST_NOTIFICATIONS` | explicit `android.permissions` in `app.config.ts` | No notification flow found | No evidence | Low/medium native config change | Candidate for removal; do not remove without owner approval |
| `RECORD_AUDIO` | `expo-audio` plugin in `app.config.ts` | No recording／voice／speech flow found | No | Low/medium plugin config change | Candidate for removal together with unused audio plugin |
| `MODIFY_AUDIO_SETTINGS` | `expo-audio` plugin | No V1 audio flow found | No | Low/medium plugin config change | Candidate for removal together with audio plugin |

本階段沒有修改 `app.config.ts`、沒有 uninstall dependency、沒有改 native permission output。

## 9. expo-video audit

- `expo-video` package/plugin 存在於 `package.json`／`app.config.ts`。
- 本次 source search 未找到目前 app/lib route 中的 `expo-video` import。
- 未找到實際 video component、playback flow、background playback UX 或 production route。
- 目前 V1 核心活動不需要 video。

**Status: POTENTIAL UNUSED DEPENDENCY / PLUGIN**

本次不 uninstall，等待 owner 對 V1 production scope 做決策。

## 10. Recommended V1 Production Scope

### Core V1 — 保留並優先驗證

- Homepage
- Player／saved player directory
- Today Activity／Roster
- Check-in
- RPE／activity load UI
- Grouping
- Rotation
- MatchResult／score entry
- Activity Complete／result snapshot
- Local persistence／restart recovery

### Optional V1 — 可以保留，但不能阻塞核心流程

- Recommendation Banner
- Recommendation page
- Demo mode，前提是與正式活動隔離
- Auth／OAuth，若需要 account-backed optional paths
- API／tRPC，僅服務 optional Banner／Auth／Admin capability

### Deferred / temporarily unpublished

- Research feedback formal collection
- Admin Banner editor for general public production
- Cross-device research data
- Supabase／RLS／migration
- Cloud sync／backup

### Development only

- Theme Lab
- Development server scripts
- Preview iframe diagnostics
- Test-only routes／fixtures

以上為 scope recommendation，不是 route deletion 指令。

## 11. P0 blockers

1. Production API／OAuth environment 與 native optional paths 尚未驗證。
2. Production signing／AAB 尚未建立；本階段依要求不處理。
3. Privacy Policy、Data Safety final answers、data deletion／support contact 尚未完成。
4. Android permission scope 尚未由 owner 決定；目前 notification／audio permissions 沒有 V1 使用證據。
5. Local-first data loss／device replacement／uninstall 行為需要正式 disclosure。

## 12. P1 items

1. Owner 決定是否移除 `expo-audio` plugin 與 notification permission。
2. Owner 決定是否移除 `expo-video` potential unused dependency/plugin。
3. 將 production logging 集中到 structured logger，並區分 server operational event 與 development diagnostic。
4. 建立正式 Data Safety evidence matrix、privacy policy、data deletion與support流程。
5. 建立 no-server availability 的 native release test，確認 optional Banner／Auth failure 不阻塞 local core。
6. 決定 Research／Admin／Demo／Theme Lab 的 release exposure policy。

## 13. Owner decisions required

1. V1 上架是否維持 **local-first、單一裝置、無 cloud backup**？
2. `POST_NOTIFICATIONS` 是否移除？
3. `expo-audio`、`RECORD_AUDIO`、`MODIFY_AUDIO_SETTINGS` 是否移除？
4. `expo-video` 是否屬於 V1；若不是，是否在另一次 authorized cleanup 移除？
5. Banner／Recommendation／Auth 是否列為 optional V1，並提供 stable production API？
6. Research 與 Admin 是否暫不公開？
7. 是否將 RPE／activity data 以 fitness／health-related data 類別進行商店與 privacy review？
8. Privacy policy、support email、data deletion owner 由誰負責？

## 14. Verification results

| Check | Result |
|---|---|
| TypeScript `pnpm check` | PASS |
| Lint `pnpm lint` | PASS with 2 pre-existing warnings in `app/rotation.tsx` about React Hook dependencies; 0 errors |
| Vitest excluding EAS | PASS — 150 passed, 1 skipped, 21 files |
| Browser E2E | PASS — 9 passed |
| `git diff --check` | PASS |
| Protected core scope diff | NONE |
| AAB | NOT BUILT |
| Keystore | NOT CREATED |
| Supabase | NOT TOUCHED |
| Migration | NOT EXECUTED |
| GitHub push | NOT EXECUTED |

Browser E2E 顯示既有 Expo dependency compatibility warnings，以及既有 `shadow*`／`pointerEvents` deprecation warnings；本次沒有修改無關 UI 或 dependency。

## 15. Final status

**P0-3 PRIVACY / STORE SCOPE / PRODUCTION LOGGING AUDIT COMPLETE**

- Production scope：已分類，未刪除 routes。
- Privacy inventory：已完成，未誇大不存在的 cloud／AI／advertising 功能。
- Data Safety：已建立準備表，尚未提交 Google Play Console。
- Local-first disclosure：已確認無 cloud backup、換機不自動同步、uninstall／clear data 可能遺失本機資料。
- Production logging：已完成限定範圍敏感資訊移除。
- Android permission removal：僅提出 candidate，未自行移除。
- expo-video：確認為 potential unused dependency／plugin，未自行 uninstall。
- Core activity logic：未修改。
- Supabase／migration／AAB／keystore：均未處理。

**完成本階段後停止，等待下一步 owner 指示。**
