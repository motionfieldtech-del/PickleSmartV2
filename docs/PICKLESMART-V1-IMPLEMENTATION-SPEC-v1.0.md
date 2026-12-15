# PickleSmart V1 Implementation Specification

**Status:** PRODUCT V1 BASELINE  
**Specification version:** v1.0  
**Prepared from:** `main@4dc60d48060918cff3c35370559eb1ad11f47181`  
**Scope:** Phase 0 Product Decision Lock + Core Product Implementation Plan  
**Implementation status:** Planning only — no App code, tests, schema or Supabase changes in this phase

---

## 1. Product Definition

### 1.1 Product

> **PickleSmart｜社區匹克球智慧分組與智慧輪轉排程 App**

PickleSmart helps a community pickleball host create or enter today's activity, register and check in players, produce balanced groups, run a four-round rotation, arrange rests for 8–16 players, complete the activity and review the result.

### 1.2 V1 product promise

The V1 promise is intentionally narrower than a research platform:

> A first-time community host can complete one ordinary pickleball activity without researcher or developer assistance.

V1 does **not** promise:

- a full research data-collection platform;
- validated clinical, Borg, SSCI or universal fairness scoring;
- cross-site research analytics;
- social chat, payments or a complex club-management system;
- automatic cross-device synchronization unless the product decision is later changed and implemented.

### 1.3 Product decision locked in this specification

For the next implementation phase, the safest product decision is:

**V1 core = local-first, restart-safe, single-host activity app with a persistence adapter boundary.**

The core activity must work without a network connection or account. A future cloud/account layer may be added through the adapter boundary, but it must not be required for the first ordinary activity unless a later product decision explicitly changes the V1 contract.

This decision avoids making incomplete Supabase runtime integration a V1 blocker while preserving a path to cloud sync and research integration.

---

## 2. Target Users

### Primary users

1. Community pickleball players.
2. Community activity hosts.
3. Pickup-game organizers.
4. Club and venue activity users.

### Primary user job

A host at a real venue needs to move a group from arrival to fair play with minimal typing and minimal uncertainty.

### UX implications

- Large, high-contrast controls.
- Clear stage labels and one primary action per stage.
- Explicit confirmation before roster and grouping transitions.
- Visible current round and rest information.
- Recovery rather than silent data loss.
- No requirement to understand research terminology, AFS, RPE theory or database concepts.

---

## 3. V1 P0 — Must Complete Before Store Submission

**P0 item count: 22**

The following items are the minimum release scope. Existing status is based on the current repository audit; `PARTIAL` means the feature exists but still needs product/release hardening.

| # | P0 requirement | Current status | Next implementation requirement |
|---:|---|---|---|
| 1 | App starts normally | PARTIAL | Fresh-install Android/iOS release smoke test |
| 2 | Home screen | PARTIAL | First-run clarity, loading/error states and final accessibility pass |
| 3 | Today's activity entry | PARTIAL | Make “start/enter today's activity” explicit |
| 4 | Add players | PARTIAL | Validate empty names, duplicate policy and recovery |
| 5 | Check-in | PARTIAL | Verify every supported player count on release artifacts |
| 6 | Formal today's roster | PARTIAL | Keep roster confirmation as an explicit state gate |
| 7 | 8–16 player support | COMPLETE at algorithm level | Release-level regression for 8, 9, 10, 11, 12, 13, 14, 15 and 16 |
| 8 | Smart grouping | COMPLETE at core level | Preserve algorithm; add release acceptance coverage |
| 9 | Grouping confirmation | COMPLETE at flow level | Verify direct-route and recovery behavior |
| 10 | Four-round rotation | COMPLETE at core/flow level | Verify all round transitions on release build |
| 11 | Rest arrangement | COMPLETE at documented rule level | Verify edge cases and user explanation |
| 12 | Round 1–4 status | PARTIAL | Make current/complete status unambiguous after restart |
| 13 | Activity completion | PARTIAL | Complete result review and recovery from interrupted completion |
| 14 | Activity reset | PARTIAL | User-friendly reset with confirmation and safe state clearing |
| 15 | Basic persistence | PARTIAL | Versioned persistence adapter and corruption handling |
| 16 | Restart safety | PARTIAL | Test background, force close, restart and malformed state |
| 17 | Basic error handling | PARTIAL | Add visible, actionable error states for each core transition |
| 18 | Basic loading state | PARTIAL | Cover restore, save and route transition loading |
| 19 | Basic empty state | PARTIAL | Cover zero players, insufficient players and no history |
| 20 | Basic user feedback | PARTIAL | Confirm every primary action, failure and disabled reason |
| 21 | Production configuration | NOT READY | Freeze versioning, environment and release profiles |
| 22 | Production release build | NOT READY | Signed Android AAB and iOS production/TestFlight build |

### P0 acceptance rule

P0 is complete only when a new host can complete one normal activity on a release artifact, without developer intervention, and the core activity state survives an ordinary app restart.

---

## 4. V1 P1 — High-Completeness Features

**P1 item count: 15**

P1 items improve trust, repeat usage and operational quality but must not destabilize the P0 lifecycle.

1. Player directory improvements.
2. Activity history.
3. Activity result history and sharing.
4. Optional post-activity feedback.
5. Recommendation page.
6. Banner display and controlled admin management.
7. English Demo as a separately verified distribution/demo surface.
8. Demo tutorial.
9. Better onboarding.
10. Clearer stage and error UX.
11. Error recovery and retry actions.
12. Offline/reconnect status handling.
13. Duplicate-player protection and merge guidance.
14. Activity recovery/resume UX.
15. Accessibility improvements: screen reader labels, dynamic text, contrast, touch targets and keyboard behavior.

P1 work should be accepted one item at a time. It must not modify grouping, rotation or RPE semantics without a separate regression plan.

---

## 5. V1 P2 — Post-V1 / Future

**P2 item count: 10**

1. Required cloud account and multi-device collaboration.
2. Full club/venue administration.
3. Social features and chat.
4. Payments or memberships.
5. Complex rankings and leaderboards.
6. AI coaching.
7. Full research platform and cross-site dashboard.
8. Full AFS v1 with frozen research thresholds.
9. Doctoral research functions and longitudinal analytics.
10. Complex cross-site condition/session analysis.

These are explicitly outside the current V1 implementation contract.

---

## 6. Research Separation

### 6.1 Product features versus research hooks

| Layer | V1 treatment |
|---|---|
| Product activity flow | P0; must work independently |
| RPE | Retain as an optional activity data feature; it is not the main satisfaction questionnaire |
| AFS | Retain as a modular activity summary/prototype; do not freeze pending research rules |
| Research QR/feedback | Optional hook; must never block ordinary activity completion |
| Participant identity | Research-only until privacy, consent and backend scope are approved |
| Research dataset/export | Future research work; not a V1 store requirement |

### 6.2 AFS decision

AFS remains present and protected. R02, R03, R08 and R09 remain **PENDING**. This specification does not freeze thresholds, redefine rules, change formulas or modify AFS code.

AFS must not be described in store copy as a validated medical, Borg, SSCI or universal fairness standard.

### 6.3 Research acceptance boundary

The ordinary user must still be able to complete:

`Add/check in → roster → grouping → rotation → complete`

when research activity metadata, QR generation or feedback service is absent.

---

## 7. Data Persistence Strategy

### 7.1 Options comparison

| Dimension | A. Local-first | B. Supabase-first | C. Hybrid |
|---|---|---|---|
| Development time | Lowest | Highest | Medium/high |
| Current stability | Highest because existing session uses AsyncStorage | Low until runtime integration, auth and RLS are proven | Medium; two sources increase edge cases |
| App restart | Good after hardening/versioning | Good if network/auth are available | Good locally, but sync conflicts are complex |
| Multi-device | Not available | Strong after implementation | Possible, but conflict policy required |
| Activity preservation | Single-device only | Central source of truth | Local recovery plus cloud sync |
| Account requirement | None | Usually required | Optional or required depending on sync mode |
| Privacy surface | Device-local names/data | Server data, auth, RLS, retention | Both device and server surfaces |
| Research future | Adapter hook only | Best eventual fit | Best long-term if carefully designed |
| Scalability | Limited to device | Strong | Strong but operationally complex |
| Maintenance | Lowest for V1 | Highest initial and ongoing | Highest overall due to reconciliation |
| Store readiness now | Most achievable | Blocked by incomplete runtime/release work | Blocked unless scope is tightly limited |

### 7.2 Recommended V1 architecture

**Local-first core with a persistence adapter boundary.**

- Keep the current activity session as the P0 operational model.
- Version every persisted snapshot.
- Validate and normalize restored state.
- Provide explicit reset and recovery UI.
- Keep repository/service interfaces so a future cloud adapter can be injected.
- Do not claim cross-device synchronization in V1 store copy.
- Treat research repository and Supabase adapter as optional future services.

### 7.3 Product decision versus research future

**Product decision:** V1 can ship as a local-first activity tool only if the privacy copy, data-loss expectations, restart recovery and reset behavior are explicit and tested.

**Research future:** Formal study collection requires a server source of truth, database constraints, RLS, consent/privacy controls, token lifecycle and export validation. That work is not part of this implementation phase.

---

## 8. V1 Supabase Integration Plan

This section is a plan only. **No migration, schema change or Supabase write is authorized by this specification.**

### 8.1 Proposed scope

| Proposed table/service | V1 classification | Research classification |
|---|---|---|
| Authentication/user profile | Optional future | Required for controlled study roles |
| `players` | Proposed cloud sync | Useful but privacy-sensitive |
| `activities` | Proposed cloud sync | Required research activity anchor |
| `activity_participants` | Proposed cloud sync | Required research participation anchor |
| `grouping_snapshots` | Proposed | Useful for reproducibility |
| `rotation_schedules` | Proposed | Useful for reproducibility |
| `activity_completion` | Proposed | Required outcome anchor |
| `feedback` | Optional product P1 | Required for formal study submissions |

### 8.2 Required future controls

- Owner/organizer scope.
- Authenticated access boundaries.
- Database-level foreign keys and unique constraints.
- Activity/participant duplicate protection.
- RLS SELECT/INSERT/UPDATE/DELETE review per table.
- Controlled server/RPC operations for sensitive state transitions.
- No service-role key in the client bundle.
- Auditability and deletion/retention policy.
- Offline retry and conflict policy.

### 8.3 Explicit non-actions in this phase

- Do not execute existing migration files.
- Do not create Supabase tables.
- Do not change RLS policies.
- Do not connect production credentials.
- Do not add Supabase runtime dependency.

---

## 9. Data Model Classification

### 9.1 Existing conceptual model

The repository and migration materials contain or describe:

- `players`
- `activities`
- `activity_participants`
- grouping/rotation snapshots in activity state and proposed migration structures
- research activity, participant, token, questionnaire and feedback contracts

### 9.2 V1 classification

| Data model | Classification | Reason |
|---|---|---|
| Player profile/directory | P0 local; P1 cloud history | Needed to operate; cloud sync is not required for local-first P0 |
| Today's activity | P0 | Core lifecycle anchor |
| Activity participants/check-in | P0 | Core roster |
| Grouping snapshot | P0 operational snapshot | Needed for restart/recovery and result explanation |
| Rotation schedule | P0 operational snapshot | Needed for four-round execution |
| Round completion | P0 | Needed for recovery and completion status |
| Activity completion summary | P0 | Needed for result view |
| Activity history | P1 | Valuable but not required to complete one activity |
| Product feedback | P1 | Optional product improvement |
| Research participant identity | Research-only | Privacy and consent scope not yet locked |
| Research activity metadata | Research hook | Must not expand P0 schema unnecessarily |
| Research feedback submissions | Research-only | Requires server-backed collection for formal use |
| AFS detailed research thresholds | Future research | R02/R03/R08/R09 pending |

### 9.3 Schema principle

Do not expand the V1 schema merely to satisfy research requirements. Product activity data and research study data should have explicit adapter boundaries and separate retention/access policies.

---

## 10. Account Strategy

### 10.1 Options

| Option | UX | Persistence | Privacy | Complexity | Store impact |
|---|---|---|---|---|---|
| A. No account/local profile | Best first-run UX | Single device | Smaller server surface, but local names remain sensitive | Lowest | Easiest if claims are local-only |
| B. Optional account | Preserves no-login flow; enables later sync | Local without account; cloud with account | Requires clear account/data policy | Medium | Good long-term balance |
| C. Required account | Strong cross-device identity | Centralized | Largest account/privacy burden | Highest | More friction and review obligations |

### 10.2 Recommendation

**V1: Option A for P0, with an implementation boundary that can support Option B later.**

Do not create or require a new login in this phase. Existing auth infrastructure for admin/server functions must not be confused with a completed consumer account strategy.

A future optional account should be introduced only after:

- cloud sync is implemented;
- user deletion/export is defined;
- privacy policy is ready;
- sign-in failure and offline behavior are designed.

---

## 11. Activity Lifecycle

### 11.1 Target lifecycle

```text
Draft
  ↓
Active
  ↓
Roster Confirmed
  ↓
Grouping Confirmed
  ↓
Rotation Active
  ↓
Round 1
  ↓
Round 2
  ↓
Round 3
  ↓
Round 4
  ↓
Completed
  ↓
History
```

### 11.2 Current source mapping

| Target state | Current source status |
|---|---|
| Draft | Implicit in initial/local session; not verified as a standalone persisted enum |
| Active | Represented by current activity session and check-in flow |
| Roster Confirmed | Explicit `rosterConfirmed` state and guard |
| Grouping Confirmed | Explicit `groupingConfirmed` state and guard |
| Rotation Active | Rotation route/schedule and round progress |
| Round 1–4 | Round progress and completion state exist |
| Completed | `completeActivity` and `activity-complete` summary exist |
| History | Not a complete persistent activity-history product feature |

### 11.3 Lifecycle gaps to implement later

- Make activity lifecycle state explicit and versioned without duplicating existing guards.
- Persist current stage and last valid transition.
- Provide recovery when a saved state is incomplete.
- Add a history surface only as P1.
- Preserve the distinction between RPE entry and activity confirmation.

This section is a specification; it does not authorize implementation in the current phase.

---

## 12. Error Handling and Exception Requirements

### 12.1 P0

| Case | Required behavior |
|---|---|
| Fewer than 8 players | Explain minimum/available modes clearly; do not silently generate an invalid four-round activity |
| Blank name | Block submission and focus/show the field error |
| App restart | Restore last valid state or show a recoverable reset option |
| Activity reset | Require clear confirmation; never silently delete active data |
| Rotation generation failure | Show actionable error and preserve roster/grouping state |
| Save failure | Tell user whether data is saved, retry or export/recover if possible |
| Malformed local snapshot | Reject unsafe snapshot, preserve backup if available, show recovery path |
| Disabled action | Explain exactly which prerequisite is missing |

### 12.2 P1

- Duplicate names with a clear policy and optional disambiguation.
- Mid-activity player departure and replacement policy.
- Background/resume messaging.
- Network failure and reconnect messaging if cloud features are enabled.
- Database failure retry and conflict resolution if cloud features are enabled.
- Duplicate feedback submission handling.

### 12.3 P2

- Multi-device concurrent editing conflicts.
- Advanced organizer handoff.
- Cross-site recovery and audit tooling.

---

## 13. Android Release Plan

### Current known configuration

- App name: `PickleSmart`.
- Android package source: `com.app.picklesmart`.
- Expo SDK: 54.
- App version source: `0.1.0`.
- Adaptive icon and splash assets are configured.
- `POST_NOTIFICATIONS` is declared.
- EAS project ID is configured.

### Required sequence

1. Freeze a release source commit.
2. Define production version and Android `versionCode`.
3. Confirm production EAS profile in `eas.json`.
4. Confirm environment variables and API URL are production-safe.
5. Verify no service-role or private key is in the client bundle.
6. Create signed production AAB.
7. Install on clean Android device.
8. Run fresh-install, restart, offline and core lifecycle smoke tests.
9. Upload to Play internal testing.
10. Run internal and closed testing tracks.
11. Submit production listing only after policy materials are complete.

### Current status

**NOT READY.** A production signed AAB, signing configuration, versionCode and Play Console acceptance were not verified in this phase.

---

## 14. iOS Release Plan

### Required sequence

1. Freeze a release source commit.
2. Define iOS build number and production version.
3. Verify bundle identifier and Apple Developer team.
4. Verify signing certificates/profiles through EAS.
5. Review Info.plist permission and privacy strings.
6. Create production archive.
7. Upload to TestFlight.
8. Install on a clean supported iPhone/iPad.
9. Run fresh-install, restart, offline and core lifecycle smoke tests.
10. Complete App Privacy, age rating, support URL and review notes.
11. Submit App Store review.

### Current status

**NOT READY.** Apple signing, production build, TestFlight and App Store metadata were not verified in this phase.

---

## 15. Store Content Checklist

### Google Play

- [ ] App name: PickleSmart
- [ ] Store icon in required dimensions
- [ ] Phone screenshots
- [ ] Feature graphic
- [ ] Short description
- [ ] Full description
- [ ] Privacy policy URL
- [ ] Data Safety answers
- [ ] Content rating
- [ ] Target audience declaration
- [ ] Signed production AAB
- [ ] Internal testing track
- [ ] Closed testing track
- [ ] Production release notes

### Apple App Store

- [ ] App name
- [ ] Subtitle
- [ ] Description
- [ ] Keywords
- [ ] iPhone/iPad screenshots as applicable
- [ ] App icon
- [ ] Privacy policy URL
- [ ] App Privacy answers
- [ ] Age rating
- [ ] Support URL
- [ ] Review notes
- [ ] TestFlight build
- [ ] Production build

No fictional business claims, user counts, privacy claims or research validation claims should be added before they are verified.

---

## 16. V1 Definition of Done

V1 is complete only when all criteria below are evidenced against a known production source commit and release artifact:

1. Fresh install launches on supported Android.
2. Fresh install launches on supported iOS.
3. A new user understands the basic flow without developer assistance.
4. A user can add a player.
5. A user can complete check-in.
6. A formal roster can be confirmed.
7. 8 players can start rotation.
8. 9–16 players can complete the documented rotation modes.
9. Four rounds can be completed.
10. Rest logic is correct and visible.
11. Activity can be completed.
12. Activity state is saved and restored safely.
13. App restart does not unexpectedly lose core data.
14. User can see a clear activity result.
15. User can provide optional feedback without blocking completion.
16. Production build succeeds.
17. Android AAB succeeds, installs and passes smoke test.
18. iOS production build succeeds, installs through TestFlight and passes smoke test.
19. Basic privacy and security checks pass.
20. No development-only blocker remains in the release path.
21. Core flow has reproducible automated or documented acceptance evidence.
22. Store listing, privacy, data safety and support materials are complete.

---

## 17. Implementation Order

### Step 0 — Decision lock

- **Task:** approve local-first P0 contract, no required account, research optional.
- **Dependency:** product owner decision.
- **Expected result:** no contradictory product or store claims.
- **Acceptance:** this specification approved and scope frozen.

### Step 1 — P0 core product hardening

- **Task:** close first-run UX, activity entry, empty/loading/error states, reset and disabled-action explanations.
- **Dependency:** Step 0.
- **Expected result:** one clear end-to-end ordinary activity.
- **Acceptance:** browser and native smoke flows pass for 8–16 player scenarios as applicable.

### Step 2 — Persistence and recovery

- **Task:** version local snapshots, validate restore, preserve last valid state, handle corruption and reset safely.
- **Dependency:** stable P0 state transitions.
- **Expected result:** restart-safe local-first activity.
- **Acceptance:** restart/background/force-close/malformed-state matrix passes.

### Step 3 — P1 UX and accessibility

- **Task:** onboarding, history/result polish, feedback, accessibility and recovery improvements.
- **Dependency:** Steps 1–2.
- **Expected result:** approachable product for non-developer users.
- **Acceptance:** accessibility and usability checklist passes without core regression.

### Step 4 — Release configuration

- **Task:** production versioning, versionCode/build number, EAS profiles, environment review and secret scan.
- **Dependency:** stable product behavior.
- **Expected result:** reproducible release configuration.
- **Acceptance:** resolved Expo config and release preflight pass.

### Step 5 — Android release build

- **Task:** signed AAB, clean-device install, internal testing.
- **Dependency:** Step 4 and store materials.
- **Expected result:** Android release candidate.
- **Acceptance:** AAB install/launch/core lifecycle smoke passes.

### Step 6 — Android store

- **Task:** Play listing, Data Safety, ratings, internal/closed testing and production submission.
- **Dependency:** Step 5.
- **Expected result:** Play submission-ready package.
- **Acceptance:** testing track accepted and no release blocker remains.

### Step 7 — iOS release build

- **Task:** signing, archive, TestFlight and device smoke.
- **Dependency:** Step 4 and Apple account access.
- **Expected result:** iOS release candidate.
- **Acceptance:** TestFlight install and core lifecycle smoke passes.

### Step 8 — iOS store

- **Task:** App Store listing, App Privacy, age rating, support URL and review notes.
- **Dependency:** Step 7.
- **Expected result:** App Store submission-ready package.
- **Acceptance:** review submission package complete.

### Step 9 — Post-launch

- **Task:** crash/support monitoring, release rollback, privacy incident process and feedback triage.
- **Dependency:** store release.
- **Expected result:** safe operation after launch.
- **Acceptance:** operational runbook exists and is testable.

### Step 10 — Research expansion

- **Task:** Supabase research runtime, formal consent/identity, feedback submission constraints, exports and AFS research decisions.
- **Dependency:** separate researcher authorization and product stability.
- **Expected result:** formal research-ready system without destabilizing V1.
- **Acceptance:** separate research acceptance specification passes.

---

## 18. Post-V1 Roadmap

### Post-V1 product

- Optional account and cloud sync.
- Activity history across devices.
- Club/venue roles.
- Organizer handoff.
- Better reporting and sharing.
- Advanced accessibility and localization.

### Future research

- Supabase-backed research activities and participants.
- Consent and participant identity controls.
- Opaque token lifecycle and database duplicate constraints.
- Questionnaire versioning and formal feedback storage.
- Research exports and statistical analysis pipeline.
- AFS threshold decisions for R02/R03/R08/R09.
- Future doctoral longitudinal and cross-site analysis.

### Explicitly not now

- Complex social network.
- Chat or real-time messaging.
- Paid membership.
- Complex rankings.
- AI coach.
- Full research platform.
- Full AFS v1.
- Doctoral research functions.

---

## 19. Phase 0 Decision Summary

| Decision | Locked result |
|---|---|
| V1 product focus | Ordinary community activity completion |
| Core architecture | Local-first with persistence adapter boundary |
| Required login | No required login in P0 |
| Cloud sync | Future/optional; not promised by current P0 |
| Supabase | Plan only; no migration or runtime wiring in this phase |
| Research QR/feedback | Optional hook; never blocks ordinary activity |
| RPE | Retained as activity data feature |
| AFS | Retained, modular, thresholds pending |
| Grouping/rotation | Preserve existing algorithms and 8–16 support |
| Store submission | Blocked until release, privacy and store evidence are complete |
| Next implementation focus | P0 hardening → persistence/recovery → release engineering |

---

## 20. Safety and Change Boundary

This specification phase performed no product implementation.

- App source changed: **NO**
- AFS changed: **NO**
- Grouping changed: **NO**
- Rotation changed: **NO**
- RPE changed: **NO**
- Tests changed: **NO**
- Supabase changed: **NO**
- Schema changed: **NO**
- Migration executed: **NO**
- Login created: **NO**
- Production backend created: **NO**
- Git commit: **NO**
- Git push: **NO**

**V1 IMPLEMENTATION SPECIFICATION COMPLETE**  
**NO APP CODE CHANGED**  
**NO SUPABASE CHANGED**  
**NO MIGRATION EXECUTED**  
**NO THRESHOLD FROZEN**  
**NO GIT COMMIT/PUSH**
