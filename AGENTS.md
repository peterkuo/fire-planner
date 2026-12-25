# fire-planner 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序讀本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 收到「`收尾`」時依共用庫標準收尾 SOP 更新交接與知識、盤點未提交檔、釋放鎖並提出 1～3 項共通規範建議。
- App 交付內容修改後，第一次預覽前執行 `node tools/prepare-preview.mjs`，再跑 `node --test tools/verify.mjs` 與無頭瀏覽器煙霧測試；預覽與發布均沿用同一三位數版號。
- 明確取得當次授權後，才在乾淨 `main` 分支提交、推送並發布至 `https://peterkuo.github.io/fire-planner/`，同步 Local 清單與公開清單 `webApps`。

## 本專案特有需求與例外

- **產品定位**：對標 ProjectionLab 的 80/20 純淨核心財務自由（FIRE）蒙地卡羅模擬器，100% 本機計算保護家庭資產隱私，零帳號、零廣告、零上傳。
- **Beta 試作首發標記（`v001 · Beta`）**：`version.js` 維持標準三位數 `v001`，頁首低調顯示 `v001 · Beta by TaiOne`，公開清單 `webApps` 掛 `data-beta`；Beta 期優先完成 **繁體中文（台灣）＋英文** 完整介面（其餘 16 語系財務詞彙暫以英文回退，`tools/directory-names.json` 已填妥完整 18 語系名稱）。
- **R053 分享按鈕歸類**：本工具屬「成果／帶參數設定型 App」，因此「分享」按鈕置於主頁頂列，且僅將試算參數寫入 URL `#fragment`（不送往伺服器）。
- **核心引擎隔離**：財務模擬邏輯集中於 `engine.js`（純函式、可決定性種子、無 DOM/網路依賴），繪圖集中於 `chart.js`（HiDPI Canvas2D、無外部圖表函式庫）。
- **離線 R042 例外備註**：`offline.html` 依 R042 保留底部單一原生連結 `https://peterkuo.github.io/webApps/`（使用者主動點擊才開啟新分頁），其餘外部資源或統計嚴禁進入離線檔。
