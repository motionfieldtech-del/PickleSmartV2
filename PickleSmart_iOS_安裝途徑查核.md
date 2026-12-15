# PickleSmart iOS 安裝途徑查核

## 官方查核結論

Apple 官方資料指出，僅使用 Apple Account 與 Xcode 的 Personal Team 可將 App 安裝到自己的裝置進行個人測試，但需使用 Mac 上的 Xcode，且佈建描述檔最長為 7 天，屆期後需要重新建置與安裝。這不適合作為不想依賴電腦的日常 MVP 使用方式。[1]

若要透過 TestFlight 安裝獨立 iOS 測試版，需先在 App Store Connect 建立 App、上傳 beta build，並以 TestFlight 邀請測試者。Apple Developer Program 會籍的官方標示為每年 99 美元或所在地貨幣等值；實際結帳金額依註冊地區顯示為準。[1] [2]

| 途徑 | 今日可用性 | 前置條件 | 適合情境 |
|---|---|---|---|
| Expo Go | 已可用 | iPhone、Expo Go、網際網路 | 最快操作 MVP。 |
| Xcode Personal Team | 需 Mac 才可執行 | Apple Account、Mac、Xcode | 個人短期測試；需每 7 天重新佈建。 |
| TestFlight | 需完成帳號與 iOS 建置 | Apple Developer Program、App Store Connect、iOS beta build | 免 Expo Go 的長期個人測試。 |

Expo 官方文件說明，EAS 的 iOS 內部分發採 ad hoc 或 enterprise provisioning；其中 ad hoc 建置只允許已列入裝置 UDID 白名單的 iPhone 安裝。此方式同樣需要 Apple Developer 相關佈建作業，並不是不需帳號的獨立安裝捷徑。[3]

## 本專案的實務結論

PickleSmart MVP V0.1 目前最快可實際使用的方式是 Expo Go 公開深連結。TestFlight 尚未建立，因為它需要由帳號擁有人完成 Apple Developer 與 App Store Connect 的註冊、協議與必要帳號操作；本專案不會在未取得使用者明確確認前代為進行發佈。

目前專案尚未建立 `eas.json`，且工作階段未偵測到可用的 Expo／EAS 外部整合登入設定。因此此刻無法直接建立或交付 TestFlight、ad hoc `.ipa` 或 EAS 安裝連結；建立這些版本前，需先完成帳號連結與必要簽署設定。

## V0.2 穩定實機部署判定

近期 Expo Tunnel 測試顯示，iOS manifest 可取得，但完整 JavaScript bundle 經公開 tunnel 的下載持續超時，因此不應把 Expo Go tunnel 視為 V0.2 的穩定 iPhone 使用方案。較適合的路徑是以 **EAS production build → App Store Connect → TestFlight 內部測試** 建立獨立測試版；此流程不等於提交公開 App Store 審查。

Expo 官方文件指出，`eas.json` 位於專案根目錄，通常包含 `development`、`preview` 與 `production` build profiles。TestFlight 對應的 production iOS build 需要 Apple Developer 登入、iOS distribution credentials、provisioning profile，以及透過 `eas submit --platform ios` 上傳至 App Store Connect。完成後可在 App Store Connect 的 Internal Testing 建立測試群組，從 TestFlight 安裝。[4] [5]

本專案目前未設定 `eas.json`、未安裝 EAS CLI，也未偵測到 Expo／EAS 登入連線；因此下一個必要前置不是修改 App 功能，而是由帳號擁有人提供可用的 Expo／EAS 與 Apple Developer／App Store Connect 存取權。帳號協議、付款、簽署與上傳均須取得帳號擁有人的明確確認後才可執行。

## References

[1] [Apple Developer — Choosing a Membership](https://developer.apple.com/support/compare-memberships/)

[2] [Apple Developer — TestFlight](https://developer.apple.com/testflight/)

[3] [Expo Documentation — Internal distribution](https://docs.expo.dev/build/internal-distribution/)

[4] [Expo Documentation — Create a production build for iOS](https://docs.expo.dev/tutorial/eas/ios-production-build/)

[5] [Expo Documentation — Configure EAS Build with eas.json](https://docs.expo.dev/build/eas-json/)
