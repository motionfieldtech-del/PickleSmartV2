# PickleSmart V1 — Sprint 1 Core Product Hardening Report

**Scope:** Local-first persistence adapter boundary and activity-state recovery hardening  
**Baseline:** `main@4dc60d48060918cff3c35370559eb1ad11f47181`  
**Date:** 2026-10-03

## 1. Baseline

- Branch: `main`
- Baseline HEAD: `4dc60d48060918cff3c35370559eb1ad11f47181`
- Baseline workspace contained existing untracked research/product Markdown documents; these were preserved and not deleted.
- No Supabase migration, database write, push, or production release operation was performed.

## 2. Files changed

### Production

- `lib/persistence-adapter.ts`
  - Adds `PersistenceAdapter` boundary.
  - Adds `LocalPersistenceAdapter` backed by AsyncStorage.
  - Adds versioned envelope (`version: 1`).
  - Rejects invalid JSON, missing envelope data, and incompatible versions without crashing.
  - Includes an in-memory adapter for deterministic tests.
- `lib/activity-session.tsx`
  - Removes direct AsyncStorage access from the activity provider.
  - Injects the persistence adapter with the local adapter as the default.
  - Restores from the versioned envelope and preserves existing state normalization.
  - Does not overwrite malformed or incompatible persisted data during automatic fallback.

### Tests

- `tests/persistence-adapter.test.ts`
  - Save/load round trip.
  - Invalid JSON.
  - Missing data and incompatible version.
  - Empty-storage fallback.

### Documentation

- `docs/PICKLESMART-V1-SPRINT-1-CORE-PRODUCT-HARDENING-REPORT.md`

The pre-existing untracked Markdown documents were preserved and are not part of the implementation scope.

## 3. Persistence architecture

```text
ActivitySessionProvider
        |
        v
PersistenceAdapter
        |
        +--> LocalPersistenceAdapter --> AsyncStorage
        |
        +--> future cloud adapter (not implemented in Sprint 1)
```

The persisted activity snapshot includes the existing `ActivitySessionState`: saved players, today roster, check-in IDs, roster/grouping confirmations, completed rounds, rest selection, completion summary, research activity snapshot/config, grouping participant IDs, and rotation schedule. No new business schema was introduced.

## 4. Recovery architecture

1. App startup reads the versioned envelope through the adapter.
2. Missing storage starts a clean local activity session.
3. Valid data is passed to the existing `restoreActivitySession()` normalizer.
4. Invalid JSON or incompatible versions fall back to a safe empty session.
5. The original malformed/incompatible record is not automatically overwritten during that fallback.
6. Existing normalization still removes demo NPCs, invalid player references, invalid confirmation progress, and invalid RPE-derived load values.

No lifecycle, grouping, rotation, rest, RPE, or AFS semantics were changed.

## 5. Tests

| Check | Result |
|---|---|
| Persistence adapter + activity session + runtime flow | **28 passed** |
| Full Vitest excluding known EAS environment test | **142 passed, 1 skipped** |
| TypeScript (`pnpm check`) | **PASS** |
| Expo lint | **PASS** |
| Server build | **PASS** |
| Browser E2E (`pnpm test:e2e --workers=1`) | **9 passed** |
| `git diff --check` | **PASS** |

The complete `pnpm test` command has one known unrelated environment failure in `tests/eas-auth.test.ts`: the current Expo credential value contains non-ASCII text, producing `TypeError: Cannot convert argument to a ByteString`. No EAS credential or test file was changed.

## 6. 8-player validation

The existing 8-player lifecycle and core regression coverage remained green. Persistence-specific tests verify the same activity snapshot shape can be serialized and restored through the adapter boundary.

## 7. 9–16 player validation

Existing grouping, rotation, preparation, real-activity, and AFS regression tests remained green in the excluded-EAS full suite. No 8–16 algorithm or rule file was modified.

## 8. Restart validation

**Code-level recovery:** PASS. The adapter envelope and existing restore normalizer are covered by deterministic tests.

**New-version physical restart:** NOT EXECUTED in this Sprint run. A fresh Android artifact and Pixel 6 background/force-close run are still required for full release acceptance.

## 9. Background validation

**Code-level persistence path:** PASS by adapter/provider integration and Browser E2E regression.  
**Physical background/return test:** NOT EXECUTED in this Sprint run.

## 10. Force-close validation

**Code-level recovery path:** PASS by deterministic adapter and restore tests.  
**Physical force-close/reopen test:** NOT EXECUTED in this Sprint run.

## 11. Corrupted state validation

PASS at the adapter boundary:

- Invalid JSON is converted to `PersistenceFormatError`.
- Missing envelope data is rejected.
- Unsupported persistence versions are rejected.
- The provider uses a safe empty session and does not immediately overwrite the rejected record.
- Existing player/session normalization remains active for structurally valid but incomplete data.

## 12. Known limitations

- The current persistence remains device-local and single-host.
- No cross-device synchronization is included.
- No Supabase adapter or migration was added.
- The provider currently preserves a corrupted record rather than offering a dedicated user-facing repair/reset action; that UI can be a subsequent P0 hardening item.
- Native physical background, force-close, and restart verification must be run against the updated artifact before declaring full store-readiness.

## 13. Remaining P0 blockers

1. Execute a fresh Android artifact test for background, force-close, and restart recovery.
2. Add a visible recovery/reset action for malformed or incompatible local state.
3. Resolve or quarantine the existing EAS credential environment issue before relying on the full unfiltered test command.
4. Complete release-level accessibility and first-run/error-state acceptance.

## 14. Next Sprint recommendation

Run the updated Android artifact on the Pixel 6 using the existing external handoff flow, first validating ordinary restart, background/return, and force-close/reopen without changing the product algorithms. After that, implement a small recovery notice/reset action if product approval is given. Keep Supabase runtime integration and migration outside this Sprint 1 boundary.

## Final status

**S1 RESULT: PARTIAL — LOCAL-FIRST PERSISTENCE HARDENED**

- AFS: **UNCHANGED**
- Supabase: **UNCHANGED**
- Migration: **NOT EXECUTED**
- GitHub push: **NOT EXECUTED**
- Native physical recovery: **PENDING**
