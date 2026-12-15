# AFS v0.1 R02/R03/R08 Research Specification Decision

## Document Status

| Item | Status |
|---|---|
| Document type | RESEARCH SPECIFICATION BASELINE |
| Version | AFS v0.1 |
| Date | 2026-10-03 |
| Current repository branch | `main` |
| Current HEAD | `4dc60d48060918cff3c35370559eb1ad11f47181` |
| Formal threshold freeze | **None** |
| Scope | Research specification documentation only |

> 本文件整理既有 AFS v0.1 分析與研究者待決事項；不選定、不凍結任何正式 threshold，也不改變現有程式、測試、資料庫或計算公式。

## 1. Executive Summary

目前 R02、R03、R08 均具備可供研究討論的 operational candidate，但尚未完成正式研究規格決策：

- **R02 threshold = PENDING**
- **R03 formal interval = PENDING**
- **R08 operational definition = PENDING**
- **R08 threshold = PENDING**
- **R09 = RESEARCH SPECIFICATION PENDING**，沿用 `R09-SPEC-DECISION-v0.1`，本文件不重新定義 R09。

既有 sensitivity analysis 使用 81 組 deterministic activities，涵蓋 8–16 人、每種人數 9 種情境。結果只能作為 threshold sensitivity evidence，不能解讀為正式研究 threshold validation，也不能宣稱任何候選 threshold 已被研究證明。

## 2. Current Implementation and Safety Baseline

### 2.1 Current source status

目前 `lib/afs.ts` 已具備 12 條 Rule 的三態輸出：

- `PASS`
- `FAIL`
- `NOT_EVALUATED`

AFS 計算使用：

```text
AFS = PASS / Evaluated × 100
Evaluated = PASS + FAIL
NOT_EVALUATED 不進入 denominator
```

當所有規則均未評估，或活動不屬於正式 8–16 人範圍時，`afsScore = null`，活動狀態為 `NOT_AVAILABLE`。

### 2.2 Data Completeness Gate

正式活動的核心資料包括：

1. formal participant roster
2. RPE
3. grouping
4. four-round rotation schedule
5. round 1 completion
6. round 2 completion
7. round 3 completion
8. round 4 completion
9. activity completion

若核心資料缺失：

```text
AFS = NOT_AVAILABLE
AFS Score = null
```

重要區分：

- `NOT_AVAILABLE` **不等於** `FAIL`
- Rule-level `NOT_EVALUATED` 與 activity-level `NOT_AVAILABLE` 必須分開
- 例如 R02 threshold pending 時，R02 可為 `NOT_EVALUATED`；但 RPE 完全缺失時，整場活動依 Gate 為 `NOT_AVAILABLE`

本文件不修改 Data Completeness Gate。

## 3. Research Specification Status Summary

| Rule | Current Construct | Current Status | Threshold / Interval | Main Issue |
|---|---|---|---|---|
| R02 | Individual RPE Load Adaptation | PENDING | PENDING | denominator、missing RPE、threshold |
| R03 | Overall Activity Load Adaptation | PENDING | PENDING | Median / interval / missing RPE |
| R08 | Partner Diversity / Repetition | PENDING | PENDING | operational definition mismatch |
| R09 | Opponent Diversity / ODR | RESEARCH SPECIFICATION PENDING | PENDING | 沿用 `R09-SPEC-DECISION-v0.1`，不在此重新定義 |

## 4. Rule 02 — Individual RPE Load Adaptation

### 4.1 Candidate construct

目前候選概念為：

> 活動結束後，參與者個人 Borg RPE 11–15 的比例。

現有 `lib/afs.ts` 在完整 RPE 存在時，計算 RPE 11–15 的比例；若未提供 `rpeRule02Threshold`，Rule 02 回傳 `NOT_EVALUATED`，不自行猜測 threshold。

### 4.2 Sensitivity evidence

既有 sensitivity analysis 測試：

- ≥70%
- ≥75%
- ≥80%

在目前 deterministic dataset 中，三種 threshold 沒有產生差異。這只能表示目前資料對候選值不敏感，不能表示 70%、75% 或 80% 已被研究證明。

### 4.3 Decision status

```text
R02 threshold = PENDING
```

尚待研究者決定：

1. RPE 11–15 是否為正式判定區間。
2. 分母是否為所有正式參與者，或僅有效 RPE 回答者。
3. 缺失 RPE 的處理方式。
4. 是否要求最低有效 RPE 回收率。
5. threshold 最終如何透過正式研究資料或方法學確認。
6. 每位參與者是否於每次活動提供一筆 post-activity RPE。

## 5. Rule 03 — Overall Activity Load Adaptation

### 5.1 Candidate construct

目前候選指標為：

> 活動參與者 Borg RPE 的 Median。

既有程式支援 `mean` 或 `median` 方法；在未提供 `overallLoadStatisticMethod` 時，R03 回傳 `NOT_EVALUATED`。

### 5.2 Sensitivity evidence

既有 sensitivity analysis 測試：

- Median 10–16
- Median 11–15
- Median 11–16

三種條件在目前 deterministic dataset 中沒有產生差異。這不是正式區間選擇，也不是研究驗證。

### 5.3 Decision status

```text
R03 formal interval = PENDING
```

尚待研究者決定：

1. 是否正式使用 Median。
2. 是否採用 11–15，或其他區間。
3. 是否改用其他統計量，例如 Mean、Median、IQR 或其他研究方法。
4. 缺失 RPE 的處理方式。
5. 最低有效 RPE 樣本要求。
6. 是否依 participant count / court structure 分層分析。
7. 若使用 Median，是否同時報告 IQR 作為描述性統計，而不把 IQR 自動變成新的判定 Rule。

## 6. Rule 08 — Partner Diversity / Partner Repetition

### 6.1 Operational definition mismatch

目前存在明確的 operational definition mismatch。

既有 sensitivity analysis 使用：

> 每位參與者在四輪活動中遇到的 distinct partner count。

但目前 production AFS source 的 R08 使用：

> partner repeat count / partner repetition control，即依搭檔配對的重複次數與 `partnerRepeatThreshold` 判定。

因此：

> 「至少 3 位不同搭檔」不能直接視為目前 production R08 的正式規則。

兩者測量的構念不同，不能直接混用。

### 6.2 Candidate models

**Model A — Partner Diversity**

- 指標：每位參與者的不同搭檔數量。
- 可能判定：所有參與者是否達到指定 distinct partner threshold。
- 反映構念：搭檔多樣性／接觸廣度。

**Model B — Partner Repetition Control**

- 指標：搭檔重複次數，例如現有 source 的最大 partner repeat count。
- 可能判定：最大重複次數是否不超過指定門檻。
- 反映構念：避免搭檔重複／配對重複控制。

Model A 與 Model B 不是同一個變項的兩種寫法；研究者必須先決定正式構念，再決定 threshold。

### 6.3 Sensitivity evidence

既有分析結果如下：

| Candidate | Result |
|---|---:|
| ≥2 different partners | 31 PASS / 5 FAIL |
| ≥3 different partners | 0 PASS / 36 FAIL |
| ≥4 different partners | 0 PASS / 36 FAIL |

這些結果只能表示目前資料對 R08 threshold 高度敏感，不能把 ≥2、≥3 或 ≥4 解讀為最佳或正式 threshold。

### 6.4 Decision status

```text
R08 operational definition = PENDING
R08 threshold = PENDING
```

尚待研究者決定：

1. 採用 distinct partner count，或 partner repetition control。
2. 正式構念名稱與 operational definition。
3. threshold 及其單位。
4. 是否依 participant count 分層。
5. 如何處理休息造成的可觀察搭檔機會不同。
6. 是否設定可行性約束，避免 threshold 因人數／球場結構而必然失敗。

## 7. Participant Count and Court Structure

目前產品結構為：

| Participant band | Courts | On-court players | Rest structure | Rounds |
|---|---:|---:|---|---:|
| 8–11 | 2 | 8 | 0–3 rest | 4 |
| 12–16 | 3 | 12 | 0–4 rest | 4 |

因此正式研究分析至少應保留：

- participant count
- court count
- on-court count
- rest count
- round number

並考慮 8–11 與 12–16 的分層分析。這是研究設計建議，不代表正式統計方法已經決定。

尤其 R08 會受到 participant pool、court count、rest pattern、four-round exposure 與 deterministic schedule 影響。participant count 與 court structure 在目前設計中互相混淆，不能在沒有進一步研究設計的情況下將差異歸因於演算法品質或 threshold 適切性。

## 8. Sensitivity Analysis Record

### Dataset

- 81 deterministic activities
- 8–16 participants
- 9 scenarios per participant count
- 4 complete-data scenarios per participant count
- 5 missing-core-data scenarios per participant count

### R02

| Candidates | Result |
|---|---|
| 70% / 75% / 80% | 結果相同 |

### R03

| Candidates | Result |
|---|---|
| Median 10–16 / 11–15 / 11–16 | 結果相同 |

### R08

| Candidate | Result |
|---|---:|
| ≥2 different partners | 31 PASS / 5 FAIL |
| ≥3 different partners | 0 PASS / 36 FAIL |
| ≥4 different partners | 0 PASS / 36 FAIL |

> 以上結果是 sensitivity-analysis evidence，不是正式研究 threshold validation。

## 9. R09 Status Preservation

R09 不在本文件重新定義。現行狀態依照：

```text
R09-SPEC-DECISION-v0.1
```

目前：

```text
R09: RESEARCH SPECIFICATION PENDING
R09 threshold: PENDING
Opportunity Set: NOT ESTABLISHED
```

既有研究決策保留：

- Global Pair Coverage：descriptive indicator
- Participant-level Distinct Opponent Count：descriptive indicator
- Formal participant-level ODR：pending
- Opportunity-normalized ODR：pending
- Team/Side metadata：incomplete

本文件不重新定義 R09、不選定 R09 denominator、不選定 R09 threshold，也不改變現有程式。

## 10. AFS Calculation Principles

以下原則保持不變：

```text
AFS = PASS / Evaluated × 100
Evaluated = PASS + FAIL
```

- `NOT_EVALUATED` 不進 denominator。
- `NOT_AVAILABLE` 不等於 `FAIL`。
- 所有規則均未評估時，AFS Score 為 `null`。
- 非正式 8–16 人活動不產生有效 AFS score。
- 本文件不修改公式、不修改 Data Completeness Gate、不修改 12 Rules。

## 11. Research Decisions Pending

### R02

- [ ] RPE range
- [ ] denominator
- [ ] missing-data rule
- [ ] minimum valid response rate
- [ ] threshold
- [ ] 正式研究資料與方法學確認方式

### R03

- [ ] Median vs Mean
- [ ] formal interval
- [ ] missing-data rule
- [ ] minimum valid response
- [ ] 是否報告 IQR
- [ ] participant-count / court-structure stratification

### R08

- [ ] distinct partner vs partner repetition
- [ ] formal construct
- [ ] threshold
- [ ] participant-count stratification
- [ ] feasibility constraint
- [ ] rest-related opportunity handling

### Cross-rule

- [ ] 是否需要正式研究資料後重新校準 AFS thresholds
- [ ] 是否將 8–11 與 12–16 設為獨立研究分析 strata
- [ ] 正式資料收集前，是否需要預先註冊或鎖定統計決策

## 12. Scope and Change Control

本文件建立時的限制與狀態：

- App source：UNCHANGED
- `lib/afs.ts`：UNCHANGED
- `lib/afs-types.ts`：UNCHANGED
- Tests：UNCHANGED
- Grouping：UNCHANGED
- Rotation：UNCHANGED
- RPE logic：UNCHANGED
- Data Completeness Gate：UNCHANGED
- Supabase：NOT TOUCHED
- Migration：NOT EXECUTED
- Database schema：UNCHANGED
- Formal threshold：NONE FROZEN
- Git commit：NOT CREATED
- Git push：NOT EXECUTED

## 13. Final Decision Status

```text
RESEARCH SPECIFICATION DOCUMENTATION ONLY
NO APP CODE CHANGED
NO SUPABASE CHANGED
NO MIGRATION EXECUTED
NO THRESHOLD FROZEN
NO GIT COMMIT/PUSH
```

本文件不授權進入 threshold implementation，也不代表 R02、R03 或 R08 已完成正式研究規格決策。下一步需由研究者完成上述待決事項後，才可另行評估 implementation readiness。
