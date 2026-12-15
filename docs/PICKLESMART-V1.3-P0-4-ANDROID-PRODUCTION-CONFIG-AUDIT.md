# PickleSmart V1.3 — P0-4 Android Production Configuration Audit

**Audit date:** 2026-10-05  
**Baseline:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Branch:** `main`  
**Scope:** Android version、versionCode strategy、package identity、EAS profiles、production environment、OAuth identity、permissions、assets、signing 與 AAB preflight  
**Code/config changes:** None  
**AAB:** NOT BUILT  
**Keystore:** NOT CREATED  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Baseline

| Item | Result |
|---|---|
| HEAD | `5e1a3eab56be2a9934edb1d70b3fff05a465acbd` |
| Branch | `main` |
| Workspace before audit | CLEAN |
| Protected product scope | Not modified |
| App source modified | NO |
| Config modified | NO |
| Dependency modified | NO |
| Permission modified | NO |

目前 audit 只新增本報告文件，未修改 `app.config.ts`、`eas.json`、`package.json`、`pnpm-lock.yaml` 或任何 production route。

## 2. Version audit

### 2.1 Current values

| Item | Current value | Source | Status |
|---|---|---|---|
| App name | `PickleSmart` | `app.config.ts` | PASS |
| App slug | `picklesmart` | `app.config.ts` | PASS |
| Expo version | `0.1.0` | `app.config.ts` | PRESENT |
| Android versionName | Resolved from Expo `version`: `0.1.0` | `expo config --json` | PRESENT |
| Android versionCode | Not explicitly present in `app.config.ts` or resolved config | `expo config --json` | NOT VERIFIED |
| package.json version | `1.0.0` | `package.json` | Informational; not Android versionName |
| EAS version source | `remote` | `eas.json` | CONFIGURED |
| EAS production autoIncrement | `true` | `eas.json` | CONFIGURED |

### 2.2 Recommendation

- **Recommended V1 production versionName:** `0.1.0` if this is the first internal／production candidate and no public release version has been assigned.
- **Recommended next versionName:** `0.1.1` for a patch release after `0.1.0`; do not change automatically in this audit.
- **Current versionCode:** cannot be established from repository source because EAS is configured to use remote versioning and no local `android.versionCode` is defined.
- **Recommended next versionCode:** use the EAS remote value plus one for the next release; the exact integer must be confirmed in the EAS project／owner release console before building.

**Important:** No versionCode was invented or written. No EAS remote version state was queried or changed in this read-only audit.

## 3. Package identity

### 3.1 Resolved identity

`pnpm exec expo config --json` resolved：

| Identity | Value | Result |
|---|---|---|
| Android package | `com.app.picklesmart` | PASS |
| iOS bundle identifier | `com.app.picklesmart` | PASS |
| Expo scheme | `manuspicklesmart` | PASS |
| Native OAuth redirect | `manuspicklesmart:///oauth/callback` | Consistent |
| EAS project ID | `012ca2bb-fcb1-46b4-a40e-382c32c25bb7` | Present |
| Owner | `kobes0513s-teami` | Present |

### 3.2 Identity checks

- `app.config.ts` uses `rawBundleId = "com.app.picklesmart"`.
- The normalized Android package is `com.app.picklesmart`.
- `constants/oauth.ts` uses the same package identity when deriving native redirect behavior.
- No separate development package、test package 或 demo package was found in the inspected Android／Expo configuration.
- No `android/` native project with a competing `applicationId` was found in the repository.

**Package identity: PASS**

## 4. EAS profiles

Current `eas.json` contains only `preview` and `production` profiles：

| Profile | Distribution | Android build type | Auto increment | Development client | Purpose |
|---|---|---|---:|---:|---|
| `preview` | `internal` | `apk` | Not set | Not set | Internal Android preview |
| `production` | Not explicitly set | Default EAS production behavior; not locally overridden | `true` | Not set | Candidate production build |

### Findings

- No explicit `development` profile exists.
- This is not automatically a blocker for the current P0-4 audit because the repository already has a usable internal `preview` profile and a `production` profile.
- No new profile was created.
- No build type was changed.
- `cli.appVersionSource = "remote"` means the exact production `versionCode` must be confirmed from EAS remote state before release.
- `submit.production` exists but is empty; no Play Console submission metadata was configured.

**EAS configuration: AUDITABLE / AAB NOT BUILT**

## 5. Production environment

### 5.1 Core local-first flow

The core activity flow is：

`Homepage → Player → Roster → Grouping → Rotation → MatchResult → Activity Complete`

Source-level review confirms the core state is owned by `ActivitySessionState` and persisted through the local persistence adapter. The core flow does not require Supabase or a mandatory API call to perform its local activity operations.

### 5.2 Optional API/Auth paths

Optional paths include Banner、Recommendation、Admin Banner 與 OAuth／Auth。These can require API environment variables such as：

- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_OAUTH_PORTAL_URL`
- `EXPO_PUBLIC_OAUTH_SERVER_URL`
- `EXPO_PUBLIC_APP_ID`
- server-side OAuth／database environment values

No production endpoint was invented or written. No secret was added. No production API environment was verified against a real release artifact.

**Production API ENV = NOT VERIFIED**

### 5.3 Development dependency risk

The local-first core is architecturally independent from Metro、localhost、ADB、USB 與 development server. However, optional Banner／Auth／Admin behavior still requires a stable production API if those paths are included in a release.

A release artifact has not been built, so the following remain unverified：

- clean launch without Metro
- optional API failure not blocking core activity flow
- production OAuth callback
- offline start and full local lifecycle
- restart／force-close behavior in a signed release artifact

## 6. OAuth audit

| Item | Result |
|---|---|
| Native redirect scheme | `manuspicklesmart:///oauth/callback` |
| Package identity | `com.app.picklesmart` |
| Scheme consistency | PASS at source/config level |
| Production OAuth provider | Not created／not verified |
| Production OAuth secret | Not created |
| Native production callback test | Not executed |

**OAuth Production = NOT READY**

This does not block the architecture of Local-first Core V1. It blocks only production verification of authenticated server-backed paths.

## 7. Permission preflight

No permissions were removed or changed.

Resolved Expo configuration contains：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

Sources：

- `POST_NOTIFICATIONS`: explicit `android.permissions` entry in `app.config.ts`.
- `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS`: generated by the `expo-audio` config plugin.

### Current decision

All remain **CANDIDATE FOR REMOVAL**, pending owner decision.

No current P0-4 action should remove them because the task explicitly requires audit／preflight first. The current source audit found no confirmed V1 notification、microphone、recording or speech flow, but permission removal is a separate authorized configuration change.

## 8. Asset audit

| Asset | Path | Dimensions | Configuration reference | Result |
|---|---|---:|---|---|
| App icon | `assets/images/icon.png` | 1024×1024 | `icon` | PASS candidate |
| Android foreground | `assets/images/android-icon-foreground.png` | 1024×1024 | `android.adaptiveIcon.foregroundImage` | PASS candidate |
| Android background | `assets/images/android-icon-background.png` | 512×512 | `android.adaptiveIcon.backgroundImage` | PASS candidate |
| Android monochrome | `assets/images/android-icon-monochrome.png` | 432×432 | `android.adaptiveIcon.monochromeImage` | PASS candidate |
| Splash icon | `assets/images/splash-icon.png` | 1024×1024 | `expo-splash-screen.image` | PASS candidate |
| Web favicon | `assets/images/favicon.png` | 1024×1024 | `web.favicon` | PASS candidate |

Asset paths resolve in source configuration and files exist. This audit did not perform a device visual review or redesign any UI asset.

## 9. Signing

Production signing／keystore status remains：

**NOT CREATED / NOT VERIFIED**

No keystore、alias、password、credentials file 或 Google Play signing artifact was created or read.

Before a production AAB, owner decisions are required for：

1. EAS-managed credentials versus existing owner-managed Google Play App Signing.
2. Upload key ownership and secure backup.
3. First production versionCode.
4. EAS remote version state.
5. Internal／closed testing track owner.

## 10. AAB preflight

**AAB Preflight = NOT READY**

### Blockers

1. Production keystore／signing ownership is not verified.
2. Exact remote `versionCode` is not known from repository source.
3. Production API／OAuth environment is not verified.
4. No signed AAB artifact exists for clean install／upgrade/offline validation.
5. Google Play listing metadata、privacy policy、Data Safety、support contact and testing track are not finalized.
6. Android permission scope remains undecided.

### Not blockers for local-first architecture

- Supabase not connected.
- Migration not executed.
- Cloud sync not implemented.
- OAuth not required by the local core activity flow.

## 11. Google Play identity

| Item | Current value | Status |
|---|---|---|
| App name | PickleSmart | PASS |
| Package ID | `com.app.picklesmart` | PASS |
| Version | `0.1.0` | Present; owner release decision pending |
| VersionCode | Remote EAS-managed; local value absent | NOT VERIFIED |
| Store listing | Not created／not accessed | NOT TOUCHED |
| AAB upload | Not performed | NOT TOUCHED |

No Google Play Console login、listing creation or upload was performed.

## 12. Blockers and owner decisions

### P0 release blockers

- Production signing／keystore ownership not verified.
- Exact production versionCode not confirmed.
- Production API／OAuth environment not verified.
- No signed AAB exists.
- Store compliance package is not finalized.

### Owner decisions required

1. Confirm first production versionName: recommended `0.1.0`.
2. Confirm first production versionCode from EAS remote state.
3. Confirm whether optional Banner／Recommendation／Auth paths belong in the first release.
4. Confirm production API／OAuth environment contract without adding secrets to Git.
5. Decide whether to retain or remove `POST_NOTIFICATIONS`.
6. Decide whether audio plugin and generated audio permissions belong in V1.
7. Confirm EAS-managed signing and secure credential ownership.
8. Confirm privacy policy URL、Data Safety、support contact and internal testing track.

## 13. Recommended next step

1. Keep the repository configuration unchanged until owner decisions above are explicit.
2. Confirm EAS remote version state and signing ownership through the authorized release process.
3. Define production environment values in the approved secure build environment; do not place secrets in source.
4. After explicit authorization only, build a non-submitting production candidate AAB for internal validation.
5. Validate clean install、upgrade、offline local-first lifecycle、force-close recovery and optional API failure behavior.
6. Keep Supabase、migration、grouping、rotation、ActivitySession、persistence、MatchResult、AFS and Research P0 outside this release preflight task.

## 14. Validation results

| Check | Result |
|---|---|
| `pnpm check` | PASS |
| `pnpm lint` | PASS; 0 errors、2 個既有 `app/rotation.tsx` React Hook warnings |
| Related Vitest | PASS — 150 passed、1 skipped；21 test files |
| `expo config --json` | PASS; resolved config inspected |
| Asset existence／dimensions | PASS; local files and dimensions inspected |
| `git diff --check` | PASS |
| Production AAB | NOT BUILT |
| Keystore | NOT CREATED |
| Supabase | NOT TOUCHED |
| Migration | NOT EXECUTED |
| GitHub push | NOT EXECUTED |

## 15. Final status

**P0-4 ANDROID PRODUCTION CONFIGURATION AUDIT COMPLETE**

- Version strategy: documented; no version changed.
- VersionName: `0.1.0` present.
- VersionCode: EAS remote-managed but exact current value not verified.
- Package identity: `com.app.picklesmart` — PASS.
- OAuth scheme consistency: source/config PASS; production OAuth NOT READY.
- EAS profiles: `preview` and `production` present; no new profile created.
- Permissions: unchanged; notification/audio permissions remain candidates for removal.
- Assets: paths and dimensions PASS candidate.
- Signing: NOT CREATED / NOT VERIFIED.
- AAB preflight: NOT READY.
- Supabase／migration／core activity logic: untouched.

**完成 P0-4 Audit 後停止，等待下一步指示。**
