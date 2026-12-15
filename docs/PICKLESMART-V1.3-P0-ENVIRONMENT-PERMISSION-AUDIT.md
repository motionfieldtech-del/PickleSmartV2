# PickleSmart V1.3 — P0-1 Production Environment + Permission Audit

**Audit type:** Read-only audit  
**Audit date:** 2026-10-05  
**Baseline:** `main@b5992401f562e00da6a31a2faf4855fdb44ca4eb`  
**Baseline commit:** `feat: productize today activity flow`  
**Code changes:** None  
**AAB:** Not built by instruction  
**Production signing / keystore:** Not created  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Baseline

| Item | Result |
|---|---|
| Branch | `main` |
| HEAD | `b5992401f562e00da6a31a2faf4855fdb44ca4eb` |
| Web Scope | PASS from V1.2 |
| Native Android | BLOCKED — no authorized physical Android device |
| Production AAB | NOT BUILT |
| Source modified in this audit | NO |
| Report created | This file only |

The source and configuration were inspected read-only. No permission, dependency, logging, API, authentication, Supabase, migration, AAB or signing changes were made.

## 2. Production environment inventory

### 2.1 Development-only references

The following are development or preview environment behavior and are not themselves proof of a production dependency:

| Reference | Location | Classification |
|---|---|---|
| Metro port 8081 and API port 3000 comments / hostname derivation | `constants/oauth.ts` | Development / Web preview behavior |
| `EXPO_PACKAGER_PROXY_URL` fallback | `server/_core/oauth.ts` | Development / preview fallback |
| `http://localhost:8081` OAuth web redirect fallback | `server/_core/oauth.ts` | Development-only fallback; must not be relied on by production |
| `EXPO_WEB_PREVIEW_URL` | `server/_core/oauth.ts` | Preview environment variable |
| `dev/theme-lab` route | `app/dev/theme-lab.tsx` | Development-only route candidate |
| `scripts/reset-project.js` instructions for `npx expo start` | `scripts/reset-project.js` | Development tooling |
| `NODE_ENV=development`, `tsx watch`, Metro scripts | `package.json` | Development scripts |
| `EXPO_PUBLIC_*` injection from `.env`／system environment | `scripts/load-env.js` | Build/runtime configuration mechanism |

No `__DEV__` conditional was found in the audited app/lib/server source. The presence of Metro comments or development scripts does not mean a release APK/AAB must use Metro; it means the production profile still needs a real release artifact verification.

### 2.2 Production values that must exist

A production build that exposes server-backed features needs owner-controlled production values for:

- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_OAUTH_PORTAL_URL`
- `EXPO_PUBLIC_OAUTH_SERVER_URL`
- `EXPO_PUBLIC_APP_ID`
- `OAUTH_SERVER_URL`
- `VITE_APP_ID`
- `JWT_SECRET`
- `DATABASE_URL`
- `OWNER_OPEN_ID`／related owner values where admin functionality is enabled
- Server Forge variables only if the related backend capabilities are enabled

Public `EXPO_PUBLIC_*` variables are not secrets, but they must point to stable HTTPS production endpoints. Server secrets such as `JWT_SECRET`, `DATABASE_URL` and Forge keys must never be placed in the repository or client bundle.

### 2.3 Currently unnecessary for the V1 core flow

The following are not required by the local-first activity core flow itself:

- OAuth login
- tRPC／API server
- Supabase
- cloud sync
- cross-device sync
- notification delivery
- audio／microphone
- video playback
- analytics／advertising／crash SDKs

They may remain as optional shell or prototype capabilities, but they must not be described as required for the local activity flow.

## 3. API dependency

### 3.1 Actual runtime API code exists

The repository does contain API runtime code:

- `lib/trpc.ts` creates an HTTP tRPC client at `${getApiBaseUrl()}/api/trpc`.
- `lib/_core/api.ts` calls auth and OAuth endpoints through `fetch`.
- `app/(tabs)/index.tsx` queries `trpc.banner.get.useQuery()` for Banner settings.
- `app/admin-banner.tsx` uses Banner query and update mutation.
- `app/recommendation.tsx` reads Banner settings.
- Server routes exist for OAuth, auth, Banner and other built-in server capabilities.

### 3.2 API base URL behavior

`constants/oauth.ts` resolves the API base URL as follows:

1. Use `EXPO_PUBLIC_API_BASE_URL` when present.
2. On Web only, derive an API hostname by replacing `8081-` with `3000-` on the current hostname.
3. Otherwise return an empty string, causing relative endpoint behavior.

This is adequate for Web preview derivation but is **not a verified native production endpoint strategy**. A production Android build must inject a stable HTTPS API base URL if optional API-backed features are expected to function.

### 3.3 V1 dependency conclusion

The correct distinction is:

- **V1 core activity flow API dependency:** `NONE` for the local-first path. Homepage → roster → grouping → rotation → score → completion uses `ActivitySessionState` and local persistence, not Supabase or a required API call.
- **V1 application shell optional API dependency:** `PRESENT`. Homepage Banner query and auth／admin／recommendation paths can call the server.
- **Production API readiness:** `NOT VERIFIED`. No production endpoint was created or inferred, and no secret was added.

Therefore, a production Android build may launch and execute the local core without a computer, Metro, ADB, USB or localhost **provided the release artifact does not make optional API loading fatal**. The optional Banner／auth behavior still requires a production environment decision and release test.

## 4. OAuth dependency

### 4.1 Provider and endpoints

| Item | Source | Current value source |
|---|---|---|
| OAuth portal | `constants/oauth.ts` | `EXPO_PUBLIC_OAUTH_PORTAL_URL` |
| OAuth server | `constants/oauth.ts`, `server/_core/env.ts` | `EXPO_PUBLIC_OAUTH_SERVER_URL` / `OAUTH_SERVER_URL` |
| Native exchange | `lib/_core/api.ts` | `/api/oauth/mobile` on API base URL |
| Web callback | `constants/oauth.ts`, `server/_core/oauth.ts` | `/api/oauth/callback` |
| Native redirect | `constants/oauth.ts` | `manuspicklesmart:///oauth/callback` derived from `com.app.picklesmart` |
| App ID | `constants/oauth.ts` | `EXPO_PUBLIC_APP_ID` / server `VITE_APP_ID` |
| Session storage native | `lib/_core/auth.ts` | Expo SecureStore |
| Session storage web | `lib/_core/auth.ts` | Cookie plus localStorage user info |

### 4.2 Development versus production

- Development／Web preview may use `EXPO_WEB_PREVIEW_URL`, `EXPO_PACKAGER_PROXY_URL` or the localhost fallback in the server OAuth callback.
- Production must use a stable HTTPS frontend／API environment and registered native deep-link redirect behavior.
- No production OAuth endpoint or secret was created by this audit.
- No evidence shows OAuth is required to run the local-first roster／grouping／rotation／score flow; it is required only for server-backed authenticated paths.

**OAuth production status: BLOCKED / NOT VERIFIED**, not because the local core cannot operate, but because no production endpoint, app registration, deep-link validation or native release test was performed.

## 5. Android permissions audit

Resolved `pnpm exec expo config --json` showed:

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

### 5.1 POST_NOTIFICATIONS

1. **Source:** Explicit `android.permissions` entry in `app.config.ts`.
2. **App source use:** No notification scheduling, notification listener or notification response flow was found in audited app/lib code.
3. **V1 flow:** No current V1 notification feature was found.
4. **Without permission:** Local activity core is not affected.
5. **Safe removal:** Candidate for removal, subject to owner decision.
6. **Recommendation:** Do not add notification functionality for this task. Either remove the declaration in a separately authorized change or document the exact V1 feature and Play disclosure if it must remain.

**Status: CANDIDATE FOR REMOVAL — NOT REMOVED.**

### 5.2 RECORD_AUDIO

1. **Source:** `expo-audio` config plugin in `app.config.ts`, with `microphonePermission` text. The resolved Expo config shows `RECORD_AUDIO`.
2. **App source use:** No `expo-audio` import, recorder, voice input or speech recognition flow was found in app/lib/components/hooks.
3. **V1 flow:** No recording, voice input, speech recognition or microphone feature exists in the current V1 flow.
4. **Without permission:** Local activity core is not affected.
5. **Safe removal:** Technically a strong candidate because no current V1 source path uses audio; actual removal requires owner approval because it changes native permission output.
6. **Recommendation:** Remove the unused audio plugin/config in a separately authorized implementation task, unless owner explicitly confirms an existing V1 audio requirement.

**Status: CANDIDATE FOR REMOVAL — NOT REMOVED.**

### 5.3 MODIFY_AUDIO_SETTINGS

1. **Source:** Same `expo-audio` config plugin; resolved Expo config shows `MODIFY_AUDIO_SETTINGS`.
2. **App source use:** No current audio playback／recording flow found.
3. **V1 flow:** No dependency.
4. **Without permission:** Local activity core is not affected.
5. **Safe removal:** Candidate for removal together with the unused audio plugin, not by manually editing one generated permission only.
6. **Recommendation:** Treat as part of the same permission-scope decision as `RECORD_AUDIO`.

**Status: CANDIDATE FOR REMOVAL — NOT REMOVED.**

### 5.4 Other permission findings

No current app source evidence was found for camera, location or contacts permission use. `expo-video` is configured, but no actual `expo-video` import／user flow was found in the audited app/lib paths. This should be resolved as a separate production scope decision; no dependency was changed in this audit.

## 6. Production debug logging audit

### A. Must retain or replace with structured safe logging

- Server operational startup／availability errors may be retained in a controlled server logger.
- User-facing error state handling must remain, but should not expose raw server response bodies to end users.
- Authentication failure handling is required, while raw credentials and callback values must not be logged.

### B. Development-only candidates

- `lib/_core/manus-runtime.ts` diagnostic logs.
- Detailed API request lifecycle logs in `lib/_core/api.ts`.
- `hooks/use-auth.ts` state transition logs.
- OAuth callback trace logs in `app/oauth/callback.tsx`.
- Theme and provider diagnostics.

### C. Sensitive / should remove or redact before production

The audit found logs that may expose or over-disclose:

- user object / name / email / openId in `hooks/use-auth.ts`, `lib/_core/auth.ts` and OAuth callback code;
- OAuth callback parameters and URL data in `app/oauth/callback.tsx`;
- API URL, response headers and `Set-Cookie` values in `lib/_core/api.ts`;
- session token prefixes in `lib/_core/auth.ts` and `lib/_core/api.ts`;
- raw API error response text in `lib/_core/api.ts`.

No logging was changed in this audit. Recommendation: centralize safe production logging, redact tokens and personal data, and gate verbose logs behind a development-only mechanism.

### D. Safe production logging candidates

- Boolean `hasToken` without the token itself.
- HTTP status class／request correlation ID without URL query secrets or response headers.
- Non-sensitive state transition identifiers.

## 7. Local-first dependency check

The current local core path is:

`首頁 → 今日活動／球友 → 今日名單 → 智慧分組 → 輪轉 → 比分 → 活動完成`

Source-level evidence shows:

- `lib/activity-session.tsx` owns the core state.
- `lib/persistence-adapter.ts` uses AsyncStorage.
- `app/roster.tsx`, `app/grouping.tsx`, `app/rotation.tsx` and `app/activity-complete.tsx` do not require a Supabase client or direct API call for their core state transitions.
- Existing tRPC Banner query is an optional homepage integration, not the source of truth for activity state.
- Research feedback is a separate local prototype and is not required for ordinary activity completion.

**V1 Core Flow = Local-first / offline-capable at source architecture level.**

Release evidence is still required to prove the production artifact can launch and complete this flow without Metro, localhost, ADB, USB or a development server. This audit did not create an AAB or execute Native Android validation.

## 8. Production blockers

### P0

1. Native production API／OAuth environment is not verified for optional server-backed paths.
2. `POST_NOTIFICATIONS` is declared without a confirmed V1 notification flow.
3. `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` are generated by an unused audio plugin with no confirmed V1 audio flow.
4. Production debug logs contain token prefixes, user data, callback data, API URLs／headers and raw error response content.

### P1

1. Decide whether Banner／recommendation should have an offline fallback that is explicitly tested in production builds.
2. Decide production exposure of demo, research, theme-lab and admin routes.
3. Add a release test proving local core startup and lifecycle without server availability.
4. Document the local-first privacy／data-loss boundary.

### Not blockers for local core

- Supabase not connected.
- Migration not executed.
- Cloud sync not implemented.
- OAuth not required for local roster／grouping／rotation／score flow.

They remain blockers for their respective future scopes, not reasons to add infrastructure in this task.

## 9. Candidate changes — proposal only

| File / area | Current behavior | Problem | Proposed change | Risk |
|---|---|---|---|---|
| `app.config.ts` audio plugin | Adds microphone/audio permissions | No V1 audio flow found | Remove unused `expo-audio` plugin after owner approval | Medium: native permission/config output changes |
| `app.config.ts` Android permissions | Explicitly adds notification permission | No V1 notification flow found | Remove `POST_NOTIFICATIONS` after owner approval | Low/medium: native permission output changes |
| `lib/_core/api.ts` | Verbose request/response/token-related logging | Production privacy/security exposure | Redact and gate verbose logs | Medium: diagnostics behavior changes |
| `lib/_core/auth.ts` | Logs token prefix and user info | Sensitive production logging | Remove/redact token and user object logs | Low/medium |
| `hooks/use-auth.ts` | Logs user and auth state details | Sensitive production logging | Gate or replace with safe diagnostic events | Low/medium |
| `app/oauth/callback.tsx` | Logs callback parameters and parsed values | OAuth data exposure | Remove/redact callback logging | Low |
| `constants/oauth.ts` / build environment | Native API URL depends on `EXPO_PUBLIC_API_BASE_URL` | Production native optional paths may fail without env | Define release environment contract and validate it in a test build | Medium/high: owner environment decision |

No candidate change was applied. No permission was removed and no logging was modified.

## 10. Recommended next step

1. **Owner decision:** confirm V1 local-first scope and whether notifications／audio／video are truly in V1.
2. If no audio or notification feature is required, authorize a narrowly scoped permission cleanup only.
3. Authorize a separate debug logging hardening task to redact sensitive values without changing domain behavior.
4. Define, but do not yet commit secrets for, the production API／OAuth environment contract.
5. Only after those decisions, build a non-production preview or internal test artifact and verify that the local core launches without Metro／localhost／ADB.
6. Keep Supabase, migration, AFS, Research P0, grouping, rotation and MatchResult outside this task.

## 11. Final status

- **Production Environment status:** CORE LOCAL-FIRST / OPTIONAL API PATH NOT VERIFIED
- **V1 Core Flow API dependency:** NONE
- **Optional Banner/Auth/Admin API dependency:** PRESENT
- **OAuth dependency:** PRESENT for auth paths; not required by local core; production environment NOT VERIFIED
- **POST_NOTIFICATIONS:** CANDIDATE FOR REMOVAL; NOT REMOVED
- **RECORD_AUDIO:** CANDIDATE FOR REMOVAL; NOT REMOVED
- **MODIFY_AUDIO_SETTINGS:** CANDIDATE FOR REMOVAL; NOT REMOVED
- **Production debug logging:** NEEDS HARDENING; NOT MODIFIED
- **Supabase:** NOT TOUCHED
- **Migration:** NOT EXECUTED
- **AAB:** NOT BUILT
- **Signing／keystore:** NOT CREATED

**P0-1/P0-2 Audit Complete. No source changes applied. Waiting for owner decision before any permission or logging implementation.**
