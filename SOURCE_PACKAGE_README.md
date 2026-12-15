# PickleSmart 前後端純程式碼交付包

來源工作區：`/home/ubuntu/picklesmart-mvp`
來源 branch：`release/v1-candidate`
來源 HEAD：`d7acebcf1fb5b51e151c8c853079ae46eb53d7e0`

## 包含內容

- Expo / React Native / React Native Web 前端：`app/`、`components/`、`hooks/`、`lib/`
- API client 與 Production/Staging endpoint guard：`constants/`、`lib/trpc.ts`、`lib/_core/`
- Node.js / Express / tRPC 後端：`server/`、`shared/`
- Drizzle ORM、schema 與 migration：`drizzle/`、`drizzle.config.ts`
- TypeScript、Expo、Tailwind、測試與套件設定
- `package.json`、`pnpm-lock.yaml`

## 刻意排除

- `node_modules/`、`.git/`
- `android/`、`ios/` 原生 generated project
- `assets/videos/` 與其他大型影片
- `dist/`、Expo 暫存資料、測試輸出
- `.env`、`.env.*`、keystore、JKS 及其他可能包含秘密的檔案

## 本機啟動

```bash
pnpm install
pnpm check
pnpm dev
```

目前核心活動資料仍是 Local-first AsyncStorage；Express/tRPC 與 Drizzle/MySQL 是後端骨架，核心活動雲端 API 與完整資料庫 migration 尚未全部完成。
