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
- （待發布步驟完成後回填）

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/fire-planner`（公開）
- 分支 / 來源：`main` 根目錄
- 正式網址：`https://peterkuo.github.io/fire-planner/`

## 如何查核線上版本與本機待發布內容
- `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main` 比對；線上讀取 `https://peterkuo.github.io/fire-planner/version.js` 核對 `v001`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/fire-planner/`、標題 `fire-planner`，僅限正式站 `https://peterkuo.github.io/fire-planner/` 連線載入一次。

## 已測項目與結果、實機待測項目
- （待自動化驗收完成後補齊）
- 實機待測：iOS Safari 主畫面安裝與安全區頂端清晰度、Android Chrome 安裝與觸控拖曳提示框。

## 已知限制與下一步
- Beta 後續可依作者試玩回饋調整：
  1. 補齊其餘 16 語系財務專有名詞翻譯，轉正並拿掉 `Beta` 標記。
  2. 視需求增加「自動帶入退休後勞保/年金/固定被動收入」折抵選項或自訂股災年份。
  3. 評估是否加入歷史回測（例如 1928–2025 S&P 500 實際報酬序列）作為進階頁籤。
