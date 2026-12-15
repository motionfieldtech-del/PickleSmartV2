# PickleSmart iPhone 實機驗收環境診斷

## 診斷結論

PickleSmart 的 Metro 開發伺服器目前正常監聽在 TCP 8081，官方 Expo Tunnel 亦可在沙箱端取得 iOS manifest 與完整 JavaScript bundle。惟同一個 `entry.bundle` 已在 iPhone Expo Go 端重複出現「Could not connect to development server」，因此 **官方 Tunnel 不可視為穩定的正式 iPhone 驗收環境**。這是開發伺服器到 iPhone 的傳輸可靠度問題，非 PickleSmart 功能程式碼問題。

## 已確認的網路條件

| 項目 | 結果 | 對實機驗收的意義 |
|---|---|---|
| Metro | 正常監聽 `*:8081` | 本機開發伺服器正常，毋須修改 App 程式。 |
| 官方 Expo Tunnel | 沙箱可取得 manifest 與約 10.7 MB iOS bundle | 僅代表伺服器端此刻可達；不保證 iPhone 的完整傳輸成功。 |
| iPhone 實機 | 多次在同一 bundle URL 發生下載失敗 | Tunnel 路徑有間歇性不可靠問題。 |
| LAN | 沙箱只有雲端私有網路介面，iPhone 當時使用 4G | iPhone 無法與雲端 sandbox 進入同一私人 LAN，不能改用 Expo LAN 模式。 |

## 建議的驗收路徑

| 方案 | 適用性 | 前置條件 |
|---|---|---|
| Expo Tunnel + Expo Go | 不建議作為正式驗收 | 只可作臨時嘗試，不能據以判定功能穩定。 |
| Expo LAN | 本環境不可行 | 必須是 iPhone 與 Metro 主機位於同一可互通的 Wi-Fi/LAN；本雲端 sandbox 不符合。 |
| EAS Build → TestFlight | 建議作為正式 iPhone 驗收 | 有效 Expo 授權、Apple Developer 帳號、App Store Connect 與簽署設定。安裝後不依賴臨時 Metro/Tunnel。 |
| Development build + EAS Update | 可行的開發測試替代 | 先完成一次可安裝的 development build 與 EAS Update 設定；仍需要有效 Expo 授權。 |
| Safari 網頁預覽 | 僅可驗證 UI/流程 | 不驗證 Expo Go 或原生 iPhone 安裝行為，不能取代正式實機驗收。 |

> Expo 官方文件說明，Tunnel 會經由第三方 ngrok 並可能出現間歇性連線問題；LAN 預設僅適用於裝置可直接連到開發主機的同一網路。EAS 的 iOS TestFlight 路徑則需 Apple Developer 帳號與 App Store Connect 分發。 

## 本階段凍結事項

本次診斷沒有修改智慧分組、輪轉排程、結束比賽、球友保留／刪除、正式活動資料或示範 NPC。待選定並完成可安裝的分發路徑後，再進行完整 iPhone 實機流程驗收。

## 參考資料

1. [Expo CLI：LAN、Tunnel 與 Tunnel 的限制](https://docs.expo.dev/more/expo-cli/)
2. [Expo Development Builds：Tunnel URLs 與 Published Updates](https://docs.expo.dev/develop/development-builds/development-workflows/)
3. [Expo：建立 iOS Production Build 與 TestFlight](https://docs.expo.dev/tutorial/eas/ios-production-build/)
