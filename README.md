# 作品集網站

**線上看：** https://mrliuyo.github.io/portfolio/

深色、大標題的作品集網站，沒有用任何框架（Vite + TypeScript）。

- 開場：Logo 從模糊變清晰、進度條、整頁淡出，接著布幕從左掃到右
- 首頁：全螢幕作品輪播（圖片視差滑動、標題逐字浮起、6 秒自動播放＋圓圈倒數、按鈕／圓點／鍵盤／滾輪／拖曳）
- 橘色游標：移到可點的東西會放大，點擊有波紋（只在有滑鼠的裝置）
- 選單：從下方滑上來、連結依序浮起、滑過時其他連結變淡；換頁時有黑色面板掃過
- 作品列表：分類篩選（數量自動計算）
- 作品頁：編號段落的專案說明、圖片輪播（按鈕、鍵盤方向鍵、手機滑動）、點圖放大、內嵌線上體驗、上一個／下一個作品
- 關於、聯絡頁（表單會開啟郵件程式，不需要後端）
- 手機版排版

## 後台 DEMO

網址後面加 `#/admin`（頁尾也有「後台 DEMO」連結），密碼 `demo`。

- 網站設定、作品（新增／編輯／排序／刪除）、圖片上傳（自動縮成 1600 px 的 WebP）、首頁輪播、聯絡表單訊息、匯出／匯入備份、還原預設
- **只是示範**：資料存在這個瀏覽器的 localStorage，別人看不到；登入也不是真的保護。正式交給客戶要換成伺服器端的後台

幫別人架網站要準備什麼、後台怎麼選、SEO 和速度優化：見 [docs/接案準備清單.md](docs/接案準備清單.md)。

## 網站優化

- 每一頁有自己的標題和描述，後台不讓搜尋引擎收錄（`src/seo.ts`）
- 分享預覽卡片、結構化資料、favicon（`index.html`、`public/og.jpg`）
- `public/sitemap.xml`、`public/robots.txt`
- 圖片：原始檔放在 `raw/works/`，執行 `npm run images` 轉成 WebP 到 `public/works/`（1040 KB → 199 KB），同時產生分享圖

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
