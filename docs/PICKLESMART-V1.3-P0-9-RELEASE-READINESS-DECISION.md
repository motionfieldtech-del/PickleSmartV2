# PickleSmart V1.3 — P0-9 Release Readiness Decision Lock

**Audit type:** READ-ONLY AUDIT + RELEASE DECISION CHECKLIST  
**Audit date:** 2026-10-06  
**Branch:** `main`  
**HEAD:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Version:** `0.1.0`  
**Android package:** `com.app.picklesmart`  
**P0-7:** PASS  
**P0-8:** PASS WITH CONDITIONS  
**Final P0-9 status:** **PASS WITH CONDITIONS**

本階段未修改核心程式、ActivitySession、Persistence、Grouping、Rotation、MatchResult、AFS、Research P0、Supabase 或 tests；未執行 migration、AAB、EAS production build、keystore 建立、GitHub push 或 Google Play 提交。

## 1. V1 Release Scope Decision

### 1.1 Core V1 scope lock

以下功能確認為 Core V1：

| Core feature | Source status | Release decision |
|---|---|---|
| Homepage | Present | READY |
| Player／saved player directory | Present | READY |
| Roster／Check-in | Present | READY |
| Grouping | Present | READY |
| Rotation | Present | READY |
| MatchResult／Score | Present | READY |
| Activity Complete | Present | READY |
| Activity Result | Present | READY |
| Local Persistence／Restart Recovery | Present | READY |

### 1.2 Core V1 dependency boundary

Core V1 的正式活動生命週期由 `ActivitySession` 與本機 persistence adapter 管理，沒有證據顯示其需要：

- OAuth／登入
- Supabase
- Required API round-trip
- Cloud Sync
- Cross-device account

Core activity data 以 local-first 方式保存，包含 player、roster、RPE、grouping、rotation、MatchResult、score、completion 與 activity result。這些資料不依賴 server 才能完成核心活動流程。

**Core V1 dependency decision: READY**

### 1.3 Banner／Recommendation decision

目前 source 含有 optional Banner／Recommendation API path，包括首頁 Banner query、Recommendation page 與 admin-only Banner management。這些功能不是 Core activity lifecycle 的必要條件，且 production API、auth、server log、公開 privacy／support 資訊與正式 release environment 尚未完成鎖定。

以「第一次 Google Play 上架穩定性」為主要判斷標準，本次 decision lock 為：

> **Banner／Recommendation：V1 首次正式 release DEFERRED。**

理由：

1. Core V1 不依賴此 API。
2. Deferred 可減少首次 release 的 network、auth、backend availability 與 privacy scope。
3. 可保留 source route 作為後續 optional release scope，但不能將其視為首版上架必要功能。
4. 若 owner 要在首版保留 Banner，必須另行完成 API availability、fail-soft、privacy／Data Safety、server log 與 release environment decision；本報告不替 owner 改變該 scope。

**Banner／Recommendation decision: OWNER DECISION LOCKED FOR THIS PREFLIGHT = DEFERRED FOR FIRST PLAY RELEASE**

## 2. Android Release Decision

### 2.1 Identity

| Item | Current value | Status |
|---|---|---|
| App name | `PickleSmart` | READY |
| Slug | `picklesmart` | READY |
| VersionName | `0.1.0` | READY |
| Android package | `com.app.picklesmart` | READY |
| Owner | `kobes0513s-teami` | CONDITIONALLY READY；EAS owner identity not independently verified |
| EAS projectId | `012ca2bb-fcb1-46b4-a40e-382c32c25bb7` | CONDITIONALLY READY |
| VersionCode source | EAS remote versioning | CONDITIONALLY READY |
| Local versionCode | Not explicitly set | CONDITIONALLY READY |
| Production profile | Present | CONDITIONALLY READY |

### 2.2 EAS versioning and production profile

`eas.json` currently configures：

- `cli.appVersionSource = remote`
- `build.preview.distribution = internal`
- Preview Android artifact type = APK
- `build.production.autoIncrement = true`
- `submit.production` exists as configuration only

The production profile is structurally usable for a future production build. However, the remote versionCode value was not inspected in this read-only sandbox, and no build was performed.

### 2.3 Credentials and signing

| Item | Status | Finding |
|---|---|---|
| Local keystore | NOT CONFIRMED | No checked-in keystore found |
| Local credentials file | NOT CONFIRMED | No credentials file found |
| EAS remote Android credentials | NOT VERIFIED | EAS CLI／remote credential inspection unavailable in current sandbox |
| Signing strategy | OWNER／RELEASE DECISION REQUIRED | EAS-managed signing is plausible but not verified |
| Signed AAB | NOT BUILT | Explicitly prohibited in P0-9 |

### 2.4 Android decision

**Android source/config decision: CONDITIONALLY READY**

The package、versionName、assets、plugins、minSdk and production profile are coherent. Build and signing readiness cannot be promoted to READY until remote version state、EAS credentials and a signed artifact are verified in the authorized release environment.

## 3. Privacy／Store readiness decision

The project has preparation specifications but not a published legal policy or completed Google Play submission package.

| Store item | Status | Current finding |
|---|---|---|
| Privacy Policy URL | OWNER DECISION REQUIRED | No public URL provided |
| Support URL | OWNER DECISION REQUIRED | No public support URL provided |
| Support email | OWNER DECISION REQUIRED | No owner email provided |
| Developer／organization identity | OWNER DECISION REQUIRED | Legal identity not locked for store metadata |
| Data deletion contact/process | OWNER DECISION REQUIRED | No formal account/data request channel provided |
| Target audience | OWNER DECISION REQUIRED | Not locked |
| Age scope | OWNER DECISION REQUIRED | Adult／minor policy not locked |
| Google Play Data Safety | CONDITIONALLY READY | Preparation document exists；final answers require owner and release configuration review |
| Content Rating | OWNER DECISION REQUIRED | Not completed |
| Store listing | BLOCKED | No final listing package found |
| Store screenshots | BLOCKED | No formal screenshot package found |
| Store description | OWNER DECISION REQUIRED | No final approved copy locked |
| Release notes | OWNER DECISION REQUIRED | No release-specific notes locked |

Existing preparation documents are not public legal policy and are not a Google Play submission. They must not be represented as submitted or published.

### Documentation consistency note

The current privacy／Data Safety preparation documents still contain historical references to the pre-P0-7 audio permissions and `expo-audio`／`expo-video`. The resolved current configuration is already permission-free for those items, but the documents should be refreshed before any final Play Console submission so that policy text exactly matches the signed release artifact.

This is a **store documentation blocker**, not a Core V1 code blocker.

## 4. Permission Final Check

Resolved Expo config result：

```json
{
  "permissions": []
}
```

Final permission decision：

| Item | Status |
|---|---|
| `POST_NOTIFICATIONS` | REMOVED |
| `RECORD_AUDIO` | REMOVED |
| `MODIFY_AUDIO_SETTINGS` | REMOVED |
| `expo-audio` | REMOVED |
| `expo-video` | REMOVED |
| New permission added | NONE |
| Further dependency cleanup | NOT EXPANDED |

**Permission final check: READY**

## 5. Protected Scope Integrity

P0-7／P0-8 diff review found no changes in：

- ActivitySession
- Persistence
- Grouping
- Rotation
- MatchResult
- AFS
- Research P0
- Supabase
- Migration
- Activity Complete
- Tests／E2E

Protected scope decision：**READY／PASS**

## 6. Git state

- Branch: `main`
- HEAD: `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`
- Workspace: **DIRTY**

Tracked P0-7 configuration changes：

- `app.config.ts`
- `package.json`
- `pnpm-lock.yaml`

Untracked audit documents include：

- `docs/PICKLESMART-V1-GOOGLE-PLAY-DATA-SAFETY-SPEC.md`
- `docs/PICKLESMART-V1-PRIVACY-POLICY-SPEC.md`
- `docs/PICKLESMART-V1.3-P0-4-ANDROID-PRODUCTION-CONFIG-AUDIT.md`
- `docs/PICKLESMART-V1.3-P0-7-PERMISSION-DEPENDENCY-CLEANUP.md`
- `docs/PICKLESMART-V1.3-P0-8-PRODUCTION-BUILD-PREFLIGHT.md`
- `docs/PICKLESMART-V1.3-P0-9-RELEASE-READINESS-DECISION.md`
- `docs/PICKLESMART-V1.3-PRODUCTION-SCOPE-LOCK.md`

No protected business source file is modified by P0-7／P0-8.

## 7. Final release classification

| Release layer | Decision | Explanation |
|---|---|---|
| Source Ready | READY | Core V1 scope and protected functionality remain present；P0-7 cleanup passed validation |
| Build Ready | CONDITIONALLY READY | Expo config and production profile are coherent, but EAS access、versionCode、credentials and signed artifact are unverified |
| Store Ready | BLOCKED | Privacy URL、support、owner metadata、content rating、listing assets、Data Safety finalization and screenshots are incomplete |
| Google Play Submitted | BLOCKED / NOT SUBMITTED | No Play Console submission occurred |

## 8. Remaining Technical Blockers

1. Verify EAS project access in an authorized release environment.
2. Verify remote Android versionCode and auto-increment state.
3. Verify EAS-managed or owner-managed Android signing credentials.
4. Produce and inspect a signed AAB in a later explicitly authorized build phase.
5. Validate the release artifact package、versionCode、resolved permissions and startup behavior.
6. Decide whether the deferred Banner／Recommendation source paths are excluded from the first release artifact or separately verified as optional.

## 9. Remaining Store Blockers

1. Public Privacy Policy URL.
2. Public Support URL and support email.
3. Legal developer／organization identity.
4. Data deletion contact and process.
5. Target audience and age scope.
6. Google Play Data Safety final review against signed artifact.
7. Content Rating questionnaire.
8. Store listing title、short description、full description and category.
9. Store screenshots and other required listing assets.
10. Release notes.
11. Refresh historical privacy／Data Safety text so it matches P0-7 current permissions and dependencies.

## 10. Remaining Owner Decisions

| Decision | Required answer |
|---|---|
| First release scope | Confirm Core V1 only, with Banner／Recommendation deferred |
| Optional API | Keep deferred or explicitly include after API/privacy validation |
| Signing strategy | EAS-managed credentials or owner-managed credentials |
| VersionCode ownership | Confirm remote EAS versioning and starting value |
| Organization identity | Legal developer／organization name |
| Support | Email and public support URL |
| Privacy | Public Privacy Policy URL and responsible contact |
| Deletion | Data deletion request process/contact |
| Audience | Adult/community-only or broader audience |
| Age scope | Target age and child-directed status |
| Store metadata | Category, description, screenshots, content rating, release notes |

## 11. P0-10 recommendation

Recommended P0-10 content：

1. Owner decision completion for first-release scope and optional API deferral。
2. Release environment／EAS access checklist, without executing a build yet unless separately authorized。
3. Signing and versionCode decision lock。
4. Store metadata owner-input collection。
5. Privacy／Data Safety document refresh against the current P0-7 resolved config。
6. AAB build authorization gate and artifact inspection checklist。

P0-10 should not modify Core V1 business logic, Research P0, Supabase, or migration.

## 12. Can the project enter Production Build?

**Not yet as an execution step.**

The source is ready enough for a separately authorized production build preflight, but production build execution should wait until at least：

- EAS access is available;
- signing strategy and credentials are confirmed;
- remote versionCode ownership is confirmed;
- first-release scope is locked;
- owner store/privacy inputs are collected or explicitly accepted as post-build blockers.

This distinction is intentional：

- **Source Ready:** Yes.
- **Build Ready:** Conditional.
- **Store Ready:** No.
- **Google Play Submitted:** No.

**P0-9 FINAL STATUS: PASS WITH CONDITIONS**
