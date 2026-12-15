# Master's Thesis → Future Doctoral Research Framework v0.1

## Document Status

| Item | Status |
|---|---|
| Document type | LONG-TERM RESEARCH ARCHITECTURE |
| Version | v0.1 |
| Current repository branch | `main` |
| Current HEAD | `4dc60d48060918cff3c35370559eb1ad11f47181` |
| Master research status | FOUNDATION STUDY |
| Future doctoral title | PENDING |
| Future doctoral research questions | PENDING |
| Future doctoral method | PENDING |
| Future doctoral sites | PENDING |
| Future doctoral sample | PENDING |
| Formal threshold freeze | NONE |

> 本文件不是博士論文計畫書，也不是博士研究題目的確認書。它是將目前碩士研究視為研究基礎，並整理未來可能延伸方向的長期研究架構文件。

## 1. Research Program Positioning

目前研究不應只被理解為一次性的 App 開發專案，而應被定位為一個可持續發展的：

```text
LONG-TERM RESEARCH PROGRAM
```

暫定研究主軸為：

> 智慧分組、智慧輪轉排程與匹克球活動體驗／負荷／執行品質之研究

這是研究架構描述，不是博士論文題目的凍結。博士階段的正式題目、研究問題、研究方法、研究場域與樣本均維持：

```text
PENDING
```

### 1.1 Continuity model

```text
Master's Thesis
        ↓
Research Foundation
        ↓
Future Doctoral Research
        ↓
Long-term Research Program
```

其核心意義是：

> 碩士階段建立可重複的研究流程、資料結構、問卷工具、活動資料與初步客觀指標；博士階段再依研究倫理、研究問題、資料規模與理論需求進一步擴充、驗證與建模。

### 1.2 Scope boundary

本文件不宣稱：

- 已建立完整博士研究模型。
- 已確定博士研究方向或題目。
- 已證明 AFS 有效。
- 已證明 AFS 能預測滿意度。
- 已證明智慧輪轉能提升滿意度。
- 已證明 RPE 與滿意度具有因果關係。

本文件只使用以下狀態詞：

- Foundation
- Candidate
- Potential
- Pending
- Requires Validation
- Future Research

## 2. Master's Thesis as Foundation Study

目前碩士研究定位為：

```text
FOUNDATION STUDY
```

研究目的不是一次完成所有智慧運動科學問題，而是建立後續研究可以使用的基礎。

### 2.1 Master-stage foundation components

碩士階段可建立或整理下列基礎：

1. 智慧分組概念。
2. 智慧輪轉排程概念。
3. 社區匹克球活動流程。
4. 活動資料蒐集架構。
5. 滿意度問卷工具。
6. RPE 活動資料。
7. AFS v0.1 候選客觀指標。
8. 初步研究模型。
9. 初步資料分析方法。
10. 系統應用場域與可重複研究流程。

碩士研究不應被描述成已完成完整的智慧運動科學模型。較適當的說法是：

> 本研究建立社區匹克球智慧分組與輪轉活動的研究基礎，並整理活動回饋、負荷資料與候選客觀執行指標，供後續研究驗證與延伸。

### 2.2 Master-stage possible focus

目前碩士研究焦點可描述為：

> 智慧分組與輪轉排程活動之應用及參與者滿意度

這個描述保留滿意度問卷作為主要研究測量方向，也保留活動資料與 AFS 候選指標的輔助位置。

## 3. Existing AFS Documents and Relationship

本文件不取代現有 AFS specification，只建立長期研究架構。相關文件如下：

1. [AFS v0.1 R02/R03/R08 Research Specification Decision](./AFS-v0.1-R02-R03-R08-Research-Specification-Decision.md)
2. [AFS v0.1 × Master's Thesis Research Alignment Report](./AFS-v0.1-Masters-Thesis-Research-Alignment-Report.md)
3. `R09-SPEC-DECISION-v0.1`：目前保存於研究文件位置，記錄 R09 的研究規格決策狀態。

### 3.1 Status preserved from AFS specification

- R02：`PENDING`
- R03：`PENDING`
- R08：`PENDING`
- R08 threshold：`PENDING`
- R09：`RESEARCH SPECIFICATION PENDING`
- R09 formal denominator：`PENDING`
- Opportunity Set：`NOT ESTABLISHED`
- Team/Side metadata：`INCOMPLETE`

AFS 公式與資料狀態也維持原規格：

```text
AFS = PASS / Evaluated × 100
Evaluated = PASS + FAIL
```

- `NOT_EVALUATED` 不進 denominator。
- `NOT_AVAILABLE` 不等於 `FAIL`。
- 核心活動資料缺失時，AFS 為 `NOT_AVAILABLE`、score 為 `null`。

## 4. Master → Future Doctoral Research Architecture

```text
MASTER'S THESIS
        │
        ↓
FOUNDATION STUDY
        │
        ├── Smart Grouping
        ├── Smart Rotation
        ├── Activity Data
        ├── RPE
        ├── Satisfaction
        └── AFS v0.1
        │
        ↓
RESEARCH VALIDATION
        │
        ↓
FUTURE DOCTORAL RESEARCH
        │
        ├── Algorithm Optimization
        ├── Activity Load Analysis
        ├── Fairness Analysis
        ├── AFS Model Evolution
        ├── Longitudinal Data
        ├── Multi-site Validation
        └── Intelligent Sports Decision Models
```

圖中博士階段內容全部屬於 `POTENTIAL` 或 `FUTURE RESEARCH`，不表示已確定的博士研究計畫。

## 5. Potential Future Doctoral Research Directions

以下方向均標示為：

```text
POTENTIAL RESEARCH DIRECTIONS
```

### A. 智慧分組演算法最佳化

**與碩士研究的連續性**

以碩士階段的智慧分組流程、參與者特徵與分組結果為基礎，進一步研究不同分組目標或限制條件。

**可能新增資料**

- 更完整的 player profile。
- 分組輸入與輸出版本。
- skill、gender、experience 等研究者正式核定的變項。
- 多次活動的分組結果。
- 人工或其他演算法的比較結果。

**可能方法**

- 演算法評估。
- 多目標最佳化。
- simulation。
- 實驗或準實驗比較。

**目前限制**

目前尚未決定博士研究問題、比較基準、評估函數與樣本規模。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### B. 智慧輪轉排程公平性

**與碩士研究的連續性**

延續四輪輪轉、休息安排、partner／opponent relationship 與人數結構資料。

**可能新增資料**

- 更長期的活動紀錄。
- 明確的公平性 operational definition。
- 可比較的 baseline schedule。
- team／side metadata。
- 不同 participant count 與 court structure 的完整資料。

**可能方法**

- 公平性指標比較。
- 分層分析。
- 約束最佳化。
- schedule simulation。

**目前限制**

目前 R08、R09 的研究定義與 threshold 尚未凍結，不能把現有指標直接宣稱為完整公平性模型。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### C. 活動負荷與參與者體驗

**與碩士研究的連續性**

延續 RPE 活動資料與活動後滿意度問卷，將客觀活動條件與主觀體驗放在同一研究架構中。

**可能新增資料**

- 多次活動的 RPE。
- 活動時間、上場時間或其他正式核定的負荷資料。
- 問卷構面與版本。
- participant-level repeated observations。

**可能方法**

- 描述性與關聯分析。
- 重複測量分析。
- 多層次或縱貫分析的候選方法。

**目前限制**

目前不應宣稱 RPE 與滿意度有因果關係；R02、R03 threshold／interval 仍 pending。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### D. AFS 客觀活動執行品質模型

**與碩士研究的連續性**

以 AFS v0.1 作為 candidate objective activity execution indicator，延續 12 Rules、Data Completeness Gate 與 activity snapshot。

**可能新增資料**

- 正式研究收案資料。
- 各 Rule 的驗證資料。
- 跨活動與跨場域資料。
- 缺失資料與流程偏差記錄。
- 研究者核定的外部比較指標。

**可能方法**

- Rule-level descriptive validation。
- reliability／validity 研究。
- threshold sensitivity 與 calibration。
- 跨場域與跨人數結構比較。

**目前限制**

AFS v1.x、v2.x 的正式公式與新規則尚未設計，也不得在本階段自行增加正式 Rule。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### E. 使用者滿意度與系統行為資料

**與碩士研究的連續性**

以滿意度問卷作為主要主觀活動回饋資料，並與 grouping、rotation、completion 等活動資料並列。

**可能新增資料**

- 更完整的 usability、engagement、perceived fairness、activity experience 與 continued participation intention 資料。
- 問卷版本與構面歷史。
- 多次活動與 participant linkage。

**可能方法**

- 問卷信度／效度。
- 關聯分析。
- 重複測量或縱貫研究。

**目前限制**

這些博士構念目前都是 potential future constructs，不應直接加入碩士問卷，也不表示已確定要測量。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### F. 長期活動資料分析

**與碩士研究的連續性**

以碩士階段建立的活動資料結構與可重複流程作為 longitudinal data 的基礎。

**可能新增資料**

- repeated participation。
- session history。
- activity date、site、condition 等正式研究欄位。
- participant-level longitudinal linkage。

**可能方法**

- longitudinal descriptive analysis。
- repeated measures。
- trajectory analysis 的候選方法。

**目前限制**

長期 linkage 必須先經過研究倫理與資料治理決策，目前 cross-batch identity correlation restriction 不得自行解除。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### G. 不同參與人數／球場結構的排程模型

**與碩士研究的連續性**

延續 8–11 人使用 2 courts、12–16 人使用 3 courts、四輪活動的產品結構。

**可能新增資料**

- 更廣泛 participant count。
- court availability。
- legal schedule space 或 simulation output。
- rest與上場機會的正式研究指標。

**可能方法**

- 分層分析。
- simulation。
- schedule optimization。
- constraint modelling。

**目前限制**

目前 participant count 與 court structure 具有結構性綁定，R08／R09 指標可能受到 denominator 與 opportunity exposure 影響。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### H. 匹克球活動中的動態負荷分析

**與碩士研究的連續性**

以 RPE 與活動輪次、休息、上場資料為基礎，探索不同活動結構下的負荷分布。

**可能新增資料**

- 每輪或每段活動的負荷資料。
- activity duration。
- 更細緻的 exposure data。
- 其他經研究倫理核准的負荷測量。

**可能方法**

- repeated measures。
- time-varying analysis。
- 動態描述與模型化。

**目前限制**

目前只有已核定或已存在的活動資料可作為基礎，不能自行增加未經研究決策的感測器或生理資料。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### I. 跨場域／跨社區驗證

**與碩士研究的連續性**

延續社區活動流程與研究資料結構，評估不同場域下的可重複性與外部適用性。

**可能新增資料**

- site-level metadata。
- 多場域活動資料。
- 不同社區的 participant profile。
- 各場域流程偏差與 implementation record。

**可能方法**

- multi-site comparison。
- hierarchical／multilevel analysis 的候選方法。
- implementation evaluation。

**目前限制**

博士場域與樣本尚未確定；site、condition、session 等正式研究設計仍需研究者決策。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

### J. 智慧運動系統之決策模型

**與碩士研究的連續性**

以 grouping、rotation、activity data、AFS candidate indicators 與 participant experience 為基礎，探索系統決策支援。

**可能新增資料**

- 決策輸入與輸出歷史。
- 演算法版本。
- 人工覆寫與操作原因。
- outcome 與 implementation data。

**可能方法**

- decision modelling。
- optimization。
- predictive modelling 的候選方法。
- human-in-the-loop evaluation。

**目前限制**

不能在目前階段宣稱可預測滿意度、負荷或活動成功，也不能未經研究設計建立自動決策模型。

**未來研究狀態**

`POTENTIAL / FUTURE RESEARCH`

## 6. Research Data Evolution

### 6.1 Master Stage

碩士階段資料可包括：

- participant profile
- participant count
- court count
- grouping
- rotation
- rest
- round completion
- RPE
- satisfaction
- AFS candidate indicators

這些資料的正式必要性、研究欄位與保存方式仍應依研究倫理、問卷與正式研究設計確認。

### 6.2 Doctoral Stage — Potential only

博士階段可能擴充：

- longitudinal activity data
- repeated participation
- richer player interaction data
- partner／opponent network
- dynamic load indicators
- activity-level AFS
- participant-level indicators
- multi-session comparison
- cross-site comparison

以上全部標示為：

```text
POTENTIAL
```

不得視為已確定的博士資料需求。

## 7. Satisfaction Questionnaire: Long-term Role

### Master Stage

目前滿意度是主要主觀活動回饋資料之一，並可與活動執行資料並列。

### Doctoral Potential Constructs

博士階段未來可能研究：

- satisfaction
- usability
- engagement
- perceived fairness
- activity experience
- continued participation intention

這些都是：

```text
POTENTIAL FUTURE CONSTRUCTS
```

不得在本階段直接加入碩士問卷，也不得暗示研究者已決定要測量全部構念。

## 8. RPE: Long-term Role

目前定位維持不變：

- RPE 不作為主要滿意度問卷。
- RPE 可作為 activity load data。
- RPE 可作為 R02 candidate input。
- RPE 可作為 R03 candidate input。

### Potential future model

```text
RPE
  ↓
activity structure
  ↓
rotation
  ↓
load distribution
  ↓
participant experience
```

這只是：

```text
POTENTIAL FUTURE RESEARCH MODEL
```

不能宣稱其中存在因果關係。

## 9. AFS Research Evolution

### Master Stage

```text
AFS v0.1
    ↓
candidate objective activity execution indicator
```

目前狀態：

- R02：`PENDING`
- R03：`PENDING`
- R08：`PENDING`
- R09：`PENDING`

AFS v0.1 可以作為碩士階段的候選客觀活動執行指標與研究資料整理框架，但不應被描述為已完成驗證的客觀量表或完整運動科學模型。

### Doctoral potential

未來可能存在：

- AFS v1.x
- AFS v2.x

可能擴充的研究構念包括：

- load adaptation
- rotation fairness
- partner diversity
- opponent diversity
- activity completion
- system execution quality
- longitudinal comparison

本文件不設計 AFS v1.x／v2.x 正式公式，不增加正式 Rule，也不凍結任何 threshold。

## 10. Master → Doctoral Research Questions

### Stage comparison

| Stage | Research focus | Data | Method | Status |
|---|---|---|---|---|
| Master | 智慧分組與輪轉排程活動之應用及參與者滿意度 | 活動資料、問卷、RPE、AFS candidate indicators | Quantitative research、問卷與描述性活動資料分析 | FOUNDATION |
| Doctoral | 智慧分組、輪轉、公平性、負荷、體驗或跨場域模型的可能延伸 | Longitudinal、multi-site、network、dynamic activity data | Potential methods include repeated measures、optimization、network analysis、predictive modelling | POTENTIAL / PENDING |

### Potential Research Questions

以下問題全部標示為：

```text
POTENTIAL
```

- 如何提升智慧分組公平性？
- 如何最佳化輪轉排程？
- 如何量化活動執行品質？
- 活動負荷與使用者體驗之間有何關聯？
- 不同參與人數與球場結構如何影響排程品質？
- 如何建立跨場域可驗證的智慧運動排程模型？
- 如何在不同活動條件下描述 partner／opponent exposure？
- 如何建立可重複、可驗證且符合研究倫理的長期活動資料？
- 如何評估系統客觀執行指標與參與者主觀回饋的並列關係？

這些問題不是已確定的博士題目，也不是目前研究必須立即回答的問題。

## 11. Research Method Evolution

### Master Stage

目前可描述為：

```text
QUANTITATIVE RESEARCH
```

可能包含：

- questionnaire
- descriptive statistics
- reliability
- validity
- activity data
- AFS candidate indicators

若正式納入 AFS，第三章仍需補足其操作型定義、資料來源、Rule status、缺失資料與分析角色。

### Doctoral Stage — Potential

可能的方法方向包括：

- larger sample
- longitudinal design
- multi-site design
- algorithm evaluation
- repeated measures
- network analysis
- predictive modelling
- optimization

博士最終方法維持：

```text
PENDING
```

## 12. Thesis and Doctoral Research Relationship

碩士論文不是博士論文的縮小版，而是：

> 建立博士研究可以延伸使用的研究基礎。

### Master stage should establish

- 可重複研究流程。
- 基本資料結構。
- 問卷工具。
- 活動資料架構。
- 初步客觀指標。
- 初步研究結果。

### Doctoral stage may further

- 擴大樣本。
- 延長資料收集。
- 擴大研究場域。
- 優化模型。
- 驗證模型。
- 建立更完整理論架構。

這個連續性不代表博士研究必然沿用所有碩士變項，也不代表碩士階段必須提前完成博士研究所需的全部資料。

## 13. Research Ethics and Data Governance

### 13.1 Master stage direction

碩士階段的研究資料治理方向包括：

- informed consent
- participant privacy
- research ID
- participant code hash
- batch-scoped identity

目前已鎖定的研究身份策略必須原樣保留：

```text
PARTICIPANT_ID_STRATEGY = BATCH_SCOPED
PARTICIPANT_CODE = VALIDATION_ONLY
participant_code_hash = REQUIRED
cross-batch identity correlation = DISABLED
```

本文件不修改上述策略，也不解除跨 batch identity correlation restriction。

### 13.2 Doctoral potential governance

博士階段若需要：

- longitudinal participant linkage
- repeated participation
- multi-site data governance

則標示為：

```text
REQUIRES FUTURE RESEARCH ETHICS / DATA GOVERNANCE DECISION
```

不能現在自行把 batch-scoped identity 改成 global identity，也不能為了博士延伸而自行建立跨批次追蹤。

## 14. Research Roadmap

### Phase 1 — Master Research Foundation

建立：

- 可重複活動流程。
- 問卷工具。
- 基本活動資料結構。
- RPE 活動資料定位。
- AFS v0.1 candidate indicators。
- 初步研究模型與文件。

### Phase 2 — Formal Research Validation

可能包括：

- 研究方法確認。
- 問卷與資料收集流程確認。
- 研究樣本與場域確認。
- AFS candidate indicators 的資料品質與可行性驗證。

### Phase 3 — AFS v0.1 Implementation

只有在研究規格決定、研究者授權與實作範圍確認後，才可評估正式 implementation。R02／R03／R08／R09 的 pending 項目不得被默認凍結。

### Phase 4 — Real-world Research Dataset

建立正式研究資料後，才可檢視：

- 問卷回收品質。
- 活動資料完整性。
- AFS rule distribution。
- participant count／court structure 的實際影響。

### Phase 5 — Master Thesis Analysis

依正式研究設計與資料品質進行碩士論文分析。不能把尚未驗證的 AFS threshold 或博士潛在構念寫成正式結果。

### Phase 6 — Future Doctoral Expansion

擴充方向可能包括縱貫資料、較大樣本、模型驗證或更多研究問題；全部屬於 `FUTURE RESEARCH`。

### Phase 7 — Multi-site / Longitudinal Validation

可能研究跨社區、跨場域與多次參與，但需先完成研究倫理、資料治理與研究設計決策。

### Phase 8 — Advanced Intelligent Sports Research

可能進一步探討智慧運動決策模型、最佳化或預測模型；不代表目前已確定博士研究方向。

> Phase 6–8 均屬未來研究規劃。

## 15. Long-term Research Gaps

### 15.1 Master-stage gaps

- R02 threshold pending。
- R03 formal interval pending。
- R08 operational definition pending。
- R08 threshold pending。
- R09 operational definition／denominator pending。
- Data Completeness Gate 需要正式研究資料驗證。
- 正式滿意度問卷整合尚待完成。
- 正式研究樣本與場域驗證尚待完成。
- AFS 與滿意度的研究角色尚需研究者決策。

### 15.2 Doctoral-stage potential gaps

- 跨活動長期 linkage 的研究倫理與資料治理。
- 多場域資料的可比性。
- 更完整 partner／opponent network。
- 動態負荷資料。
- AFS model validity、reliability、calibration。
- 不同 participant count／court structure 的外部效度。
- 演算法最佳化與公平性正式定義。

以上博士缺口都是 `POTENTIAL / FUTURE / REQUIRES VALIDATION`，不是目前需立即實作的項目。

## 16. Final Framework Status

目前最適當的長期研究定位是：

```text
Master's Thesis = Foundation Study
AFS v0.1 = Candidate Objective Activity Execution Indicator
Future Doctoral Research = Potential Extension, Not Yet Defined
Long-term Research Program = Research Architecture
```

目前沒有正式凍結：

- 博士論文題目。
- 博士研究問題。
- 博士研究方法。
- 博士研究場域。
- 博士研究樣本。
- R02 threshold。
- R03 interval。
- R08 definition。
- R08 threshold。
- R09 formal definition、denominator 或 threshold。

## 17. Scope and Safety Confirmation

- App source：UNCHANGED
- `lib/afs.ts`：UNCHANGED
- Grouping：UNCHANGED
- Rotation：UNCHANGED
- RPE logic：UNCHANGED
- Tests：UNCHANGED
- Supabase：NOT TOUCHED
- Migration：NOT EXECUTED
- Database schema：UNCHANGED
- AFS R02 threshold：NOT FROZEN
- AFS R03 interval：NOT FROZEN
- AFS R08 definition：NOT FROZEN
- AFS R08 threshold：NOT FROZEN
- R09：NOT REDEFINED
- Formal research data：NOT CREATED
- Git commit：NOT CREATED
- Git push：NOT EXECUTED

```text
LONG-TERM RESEARCH FRAMEWORK DOCUMENTATION ONLY
MASTER → FUTURE DOCTORAL RESEARCH
NO APP CODE CHANGED
NO AFS CODE CHANGED
NO SUPABASE CHANGED
NO MIGRATION EXECUTED
NO THRESHOLD FROZEN
NO GIT COMMIT/PUSH
```
