# CLUB 91 — Technical Audit

Updated: 2026-12-13

## Scope checked
Reviewed the main page, dashboard, terminal, AI Core, Market Intelligence, markets, signals, portfolio, backtesting, academy, performance, profile, shared CSS/JS and research-page CSS/JS.

## Current implementation

| Area | Status | Notes |
|---|---|---|
| Static multi-page UI | Implemented | GitHub Pages; shared app shell and dedicated research page |
| Royal black/gold theme | Implemented | Consolidated design overrides in style.css |
| Market candles | Implemented | Binance REST, OKX REST fallback |
| Terminal live updates | Implemented | Binance kline WebSocket on terminal page |
| AI Core | Implemented, rule-based | EMA, RSI, MACD, ATR, price structure, volume and HTF context |
| Market Intelligence | Implemented | OHLCV analysis, local levels and conditional scenarios |
| Spot order-book snapshot | Implemented | Binance depth, OKX books fallback, top 20 levels |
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
- Main GitHub Pages URL opened successfully.
- Terminal chart rendered with public BTC/USDT candle data.
- AI Scan completed and returned a WAIT result in the tested session.
- No trade button was clicked during browser verification.
- Market Flow integration was added after that browser run; it still requires a separate live verification.
- Final deployment status must be checked after the latest commits. A successful static build does not prove every external data provider is available in every region.

## Known limitations and risks
- Browser local storage is not durable cloud storage and does not sync across devices.
- Public market APIs may rate-limit, change access policies or become unavailable.
- The order-book panel is a point-in-time snapshot of top levels, not executed order flow.
- The AI score is factor confluence, not a probability of success.
- The backtest is a simplified educational model. It does not yet include full spread/depth simulation, funding, exchange-specific fee tiers, partial fills, portfolio sizing constraints, walk-forward validation or independent out-of-sample evaluation.
- The demo stop logic uses available price updates and cannot guarantee exact real-world fills or intrabar ordering.
- No real exchange execution is enabled.

## Release gate
Do not call this production-ready until backend/auth/data contracts, security review, automated tests, monitoring, backups, privacy/legal review, and full desktop/mobile regression tests are completed.
