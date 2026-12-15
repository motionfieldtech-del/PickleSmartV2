# PickleSmart Phase 2B-7 Step 2
## E2E Acceptance Scope & Test Plan

**Status:** Test specification only  
**Production code:** unchanged  
**Supabase / migration:** not touched  
**Baseline:** `d6d4a0b5df134ca8904743282559fb3a7d548059`  
**Branch:** `feature/research-p0-feedback-qr-v2`

## 1. Scope

This document defines the Browser / Runtime / Native E2E acceptance scope for the existing PickleSmart lifecycle. It does not change production code, algorithms, Research P0, Supabase, migration, EAS authentication, or dependencies.

Known E2E gaps from Step 1:

- Direct browser navigation to `/grouping` and `/rotation`.
- Browser refresh and persisted state restoration.
- Complete browser activity lifecycle.
- Activity completion reset followed by a new activity.
- Browser feedback-token flow.
- Browser Demo and Player Directory isolation.
- Native AsyncStorage persistence on a physical device.

## 2. Current Test Architecture Audit

| Capability | Current state |
|---|---|
| Vitest | Present; unit, source-wiring, lifecycle and runtime-contract tests are available |
| Playwright | Not present |
| Web E2E runner | Not present |
| Expo integration test framework | Not present |
| React Native Testing Library | Not present |
| Detox | Not present |
| Maestro | Not present |
| Expo Router test harness | No dedicated harness found |
| Browser automation configuration | No `playwright.config.*` found |
| Vitest configuration | No dedicated `vitest.config.*` found |
| EAS configuration | `eas.json` exists; unrelated to E2E execution |

**E2E FRAMEWORK GAP FOUND.** No new framework or dependency is installed in this Step.

## 3. State Contract

The E2E tests must treat these states as independent:

| State | Meaning | Must not be replaced by |
|---|---|---|
| `checkedInPlayerIds` | Players who completed check-in | `rosterConfirmed`, RPE, or `groupingConfirmed` |
| `rosterConfirmed` | Today's roster was explicitly confirmed | Check-in or RPE completion |
| `player.rpe` | Player's RPE value, 6–20 | Roster or grouping confirmation |
| `player.activityLoadLevel` | Derived L1–L5 classification | Roster or grouping confirmation |
| `groupingConfirmed` | Today's grouping was explicitly confirmed | RPE or check-in |
| `completedRoundNumbers` | Completed rotation rounds | `groupingConfirmed` |
| `restingPlayerId` | Existing single-rest state where applicable | `rosterConfirmed` or RPE |
| `completedActivitySummary` | Immutable summary passed to completion view | Active next-session state |

## 4. E2E Test Matrix

| ID | Flow | Environment | Preconditions | Core actions | Expected route / result | Expected state assertions |
|---|---|---|---|---|---|---|
| E2E-01 | Direct `/grouping` without roster confirmation | Browser | `rosterConfirmed=false` | Open `/grouping` directly | BLOCK; return-to-roster guard shown | No grouping operation; `groupingConfirmed=false` |
| E2E-02 | Direct `/grouping` with roster confirmation | Browser | `rosterConfirmed=true`, at least 2 checked-in players | Open `/grouping` directly | ALLOW; grouping page renders | Roster state preserved; grouping remains unconfirmed until explicit action |
| E2E-03 | Direct `/rotation` without roster confirmation | Browser | `rosterConfirmed=false` | Open `/rotation` directly | BLOCK; roster guard shown | No rotation operation; no round advances |
| E2E-04 | Direct `/rotation` without grouping confirmation | Browser | `rosterConfirmed=true`, `groupingConfirmed=false` | Open `/rotation` directly | BLOCK; grouping guard shown | Roster remains confirmed; grouping remains false |
| E2E-05 | Direct `/rotation` after grouping confirmation | Browser | `rosterConfirmed=true`, `groupingConfirmed=true` | Open `/rotation` directly | ALLOW; rotation page renders | Schedule available; no state reset |
| E2E-06 | Complete Round 1–4 | Browser / Runtime | Valid confirmed roster and grouping | Complete current round, advance four times | Four rounds complete; activity-complete route available | `completedRoundNumbers=[1,2,3,4]`; each round has valid court/player counts |
| E2E-07 | Activity completion reset | Browser / Runtime | Four rounds completed | Complete activity and choose a data option | `/activity-complete` shows summary | Summary retained; active roster/session state reset |
| E2E-08 | New activity after completion | Browser / Runtime | Previous activity completed | Return home and start a new activity | New empty activity state | `rosterConfirmed=false`; `groupingConfirmed=false`; `completedRoundNumbers=[]`; `restingPlayerId=null` |
| E2E-09 | Feedback token flow | Browser | Activity completion produced a token | Open `/feedback/[token]`; enter Participant Code; submit | Feedback page remains independent and submits once | No dependency on roster/grouping confirmation; duplicate submission is rejected by repository contract |
| E2E-10 | Demo isolation | Browser | Any formal activity state | Open `/demo`; run a Demo scenario; return home | Demo flow works independently | NPCs do not enter formal `todayPlayers`; formal roster is unchanged |
| E2E-11 | Player Directory isolation | Browser | Any formal activity state | Open `/player-directory`; inspect / add a saved player | Directory renders without formal route Guard | Demo NPCs absent; formal roster changes only after explicit add-to-activity action |
| E2E-12 | Refresh / state restore | Browser | Persisted valid or invalid session | Refresh home, grouping, and rotation routes | Valid state restores; invalid confirmation is normalized | Confirmation flags and round state remain internally consistent |
| E2E-13 | 8–16 rotation regression | Runtime / Browser | Confirmed rosters of 8–16 players | Generate and inspect four rounds | PASS for each supported count | Correct courts, 4-player groups, rest counts, no duplicate player per round, no consecutive rest |
| E2E-14 | RPE independence | Runtime / Browser | Checked-in players | Enter RPE 6–20 before roster confirmation | RPE saves without unlocking workflow | RPE and L1–L5 update; `rosterConfirmed` and `groupingConfirmed` unchanged |
| E2E-15 | Check-in independence | Runtime / Browser | Formal players present | Check in players without confirming roster | Check-in saves but next flow remains blocked | `checkedInPlayerIds` changes; `rosterConfirmed` remains false |
| E2E-16 | End-match dependency | Runtime / Browser | Grouping confirmed / unconfirmed variants | Attempt end match | Only grouping-confirmed state allows end-match flow | End-match availability follows `groupingConfirmed`, not round text alone |

## 5. Negative Test Matrix

| ID | Initial state / action | Expected result | Assertion |
|---|---|---|---|
| N-01 | `rosterConfirmed=false` → `/rotation` | BLOCK | Rotation page does not expose operations |
| N-02 | `rosterConfirmed=true`, `groupingConfirmed=false` → `/rotation` | BLOCK | Grouping confirmation guard is shown |
| N-03 | Complete RPE → attempt to treat as grouping confirmation | BLOCK | `groupingConfirmed` remains false |
| N-04 | Complete check-in → attempt to treat as roster confirmation | BLOCK | `rosterConfirmed` remains false |
| N-05 | `groupingConfirmed=true`, then `rosterConfirmed=false` | BLOCK | Rotation remains inaccessible |
| N-06 | Demo NPC → formal activity | NO DATA LEAK | No `demo-*` player enters formal roster or saved players |
| N-07 | Activity complete → new activity | RESET | Confirmation flags false, rounds empty, rest state null |
| N-08 | Re-group after prior grouping confirmation | REQUIRE RECONFIRMATION | Existing grouping confirmation is cleared before the new result is accepted |
| N-09 | Advance before current round completion | BLOCK | `completedRoundNumbers` does not skip a round |
| N-10 | Duplicate feedback submission for same activity and participant | BLOCK SECOND SUBMISSION | First submission persists; second is rejected by repository contract |

## 6. Browser Acceptance Procedures

### 6.1 Direct-route guard procedure

For each route:

1. Clear or prepare the test session state.
2. Navigate directly to the route URL, not through the home button.
3. Record the initial state flags.
4. Confirm the visible guard message and return action.
5. Confirm the browser URL after the guard action.
6. Confirm no grouping, rotation, or activity mutation occurred.

### 6.2 Formal activity procedure

1. Add test players.
2. Check in the required players.
3. Enter RPE values without confirming the roster; assert the workflow remains blocked.
4. Confirm today's roster explicitly.
5. Start smart grouping.
6. Confirm grouping explicitly.
7. Open rotation.
8. Complete rounds 1 through 4 in order.
9. End the activity.
10. Verify the completion summary.
11. Return home and verify a new activity starts unconfirmed and empty.

### 6.3 Refresh / restore procedure

Run refresh at each checkpoint:

- after adding players;
- after check-in;
- after roster confirmation;
- after grouping confirmation;
- between rotation rounds;
- after activity completion.

After each refresh, assert that the state is restored or normalized without combining independent flags.

### 6.4 Research feedback procedure

1. Complete a formal activity using test data.
2. Open the activity-complete page.
3. Capture only the opaque feedback URL/token.
4. Open `/feedback/[token]` directly in a fresh browser context.
5. Enter a valid Participant Code.
6. Submit the questionnaire.
7. Repeat the same submission and expect duplicate protection.
8. Confirm the flow is not blocked by `rosterConfirmed` or `groupingConfirmed`.

### 6.5 Isolation procedure

For Demo:

1. Record formal player IDs and count.
2. Run Demo 12-player and 13-player flows.
3. Return to the formal home and grouping views.
4. Assert formal IDs/counts are unchanged and no `demo-*` ID is present.

For Player Directory:

1. Open the directory before roster confirmation.
2. Verify it is accessible.
3. Add a saved real player explicitly.
4. Verify the formal roster changes only after that action.
5. Verify Demo NPCs are not listed as saved formal players.

## 7. Native Acceptance Procedures

Native E2E remains a planned acceptance scope because no Detox, Maestro, or React Native testing framework is currently installed.

Required device checks when a native test path is available:

- Expo Router navigation to grouping and rotation.
- AsyncStorage persistence after app backgrounding and relaunch.
- iPhone / Android large-touch UI operation.
- Four-round rotation flow.
- Activity completion and new-session reset.
- Demo and Player Directory isolation.
- Feedback route opening from the QR / URL flow.

Until a native runner or manual device session is available, these are **TEST INFRASTRUCTURE GAP**, not production failures.

## 8. Existing Test Execution Baseline

Required safe checks for this Step:

```text
pnpm check
pnpm exec vitest run tests/route-guard.test.ts
pnpm exec vitest run tests/interaction-wiring.test.ts
pnpm exec vitest run tests/roster-confirmation-guard.test.ts
pnpm exec vitest run tests/runtime-flow.test.ts
pnpm exec vitest run tests/activity-load.test.ts tests/rotation.test.ts
pnpm test
```

Expected current full regression baseline:

- 113 passed
- 1 skipped (`tests/auth.logout.test.ts`)
- 1 known failure (`tests/eas-auth.test.ts`)
- Failure: `TypeError: Cannot convert argument to a ByteString`

The EAS failure is an **EXISTING ENVIRONMENT FAILURE** and must not be fixed in this E2E Step.

## 9. Scope Protection

This Step must not modify:

- `lib/grouping.ts`
- `lib/rotation.ts`
- `lib/activity-session.tsx`
- `lib/activity-load.ts`
- `app/grouping.tsx`
- `app/rotation.tsx`
- Research P0 files
- `app/demo.tsx`
- `app/player-directory.tsx`
- `tests/eas-auth.test.ts`
- `supabase/`
- `package.json`
- `pnpm-lock.yaml`

No new dependency is required for the specification.

## 10. Classification Rules

When a future E2E case cannot run or pass, classify it exactly as one of:

- **TEST INFRASTRUCTURE GAP:** No browser/native runner or device path exists.
- **PRODUCTION BEHAVIOR GAP:** Existing implementation violates a confirmed contract.
- **EXISTING ENVIRONMENT FAILURE:** Expo/EAS authentication or unrelated environment issue.

Do not modify production code in response to a classification during this Step.

## 11. Step 2 Completion Criteria

- E2E matrix defined.
- Negative test matrix defined.
- Browser scope defined.
- Native scope defined.
- Research P0 isolation scope defined.
- Existing safe tests executed.
- Full regression result recorded accurately.
- No production code modified.
- No dependency added.
- No Supabase or GitHub operation performed.
