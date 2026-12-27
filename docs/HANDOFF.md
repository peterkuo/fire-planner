# fire-planner 專案交接

## 目標與使用情境
- 獨立靜態 Web App：**FIRE Planner（財務自由蒙地卡羅模擬器）**，路徑 `C:\projects\webApp\fire-planner`。
- 80/20 純淨核心：100% 本機計算保護家庭資產隱私，開箱即載入預設範例並執行 1,000 次蒙地卡羅模擬（含退休初期股災順序風險壓力測試），呈現 P10/P50/P90 扇形曲線、資產存活機率、Lean / Regular / Fat / Coast FIRE 達標對照卡、實質/名目切換、PNG 下載、可複製數據表與 URL `#fragment` 分享。

## 使用者已確認的偏好、專案例外及原因
- 已於 `v002` 移除 Beta 標記並補上意見與許願箱連結，目前版本為 **`v003`**（`version.js` 維持 `'v003'`，頁首顯示 `v003 by TaiOne`）。
- 完整**繁體中文（台灣）與英文**介面（其餘 16 語系殼層保留範本翻譯，財務詞彙以英文回退），`tools/directory-names.json` 完整填入 18 語系顯示名稱。
- 分享按鈕依 R053 置於主頁頂列，僅編碼網址 `#fragment` 參數（含非預設 `seed`），不送出任何家庭財務資料。
- 2026-12-26 由使用者授權全量自動化校準（`BatchA-PublicRem`），依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕、測試、提交與推送。

## 檔案分工、資料保存、版本與快取機制
- `engine.js`：純計算引擎（Mulberry32 可決定性 PRNG、對數常態報酬 Box-Muller、1,000 次模擬、P10/P25/P50/P75/P90、早期股災 −25%/−15% 壓力測試、Lean/Regular/Fat/Coast、達 90% 存活率輕量反推建議 `suggestAdjustment`、多幣別 `TWD`/`USD`/`EUR`/`JPY` 萬/億與 K/M 格式化、含 `seed` 之 hash 編解碼）。
- `chart.js`：HiDPI Canvas 扇形曲線渲染器、指標懸停/觸控提示框（支援 `pointercancel` 與點擊空白關閉）、固定比例離屏 PNG 匯出（手機不拉伸變形）。
- `app.js`：UI 狀態管理、預設情境、`localStorage`（`fire-planner.state`，`schemaVersion: 1`，全程 `try/catch`）、切幣別保留自訂數值與 Undo 保護、Top Layer `popover="manual"` Toast（R098）、表格一鍵複製 CSV、手機即時結果預覽條、全域錯誤逃生列、鍵盤快捷鍵（`?` / `Esc` / `Ctrl/⌘+S`）。
- `locales.js`：18 語系殼層完整保留；`en` 與 `zh-TW` 完整財務翻譯。
- `sw.js`：雙軌快取隔離（`browser` 自動更新、`manual` 主畫面手動更新）。
- `version.js`：`const RELEASE = 'v003';`。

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
- **v003 修繕摘要（依 `docs/REVIEW.md`）**：
  1. 手機版（`<=1080px`）結果區置頂（`order: -1`）並加裝 sticky 即時結果條（存活率／退休 P50／看圖快捷鍵），手機觸控熱區補齊 `44px`（R100）。
  2. `FireChart.exportPNG()` 改以離屏固定比例 `1136×502@2x` 重繪後匯出，徹底消除手機 PNG 拉伸變形；補上觸控 Tooltip `pointercancel` 與點擊空白關閉。
  3. 切換 `#currency` 時若為自訂數值不再靜默洗資料，保留原數值並提供 Undo Toast（R099）；`#toast` 升級 `popover="manual"` Top Layer（R098）。
  4. 左欄 `.triple-metrics` 收進單行即時摘要折疊卡 `#assumptionsBox`；`#useFireAgeBtn` 改對齊 `medianHitAge ?? detAge`；數據表補上一鍵 `Copy CSV` 按鈕。
  5. `encodeHash` / `decodeHash` 納入非預設 `seed`；存活率 `< 90%` 時顯示輕量「延後退休或每月多存」達標建議。
- `node --test tools/verify.mjs`：**19/19 通過**（含新增 `seed` hash 往返與 `suggestAdjustment` 驗證）。
- `stability-lint fire-planner`：**0 error(s), 0 warn(s)**。
- `stability-smoke fire-planner`：**5/5 gates 通過**（桌面／手機／離線單檔／損毀 localStorage／極端語系）。
- 實機待測：iOS Safari 主畫面安裝與安全區頂端清晰度、Android Chrome 安裝與觸控拖曳提示框。

## 已知限制與下一步
- Beta 後續可依作者試玩回饋調整：
  1. 補齊其餘 16 語系財務專有名詞翻譯，轉正並拿掉 `Beta` 標記。
  2. 視需求增加「自動帶入退休後勞保/年金/固定被動收入」折抵選項或自訂股災年份。
  3. 評估是否加入歷史回測（例如 1928–2025 S&P 500 實際報酬序列）作為進階頁籤。

- 2026-12-27 (v004): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
