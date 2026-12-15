# PickleSmart V1.3 — P0-7 Permission Cleanup + Expo Media Dependency Audit

**日期:** 2026-10-06  
**Baseline:** `5e1a3eab56be2a9934edb1d70b3fff05a465acbd`  
**Branch:** `main`  
**Version:** `0.1.0`  
**Android package:** `com.app.picklesmart`  
**Scope:** 移除 V1 未使用 notification／audio permissions，移除無 production usage 的 `expo-audio`／`expo-video` configuration 與 dependencies。  
**AAB:** NOT BUILT  
**Signing:** NOT CREATED  
**Supabase:** NOT TOUCHED  
**Migration:** NOT EXECUTED  
**GitHub push:** NOT EXECUTED

## 1. Permission before

Resolved Expo config 在 cleanup 前包含：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

來源盤點：

| Permission | Direct source before cleanup | Indirect source before cleanup | Evidence |
|---|---|---|---|
| `POST_NOTIFICATIONS` | `android.permissions` in `app.config.ts` | No additional source found | `app.config.ts` |
| `RECORD_AUDIO` | `expo-audio` config plugin | Generated native permission | `app.config.ts`, resolved Expo config |
| `MODIFY_AUDIO_SETTINGS` | `expo-audio` config plugin | Generated native permission | `app.config.ts`, resolved Expo config |

Repository 沒有 checked-in `android/` native project 或 AndroidManifest.xml；因此 resolved Expo config 是本次 manifest preflight 的 source of truth。

## 2. Permission after

已移除：

- `POST_NOTIFICATIONS`
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

Cleanup 後 `pnpm exec expo config --json` 結果：

```json
{
  "permissions": [],
  "plugins": [
    "expo-router",
    "expo-splash-screen",
    "expo-build-properties"
  ],
  "package": "com.app.picklesmart",
  "version": "0.1.0"
}
```

未新增任何 permission。

## 3. expo-audio decision

### Reference audit

- App／components／hooks／lib／tests／e2e 沒有 `expo-audio` import。
- 沒有 `useAudioPlayer`、`AudioPlayer`、`setAudioModeAsync` 或 app audio recording／playback flow。
- `app.config.ts` 的 `expo-audio` plugin 是唯一 app configuration reference。
- `package.json` 是唯一 direct dependency reference。
- `pnpm why expo-audio` 在移除前只顯示 root project direct dependency，沒有 required indirect dependency。
- `server/_core/voiceTranscription.ts` 只是一個 server-side utility reference，沒有使用 `expo-audio`，也沒有找到 current app route 對其的 production import；本次沒有修改該 deferred utility。

### Decision

**expo-audio: Removed**

移除內容：

- `app.config.ts` 的 `expo-audio` plugin 與 microphone permission message。
- `package.json` 的 `expo-audio` dependency。
- `pnpm-lock.yaml` 對應 dependency resolution。

理由：沒有 current Core V1 或 Optional V1 production usage，且沒有 required indirect dependency。移除後 TypeScript、lint、Vitest 與 Expo config 均通過。

## 4. expo-video decision

### Reference audit

- App／components／hooks／lib／server／tests／e2e 沒有 `expo-video` import。
- 沒有 `VideoView`、`VideoPlayer` 或 video route usage。
- `app.config.ts` 的 `expo-video` plugin 只設定 background playback／picture-in-picture，沒有 app screen 使用它。
- `package.json` 是唯一 direct dependency reference。
- `pnpm why expo-video` 在移除前只顯示 root project direct dependency，沒有 required indirect dependency。
- 沒有 checked-in native project、AndroidManifest 或其他 native configuration 需要 `expo-video`。

### Decision

**expo-video: Removed**

移除內容：

- `app.config.ts` 的 `expo-video` plugin。
- `package.json` 的 `expo-video` dependency。
- `pnpm-lock.yaml` 對應 dependency resolution。

理由：沒有 current Core V1 或 Optional V1 production usage，且沒有 required indirect dependency。移除後沒有 broken import／config。

## 5. Dependency impact

### Modified configuration/dependency files

| File | Change |
|---|---|
| `app.config.ts` | 移除 explicit `POST_NOTIFICATIONS`；移除 `expo-audio`／`expo-video` plugins |
| `package.json` | 移除 `expo-audio`、`expo-video` direct dependencies |
| `pnpm-lock.yaml` | 更新 dependency graph，移除兩個 direct package resolutions |

### Intentionally retained

- `expo-notifications` direct dependency was not modified in this task because no notification permission/plugin is now configured, but dependency removal was outside the explicitly authorized audio/video cleanup. It is a separate future cleanup candidate after owner review.
- `expo-keep-awake` remains unrelated to audio/video permission cleanup.
- Server voice transcription utility remains untouched because it is not an Expo native dependency and is outside Core V1 scope.

## 6. Core V1 impact

Protected functionality was not modified：

- ActivitySession
- Persistence／AsyncStorage
- Player／Roster／Check-in
- Grouping
- Rotation
- MatchResult／score
- AFS
- Research P0
- Activity Complete
- Local-first activity recovery

The removed permissions and media plugins were not used by these flows. Core V1 remains local-first and does not require notification、microphone、audio processing or video playback.

## 7. Validation

| Check | Result | Evidence |
|---|---|---|
| TypeScript | PASS | `pnpm check` completed with exit code 0 |
| Lint | PASS | 0 errors；2 existing React Hook warnings in `app/rotation.tsx` |
| Vitest | PASS | 20 test files passed、1 skipped；150 passed、1 skipped；EAS test excluded |
| Expo config | PASS | Resolved `permissions: []`; no `expo-audio`／`expo-video` plugins |
| Android package | PASS | `com.app.picklesmart` unchanged |
| App version | PASS | `0.1.0` unchanged |
| Forbidden permission references | PASS | No references in app config、package、lockfile、app、lib、tests or e2e |
| Dependency graph | PASS | `pnpm why expo-audio expo-video` returned no dependency entries |
| `git diff --check` | PASS | No whitespace errors |
| AAB | NOT BUILT | Per task restriction |
| Signing | NOT CREATED | Per task restriction |

## 8. Protected scope

No diff found in：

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

Research P0、AFS、Persistence、Grouping、Rotation、MatchResult are **UNCHANGED**.

## 9. Remaining blockers

This cleanup does not resolve the previously recorded release blockers：

1. VersionCode remains EAS remote／not locally verified。
2. Signing／keystore ownership remains not verified。
3. Production API／OAuth remains not ready for deferred optional paths。
4. Privacy Policy and Data Safety owner inputs remain pending。
5. A signed AAB has not been built or tested。
6. `expo-notifications` remains a separate dependency review candidate; no permission is configured after this cleanup.
7. Server-side voice transcription utility remains deferred and unused by the current app flow。

## 10. Final status

**P0-7 PERMISSION DEPENDENCY CLEANUP COMPLETE**

- **Permission cleanup:** PASS
- **expo-audio:** Removed
- **expo-video:** Removed
- **Core V1:** Unchanged
- **Research P0:** Unchanged
- **AFS:** Unchanged
- **Supabase:** NOT TOUCHED
- **Migration:** NOT EXECUTED
- **GitHub:** NOT PUSHED
- **AAB:** NOT BUILT
- **Signing:** NOT CREATED
- **Workspace:** DIRTY because the authorized config/dependency changes and audit documents are uncommitted

完成後停止，等待下一步。
