# FIRE Planner

Live app: **[https://peterkuo.github.io/fire-planner/](https://peterkuo.github.io/fire-planner/)** · Browse more tools: **[webApps directory](https://peterkuo.github.io/webApps/)**

A **100% local, private Monte Carlo retirement simulator** for phones, tablets, and desktops. Enter your portfolio, monthly savings, expected return, inflation, retirement spending, and safe withdrawal rate (default **4%**) to run **1,000 randomized lognormal market paths** directly inside your browser — no account, no ads, and zero uploads.

## Key features

- **1,000-trial Monte Carlo wealth fan chart**: Interactive HiDPI canvas showing **P10 / P25–P75 / P50 / P90** percentile bands, subtle sample paths, target FIRE line, and retirement marker (hover or drag to inspect any exact age).
- **Sequence-of-returns stress test**: Optional **Early bear (−25%, −15%)** toggle forces a consecutive crash in the first two years of retirement to visualize crash-timing risk.
- **Portfolio survival probability & 90% guidance**: Instant pass rate through your target horizon age, median depletion age, and lightweight suggestions (retire age or extra monthly savings) when survival falls below 90%.
- **Lean / Regular / Fat / Coast FIRE comparison**: Side-by-side target numbers, progress bars, estimated ages, and hit rates across 75%, 100%, 150% spending and Coast FIRE.
- **Today's dollars vs Nominal**: Switch seamlessly between inflation-adjusted real purchasing power (default) and nominal balances.
- **Privacy-first sharing & export**: Export fixed-aspect crisp PNG charts, one-click Copy CSV percentile tables, or share a scenario link (including simulation seed) stored strictly in the URL `#fragment` (never sent to servers).
- **Multi-currency & presets**: TWD (`NT$`), USD (`$`), EUR (`€`), and JPY (`¥`) with three one-click starter scenarios.

> **Educational disclaimer**: Calculations are for planning exploration only and do not constitute financial, tax, or investment advice.

## Privacy & page views

All household financial inputs and simulation results remain **100% inside your browser** (`localStorage` with schema validation and safe fallback). URL `#fragment` sharing links are never transmitted to any server.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/fire-planner/` using a fixed title and random cache buster. URL parameters, fragments, financial inputs, and actions are excluded. Local previews, offline launches, and downloaded HTML files skip counting.

## Languages (Beta)

Full interface translations currently cover **English** and **繁體中文（台灣）**. The other 16 locales keep translated shell navigation/help labels with English finance terms as a Beta fallback. Automatic mode follows the browser's primary language (`navigator.languages[0]`) or falls back to English.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. An installed app keeps a separate copy — open **? → Check for updates and install** inside the installed app to upgrade it.

Save a fixed offline copy anytime with **Ctrl+S / ⌘S** or **? → Download offline HTML**. The downloaded file runs without internet and never auto-updates.

- **iPhone / iPad**: Open in Safari → Share → **Add to Home Screen**.
- **Android**: Open in Chrome → menu (`⋮`) → **Install** or **Add to Home screen**.

## Version history

Open **? → Version history** while online to inspect or download archived releases separately.

## Development

Requires Node.js 22.15+ (or 24+) and Git.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Before publishing, fill all 18 localized display names in `tools/directory-names.json` and run `node tools/publish.mjs` on a clean `main` branch.

## Author and license

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
