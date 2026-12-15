# PickleSmart V1 Productization & Store Readiness Report

> **Audit type:** Read-only productization, architecture, UX, persistence, release, store, security and testing audit  
> **Audit date:** 2026-10-03  
> **Repository basis:** `main@4dc60d48060918cff3c35370559eb1ad11f47181`  
> **Product priority:** Product V1 → Store Readiness → Real User Usage → Research Data → Future Doctoral Research

## 1. Executive Summary

PickleSmart 已具備一條相當完整的本機活動操作主流程：首頁、加入球友、報到、今日名單確認、智慧分組、分組確認、四輪輪轉、活動完成、RPE 與 AFS 結果顯示；同時具備 Banner／推薦頁、Demo、研究 QR feedback prototype 與 Browser E2E 基礎。

但目前仍不應宣稱 **Ready for Google Play / Apple App Store production release**。主要原因不是分組或輪轉核心，而是產品化與上架前置條件尚未閉環：正式跨裝置資料服務尚未接線、正式 release build／signing／AAB／TestFlight 尚未在本次 audit 中驗證、商店素材與隱私申報資料未在 repository 中形成可驗證交付物、正式活動資料的後端保存與帳戶邊界仍需決策與實作。

**工程判定：**

- 核心活動流程：**PARTIAL / locally demonstrable**
- 一般使用者可重現使用：**PARTIAL**
- 單裝置 MVP：**PARTIAL to READY FOR INTERNAL TESTING**
- Google Play production readiness：**BLOCKER**
- Apple App Store production readiness：**BLOCKER**
- Research P0：**MODULAR PROTOTYPE / NOT A V1 STORE BLOCKER**
- AFS：已接入活動完成摘要，但 R02/R03/R08/R09 仍有研究規格 pending，不能作為正式研究判定或商店文案標準。

## 2. Audit Baseline and Repository State

| 項目 | 實際結果 |
|---|---|
| Branch | `main` |
| HEAD | `4dc60d48060918cff3c35370559eb1ad11f47181` |
| 最近 commit | AFS v0.1 acceptance follow-up |
| `git status --short` | **DIRTY**：3 份未追蹤 `docs/` 研究文件 |
| `git diff --check` | 本次 audit 需以實際執行結果為準；未修改 App source |
| App source modified in this audit | NO |
| AFS modified in this audit | NO |
| Tests modified in this audit | NO |
| Supabase touched in this audit | NO |
| Migration executed in this audit | NO |
| Commit / push in this audit | NO / NO |

工作區的 dirty 狀態不是本次 audit 產生的程式碼變更；已存在的未追蹤文件為：

- `docs/AFS-v0.1-Masters-Thesis-Research-Alignment-Report.md`
- `docs/AFS-v0.1-R02-R03-R08-Research-Specification-Decision.md`
- `docs/MASTER-THESIS-FUTURE-DOCTORAL-RESEARCH-FRAMEWORK-v0.1.md`

## 3. Current Product State

### 3.1 Product positioning

目前產品定位與實際功能一致於：

> **PickleSmart｜社區匹克球智慧分組與智慧輪轉排程 App**

主要使用者為社區球友、社團、活動主辦者、俱樂部及場館。現況仍偏向活動主持人操作的本機／單裝置 MVP，而非已完成雲端協作的多主持人產品。

### 3.2 Current feature inventory

| 功能 | 狀態 | 實際依據與限制 |
|---|---|---|
| Homepage | COMPLETE | `app/(tabs)/index.tsx`，含活動摘要、加入入口、分組、輪轉、Banner 等入口 |
| Dashboard | PARTIAL | 首頁具 dashboard-like summary；尚未形成帳戶化、跨活動 dashboard |
| Player management | COMPLETE / LOCAL ONLY | `lib/activity-session.tsx`、`app/player-directory.tsx`；本機資料生命週期可操作 |
| Player directory | COMPLETE / LOCAL ONLY | 可查看、保留與管理本機球友；非跨裝置資料庫 |
| Today's players | COMPLETE / LOCAL ONLY | `app/roster.tsx` 與 activity session；依本機 session 運作 |
| Check-in | COMPLETE / LOCAL ONLY | 報到 state 與 roster flow 已存在 |
| New player registration | COMPLETE / LOCAL ONLY | 可輸入姓名、程度、性別並加入本場；不等於正式雲端註冊 |
| Grouping | COMPLETE | `app/grouping.tsx`；含 roster guard 與確認流程 |
| Smart grouping | COMPLETE | `lib/grouping.ts`；本 audit 未重新驗證演算法正確性，但現有 regression 已涵蓋 |
| Rotation schedule | COMPLETE | `lib/rotation.ts` 與 `app/rotation.tsx` |
| 4-round rotation | COMPLETE | 現有活動流程與 tests 有四輪生命週期覆蓋 |
| Rest arrangement | COMPLETE / rule-bounded | 8–16 人輪轉支援已存在；仍需 release-level native regression 持續驗證 |
| RPE | COMPLETE | RPE 6–20 與 activity load L1–L5；本 audit 不改動 |
| Activity completion | COMPLETE / LOCAL ONLY | `app/activity-complete.tsx`；摘要、AFS、研究 QR 可顯示 |
| Feedback | PARTIAL | Research feedback route／QR prototype 存在；正式跨裝置資料保存未接線 |
| Recommendation | COMPLETE | `app/recommendation.tsx`；App 內推薦內容頁 |
| Demo | COMPLETE | Demo flow 存在，並有 isolation tests |
| English Demo | PARTIAL / branch-dependent | 歷史 English Demo branch 存在；目前 audit 基準是 `main`，不能把 English Demo 視為目前 main 已驗證功能 |
| Banner | COMPLETE / server-backed prototype | `banner_settings`、公開查詢、首頁 Banner；依現有 backend 執行環境而非 Supabase |
| Admin banner management | PARTIAL | `app/admin-banner.tsx` 與 admin-only procedure 存在；production role assignment、audit log、release security 尚未完成驗收 |
| Research functionality | PARTIAL / PROTOTYPE | QR、opaque token contract、feedback route、local repository；正式研究收案尚未 ready |
| Supabase integration | NOT IMPLEMENTED at runtime | repository 內有 migration／RLS SQL 與抽象 adapter，但研究 repository 明確註記 runtime 尚未接線 |
| Local persistence | COMPLETE / LOCAL ONLY | activity session 與 research feedback 使用 AsyncStorage；Banner／帳戶後端資料走既有 server stack |
| Account/login | PARTIAL | Manus/OAuth auth context 與 authenticated/admin procedure 存在；一般產品帳戶、註冊、刪除、資料可攜與 production policy 尚未完成上架審查 |

## 4. Core User Flow Audit

### 4.1 Intended flow

`首次開啟 → 首頁 → 加入球友 → 報到 → 今日名單 → 確認參加者 → RPE → 智慧分組 → 確認分組 → 智慧輪轉 → 第 1–4 輪 → 活動完成 → 活動後回饋 → 結果`

### 4.2 Current route/state evidence

- 首頁入口在 `app/(tabs)/index.tsx`。
- 正式 roster route 為 `app/roster.tsx`。
- `lib/activity-session.tsx` 集中管理 session、AsyncStorage persistence、roster confirmation、grouping confirmation、RPE、round completion、activity completion。
- `app/grouping.tsx` 讀取及更新 RPE，並保留 `rosterConfirmed` 與 `groupingConfirmed` guards。
- `app/rotation.tsx` 依 grouping confirmation 才能進入正式輪轉。
- `app/activity-complete.tsx` 顯示活動摘要、AFS status/rules、研究 QR（若有研究活動設定）與球友資料入口。

### 4.3 Findings

| 風險 | 等級 | 判定 |
|---|---|---|
| 首次使用者是否理解「建立／開始活動」與「加入今日球友」的差異 | HIGH | 目前首頁偏向單一今日活動模型，尚未見正式活動建立 wizard 或活動名稱／日期／場域設定 UX |
| 不同裝置是否看到同一 roster／grouping／rotation | BLOCKER for production | 現行核心 activity session 以 AsyncStorage 為主，無 runtime Supabase sync |
| App restart 後活動 state 是否保留 | MEDIUM | persistence code 存在，但需要 release build 與各 lifecycle（中斷、背景、強制關閉）驗收 |
| 研究 QR 是否是一般 V1 必經步驟 | LOW | 已模組化，應保持 optional，不阻塞一般活動 |
| RPE 是否等於活動完成 | LOW | source 分開管理；已存在 guard 與 regression，應維持此語意 |
| 活動完成後是否能回看完整結果 | MEDIUM | 當前摘要可看；歷史活動列表／跨活動查詢尚未形成完整 product feature |
| 新增球友重複與跨活動身份 | MEDIUM | local directory 與本場參加邏輯存在；正式雲端 identity／unique scope 尚未完成 |

## 5. Data Persistence Audit

### 5.1 V1 data persistence gap table

| 資料 | 目前主要位置 | App restart | 跨裝置 | 產品風險 | V1 判定 |
|---|---|---:|---:|---|---|
| players / saved players | AsyncStorage-backed activity session / local directory | 通常可保留 | 否 | 換手機、清除資料後消失 | HIGH gap |
| current activity | AsyncStorage-backed session | 設計上可還原 | 否 | 單機 state，無主持人協作 | HIGH gap |
| activity participants/check-in | session state + local persistence | 設計上可還原 | 否 | 無 server source of truth | HIGH gap |
| grouping result | activity session snapshot | 設計上可還原 | 否 | 另一台裝置無法取得 | HIGH gap |
| rotation schedule | activity session snapshot | 設計上可還原 | 否 | 無跨裝置同步、無歷史活動查詢 | HIGH gap |
| round completion | activity session state | 設計上可還原 | 否 | 中斷恢復需 release/device 驗證 | MEDIUM gap |
| activity completion | completed summary in local session | 暫時可保留／清除依流程 | 否 | 無正式 activity history | HIGH gap |
| RPE | player/activity session | 設計上可還原 | 否 | 研究資料不可正式集中收集 | HIGH for research |
| research activities | AsyncStorage via local research repository | 是，單機 | 否 | token／活動只在裝置 local repository | BLOCKER for formal research |
| research feedback submissions | AsyncStorage | 是，單機 | 否 | participant phone cannot share with researcher phone | BLOCKER for formal research |
| Banner settings | Existing server database/API path | 依 server 狀態 | 是，若 backend production 可用 | production env/backup/role policy 未完成驗證 | MEDIUM |
| auth/user account | Existing auth context | 依 auth provider | potentially | privacy/account lifecycle not fully audited | MEDIUM |

### 5.2 Persistence conclusion

目前可以支持 **單一裝置、主持人主導、local-first MVP demonstration**，但不足以支持一般使用者期待的跨手機同步、活動歷史、多人協作或正式研究資料收案。V1 若定位為可上架 consumer app，至少應明確選擇：

1. **Local-first release:** 在商店文案明確限制資料只存在本機，並完成資料遺失與備份 UX；或
2. **Cloud-backed release:** 將活動、球友、參加紀錄、分組、輪轉、RPE、完成摘要接入 production backend，並完成權限與 migration。

## 6. Supabase Readiness

### 6.1 What exists

- `supabase/migrations/20260908190000_create_picklesmart_mvp.sql` 存在，包含活動、球友、參加紀錄、RLS／policy 與受控 RPC 的 SQL 設計線索。
- migration 內可看到 owner-scoped RLS、`authenticated` grant，以及 `security definer` RPC 對 `auth.uid()` 的檢查。
- `lib/research-feedback-repository.ts` 有 `SupabaseResearchFeedbackRepository` abstraction。
- Research types 已有 `activityId`、`participantId`、`participantCode`、`siteCode`、`condition`、`sessionNumber`、`researchBatch`、`feedbackToken`、questionnaire version/status 與 duplicate key contract。

### 6.2 What is not verified / not implemented

- 未確認 production Supabase project 已建立並與本 App runtime 連線。
- package dependencies 中未見 `@supabase/supabase-js` runtime dependency。
- Research repository 自身明確註記：**Supabase runtime 尚未接線**。
- 未執行 Supabase migration；本 audit 亦未進行任何 database write。
- 未完成 production RLS penetration／negative tests。
- 未完成正式 research tables、database-level unique constraint、token lifecycle、participant scope 與 server-side questionnaire validation 的 production acceptance。

### 6.3 Supabase verdict

**V1 store blocker:** 若 V1 宣稱跨裝置雲端活動，則是 blocker；若 V1 明確為 local-first 並不宣稱雲端同步，可延後，但仍需隱私與資料遺失說明。  
**Research blocker:** 對正式研究收案是 blocker；對一般產品上架不是必要 blocker。

## 7. Android Release Readiness

| 項目 | 結果 | 判定 |
|---|---|---|
| Android package | `com.app.picklesmart` source-resolved | READY candidate; release config still needs final verification |
| App name | `PickleSmart` | READY candidate |
| Version | `0.1.0` | NEEDS WORK: production versioning policy not established |
| versionCode | 未在 source `app.config.ts` 明確設定 | NEEDS WORK / likely release blocker |
| Android SDK | Expo SDK 54 / minSdkVersion 24 configured | NEEDS WORK: final target SDK and Play policy verification required |
| App icon | icon and adaptive icon assets configured | READY candidate; visual/store asset review pending |
| Splash | expo-splash-screen configured | READY candidate; device review pending |
| Permissions | `POST_NOTIFICATIONS` declared | NEEDS WORK: justify, runtime prompt and Play disclosure review |
| EAS project | projectId exists in app config | READY candidate |
| EAS profile | must be checked in `eas.json` for production AAB | NEEDS WORK until production profile/build verified |
| AAB | no repository artifact; no production build verified in this audit | BLOCKER |
| Signing | not verified | BLOCKER |
| Production env/API | not verified | BLOCKER |
| Crash reporting | no verified production crash service found in audited files | NEEDS WORK |
| Offline behavior | local session exists; failure/recovery UX not release-verified | NEEDS WORK |

**Android conclusion: BLOCKED for store submission, not because the UI cannot run, but because release artifact, signing, versionCode, production environment and store declarations are not verified.**

## 8. iOS Release Readiness

| 項目 | 結果 | 判定 |
|---|---|---|
| Bundle identifier | derived from `com.app.picklesmart` | READY candidate; final resolved config required |
| Version | `0.1.0` | NEEDS WORK |
| Build number | not explicitly verified | NEEDS WORK / blocker for submission |
| Icon / splash | configured assets | READY candidate; App Store visual review pending |
| Permissions | audio plugin and notification-related configuration require review | NEEDS WORK |
| Info.plist | encryption declaration present; full privacy strings not verified | NEEDS WORK |
| Apple Developer credentials | not verified | BLOCKER |
| EAS iOS production profile | not verified | BLOCKER |
| IPA/TestFlight | no verified artifact in repository or audit | BLOCKER |
| App Privacy answers | not prepared as auditable deliverable | BLOCKER |
| support / marketing URLs | not verified | NEEDS WORK |
| review metadata | not prepared | NEEDS WORK |

**iOS conclusion: BLOCKED for App Store submission.**

## 9. Store Readiness Checklist

### 9.1 Google Play

| Required item | Status |
|---|---|
| App name | PARTIAL: source name exists; listing copy not prepared |
| Icon | PARTIAL: app assets exist; store-size validation not documented |
| Screenshots | NOT VERIFIED |
| Feature graphic | NOT VERIFIED |
| Short description | NOT VERIFIED |
| Full description | NOT VERIFIED |
| Privacy policy URL | NOT VERIFIED |
| Data safety form | NOT VERIFIED |
| Content rating | NOT VERIFIED |
| Target audience | NOT VERIFIED |
| Release AAB | NOT VERIFIED / BLOCKER |
| Signing | NOT VERIFIED / BLOCKER |
| Internal/closed testing track | NOT VERIFIED |
| Production release | NOT READY |

### 9.2 Apple App Store

| Required item | Status |
|---|---|
| App name/subtitle/description/keywords | NOT VERIFIED |
| Screenshots | NOT VERIFIED |
| App icon | PARTIAL |
| Privacy policy | NOT VERIFIED |
| App Privacy | NOT VERIFIED |
| Age rating | NOT VERIFIED |
| Support URL | NOT VERIFIED |
| Marketing URL | NOT VERIFIED |
| iOS production build | NOT VERIFIED / BLOCKER |
| TestFlight | NOT VERIFIED / BLOCKER |
| Apple review requirements | NOT VERIFIED |

## 10. Security and Privacy

### Positive findings

- Research feedback token is generated as an opaque prefixed random/UUID-like value and is not designed to contain name, phone, email or participant code.
- Research UI is abstracted behind a repository interface rather than directly importing a Supabase SDK in the UI.
- Supabase migration SQL uses owner checks and controlled RPC patterns in the reviewed sections.
- No service-role key was found in the reviewed client source.

### Gaps / risks

- Local AsyncStorage contains player names and research submissions; device-level access, backup behavior and deletion policy are not addressed by a product privacy workflow.
- `participantCode` validation in the local prototype is format-based (`P` plus digits), not authoritative identity validation.
- Duplicate protection in the local research repository is application-level; formal database unique protection is not active at runtime.
- Admin banner management requires production verification of role assignment, unauthorized access behavior, audit logging and URL validation.
- Production environment variables and secret exposure need a release build audit; the audit did not establish that all deployment secrets are correctly separated from the client bundle.
- No verified analytics/consent/deletion/export policy was found for a store-ready privacy package.

**Security verdict:** no immediate evidence of a service-role key in client code, but **not ready for store privacy/security sign-off**.

## 11. Testing Readiness

### Existing automated assets

- TypeScript check: `pnpm check`.
- Vitest unit/integration tests under `tests/`, including activity session, attendance, grouping, rotation, RPE/load, research feedback, isolation, AFS and route guards.
- Browser E2E under `e2e/`, including smoke, lifecycle and Banner management.
- Previous verified checkpoints report targeted Vitest and Browser E2E passes; those historical results are not re-run or re-certified by this read-only report.
- Native Android 8-player lifecycle was previously manually verified on Pixel 6, but manual verification is not itself a repository-reproducible automated test.

### Missing / incomplete

- No verified iOS real-device E2E result.
- No verified production AAB/IPA install-and-launch acceptance tied to this exact HEAD.
- No complete automated cross-device sync test because Supabase runtime is not connected.
- No verified store install, upgrade, rollback, permission, privacy, offline and crash-recovery matrix.
- Native Maestro flow artifacts exist outside the formal repository path in the historical environment; they are not equivalent to a committed CI test.

**Testing verdict:** good development regression foundation; insufficient release certification.

## 12. P0 / P1 / P2 Prioritization

### P0 — Must complete before store submission

1. Decide and document V1 data model: local-first limitation or production cloud-backed activity data.
2. Ensure a new user can complete one activity without developer intervention, including clear activity start, player add, roster confirmation, grouping, four rounds, completion and result.
3. Add release-grade persistence/recovery tests for restart, background, force close and malformed local state.
4. Establish production versioning: Android `versionCode`, iOS build number, semantic version and upgrade policy.
5. Produce and validate signed Android AAB and iOS archive/IPA/TestFlight build from a known source commit.
6. Complete production environment/API configuration and verify no secret enters client bundle.
7. Prepare privacy policy, data safety/App Privacy, consent, deletion and support contact materials.
8. Run Android and iOS install/launch/smoke acceptance on release artifacts.
9. Resolve all critical permission, crash, offline and navigation dead-end findings.
10. Decide whether research feedback is optional and ensure it cannot block ordinary V1 activity completion.

### P1 — High-completeness V1

1. Cloud activity history and multi-device recovery.
2. Account/profile lifecycle and user-controlled data deletion/export.
3. Activity creation wizard with date, site/court count, condition-free general product mode and participant limits.
4. Better empty/loading/error states and explicit offline mode.
5. Admin Banner audit log, URL validation, preview and rollback.
6. Native automated E2E committed to the project and runnable by Windows/CI.
7. Accessibility pass: dynamic type, contrast, screen reader labels, touch targets and keyboard behavior.
8. Store assets, onboarding, help and support content.

### P2 — Post-launch

1. Formal Supabase research integration and study controls.
2. AFS threshold lock and research validation.
3. Research export/statistical pipeline.
4. Advanced club/site roles and multi-organizer collaboration.
5. Notifications, recurring events, analytics and future doctoral research extensions.

## 13. Release Blockers, Ordered

1. **BLOCKER — No verified production release artifact/signing/submission path.**
2. **BLOCKER — Cross-device/cloud persistence is not runtime-complete.** If cloud synchronization is part of V1 promise, this blocks release.
3. **BLOCKER — Privacy policy and store privacy/data-safety materials are not verified.**
4. **HIGH — Activity creation and first-time UX are not yet clearly separated from the local today-activity flow.**
5. **HIGH — Release versionCode/build number and production environment are not fully verified.**
6. **HIGH — iOS Developer/TestFlight/App Store readiness is unverified.**
7. **MEDIUM — Native E2E is not a committed, reproducible CI gate.**
8. **MEDIUM — Local data loss, backup, deletion and privacy UX need product decisions.**
9. **LOW for consumer V1 / HIGH for research — Research P0 remains local prototype and cannot support formal cross-device collection.**
10. **LOW for consumer V1 — AFS research thresholds remain pending; do not expose as a scientific or normative score without approved definitions.**

## 14. V1 Release Roadmap

### Phase 0 — Audit

- **Objective:** lock the product contract and the local-first vs cloud-backed decision.
- **Tasks:** approve this report, define V1 scope, define privacy/data retention.
- **Dependencies:** product owner decision.
- **Blockers:** unresolved persistence promise.
- **Acceptance:** signed decision record and no contradictory store claims.

### Phase 1 — Core product completion

- **Objective:** make the ordinary activity flow self-explanatory and complete.
- **Tasks:** activity start UX, empty/error states, restart recovery, duplicate handling, result review.
- **Dependencies:** Phase 0.
- **Blockers:** any dead end in first-run flow.
- **Acceptance:** new user completes one 8–16 player test activity without developer help.

### Phase 2 — Data persistence

- **Objective:** make the chosen persistence model explicit and reliable.
- **Tasks:** harden AsyncStorage local-first mode or define server sync contract; migration/versioning; recovery tests.
- **Dependencies:** Phase 0 decision.
- **Blockers:** lost roster/grouping/rotation data.
- **Acceptance:** restart/background/force-close matrix passes.

### Phase 3 — Production backend

- **Objective:** connect production backend only if V1 promises cloud data.
- **Tasks:** runtime client/service, auth, tables, constraints, RLS, backup, observability.
- **Dependencies:** schema and privacy approval.
- **Blockers:** unauthorized data access or missing unique constraints.
- **Acceptance:** cross-device activity and negative authorization tests pass.

### Phase 4 — UX polish

- **Objective:** improve senior-friendly clarity and accessibility.
- **Tasks:** typography, touch targets, error copy, loading/offline states, accessibility.
- **Dependencies:** stable core flow.
- **Blockers:** accessibility or usability failures in core flow.
- **Acceptance:** usability checklist and manual senior-user pilot pass.

### Phase 5 — Android release build

- **Objective:** create a signed production AAB.
- **Tasks:** versionCode, production EAS profile, signing, env, release build, install test.
- **Dependencies:** Phases 1–4.
- **Blockers:** build/signing/runtime failure.
- **Acceptance:** AAB installs, launches, completes smoke flow and has reproducible source SHA.

### Phase 6 — Android store submission

- **Objective:** submit to Play testing and production review.
- **Tasks:** listing, screenshots, privacy, data safety, rating, closed testing.
- **Dependencies:** Phase 5.
- **Blockers:** missing declarations or policy issues.
- **Acceptance:** internal/closed testing track accepted.

### Phase 7 — iOS release build

- **Objective:** create a TestFlight-ready signed build.
- **Tasks:** Apple credentials, bundle/build number, privacy strings, archive, TestFlight.
- **Dependencies:** Phases 1–4.
- **Blockers:** signing or Apple metadata.
- **Acceptance:** TestFlight install and core smoke pass.

### Phase 8 — iOS App Store submission

- **Objective:** submit for review.
- **Tasks:** App Store metadata, App Privacy, age rating, support URL and review notes.
- **Dependencies:** Phase 7.
- **Blockers:** missing compliance materials.
- **Acceptance:** review submission accepted.

### Phase 9 — Post-launch monitoring

- **Objective:** operate safely after release.
- **Tasks:** crash monitoring, support triage, rollback, privacy incident response, usage feedback.
- **Dependencies:** store release.
- **Acceptance:** documented incident and release monitoring process.

## 15. Acceptance Criteria / V1 Definition of Done

V1 is not done until all of the following are evidenced against a known release source commit:

1. A general user can install the app.
2. The app launches on supported Android and iOS devices.
3. A user can add a player.
4. A user can start or enter today’s activity.
5. A user can check in players.
6. A user can confirm the formal roster.
7. 8–16 players can complete smart grouping.
8. Four rounds can be generated and completed with the documented rest rules.
9. The activity can be completed.
10. Activity data does not unexpectedly disappear after ordinary restart.
11. The user can see a clear result summary.
12. Optional post-activity feedback does not block ordinary completion.
13. A production build can be reproduced and installed.
14. Android submission materials and signed AAB are ready.
15. iOS submission materials and TestFlight build are ready.
16. Production builds exclude development-only behavior and dependencies as appropriate.
17. No secret/service-role key is exposed in the client bundle.
18. Privacy, data safety and support materials are ready.
19. Core flow has automated or reproducible acceptance evidence.
20. A new user can complete the basic flow without developer assistance.

## 16. Research Feature Separation

### Product features

- Player management
- Today's roster and check-in
- Smart grouping
- Four-round rotation
- Rest arrangement
- RPE as optional activity input
- Activity completion and result summary
- Recommendation/Banner content

### Research features

- Research activity metadata: site, condition, session, batch
- Opaque feedback token and QR
- Participant code validation contract
- Questionnaire version/status contract
- Post-activity feedback repository
- AFS research rules and threshold decisions
- Research dataset/export

Research features should remain **optional and modular**. A missing research token, questionnaire or Supabase research service must not prevent a normal community activity from completing. AFS must not be marketed as a validated clinical, Borg, SSCI or universal fairness standard; current R02/R03/R08/R09 decisions remain research work.

## 17. Future Research Compatibility

The current abstraction is directionally compatible with future research, because it already names activity, participant, site, condition, session, feedback token, questionnaire version and duplicate submission concepts. However, compatibility is not the same as formal readiness:

- Local AsyncStorage is not a multi-device research database.
- Front-end duplicate checks are not database-level protection.
- Participant code format validation is not identity authorization.
- RLS SQL design is not evidence that production RLS is active.
- AFS output is an operational research instrument under development, not a validated outcome measure.

Future Supabase work should be separately authorized and should include database constraints, RLS negative tests, opaque token lifecycle, participant scope, consent/privacy controls, auditability and export validation.

## 18. Final Audit Decision

**V1 PRODUCTIZATION AUDIT STATUS: NOT READY FOR STORE SUBMISSION**

The product has a meaningful local MVP and a strong development test foundation. The next work should focus on product contract, persistence choice, release engineering, privacy/store compliance and reproducible Android/iOS artifacts—not on expanding research features first.

Recommended immediate next phase: **Phase 0 decision lock + P0 core product completion**, followed by persistence and release readiness. Do not begin Supabase migration or change AFS thresholds as a substitute for the missing V1 release work.

---

## Final Safety Status

- App source modified by this audit: **NO**
- AFS modified by this audit: **NO**
- Tests modified by this audit: **NO**
- Supabase touched by this audit: **NO**
- Migration executed by this audit: **NO**
- Git commit created by this audit: **NO**
- Git push performed by this audit: **NO**

**V1 PRODUCTIZATION AUDIT COMPLETE**  
**NO CODE CHANGED**  
**NO SUPABASE CHANGED**  
**NO MIGRATION EXECUTED**  
**NO GIT COMMIT/PUSH**
