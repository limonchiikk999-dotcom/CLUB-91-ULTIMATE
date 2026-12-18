# CLUB 91 — Technical Audit

Updated: 2026-12-13

## Scope checked
Reviewed the main page, dashboard, terminal, AI Core, Market Intelligence, markets, signals, portfolio, backtesting, academy, performance, profile, shared CSS/JS and research-page CSS/JS.

## Current implementation

| Area | Status | Notes |
|---|---|---|
| Static multi-page UI | Implemented | GitHub Pages; shared app shell and dedicated research page |
| Royal black/gold theme | Implemented | Consolidated design overrides in style.css |
| Market candles | Implemented | Shared adapter, Binance primary, OKX fallback, validation, timeout/retry and freshness metadata |
| Terminal live updates | Implemented | Binance kline WebSocket on terminal page |
| AI Core | Implemented, rule-based | EMA, RSI, MACD, ATR, price structure, volume and HTF context |
| Market Intelligence | Implemented | OHLCV analysis, local levels and conditional scenarios |
| Spot order-book snapshot | Implemented | Shared adapter, Binance depth, OKX books fallback, top 20 levels and fetch timestamp |
| Backtesting | Prototype | EMA 20/50, closed candles, next-open execution, modeled fees/slippage |
| Performance analytics | Prototype | Local trade journal and summary metrics |
| Academy | Prototype | Local lesson progress and knowledge check |
| News / economic calendar | Not connected | Requires a selected licensed/reliable provider |
| Forex / equities feeds | Not connected | Requires market-data vendor and instrument mapping |
| User accounts / cloud database | Not implemented | Requires backend, database, auth and privacy design |
| Server-side AI | Not implemented | Current model is not an LLM |
| Production monitoring / backups | Not implemented | Requires hosted infrastructure |

## Defects found and corrected
1. Removed an invalid stray CSS fragment around the shared navigation rules.
2. Consolidated the global UI palette into the Obsidian Black / Royal Gold system.
3. Fixed demo-state initialization and reset so fresh arrays are created rather than reusing mutable defaults.
4. Fixed the EMA 20 value binding in the AI analysis card.
5. Changed the AI factor display to show both LONG and SHORT contributions, and explain why WAIT is selected when the score gap is insufficient.
6. Changed the backtest to use closed candles, generate signals on the prior close, model execution at the next candle open, include modeled fee/slippage assumptions, and report net return, profit factor, realized max drawdown and ending equity.
7. Corrected performance Profit Factor to use gross trade P/L rather than net P/L after fees.

## Verification performed
- Main GitHub Pages URL and all 11 application pages opened successfully.
- Terminal chart rendered with public BTC/USDT candle data.
- AI Scan completed; the result card displayed both LONG and SHORT contributions and explained the WAIT threshold.
- EMA backtest completed and displayed net return, profit factor, realized max drawdown and ending equity.
- Market Flow loaded a live OKX spot order-book snapshot with BID/ASK depth, imbalance and spread.
- Dashboard, Markets, Signals, Portfolio, Academy, Performance and Profile passed read-only browser smoke checks.
- No trade or reset controls were clicked during verification.
- GitHub Actions quality workflow run 49129464527 passed both JavaScript syntax checks and the static application-wiring validator.
- Public data availability can still vary by provider, region and time.

## Known limitations and risks
- Browser local storage is not durable cloud storage and does not sync across devices.
- Public market APIs may rate-limit, change access policies or become unavailable. The shared adapter retries transient failures once, paces requests and falls back between providers, but cannot guarantee provider uptime.
- The order-book panel is a point-in-time snapshot of top levels, not executed order flow.
- The AI score is factor confluence, not a probability of success.
- The backtest is a simplified educational model. It does not yet include full spread/depth simulation, funding, exchange-specific fee tiers, partial fills, portfolio sizing constraints, walk-forward validation or independent out-of-sample evaluation.
- The demo stop logic uses available price updates and cannot guarantee exact real-world fills or intrabar ordering.
- No real exchange execution is enabled.

## Release gate
Do not call this production-ready until backend/auth/data contracts, security review, automated tests, monitoring, backups, privacy/legal review, and full desktop/mobile regression tests are completed.


## Update — 2026-12-18
- Repaired the AI Core page loader: one chart-library script, direct ordered script loading, no dynamic evaluation of fetched source.
- Added nine expandable, source-aware analytical rings to the AI report. Momentum combines aligned LONG or SHORT contributions rather than adding opposing signals.
- Added custom USDT pair entry for AI Core, terminal and backtesting, plus 14 common timeframe choices where provider support exists.
- Added Binance-to-OKX live WebSocket failover and KuCoin / Gate REST candle fallbacks.
- Added symbol-specific quote caching for manual demo closes; switching instruments invalidates stale analysis while a fresh feed is loading.
- Updated stop handling to avoid applying a candle's earlier high/low to a position opened partway through that same candle.
- Added regression checks for the AI loader, analytics rings, multi-symbol support, provider adapters and demo safety guards.
- CI syntax checks and the application validator are required before considering this update verified. Browser smoke testing must still confirm chart interaction and live provider behavior on a normal user connection.
