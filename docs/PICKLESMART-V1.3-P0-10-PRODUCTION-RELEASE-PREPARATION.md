# PickleSmart V1.3 — P0-10 Production Release Preparation & Build Authorization Gate

**階段:** Production Release Preparation，不是 Production Build  
**日期:** 2026-10-06  
**Branch:** `main`  
**HEAD:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Version:** `0.1.0`  
**Android package:** `com.app.picklesmart`  
**P0-7:** PASS  
**P0-8:** PASS WITH CONDITIONS  
**P0-9:** PASS WITH CONDITIONS  
**P0-10 result:** **PREPARATION COMPLETE; PRODUCTION BUILD NOT AUTHORIZED**

本階段沒有建立 AAB、沒有執行 EAS production build、沒有建立新的 keystore、沒有修改核心 App business logic、沒有修改 Supabase、沒有執行 migration，也沒有 push GitHub。

## 1. Release Scope Lock

### 1.1 First Google Play release

Owner 已鎖定首次 Google Play release 為：

> **CORE V1 ONLY**

### 1.2 Included

| Feature | Release scope | Status |
|---|---|---|
| Homepage | Included | LOCKED |
| Player | Included | LOCKED |
| Roster／Check-in | Included | LOCKED |
| Grouping | Included | LOCKED |
| Rotation | Included | LOCKED |
| MatchResult／Score | Included | LOCKED |
| Activity Complete | Included | LOCKED |
| Activity Result | Included | LOCKED |
| Local Persistence／Restart Recovery | Included | LOCKED |

### 1.3 Deferred

以下功能不納入首次 Google Play release：

- Banner／Recommendation
- OAuth／Login
- Supabase
- Cloud Sync
- Research Feedback
- Admin
- Ads
- Payments
- AI

Core V1 因此維持免登入、local-first、無 required API、無 Supabase、無 cloud sync 的 release boundary。

## 2. Privacy／Data Safety 文件同步

### 2.1 Current release configuration

目前 resolved Expo configuration：

```json
{
  "permissions": []
}
```

目前 release configuration 不包含：

- `POST_NOTIFICATIONS`
- `RECORD_AUDIO`
- `MODIFY_AUDIO_SETTINGS`
- `expo-audio`
- `expo-video`

已同步 current release descriptions：

- [Privacy Policy Specification](PICKLESMART-V1-PRIVACY-POLICY-SPEC.md)
- [Google Play Data Safety Specification](PICKLESMART-V1-GOOGLE-PLAY-DATA-SAFETY-SPEC.md)

兩份 current preparation 文件現在明確描述 resolved permissions 為空，且不再把 audio／video packages 描述為目前 release dependency。

### 2.2 Historical audit preservation

下列文件保留 P0-7 cleanup 前的 permission／dependency 證據，作為不可刪除的 audit history：

- `docs/PICKLESMART-V1.3-P0-7-PERMISSION-DEPENDENCY-CLEANUP.md`
- `docs/PICKLESMART-V1.3-P0-8-PRODUCTION-BUILD-PREFLIGHT.md`
- `docs/PICKLESMART-V1.3-P0-9-RELEASE-READINESS-DECISION.md`
- 其他較早的 production hardening／permission audit documents

這些歷史記載不代表 current release configuration。正式 Play Console submission 前，應以 signed release artifact 再做一次 Data Safety final review。

### 2.3 Privacy／Data Safety result

**Preparation status: CONDITIONALLY READY**

已完成：

- Core V1 local data inventory
- Local storage／deletion limitation inventory
- Current resolved permission synchronization
- Optional／deferred service separation
- Historical audit preservation

仍未完成：

- Public Privacy Policy URL
- Legal owner／organization identity
- Support email／URL
- Data deletion contact／process
- Target audience／age scope
- Final signed artifact review
- Google Play Data Safety final submission

## 3. EAS／Signing／VersionCode readiness checklist

### 3.1 Locked owner decisions

| Decision | Locked value | Status |
|---|---|---|
| Signing strategy | EAS-managed signing | LOCKED |
| VersionName | `0.1.0` | LOCKED |
| VersionCode | EAS remote versioning | LOCKED |
| Remote version timing | Confirm actual remote versionCode before production build | LOCKED |
| First release scope | Core V1 only | LOCKED |

### 3.2 Current configuration

| Item | Current state | Decision |
|---|---|---|
| EAS projectId | `012ca2bb-fcb1-46b4-a40e-382c32c25bb7` | PRESENT; remote access not verified |
| EAS owner | `kobes0513s-teami` | PRESENT in resolved config; account access not verified |
| `appVersionSource` | `remote` | PRESENT |
| Production `autoIncrement` | `true` | PRESENT |
| Production profile | Present in `eas.json` | STRUCTURALLY READY |
| Preview profile | Internal APK | PRESENT |
| EAS CLI | Not available in current sandbox | BLOCKED / NOT VERIFIED |
| EAS login | Not verified | BLOCKED / NOT VERIFIED |
| Remote versionCode | Not inspected | BLOCKED / NOT VERIFIED |
| Remote Android credentials | Not inspected | BLOCKED / NOT VERIFIED |
| Local keystore | Not present | Not required for EAS-managed strategy, but remote signing must be verified |
| Signed AAB | Not created | NOT BUILT by instruction |

### 3.3 EAS readiness result

**EAS readiness: BLOCKED / NOT VERIFIED**

No installation or login was attempted because P0-10 is read-only preparation and the owner explicitly prohibited build execution. The authorized release environment must later verify EAS access、remote versionCode and EAS-managed Android credentials.

## 4. Google Play Store metadata checklist

### 4.1 App identity

| Field | Current preparation value | Status |
|---|---|---|
| App name | `PickleSmart` | READY |
| Suggested short description | `社區匹克球智慧分組與輪轉管理` | DRAFT；owner approval required |
| Full description | Placeholder; describe Core V1 only | OWNER APPROVAL REQUIRED |
| Category | Candidate: Sports | OWNER DECISION REQUIRED |
| Package | `com.app.picklesmart` | READY |
| Version | `0.1.0` | READY |

### 4.2 Required owner／store inputs

| Field | Required value | Current status |
|---|---|---|
| Privacy Policy URL | Public HTTPS URL | NOT PROVIDED |
| Support email | Owner-controlled support email | NOT PROVIDED |
| Support URL | Public support page | NOT PROVIDED |
| Developer／organization identity | Legal store identity | NOT PROVIDED |
| Data deletion process | Public instructions／contact | NOT PROVIDED |
| Target audience | Owner-selected audience | NOT PROVIDED |
| Age scope | Child-directed／adult/community scope decision | NOT PROVIDED |
| Content Rating | Completed Play questionnaire | NOT COMPLETED |
| Store category | Final category | NOT LOCKED |
| Store screenshots | Phone screenshots for Core V1 flows | MISSING |
| Feature graphic | Google Play feature graphic if required | MISSING |
| App icon／listing assets | Final store-approved assets | NEEDS REVIEW |
| Release notes | Version `0.1.0` release notes | NOT PROVIDED |
| Data Safety form | Final answers based on signed artifact | NOT SUBMITTED |

No owner email、URL、legal identity or policy link was invented in this document.

### 4.3 Screenshot checklist

Capture and approve screenshots for Core V1 only：

- Homepage
- Player／saved player directory
- Roster／Check-in
- Grouping
- Rotation
- MatchResult／Score
- Activity Complete
- Activity Result
- Restart recovery／resumed activity state

Do not include deferred Banner／Recommendation、OAuth、Admin、Research、Supabase or future features in the first-release listing unless the owner reopens the scope lock.

### 4.4 Full description placeholder

**OWNER APPROVAL REQUIRED — draft structure only:**

1. PickleSmart product identity and community pickleball purpose。
2. Create today’s player list and check-in participants。
3. Use smart grouping and rotation schedules for community play。
4. Record match scores and view activity results。
5. Continue an activity after app restart through local persistence。
6. Clear statement that this first release is local-first and does not require account login。
7. Privacy and support links supplied by owner。

This is not final store copy and must not be submitted without owner approval.

## 5. Production Build Authorization Gate

### GATE 1 — Release Scope Locked

**Status: READY**

Owner explicitly locked first release to Core V1 only. Banner／Recommendation、OAuth、Supabase、Cloud Sync、Research Feedback、Admin、Ads、Payments and AI are deferred.

### GATE 2 — Privacy／Data Safety Consistent

**Status: CONDITIONALLY READY**

Current preparation documents are synchronized with resolved permissions `[]` and P0-7 dependency cleanup. Historical audit descriptions remain preserved separately. Gate cannot become final store-ready until owner identity、public URLs、deletion process and signed artifact review are complete.

### GATE 3 — EAS Access Verified

**Status: BLOCKED / NOT VERIFIED**

EAS CLI is not available in the current sandbox and no EAS login or remote project access check was performed.

### GATE 4 — Signing Verified

**Status: BLOCKED / NOT VERIFIED**

Owner selected EAS-managed signing, but remote Android credentials have not been verified.

### GATE 5 — Remote VersionCode Verified

**Status: BLOCKED / NOT VERIFIED**

`appVersionSource: remote` and production `autoIncrement: true` are configured, but the actual remote versionCode has not been inspected.

### GATE 6 — Production Build Authorized

**Status: NOT AUTHORIZED**

GATE 6 remains closed. No AAB or EAS production build may be executed under P0-10.

## 6. Release readiness classification

| Layer | Status | Meaning |
|---|---|---|
| Source Ready | READY | Core V1 source and protected scope remain intact |
| Release Scope Ready | READY | Owner locked Core V1 only |
| Privacy/Data Safety Preparation | CONDITIONALLY READY | Current docs synchronized; owner/store inputs remain |
| EAS Readiness | BLOCKED / NOT VERIFIED | CLI/login/project access unavailable |
| Signing Readiness | BLOCKED / NOT VERIFIED | EAS credentials not verified |
| VersionCode Readiness | BLOCKED / NOT VERIFIED | Remote value not inspected |
| Store Readiness | BLOCKED | Store metadata and public policy/support inputs missing |
| Production Build Authorization | NOT AUTHORIZED | Gate 6 intentionally closed |
| Google Play Submitted | NOT SUBMITTED | No external action performed |

## 7. Remaining owner decisions

The following are still required before a production build or store submission：

1. Provide and approve public Privacy Policy URL。
2. Provide support email and public support URL。
3. Confirm legal developer／organization identity。
4. Confirm data deletion contact and process。
5. Confirm target audience and age scope。
6. Confirm final category and content rating answers。
7. Approve short and full store descriptions。
8. Provide screenshots、feature graphic and release notes。
9. Confirm the release environment has EAS login and project access。
10. Confirm EAS-managed Android credentials。
11. Confirm the remote versionCode before build。
12. Confirm the later build authorization explicitly before opening GATE 6。

## 8. Protected scope confirmation

No P0-10 changes were made to：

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

No AAB、keystore、EAS build or Google Play action was performed.

## 9. Final status

**P0-10 PREPARATION COMPLETE**

**Production Build Authorization: NOT AUTHORIZED**

下一階段只有在 owner 明確授權並完成 EAS／signing／remote versionCode prerequisites 後，才可討論 Production Build；P0-10 本身不執行 build。
