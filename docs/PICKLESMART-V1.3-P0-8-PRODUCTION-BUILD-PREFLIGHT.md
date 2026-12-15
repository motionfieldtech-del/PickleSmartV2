# PickleSmart V1.3 — P0-8 Production Build Preflight

**Audit date:** 2026-10-06  
**Audit type:** READ-ONLY AUDIT  
**Branch:** `main`  
**HEAD:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Version:** `0.1.0`  
**Android package:** `com.app.picklesmart`  
**Conclusion:** **PASS WITH CONDITIONS**

本階段沒有建立 AAB、沒有建立 signing／keystore、沒有執行 EAS production build、沒有修改 Supabase、沒有執行 migration，也沒有 push GitHub。

## 1. Executive summary

P0-7 後的 Expo configuration 可正確解析，App identity、icon、adaptive icon、splash、EAS projectId、plugins 與 Android package 均存在且格式可用。Resolved Android permissions 為空，未發現 P0-7 移除的 notification／audio permissions 殘留。

Production build profile 在 `eas.json` 中存在，且 production profile 預設可產生 production Android artifact；`appVersionSource: remote` 與 `autoIncrement: true` 代表 versionCode 由 EAS remote versioning 管理，而不是由 `app.config.ts` 明確固定。然而，本次唯讀環境沒有 EAS CLI，也沒有 checked-in credentials／keystore，因此無法確認 EAS credentials、Android signing、remote version readiness 或實際 AAB build 結果。

因此目前不能標記為 `READY FOR STORE SUBMISSION`。最精確狀態為 **PASS WITH CONDITIONS**。

## 2. app.config.ts audit

| Item | Observed value | Result | Notes |
|---|---|---|---|
| name | `PickleSmart` | PASS | Production app display name exists |
| slug | `picklesmart` | PASS | Valid Expo slug |
| version | `0.1.0` | PASS WITH CONDITIONS | VersionName is explicit；Android versionCode is remote-managed |
| android.package | `com.app.picklesmart` | PASS | Resolved package matches expected package |
| android.versionCode | Not explicitly set | CONDITION | `eas.json` uses remote versioning and production autoIncrement；remote value not verified locally |
| icon | `./assets/images/icon.png` | PASS | File exists；PNG 1024×1024 |
| adaptiveIcon | foreground、background、monochrome configured | PASS | All referenced files exist |
| splash | `./assets/images/splash-icon.png` with light/dark backgrounds | PASS | File exists；PNG 1024×1024 |
| plugins | `expo-router`, `expo-splash-screen`, `expo-build-properties` | PASS | P0-7 audio/video plugins removed |
| permissions | No explicit permissions; resolved `[]` | PASS | No `POST_NOTIFICATIONS`、`RECORD_AUDIO`、`MODIFY_AUDIO_SETTINGS` |
| extra | EAS projectId `012ca2bb-fcb1-46b4-a40e-382c32c25bb7` | PASS WITH CONDITIONS | Project ID is configured；remote project access not verified |
| runtime configuration | `scheme` derived from bundle ID；Metro/API environment loader present | PASS WITH CONDITIONS | Optional API/OAuth runtime paths remain deferred and require release environment decision |
| new architecture | `newArchEnabled: true` | PASS | Explicitly configured |
| Android build properties | armv7、arm64、minSdkVersion 24 | PASS | Production build configuration present |

## 3. eas.json audit

Current file contains：

```json
{
  "cli": {
    "appVersionSource": "remote"
  },
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

| Item | Result | Finding |
|---|---|---|
| development profile | CONDITION | No `development` profile is explicitly defined |
| preview profile | PASS | Internal distribution；Android APK |
| production profile | PASS WITH CONDITIONS | Profile exists；no APK override means production Android artifact is expected to be AAB, subject to EAS validation |
| distribution | PASS WITH CONDITIONS | Explicit `internal` for preview；production uses default store-oriented distribution behavior |
| appVersionSource | PASS WITH CONDITIONS | `remote`; requires EAS remote version access |
| autoIncrement | PASS WITH CONDITIONS | Enabled for production; actual remote version not inspected |
| submit.production | PRESENT | This is configuration only；no submission was executed |

### Production build profile usability

**Structurally usable:** Yes.  
**Operationally verified:** No.  

The production profile is present and syntactically usable, but a successful production build still depends on EAS authentication、remote project access、Android credentials、remote version state and build service availability.

## 4. package.json / pnpm-lock.yaml audit

### Runtime versions

| Package | Resolved version |
|---|---:|
| Expo | `54.0.29` |
| React | `19.1.0` |
| React Native | `0.81.5` |
| Expo Router | `6.0.19` |
| NativeWind | `4.2.1` |
| TypeScript | `5.9.3` |
| pnpm | `9.12.0` |

The lockfile root importer matches the current `package.json` after P0-7 removal of `expo-audio` and `expo-video`.

### Dependency/config consistency

- No `expo-audio` direct dependency remains.
- No `expo-video` direct dependency remains.
- No `expo-audio` or `expo-video` plugin remains in `app.config.ts`.
- No forbidden permission reference remains in `app.config.ts`, `package.json`, `pnpm-lock.yaml`, app source, tests or E2E source.
- `pnpm list --depth 0` resolved the declared dependency tree without the removed media packages.
- No new dependency was added by P0-8.

### Optional cleanup observation

`expo-notifications` remains declared as a dependency, but it does not produce a resolved notification permission because no notification plugin or permission configuration remains. Its removal is a separate optional cleanup decision and was not performed in P0-8.

## 5. Android production readiness

### Identity

- Package ID: `com.app.picklesmart`
- VersionName: `0.1.0`
- VersionCode: not explicit in local app config；remote EAS versioning enabled
- Min SDK: 24
- Architectures: `armeabi-v7a`, `arm64-v8a`

### Assets

All referenced Android／splash assets exist and are valid PNG files：

- `assets/images/icon.png`: 1024×1024
- `assets/images/android-icon-foreground.png`: 1024×1024
- `assets/images/android-icon-background.png`: 512×512
- `assets/images/android-icon-monochrome.png`: 432×432
- `assets/images/splash-icon.png`: 1024×1024

### AAB prerequisites

The local configuration contains the basic package、version、assets、Expo plugins and production profile. The following prerequisites remain unverified：

1. EAS CLI availability in the current environment。
2. EAS authentication and project access。
3. Remote `versionCode` state。
4. Android application signing credentials。
5. Successful production build on EAS。
6. Static and runtime validation of the generated AAB。

### Signing／keystore

No local `credentials.json`、keystore、Google services file or checked-in Android native project was found. This is not itself a defect because EAS can hold credentials remotely, but remote credentials were not queried in this read-only sandbox. Signing status is therefore **NOT VERIFIED**.

## 6. Final resolved permissions

`pnpm exec expo config --json` returned：

```json
"permissions": []
```

No unnecessary permission was found in the resolved Android configuration for the current V1 scope.

## 7. Production API／OAuth scope

### Core V1

The following Core V1 activity flow is local-first and does not require a server round-trip：

- Homepage
- Player／saved player directory
- Roster／Check-in
- Grouping
- Rotation
- MatchResult／Score
- Activity Complete
- Activity Result
- Local Persistence／Restart Recovery

The activity state is managed by `ActivitySession` and persisted locally through the persistence adapter.

### Optional／deferred paths

The source contains optional or deferred server/auth references for：

- Banner query
- Recommendation page
- Admin Banner management
- OAuth callback／auth session
- Research feedback prototype

These paths are not required for the Core V1 local activity lifecycle. OAuth remains outside the locked Core V1 release scope. No API or OAuth code was modified in P0-8.

## 8. Core V1 scope integrity

The following features remain present and protected：

| Feature | Status |
|---|---|
| Homepage | PRESENT |
| Player directory | PRESENT |
| Roster／Check-in | PRESENT |
| Grouping | PRESENT |
| Rotation | PRESENT |
| MatchResult／Score | PRESENT |
| Activity Complete | PRESENT |
| Activity Result | PRESENT |
| Local Persistence／Restart Recovery | PRESENT |

## 9. Protected scope integrity

`git diff` showed no P0-7 changes in：

- `lib/activity-session.tsx`
- `lib/persistence-adapter.ts`
- `lib/grouping.ts`
- `lib/rotation.ts`
- `lib/match-results.ts`
- `lib/afs.ts`
- `lib/afs-types.ts`
- `lib/research-types.ts`
- `lib/research-feedback-repository.ts`
- `app/grouping.tsx`
- `app/rotation.tsx`
- `app/activity-complete.tsx`
- `supabase/`
- `drizzle/`
- `tests/`
- `e2e/`

Protected scope status: **PASS**.

## 10. Git status

- Branch: `main`
- HEAD: `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`
- Workspace: **DIRTY**

Tracked P0-7 changes：

- `app.config.ts`
- `package.json`
- `pnpm-lock.yaml`

Untracked audit／scope documents：

- `docs/PICKLESMART-V1-GOOGLE-PLAY-DATA-SAFETY-SPEC.md`
- `docs/PICKLESMART-V1-PRIVACY-POLICY-SPEC.md`
- `docs/PICKLESMART-V1.3-P0-4-ANDROID-PRODUCTION-CONFIG-AUDIT.md`
- `docs/PICKLESMART-V1.3-P0-7-PERMISSION-DEPENDENCY-CLEANUP.md`
- `docs/PICKLESMART-V1.3-PRODUCTION-SCOPE-LOCK.md`
- `docs/PICKLESMART-V1.3-P0-8-PRODUCTION-BUILD-PREFLIGHT.md`

No non-document protected source files are modified.

## 11. P0-8 status matrix

| Area | Status |
|---|---|
| Expo config parse | PASS |
| App identity | PASS |
| Assets | PASS |
| Resolved permissions | PASS |
| P0-7 dependency cleanup | PASS |
| Package／lockfile consistency | PASS |
| Core V1 scope | PASS |
| Protected scope | PASS |
| Production EAS profile structure | PASS WITH CONDITIONS |
| VersionCode operational verification | NOT VERIFIED |
| EAS credentials | NOT VERIFIED |
| Android signing | NOT VERIFIED |
| AAB build | NOT RUN by restriction |
| Store submission readiness | NOT READY |

## 12. Production AAB blockers

1. EAS CLI is not available in this sandbox, so remote build execution and project access cannot be verified.
2. Remote `versionCode` is configured through `appVersionSource: remote` and `autoIncrement`, but its current value was not inspected.
3. No production AAB was built, so the artifact cannot be checked for package ID、versionCode、permissions、signing or runtime behavior.
4. Optional API／Banner release behavior must be explicitly decided before release artifact validation.

## 13. Production signing blockers

1. Android signing credentials／keystore ownership is not verified.
2. No local credentials artifact is present; remote EAS credentials may exist but were not inspected.
3. A signed release artifact has not been generated.

## 14. Store submission blockers

1. Privacy Policy public URL is still owner input required.
2. Google Play Data Safety final answers are owner review required.
3. Developer／organization identity and support contact remain owner input required.
4. Age scope／target audience remains unresolved.
5. Data deletion contact and process remain unresolved.
6. VersionCode and signed AAB have not been verified.
7. Store listing assets／content rating／release notes were not part of this audit.

## 15. Optional cleanup

- Decide separately whether to remove the now-unused `expo-notifications` dependency.
- Consider adding an explicit development EAS profile if local development builds are required.
- Decide whether production should keep optional Banner／Recommendation API routes enabled.
- Add a release-specific environment/configuration matrix before any production build.

## 16. Final decision

**P0-8 AUDIT RESULT: PASS WITH CONDITIONS**

The project configuration is coherent for a future production build, and P0-7 cleanup did not affect Core V1 or protected research／algorithm scope. However, this is not yet a verified production release candidate because versionCode remote state、EAS access、signing credentials、AAB artifact、privacy／store metadata and optional API release scope remain unresolved.

**是否可以進入 P0-9：可以，進入 P0-9 前提是 P0-9 僅處理上述 release readiness blockers 的唯讀決策與清單；不得直接建立 AAB、建立 signing、執行 EAS production build 或提交 Store。**
