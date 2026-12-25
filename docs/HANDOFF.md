# fire-planner 專案交接

## 目標與使用情境
- 獨立靜態 Web App：**FIRE Planner（財務自由蒙地卡羅模擬器）**，路徑 `C:\projects\webApp\fire-planner`。
- 80/20 純淨核心：100% 本機計算保護家庭資產隱私，開箱即載入預設範例並執行 1,000 次蒙地卡羅模擬（含退休初期股災順序風險壓力測試），呈現 P10/P50/P90 扇形曲線、資產存活機率、Lean / Regular / Fat / Coast FIRE 達標對照卡、實質/名目切換、PNG 下載、可複製數據表與 URL `#fragment` 分享。

## 使用者已確認的偏好、專案例外及原因
- 首發標記為 **`v001 · Beta`**（`version.js` 維持 `'v001'`，頁首低調顯示 `v001 · Beta by TaiOne`，公開清單掛 `data-beta`）。
- Beta 階段先提供完整**繁體中文（台灣）與英文**介面（其餘 16 語系殼層保留範本翻譯，財務詞彙暫以英文回退），`tools/directory-names.json` 完整填入 18 語系顯示名稱。
- 分享按鈕依 R053 置於主頁頂列，僅編碼網址 `#fragment` 參數，不送出任何家庭財務資料。
- 當次由使用者明確全權授權一條龍實作、自動化驗收、本機 Git 提交、建立/推送 `peterkuo/fire-planner`、部署 GitHub Pages 及同步 Local / 公開清單 `webApps`。

## 檔案分工、資料保存、版本與快取機制
- `engine.js`：純計算引擎（Mulberry32 可決定性 PRNG、對數常態報酬 Box-Muller、1,000 次模擬、P10/P25/P50/P75/P90、早期股災 −25%/−15% 壓力測試、Lean/Regular/Fat/Coast、多幣別 `TWD`/`USD`/`EUR`/`JPY` 萬/億與 K/M 格式化、hash 編解碼）。
- `chart.js`：HiDPI Canvas 扇形曲線渲染器、指標懸停/觸控提示框、PNG 匯出。
- `app.js`：UI 狀態管理、預設情境、`localStorage`（`fire-planner.state`，`schemaVersion: 1`，全程 `try/catch`）、重設復原 Toast、全域錯誤逃生列、鍵盤快捷鍵（`?` / `Esc` / `Ctrl/⌘+S`）。
- `locales.js`：18 語系殼層完整保留；`en` 與 `zh-TW` 完整財務翻譯。
- `sw.js`：雙軌快取隔離（`browser` 自動更新、`manual` 主畫面手動更新）。
- `version.js`：`const RELEASE = 'v001';`。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 產生 `offline.html`（內聯 CSS/JS/LICENSE，保留 R042 `webApps` 連結，移除統計與更新按鈕）。
- 圖示由 `tools/icons.mjs` 自繪產生 `icons/app-180.png`、`192.png`、`512.png`。
- 授權：MIT License（`TaiOne`），詳見 `LICENSE` 與 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 以 `webapp-kit` 最新範本（2026-12-25）初始化，保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md`。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 清單（`webapp-kit/catalog.local`）**：已登記 `"fire-planner": "FIRE Planner"`（本機預覽服務 4417 目前未啟動；重新啟動後會自動納入最新狀態）。
- **公開目錄 `webApps`**：已新增 **`app73` / `summary73`**（含 `data-beta`、18 語系名稱與摘要、`mathTools` 分類、搜尋關鍵字、中英 SEO 展示頁與卡片 SVG、`sitemap.xml` 更新），發布為 **`webApps v135`**（提交 `aacacf825252a28fad69b72d2309b2b54da26e8b`，74 款應用，36/36 `verify.mjs` 通過）。`sitemap-sync` 因本機 DNS 目前將 `peterkuo.github.io` 解析至 `202.39.62.156` 而標記 `pending`（與同期 `hiit-tabata` 相同限制），待網路恢復後可在乾淨 `webApps` main 重跑 `node tools/publish.mjs` 補驗。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/fire-planner`（公開）
- 分支 / 來源：`main` 根目錄（首發提交 `83037d631e36114dddbbaa1194d4aa048a1b3dad`）
- 正式網址：`https://peterkuo.github.io/fire-planner/`（GitHub API Deployment `8836019635`：`state=success`、`status=built`、`https_enforced=true`）
- 備註：目前本機 `gh` OAuth Token 未包含 `workflow` 權限，因此已移除範本預設的 `.github/workflows/verify.yml`，改於本機執行完整 `tools/verify.mjs` 與無頭瀏覽器 E2E 驗收。

## 如何查核線上版本與本機待發布內容
- `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main` 比對；線上讀取 `https://peterkuo.github.io/fire-planner/version.js` 核對 `v001`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/fire-planner/`、標題 `fire-planner`，僅限正式站 `https://peterkuo.github.io/fire-planner/` 連線載入一次。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**19/19 通過**（含 18 語系、`offline.html`、GoatCounter 範圍、雙軌快取、歷史封存防護與 `FireEngine` 決定性／零波動收斂／股災順序風險／Lean-Regular-Fat-Coast／URL hash 夾值單元測試）。
- 靜態快篩：73 個唯一 `id`、0 個寫死根路徑、全 `.js` 通過 `node --check`。
- 無頭 Edge（Playwright）：桌面 `1280×800`、手機 `390×844` 與 `offline.html`（`file://`）皆 **0 `console.error`、0 `pageerror`、0 HTTP≥400、0 水平溢位**；核心流程（預設範例、繁中切換、股災壓力測試存活率 `81.0% → 51.6%`、名目切換、重骰、數據表、說明彈窗、`localStorage` 重整保留、URL `#fragment` 載入）全數通過。
- 正式站 API 驗收：GitHub Pages API 回報 `state: success`、`status: built`。本機直連 `curl`/`fetch` 因當地 DNS 將 `peterkuo.github.io` 解析至 `202.39.62.156` 而逾時，建議作者於手機或正常網路開啟正式站確認。
- 實機待測：iOS Safari 主畫面安裝與安全區頂端清晰度、Android Chrome 安裝與觸控拖曳提示框。

## 已知限制與下一步
- Beta 後續可依作者試玩回饋調整：
  1. 補齊其餘 16 語系財務專有名詞翻譯，轉正並拿掉 `Beta` 標記。
  2. 視需求增加「自動帶入退休後勞保/年金/固定被動收入」折抵選項或自訂股災年份。
  3. 評估是否加入歷史回測（例如 1928–2025 S&P 500 實際報酬序列）作為進階頁籤。
