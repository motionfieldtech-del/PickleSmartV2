# PickleSmart｜結束比賽與球友生命週期

## 資料關係

| 資料層 | 用途 | 與示範 NPC 的關係 |
|---|---|---|
| `savedPlayers` | 本機球友資料庫；只保存使用者選擇「保留球友」後的真實球友。 | 絕不寫入或讀取 NPC。 |
| `todayPlayers` | 本次正式活動的參加者；首頁與正式分組、輪轉只讀取此名單。 | 絕不由 `demoPlayers` 初始化。 |
| `newPlayerThisSessionIds` | 本次透過「我要參加」新建立的真實球友 ID。 | 刪除流程只使用此清單，不能碰既有球友或 NPC。 |
| `completedActivitySummary` | 活動結束後顯示的參加人數、完成輪數與完成狀態。 | 不保存任何示範流程資料。 |

## 結束規則

> 活動結束後，`todayPlayers`、報到、分組確認、輪休與輪次狀態全部初始化為下一場的空白狀態；因此首頁的今日參加人數會回到 0。`savedPlayers` 僅在選擇「保留球友」時合併本次新增球友。

「刪除本次新增球友」只會略過 `newPlayerThisSessionIds` 內的玩家，既有 `savedPlayers`、示範 NPC 與任何活動摘要均不在刪除範圍內。下一場活動可從 `savedPlayers` 選擇加入，但不會自動加入。
