# PickleSmart V1.3 — Production Scope Lock + VersionCode Verification

**Audit date:** 2026-10-05  
**Baseline:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Branch:** `main`  
**App version:** `0.1.0`  
**Android package:** `com.app.picklesmart`  
**EAS profiles:** `preview` / `production`  
**AAB:** NOT BUILT  
**Signing／keystore:** NOT VERIFIED  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Core V1 — A: Core V1

### Locked Core V1 scope

| Feature | Source | API required for core operation | Login required | Local persistence | Scope |
|---|---|---:|---:|---:|---|
| Homepage activity entry | `app/(tabs)/index.tsx` | No for activity state; optional Banner query is fail-soft candidate | No | Yes | A |
| Player directory | `app/player-directory.tsx` | No | No | Yes | A |
| Roster／check-in | `app/roster.tsx` | No | No | Yes | A |
| Smart grouping | `app/grouping.tsx`, `lib/grouping.ts` | No | No | Yes | A |
| Rotation | `app/rotation.tsx`, `lib/rotation.ts` | No | No | Yes | A |
| MatchResult／score | `app/rotation.tsx`, `lib/match-results.ts` | No | No | Yes | A |
| Activity Complete | `app/activity-complete.tsx` | No | No | Yes | A |
| Activity Result snapshot | `ActivitySessionState`／completed summary | No | No | Yes | A |
| Local persistence／restart recovery | `lib/persistence-adapter.ts`, `lib/activity-session.tsx` | No | No | Yes | A |

### Core V1 product statement

> **Core V1 不依賴 Auth／OAuth／API。**
>
> 核心活動可採免登入、local-first 架構，活動資料主要保存在裝置本機，核心操作不需要 Supabase、雲端同步或必需的 server round-trip。

### Offline-capable qualification

Core V1 在 source architecture 上可離線執行：

- Activity state 由 `ActivitySessionState` 管理。
- Persistence 使用 versioned AsyncStorage adapter。
- Roster、grouping、rotation、score、completion 不直接呼叫 Supabase 或必需 API。
- Auth／OAuth 不是進入核心活動流程的 gate。

目前 Homepage 仍會執行 optional Banner tRPC query；這不是核心 activity state source，也不應使核心流程失敗。正式 release 仍需以 signed artifact 驗證 API unavailable 時的 fail-soft behavior，才可宣稱 release-level offline acceptance。

## 2. Optional V1 — B: Optional V1

| Feature | Source | API dependency | Core V1? | Production required? | Recommendation |
|---|---|---:|---:|---:|---|
| Recommendation Banner | `app/(tabs)/index.tsx`, `shared/banner.ts` | Optional `trpc.banner.get` | No | No | 保留為 optional；query failure 不可阻塞 core |
| Recommendation page | `app/recommendation.tsx` | `trpc.banner.get`、`trpc.auth.me` | No | No | Optional；需要 stable API 才能完整工作 |
| Demo mode | `app/demo.tsx` | No | No | No | 可保留 optional；維持與 Real Activity isolation |

### Optional scope rules

- Optional features 不得成為 Core V1 的登入 gate。
- Optional API failure 不得清除或破壞 local ActivitySession。
- Banner／Recommendation 若無 API，應使用既有 fallback 或顯示不可用狀態，不應阻塞 roster／grouping／rotation。
- Demo 不可寫入正式活動資料。

## 3. Deferred — C: Deferred / Post-V1

| Feature | Source | Reason for deferral |
|---|---|---|
| Auth | `hooks/use-auth.ts`, `lib/_core/auth.ts` | Core V1 不需要登入；production identity contract 未完成 |
| OAuth | `app/oauth/callback.tsx`, `constants/oauth.ts`, `server/_core/oauth.ts` | OAuth Production = NOT READY；provider／endpoint／native release flow 未驗證 |
| API／tRPC as required backend | `lib/trpc.ts`, `server/routers.ts` | Core V1 不需要；production API environment 未驗證 |
| Research feedback | `app/feedback/[token].tsx`, `lib/research-*` | Research prototype；正式跨裝置收案、Supabase、RLS 尚未完成 |
| Admin Banner | `app/admin-banner.tsx` | Requires authenticated admin role、API、server authorization與production governance |
| Supabase | `lib/research-feedback-repository.ts` abstraction、未接 runtime | NOT TOUCHED；migration／RLS 未執行 |
| Cloud sync | No production implementation | Local-first scope；跨裝置資料治理未決定 |
| Theme Lab | `app/dev/theme-lab.tsx` | Development-only tooling |

不得因為 OAuth 尚未完成而把 OAuth 加入 Core V1。以上 deferred 項目保留 source，不刪除 route、不修改 implementation。

## 4. Development only — D: Development Only

| Feature | Source | Scope |
|---|---|---|
| Theme Lab | `app/dev/theme-lab.tsx` | D — 不列為 end-user V1 feature |
| Development server／preview tooling | package scripts、Expo dev runtime | D |
| Test fixtures／test-only helpers | `tests/`, `e2e/` | D |
| Preview diagnostics | development runtime diagnostics | D |

此分類是 release exposure decision，不代表本次刪除 route。

## 5. API dependency matrix

| Feature | API dependency | Core V1? | Production API required? | Recommendation |
|---|---|---:|---:|---|
| Homepage activity state | None | Yes | No | 使用 ActivitySession；Banner query 需 fail-soft |
| Roster | None | Yes | No | 保持 local-first |
| Grouping | None | Yes | No | 保持 local-first |
| Rotation／MatchResult | None | Yes | No | 保持 local-first |
| Activity Complete／Result | None | Yes | No | 保持 local-first |
| Banner | `trpc.banner.get` | No | Optional | API 可用時顯示；失敗不可阻塞首頁 |
| Recommendation | `trpc.banner.get`, `trpc.auth.me` | No | Optional | Deferred-like optional surface；需要 API contract |
| Admin Banner | `trpc.auth.me`, `trpc.banner.get`, `trpc.banner.update` | No | Yes | 只在 authenticated admin contract ready 後公開 |
| Auth user state | `Api.getMe`, `Auth.*` | No | Optional | 不作 Core V1 gate |
| OAuth callback | OAuth API／portal | No | Yes for auth path | 維持 deferred |
| Research | Local repository prototype; future Supabase contract | No | Future | 不列入 ordinary V1 |

## 6. Auth dependency

### Current source finding

- Core activity routes do not use `useAuth` as a route gate.
- Roster、grouping、rotation、activity complete use `useActivitySession` and local persistence.
- Native auth uses SecureStore only when auth path is invoked.
- Web auth uses API／cookie path only when auth path is invoked.

### Decision

**Core V1 Auth dependency = NONE**

Auth remains optional／deferred. Do not add login requirement to the local activity flow. Do not modify auth implementation in this scope lock task.

## 7. OAuth dependency

- Native redirect scheme: `manuspicklesmart:///oauth/callback`
- Package identity: `com.app.picklesmart`
- Source-level scheme derivation is consistent.
- Production provider、production endpoint、native callback test與secret contract are not verified.

**OAuth Production = NOT READY**

OAuth remains **C: Deferred / Post-V1** and must not block Core V1 local-first architecture.

## 8. Version

| Item | Current / recommendation | Status |
|---|---|---|
| Current app version | `0.1.0` | Present |
| Android versionName | Resolved from Expo config as `0.1.0` | Present |
| Recommended initial V1 release versionName | `0.1.0` | Recommendation only |
| Next patch versionName | `0.1.1` after initial release if needed | Recommendation only |
| package.json version | `1.0.0` | Informational; not Android versionName |

No version was changed.

## 9. VersionCode

### Repository finding

- `app.config.ts` does not define `android.versionCode`.
- `eas.json` sets `cli.appVersionSource` to `remote`.
- `eas.json` sets `build.production.autoIncrement` to `true`.
- `expo config --json` did not expose a local `android.versionCode`.
- No AAB was built to reveal a generated versionCode.
- No EAS remote version state was changed.

### Locked status

> **VersionCode = REMOTE / NOT LOCALLY VERIFIED**

### Strategy

- Initial V1 `versionName`: `0.1.0`.
- Initial production `versionCode`:由 owner／EAS production remote version 決定。
- Every future Google Play update must use a strictly greater integer versionCode。
- Do not manually bump or invent a versionCode in repository without owner／EAS release decision.

## 10. Signing

**Signing／Keystore = NOT VERIFIED**

Required owner decisions：

1. EAS-managed credentials or existing owner-managed Google Play App Signing。
2. Upload key ownership。
3. Secure storage and recovery process。
4. First production build approver。
5. Internal／closed testing track owner。

No keystore、credentials、password or signing artifact was created or accessed.

## 11. Permissions

No permission or plugin was modified。

Current resolved permissions remain：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

Status：**Owner Decision Pending**

They remain candidates for future removal because no confirmed Core V1 notification／audio flow was found, but this scope lock does not authorize removal.

## 12. Recommended production scope

### Release candidate scope

Include：

- Homepage
- Player
- Roster／check-in
- Grouping
- Rotation
- MatchResult／score
- Activity Complete／Activity Result
- Local persistence／restart recovery

Keep optional but non-blocking：

- Banner
- Recommendation
- Demo

Do not make required for initial Core V1 release：

- Auth／OAuth
- API／tRPC as a required backend
- Research collection
- Admin
- Supabase
- Cloud Sync
- Theme Lab

## 13. Validation

- Core source route inventory: PASS.
- Core routes do not directly call API／Auth／Supabase for activity state: PASS.
- Optional API route usage identified: PASS.
- Package identity source/config: PASS — `com.app.picklesmart`.
- VersionName: PASS — `0.1.0`.
- VersionCode: REMOTE / NOT LOCALLY VERIFIED.
- Permissions unchanged: PASS.
- No source core modification: PASS.
- No AAB: PASS.
- No keystore: PASS.
- No Supabase／migration: PASS.
- No GitHub push: PASS.

## 14. Final status

**PRODUCTION SCOPE LOCK COMPLETE**

- **Core V1:** A — local-first、免登入、offline-capable at source architecture level。
- **Optional V1:** B — Banner、Recommendation、Demo。
- **Deferred:** C — Auth、OAuth、required API/tRPC、Research、Admin、Supabase、Cloud Sync。
- **Development only:** D — Theme Lab、development／test tooling。
- **Core V1 不依賴 Auth/OAuth/API。**
- **VersionCode = REMOTE / NOT LOCALLY VERIFIED。**
- **Signing = NOT VERIFIED。**
- **Permissions = Owner Decision Pending。**
- **AAB = NOT BUILT。**

**完成後停止，等待下一步。**
