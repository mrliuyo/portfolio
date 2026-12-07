# 作品集網站

**線上看：** https://mrliuyo.github.io/portfolio/

深色、大標題的作品集網站，沒有用任何框架（Vite + TypeScript）。

- 全螢幕漢堡選單
- 首頁：背景輪播作品圖、精選作品
- 作品列表：分類篩選（數量自動計算）
- 作品頁：編號段落的專案說明、圖片輪播（按鈕、鍵盤方向鍵、手機滑動）、點圖放大、內嵌線上體驗、上一個／下一個作品
- 關於、聯絡頁（表單會開啟郵件程式，不需要後端）
- 手機版排版

## 改內容

只要改 `src/data.ts`：

- `SITE`：網站名稱（目前是佔位的 `KAYO STUDIO`）、Email（目前是佔位的 `hello@example.com`）、社群連結
- `PROJECTS`：作品。圖片放在 `public/works/`，然後在這裡加一筆。

`npm test` 會檢查每張圖片檔案都存在、作品網址代號沒有重複。

## 執行

```powershell
npm install
npm run dev
npm test
npm run build
```

推到 `main` 後，GitHub Actions 會自動檢查、測試、打包並更新網站。
