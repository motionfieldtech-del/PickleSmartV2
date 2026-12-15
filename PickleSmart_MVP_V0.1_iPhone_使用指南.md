# PickleSmart MVP V0.1｜iPhone 使用指南

## MVP 狀態與版本

**PickleSmart MVP V0.1 已完成。** 此版本保留已驗收的首頁、我要參加、今日分組、12 位示範球員、示範智慧分組、重新分組、確認分組，以及 3 面球場、每場 4 人、4 輪的示範輪轉排程。所有資料皆為本機示範資料，不含登入、雲端資料庫、後端、推播或付款。

| 項目 | 資訊 |
|---|---|
| 產品版本 | **0.1.0** |
| 最快 iPhone 使用方式 | Expo Go 即時開啟 |
| 專案預覽連結 | https://8081-i1br7ep29mec4jfpugy91-8a910a54.us3.manus.computer |
| Expo Go 連線位址 | exps://8081-i1br7ep29mec4jfpugy91-8a910a54.us3.manus.computer |
| MVP 功能資料 | 本機示範資料；不會寫入雲端 |

## 立即在 iPhone 開啟

請先從 [App Store 安裝 Expo Go](https://apps.apple.com/app/expo-go/id982107779)。接著使用 iPhone 相機或 Expo Go 的掃描功能掃描隨附的 `expo-qr-code.png`。若相機未自動跳轉，請先開啟 Expo Go，再掃描該 QR Code；完成後，PickleSmart 會直接在 Expo Go 內載入並可操作。

如需要手動開啟，請在 Expo Go 中選擇以網址開啟，並貼上以下位址：

```text
exps://8081-i1br7ep29mec4jfpugy91-8a910a54.us3.manus.computer
```

> 此連線為目前 MVP 的開發連線。請在今天先完成手機操作驗收；當開發服務停止或連線逾期時，需要重新取得新的 Expo Go QR Code。

## iPhone 操作驗收流程

| 順序 | 操作 | 預期結果 |
|---|---|---|
| 1 | 開啟首頁並點選「我要參加」 | 人數與按鈕狀態會切換。 |
| 2 | 點選「今日分組」 | 顯示 12 位示範球員。 |
| 3 | 點選「智慧分組」 | 顯示兩組平衡的示範分組。 |
| 4 | 點選「重新分組」與「確認分組」 | 顯示替代分組，並能確認目前安排。 |
| 5 | 返回首頁後點選「輪轉排程」 | 顯示第 1 輪、3 面球場與每場 4 位球員。 |
| 6 | 點選「下一輪」或「查看完整排程」 | 可檢視第 1 至第 4 輪。 |

## 獨立 iOS 安裝版與 TestFlight

本次交付的最快可操作方式是 **Expo Go**，因此尚未產出可獨立安裝的 `.ipa` 或 TestFlight 版本。要建立 TestFlight 版本，需要使用您的 Apple Developer 帳號、App Store Connect 專案與簽署憑證進行 iOS 建置及發佈。

當您準備進行 TestFlight 發佈時，請先保留目前的 MVP 版本，並在專案管理介面中建立版本後使用 **Publish** 流程進行可用的行動端建置。之後可再接續設定 Apple Developer 與 App Store Connect 的 iOS 發佈作業；這些帳號驗證與發佈步驟需由帳號擁有人完成。

## 本次不包含的內容

本 MVP 不包含登入、會員、雲端資料庫、後端、推播、付款、社群功能、複雜管理後台，亦不將目前的示範智慧分組或輪轉策略宣稱為正式研究演算法。

