# AFS v0.1 × Master's Thesis Research Alignment Report

## 1. Executive Summary

本報告是 **READ-ONLY RESEARCH / THESIS METHODOLOGY ALIGNMENT AUDIT**，目的在於檢視 AFS v0.1 如何與目前碩士論文方向對接，不是 AFS 程式實作，也不是正式研究方法凍結。

目前研究方向為：

> 社區匹克球智慧分組與輪轉排程系統之建構與應用研究：以體能負荷與活動後回饋為基礎

已知研究方向背景指出：

- 以滿意度問卷調查作為主要研究測量方向。
- 不要求研究者一定使用自行開發的 App。
- 可以使用一般智慧分組與輪轉排程 App。
- Borg RPE 6–20 不作為主要研究問卷。
- AFS 可作為系統／活動執行層面的客觀指標候選項目。

在此背景下，AFS 可被理解為一組由活動資料計算的**系統／活動執行層面客觀指標候選**；滿意度問卷則是參與者的**主觀評價測量**。兩者可以在研究架構中並列，但本報告不宣稱兩者具有因果關係，也不替研究者選定 AFS 的最終角色。

目前 AFS 的研究限制仍然存在：

- R02 threshold：PENDING
- R03 formal interval：PENDING
- R08 operational definition：PENDING
- R08 threshold：PENDING
- R09 operational definition / denominator：PENDING
- Data Completeness Gate 尚需正式研究資料驗證
- 正式問卷整合與研究樣本驗證尚未完成

## 2. Current AFS Status

### 2.1 Current implementation baseline

目前 `lib/afs.ts` 已有 12 Rules 的三態輸出：

- `PASS`
- `FAIL`
- `NOT_EVALUATED`

AFS 公式維持：

```text
AFS = PASS / Evaluated × 100
Evaluated = PASS + FAIL
```

`NOT_EVALUATED` 不進入 denominator。若核心活動資料缺失，Data Completeness Gate 的既有狀態為：

```text
Core activity data missing
        ↓
AFS = NOT_AVAILABLE
AFS Score = null
```

`NOT_AVAILABLE` 不等於 `FAIL`。

### 2.2 Research specification status

| Item | Current status |
|---|---|
| R02 Individual RPE Load Adaptation | PENDING |
| R02 threshold | PENDING |
| R03 Overall Activity Load Adaptation | PENDING |
| R03 formal interval / statistic decision | PENDING |
| R08 Partner Diversity / Repetition | PENDING |
| R08 operational definition | PENDING |
| R08 threshold | PENDING |
| R09 | RESEARCH SPECIFICATION PENDING |
| R09 formal denominator | PENDING |
| Data Completeness Gate validation with formal observations | PENDING |

R09 依照既有 `R09-SPEC-DECISION-v0.1`，本報告不重新定義 R09。

## 3. AFS Possible Research Roles

以下列出可能角色，不做最佳／最差排名，也不替研究者做最終決定。

### A. AFS 作為主要依變項

**研究意義**

AFS 可被設定為活動或系統執行結果的主要量化結果，例如以每場活動的 AFS score 或各 Rule status 作為主要 outcome。

**所需資料**

- 完整正式 participant roster
- participant count、court count、on-court count、rest count
- grouping 與四輪 rotation schedule
- 每輪完成狀態
- activity completion
- R02、R03、R08、R09 的正式研究定義與 threshold
- 研究期間一致的資料收集規則

**統計需求**

需要先明確定義活動層級分析單位、AFS 缺失處理、threshold、分層變項、樣本數與可能的重複測量結構。若同一參與者參與多次活動，還需要考慮 participant-level clustering。

**與滿意度問卷的關係**

滿意度問卷會成為另一個研究構念或 outcome。若 AFS 是主要依變項，問卷未必是主要 outcome；這將改變目前「滿意度問卷為主要研究測量方向」的研究設計重心。

**對論文設計的影響**

需要在第三章把 AFS 定義為正式主要 outcome，說明 12 Rules、計算單位、缺失資料與統計模型；第四章也必須以 AFS 結果為主要結果呈現。

**目前資料是否足以支持**

**目前不足以正式支持。** R02、R03、R08、R09 仍未完成研究規格決策，且正式研究樣本與問卷整合尚未驗證。

### B. AFS 作為次要客觀結果指標

**研究意義**

AFS 可作為主要滿意度研究之外的 secondary objective outcome，用來描述活動執行品質、排程規則達成程度與系統運作結果。

**所需資料**

需要完整活動資料、可重現的 AFS 計算、participant count／court count／rest structure，以及明確標記 `AVAILABLE`、`NOT_AVAILABLE` 與 Rule-level `NOT_EVALUATED`。

**統計需求**

可先以描述性統計為主，再依研究者決策考慮分層分析或與滿意度結果進行關聯分析。若沒有足夠樣本，不應將 secondary outcome 解讀為確認性結果。

**與滿意度問卷的關係**

滿意度仍可維持主要測量方向，AFS 以客觀活動資料提供補充。兩者可並列報告，但不預設 AFS 會造成滿意度改變。

**對論文設計的影響**

第三章需把 AFS 標示為次要客觀結果指標，清楚說明其探索性或輔助性質；第四章可同時呈現滿意度結果與 AFS 描述結果。

**目前資料是否足以支持**

**可作為候選方向，但尚不足以正式定稿。** 需要先完成研究者對 R02、R03、R08、R09 的決策，以及正式觀察資料驗證。

### C. AFS 作為系統／活動執行品質指標

**研究意義**

AFS 可用來描述系統是否完成預期活動條件，例如參與人數、每輪上場人數、休息安排、四輪完成、分組完整性與活動完成狀態。

**所需資料**

主要依賴系統已產生的活動流程與輪轉資料；但正式研究仍需保留 participant count、court count、on-court count、rest count、round number 與 completion status。

**統計需求**

可使用 Rule-level PASS／FAIL／NOT_EVALUATED、activity-level AVAILABLE／NOT_AVAILABLE、AFS score、各項 operational metrics 的描述性統計。正式比較仍需研究設計決定。

**與滿意度問卷的關係**

滿意度反映參與者的主觀感受；AFS 反映系統／活動執行結果。兩者可以作為不同層次的並列資料來源，不應互相取代。

**對論文設計的影響**

這個角色可讓 AFS 放在系統建構與應用研究的執行品質部分，而不把 AFS 宣稱為參與者心理感受或滿意度的直接測量。

**目前資料是否足以支持**

**最接近目前 AFS 架構的候選角色，但仍需完成正式操作型定義與研究資料驗證。** 這不是最終研究者決策。

### D. AFS 作為描述性指標

**研究意義**

AFS 可只用於描述每場活動的規則達成狀態、排程特徵、RPE 活動資料與執行完整度，不作為正式假設檢定的主要 outcome。

**所需資料**

需要可重現的活動 snapshot、AFS result、Rule status、缺失資料狀態與 participant/court structure metadata。

**統計需求**

以次數、比例、平均數、中位數、範圍、分層摘要與個別 Rule 分布為主；若資料不足，不延伸到因果或效度結論。

**與滿意度問卷的關係**

可與滿意度問卷並列為客觀活動描述與主觀使用者評價兩組資料，不要求兩者一定進行推論性關聯。

**對論文設計的影響**

AFS 可放在活動執行結果或補充分析，不會取代主要滿意度問卷設計；但仍應在第三章交代其資料來源與狀態分類。

**目前資料是否足以支持**

**可支持初步描述性規劃，但正式研究資料與問卷整合仍未完成。**

### E. AFS 作為滿意度問卷之外的輔助資料

**研究意義**

AFS 可作為問卷以外的客觀輔助資料，協助讀者了解受試者是在何種活動執行條件下完成問卷。

**所需資料**

需要把活動層級 AFS 與問卷回收記錄以安全、可追蹤但不過度暴露個資的研究識別方式連結；正式資料模型與跨手機保存方式仍需研究與資料架構決策。

**統計需求**

可以先做活動層級配對與描述性對照；是否做關聯分析、分層比較或重複測量分析，需視樣本數、問卷尺度、研究設計與研究者決策而定。

**與滿意度問卷的關係**

滿意度問卷測量主觀評價；AFS 提供活動執行脈絡。兩者可以共同呈現，但不能僅由同時出現推論因果。

**對論文設計的影響**

可降低 AFS 尚未完成正式 threshold validation 對主要論文設計的依賴，將其定位為輔助資料；但仍需清楚揭露 AFS 的 pending 狀態與限制。

**目前資料是否足以支持**

**可作為候選方向，但正式問卷整合、資料配對與研究樣本驗證尚未完成。**

## 4. AFS × Satisfaction Questionnaire Relationship

### 4.1 Construct distinction

| Construct | 主要測量內容 | 資料性質 |
|---|---|---|
| 滿意度 | 參與者對活動、系統、流程或使用經驗的主觀評價 | 主觀問卷資料 |
| RPE | 參與者對自身活動用力感的回報 | 個人自陳活動資料 |
| AFS | 活動規則、分組、輪轉、負荷候選規則與流程完成狀態 | 系統／活動層級客觀計算資料 |
| Grouping / rotation | 實際分組、搭檔、對手、休息與輪次配置 | 活動執行資料 |
| Activity completion | 四輪與整場活動是否完成 | 流程狀態資料 |

### 4.2 Possible parallel architecture

一個可供研究者討論的架構是：

```text
活動執行資料 ──→ AFS / Rule-level indicators
       │
       └───────→ 活動後滿意度問卷

Participant / Activity / Session metadata ──→ 研究資料整合
```

這個架構只表示兩類資料可以並列保存與分析，不表示：

- AFS 必然造成滿意度變化；
- 滿意度必然反映 AFS；
- AFS 與滿意度之間已存在因果關係。

若未來執行關聯分析，也應明確使用 association／relationship 等描述，避免直接寫成 `AFS → 滿意度` 的因果敘述。

## 5. RPE Role

目前 Borg RPE 6–20 不宜自行改成主要研究問卷構面。可供研究者比較的角色如下：

### A. 完全從研究中移除

- 優點：研究測量聚焦於滿意度問卷。
- 代價：R02、R03 的資料來源消失，AFS 相關負荷資訊無法計算。
- 目前支持度：與現有 AFS R02/R03 架構不一致，需重新決定 AFS 範圍。

### B. 保留作為系統活動資料

- 可保存每位參與者的活動後 RPE，但不將其設定為主要問卷。
- 可作為活動脈絡、描述性資料或安全／負荷觀察資料。
- 與目前研究方向相容，但需明確說明它不是主要研究測量。

### C. 保留作為 AFS R02/R03 的計算資料

- R02 候選使用 RPE 11–15 的比例。
- R03 候選使用整體 RPE 的統計量與研究區間。
- 目前兩者 threshold／interval 仍 PENDING，不能直接作正式研究判定。

### D. 作為研究問卷主要構面

目前研究背景已指出 Borg RPE 6–20 不作為主要研究問卷，因此不應在本階段自行採取此方向。

### Current alignment observation

在不替研究者決策的前提下，現有資料最能支持的討論方向是：**RPE 保留為系統活動資料，並作為 AFS R02/R03 的候選計算資料，但不取代滿意度問卷作為主要研究測量。** 這是對現況的對接分析，不是正式方法凍結。

## 6. 8–11 vs 12–16 Structural Effect

目前結構差異為：

| Participant band | Courts | On-court players | Rest structure | Rounds |
|---|---:|---:|---|---:|
| 8–11 | 2 | 8 | 0–3 rest | 4 |
| 12–16 | 3 | 12 | 0–4 rest | 4 |

這可能影響：

- R08 partner diversity：可觀察搭檔機會、休息造成的 exposure、球場數與 participant pool。
- R09 opponent diversity：對手池、可能配對總數、GPC denominator、court structure 與實際上場機會。
- rest fairness：不同人數下可分配的休息數不同。
- rotation fairness：不同 court band 的排程機會與限制不同。
- AFS：R08、R09、R06、R07 以及整體 evaluated rule composition 可能受結構影響。

### Possible design treatments

以下是可供研究者選擇的分析方式，不是最終決定：

1. **分層分析**
   - 8–11 與 12–16 分開摘要或比較。
   - 需要 participant count、court count、on-court count、rest count、round number。

2. **納入 participant count 作為背景變項**
   - 將實際人數保留在每場活動資料中。
   - 適合在描述性或推論模型中控制／分層，但最終模型需由研究者決定。

3. **納入 court count**
   - 直接記錄每場活動的 court count。
   - 可協助區分 participant count 與球場結構，但目前兩者仍由產品規則綁定，未必能完全分離。

4. **同時保留 participant count、court count、on-court count、rest count**
   - 提供完整活動脈絡。
   - 需要研究資料表與匯出格式明確保留這些欄位。

5. **將 AFS 作為描述性或輔助指標**
   - 若研究者不希望結構差異直接成為主要假設，可限制 AFS 的論文角色，並在限制章節揭露結構影響。

## 7. AFS × Satisfaction Research Data Requirements

| Data | Source | Required? | Research purpose |
|---|---|---|---|
| Participant count | formal roster / activity session | Required | 描述樣本規模、8–11／12–16 分層與結構控制 |
| Court count | activity / rotation configuration | Required | 記錄球場結構與 R08/R09 exposure context |
| On-court count | rotation schedule | Recommended | 描述每輪實際上場人數 |
| RPE | participant post-activity input | Recommended for AFS R02/R03; not primary questionnaire | AFS 候選負荷資料與描述性活動資料 |
| Grouping | grouping result snapshot | Required for AFS / activity execution | 分組完整性與活動執行紀錄 |
| Partner relationship | four-round schedule | Required for R08 candidate analysis | 搭檔多樣性或搭檔重複分析 |
| Opponent relationship | four-round schedule | Recommended; R09 remains pending | 對手多樣性描述資料，不等同正式 ODR |
| Rest count | rotation schedule | Required | 休息公平、結構效果與排程脈絡 |
| Round 1 | round completion / schedule | Required | 四輪完整性與活動流程 |
| Round 2 | round completion / schedule | Required | 四輪完整性與活動流程 |
| Round 3 | round completion / schedule | Required | 四輪完整性與活動流程 |
| Round 4 | round completion / schedule | Required | 四輪完整性與活動流程 |
| Activity completion | activity lifecycle state | Required | Data Completeness Gate 與完成狀態 |
| AFS | derived from activity snapshot | Not yet determined as primary outcome; recommended as candidate auxiliary data | 客觀活動執行指標候選 |
| Satisfaction questionnaire | participant post-activity questionnaire | Required for current main direction | 主要主觀研究測量 |
| Session / site / condition metadata | research protocol / session record | Not yet determined in this audit | 研究活動識別、分層與後續統計 |
| Participant research code | research identity design | Not yet determined in this audit | 跨活動配對與隱私保護 |

> `Required` 表示若要完整支持該研究資料用途，應保留；`Recommended` 表示對 AFS 或輔助分析有價值，但其正式必要性仍需研究者決定；`Not yet determined` 不代表應自行新增或凍結。

## 8. PROPOSED RESEARCH FLOW

以下僅為候選流程，標記為 **PROPOSED RESEARCH FLOW**，不是正式凍結研究方法：

```text
受試者招募
    ↓
研究說明／同意
    ↓
基本資料與研究識別碼
    ↓
建立或確認活動資料（site / session / condition 等依正式研究設計）
    ↓
參與智慧分組與輪轉活動
    ↓
保存 participant count、court、grouping、partner、opponent、rest、round data
    ↓
四輪活動完成
    ↓
活動完成狀態確認
    ↓
RPE / system activity data（若研究者保留 RPE）
    ↓
AFS calculation（若規格已完成；未完成時保留 pending / not available 狀態）
    ↓
活動後滿意度問卷
    ↓
研究資料安全保存與品質檢查
    ↓
描述性／信度／效度／關聯／分層分析（依正式方法決策）
```

## 9. Possible Statistical Analysis

以下僅盤點可能需要的分析，不選擇最終方法。

### A. 描述性統計

可能包括：

- participant count、court count、on-court count、rest count
- 問卷各題與各構面的平均數、中位數、離散程度與分布
- AFS score、Rule-level PASS／FAIL／NOT_EVALUATED
- `AVAILABLE`／`NOT_AVAILABLE` 比例
- RPE 的分布與缺失率
- 8–11 與 12–16 分層摘要

需要資料：完整活動 snapshot、問卷回覆、研究識別碼、缺失資料狀態。

### B. 信度分析

若滿意度問卷包含多題構面，研究者可能需要評估題目內部一致性，例如使用適合該問卷與樣本的信度方法。

需要資料：每位參與者的原始問卷題目回覆、構面定義、問卷版本與有效樣本數。方法需補充文獻與研究者決定。

### C. 效度分析

可能考慮內容效度、構念效度或其他適合的效度證據；不能僅以 AFS 與滿意度相關就宣稱問卷有效。

需要資料：正式問卷題目、理論構面、專家／先導資料或其他研究設計所需資料。**需要補充文獻**，本報告不創造引用。

### D. 滿意度各構面分析

可能分析各構面分數、題目分布、不同活動條件或 participant count band 的描述／比較。

需要資料：問卷版本、題目與構面映射、研究條件、活動與 participant code 關聯。

### E. AFS 描述性分析

可能分析：

- 每場 AFS score
- 12 Rules status distribution
- Rule-level `NOT_EVALUATED`
- activity-level `NOT_AVAILABLE`
- participant count／court count 分層
- R08、R09 的配對與結構性指標

需要資料：完整活動資料、正式 AFS 規格、缺失資料紀錄與版本資訊。

### F. AFS 與滿意度之間的關聯分析

在研究者決定 AFS 正式角色、問卷尺度、樣本數與資料配對方式後，可能考慮關聯性分析。這只能回答資料中的關聯程度，不能直接宣稱：

```text
AFS → 滿意度
```

存在因果關係。

需要資料：同一活動／參與者層級的 AFS 與問卷資料、研究識別碼、缺失狀態、participant count／court count 等背景變項。

### G. 8–11 / 12–16 分層分析

可能將兩個結構 band 分開摘要或比較，並保留 participant count 與 court count。是否使用分層、共變項、交互作用或其他模型，需視正式樣本與研究設計決定。

需要資料：每場 participant count、court count、on-court count、rest count、四輪結果與問卷資料。

## 10. Thesis Chapter Mapping

### 第一章 緒論

可說明研究問題涉及：

- 社區匹克球活動的分組與輪轉執行
- 參與者活動後滿意度
- 系統／活動執行資料的客觀描述

若納入 AFS，應先將其描述為候選客觀活動指標，不應在第一章宣稱已完成驗證或具有因果作用。

### 第二章 文獻探討

可能需要補充：

- 社區匹克球與活動設計相關研究
- 智慧分組／輪轉排程或運動活動管理相關研究
- 滿意度與使用者主觀評價測量相關研究
- 若保留 RPE，需補充 Borg RPE 6–20 的適用性與研究定位
- AFS 12 Rules 所涉及的負荷、輪轉、公平性與執行品質構念文獻

**需要補充文獻。** 本報告不自行創造引用，也不把 AFS v0.1 的 operational rules 說成既有理論的公認標準。

### 第三章 研究方法

若研究者決定納入 AFS，需明確寫出：

- AFS 的研究角色
- AFS 操作型定義
- 12 Rules 與各 Rule status
- R02／R03／R08／R09 的正式研究決策
- Data Completeness Gate
- `NOT_EVALUATED`、`NOT_AVAILABLE`、`FAIL` 的區分
- AFS 計算單位與公式
- participant count／court count 分層或控制方式
- 滿意度問卷版本、構面與回收方式
- 資料配對、隱私與缺失資料處理

目前尚不能將這些項目全部視為完成，因為部分研究規格仍 pending。

### 第四章 結果與討論

在規格完成且有正式資料後，可能呈現：

- 問卷描述、信度／效度結果（若方法與資料支持）
- AFS score 與 12 Rules 分布
- `AVAILABLE`／`NOT_AVAILABLE` 比例
- 8–11／12–16 分層結果
- RPE 與活動執行資料的描述
- AFS 與滿意度的關聯結果（若研究者決定且資料足夠）
- 結構差異、缺失資料與限制

### 第五章 結論與建議

可討論：

- 滿意度問卷所反映的參與者主觀結果
- 系統／活動執行資料的客觀描述
- AFS 作為候選輔助指標的可用性與限制
- 8–11／12–16 結構差異對解讀的影響
- 未來正式 threshold、R09 opportunity model 與資料驗證的研究方向

不能在規格尚未決定時，把候選 threshold 寫成正式結論。

## 11. Research Gaps

### 11.1 已完成或已有基礎

- AFS v0.1 12-rule architecture 已存在於程式。
- Rule-level 三態概念已存在。
- AFS 公式與 `NOT_EVALUATED` denominator 原則已確認。
- Data Completeness Gate 的研究規格已記錄。
- 8–16 人活動結構與四輪活動資料可被描述。
- R08 distinct partner 與 partner repetition mismatch 已被明確揭露。
- R09 已有 `R09-SPEC-DECISION-v0.1`，且正式定義仍 pending。
- R02／R03／R08 sensitivity evidence 已整理。

### 11.2 尚待研究決策

1. R02 threshold。
2. R02 denominator、missing RPE policy、最低有效回收率。
3. R03 是否使用 Median、formal interval、missing RPE policy。
4. R08 distinct partner 或 partner repetition 的正式構念。
5. R08 threshold 與 feasibility constraint。
6. R09 formal operational definition、denominator、opportunity set 與 threshold。
7. AFS 在論文中的正式角色。
8. 8–11／12–16 是否分層，以及 participant count／court count 的分析方式。
9. RPE 是否僅保留為活動資料與 AFS 輸入。

### 11.3 需要正式研究資料驗證

1. R02 threshold 在實際 RPE 分布下是否具有區辨力。
2. R03 統計量與區間的穩定性。
3. R08 在不同人數、球場與輪休結構下的可行性。
4. R09 opportunity set 與 denominator 是否能可靠建立。
5. Data Completeness Gate 的實際缺失率與可執行性。
6. 問卷正式版本的回收、信度與效度證據。
7. 跨活動、跨 session、跨 participant 的資料配對與重複測量處理。
8. AFS 與滿意度是否適合進行關聯性分析。

## 12. Decisions Pending

| Decision area | Status |
|---|---|
| AFS thesis role | Researcher decision required |
| R02 threshold and denominator | PENDING |
| R03 statistic and interval | PENDING |
| R08 operational definition | PENDING |
| R08 threshold | PENDING |
| R09 formal definition / denominator | PENDING |
| RPE role | Researcher decision required; not primary questionnaire by current background |
| Satisfaction questionnaire version and integration | PENDING |
| 8–11 / 12–16 stratification | Researcher decision required |
| Formal sample validation | PENDING |
| Literature support | Needs additional literature |

## 13. Final Alignment Conclusion

本次審查不替研究者選定 AFS 角色。從目前研究方向與資料結構來看，AFS 可以被放置於以下候選位置：

- 次要客觀結果指標
- 系統／活動執行品質指標
- 描述性指標
- 滿意度問卷之外的輔助資料

AFS 若要作為主要依變項，將需要更完整的研究規格、正式 threshold、資料驗證與統計設計，並會提高論文方法章對 AFS 操作型定義與效度證據的要求。

目前不應把 AFS、RPE 或任何候選 threshold 寫成已完成的正式研究測量。滿意度問卷與 AFS 可作為主觀／客觀的並列資料來源，但不得在沒有研究設計與證據的情況下宣稱因果關係。

## 14. Scope Confirmation

- App source：UNCHANGED
- AFS code：UNCHANGED
- Tests：UNCHANGED
- Grouping：UNCHANGED
- Rotation：UNCHANGED
- RPE logic：UNCHANGED
- Supabase：NOT TOUCHED
- Migration：NOT EXECUTED
- Database schema：UNCHANGED
- R02 threshold：NOT FROZEN
- R03 interval：NOT FROZEN
- R08 definition：NOT FROZEN
- R08 threshold：NOT FROZEN
- R09：NOT REDEFINED
- Git commit：NOT CREATED
- Git push：NOT EXECUTED

```text
RESEARCH ALIGNMENT AUDIT ONLY
NO APP CODE CHANGED
NO AFS CODE CHANGED
NO SUPABASE CHANGED
NO MIGRATION EXECUTED
NO THRESHOLD FROZEN
NO GIT COMMIT/PUSH
```
