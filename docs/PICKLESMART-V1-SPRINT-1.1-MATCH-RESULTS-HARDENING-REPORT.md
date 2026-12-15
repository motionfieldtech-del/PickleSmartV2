# PickleSmart V1 — Sprint 1.1 Match Results & Round Persistence Hardening Report

**Scope:** Match score entry, round completion persistence, and activity completion hardening
**Baseline:** `main@087d506e005c2a0fde033c9183f03125e90d710a`
**Date:** 2026-10-04
**Status:** **PARTIAL — implementation and local/browser verification complete; physical Android recovery remains blocked**

## 1. Sprint objective

Sprint 1.1 productizes match results and ensures that the activity state remains meaningful after a browser/app restart. A round is no longer considered complete merely because the host pressed the completion control: every court in that round must have a valid, saved score first.

The implementation preserves the existing local-first persistence boundary and does not introduce Supabase runtime integration or a migration.

## 2. Files changed

### Production

- `lib/match-results.ts`
  - Adds the `MatchResult` domain model.
  - Creates pending results from court assignments.
  - Validates integer, non-negative, non-tied scores.
  - Records winner/loser team, completion status, and completion timestamp.
  - Provides round completeness and result merge helpers.
- `lib/activity-session.tsx`
  - Adds `matchResults` to `ActivitySessionState`.
  - Includes match results in initial state, restore normalization, persistence, and activity reset.
  - Exposes `setMatchResults` and `clearMatchResults` through the existing activity-session context.
- `app/rotation.tsx`
  - Adds team player display and score inputs for every court.
  - Saves completed match scores through the domain validation path.
  - Blocks round completion until every court has a completed result.
  - Blocks activity completion until all scheduled rounds and all their courts are complete.
  - Restores the current UI position to the first incomplete round after state recovery.
  - Clears match results when regenerating a new rotation schedule.

### Tests

- `tests/match-results.test.ts`
  - Valid score completion and winner/loser calculation.
  - Rejection of missing, non-integer, tied, negative, and unsafe scores.
  - Per-court round completeness.
  - Result merge behavior.
- `e2e/phase-2b-7-lifecycle.spec.ts`
  - Updates the existing four-round browser lifecycle to enter and save valid scores for every court before completing each round.

### Documentation

- `docs/PICKLESMART-V1-SPRINT-1.1-MATCH-RESULTS-HARDENING-REPORT.md`

The pre-existing Android validation report was preserved. It remains a blocked physical-device report and was not rewritten as a passing result.

## 3. Persistence implementation

The existing versioned `PersistenceAdapter` remains the storage boundary:

```text
ActivitySessionProvider
        |
        v
PersistenceAdapter
        |
        +--> LocalPersistenceAdapter --> AsyncStorage
        |
        +--> future cloud adapter (not implemented)
```

The persisted `ActivitySessionState` now includes `matchResults` alongside roster, check-in, confirmation, completed rounds, research snapshot/config, grouping participant IDs, and rotation schedule.

Backward compatibility is preserved: restored sessions with no `matchResults` field receive an empty result list, and the rotation screen reconstructs pending results from the current schedule.

## 4. Match-result rules

1. Both team scores are required before completion.
2. Scores must be decimal digit strings representing safe integers.
3. Scores must be non-negative.
4. Scores cannot be tied.
5. A completed result is immutable in the UI.
6. A round is complete only when every expected court has a completed result.
7. The activity end action is enabled only when every scheduled round is complete and every court in every round has a valid result.
8. Regenerating a schedule clears both round progress and match results so results cannot be attached to a different schedule.

## 5. Activity recovery behavior

- Valid persisted match results are restored through the existing session provider.
- Legacy persisted sessions without match results remain loadable.
- On entering the rotation screen after recovery, the UI selects the first round that is not recorded as complete.
- If all rounds are complete, the UI remains on the last round.
- Corrupted or incompatible persistence continues to use the existing safe fallback behavior documented in Sprint 1.
- Activity completion still resets the active session through the existing `completeActivity` flow; the completed activity summary remains local and includes the existing AFS calculation path.

## 6. Validation results

| Check | Result | Details |
|---|---:|---|
| TypeScript (`pnpm check`) | **PASS** | No type errors. |
| Targeted domain/session/rotation tests | **PASS** | 38 tests passed across 5 files. |
| Full Vitest excluding `tests/eas-auth.test.ts` | **PASS** | 146 passed, 1 skipped. |
| Browser lifecycle E2E, single worker | **PASS** | 5/5 passed, including four rounds with court scores and activity completion. |
| Banner E2E, single worker | **PASS** | 3/3 passed when run as its isolated suite. |
| Full Browser E2E mixed suite | **PARTIAL** | 8 passed, 1 existing Banner session-isolation test failed; see below. |
| `git diff --check` | **PASS** | No whitespace errors. |
| Physical Android recovery | **BLOCKED** | No authorized Android device was available in this Sandbox session. |

### Known Browser E2E limitation

The full mixed Browser E2E run still has a pre-existing, unrelated failure in `e2e/banner-management.spec.ts`, where the test `shows the banner again after a session reload` sometimes observes the banner still visible immediately after closing it. The Banner suite passes independently at 3/3, and the failure does not touch match results, rotation, activity session persistence, or the lifecycle flow. No unrelated Banner code was changed in this Sprint.

The full Browser E2E run also emits existing Expo package compatibility and React Native Web deprecation warnings; these are warnings, not match-result failures.

## 7. 8-player lifecycle result

The updated browser lifecycle validates the minimum supported formal activity size:

1. Create and check in 8 players.
2. Confirm the roster.
3. Record RPE and complete grouping.
4. Enter rotation.
5. For each of four rounds, enter `11–9` for every court and save each score.
6. Confirm round completion.
7. Complete the activity and return to the home screen.
8. Verify the activity reset state.

Result: **PASS in Browser E2E**.

## 8. 9–16 player regression result

The full Vitest suite excluding the known EAS environment test passed with **146 passed and 1 skipped**. Existing grouping, rotation, roster, real-activity, AFS, research-feedback, route-guard, and persistence tests remained green.

No changes were made to the grouping algorithm, rotation algorithm, activity-load/RPE logic, or AFS rule implementation. The current Sprint does not add a separate 9–16 player physical-device run.

## 9. TypeScript and test details

- `pnpm check`: **PASS**
- `pnpm vitest run tests/match-results.test.ts tests/persistence-adapter.test.ts tests/activity-session.test.ts tests/runtime-flow.test.ts tests/rotation.test.ts`: **38 passed**
- `pnpm vitest run tests --exclude tests/eas-auth.test.ts`: **146 passed, 1 skipped**
- `pnpm exec playwright test e2e/phase-2b-7-lifecycle.spec.ts --workers=1`: **5 passed**
- `pnpm exec playwright test e2e/banner-management.spec.ts --workers=1`: **3 passed**
- `git diff --check`: **PASS**

The excluded `tests/eas-auth.test.ts` remains an environment-specific known failure from the existing Expo credential/ByteString path and was not modified.

## 10. Native / Android validation

The existing physical Android validation report remains **BLOCKED**, not passed:

- No authorized Pixel 6/Windows execution environment was available to this Sandbox session.
- APK installation, native launch, background recovery, restart recovery, and force-close recovery were not executed in this run.
- No native result is inferred from browser or unit tests.

See `docs/PICKLESMART-V1-SPRINT-1.1-ANDROID-NATIVE-PERSISTENCE-VALIDATION-REPORT.md` for the detailed blocked-device record.

## 11. Protected scope verification

The following areas were checked and have no diff in this Sprint:

- `lib/afs.ts`
- `lib/afs-types.ts`
- `lib/grouping.ts`
- `lib/rotation.ts`
- `lib/activity-load.ts`
- `supabase/`

Additional constraints:

- **AFS R02/R03/R08/R09:** unchanged.
- **Research P0:** unchanged.
- **Supabase schema/RLS:** unchanged.
- **Migration:** not executed.
- **EAS build/authentication:** not touched.
- **GitHub push:** not performed.
- **Native E2E/APK build:** not performed in this Sandbox run.

## 12. Known limitations and remaining V1 P0 blockers

1. Physical Android background, restart, and force-close validation still requires the authorized Windows/Pixel 6 environment and a fresh artifact built from this implementation.
2. The persistence layer remains device-local; cross-device synchronization is not part of Sprint 1.1.
3. The existing malformed-state recovery has no dedicated user-facing repair/reset action.
4. The full mixed Browser E2E suite retains the unrelated Banner session-isolation failure described above.
5. Formal production Supabase integration, migration, and server-side activity history remain outside this Sprint.
6. Match validation currently enforces integer/non-tied scores but does not independently enforce an 11-point win threshold; the product requirement for this Sprint was integer, non-tied scoring and score-based completion. A formal game-rule threshold should be a separately approved requirement before implementation.

## 13. Final status

**SPRINT 1.1 RESULT: PARTIAL — MATCH RESULTS AND SCORE-BASED ROUND COMPLETION IMPLEMENTED**

- Local persistence integration: **PASS**
- Browser lifecycle with scores: **PASS**
- Full Vitest excluding known EAS environment test: **PASS**
- Full mixed Browser E2E: **PARTIAL** due unrelated Banner test isolation failure
- Native physical recovery: **BLOCKED / PENDING**
- AFS: **UNCHANGED**
- Supabase: **UNCHANGED**
- Migration: **NOT EXECUTED**
- GitHub push: **NOT EXECUTED**
