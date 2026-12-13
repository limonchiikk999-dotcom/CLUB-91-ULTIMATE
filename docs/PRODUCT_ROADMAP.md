# CLUB 91 — Product Roadmap

## Product direction
A premium market research and demo-trading workspace built around transparent data, explainable analysis and risk controls. The product must never display fabricated market data or imply that a technical score guarantees returns.

## Phase 0 — Stabilize the prototype
- [x] Repair shared CSS and consolidate the Royal Gold visual system.
- [x] Fix local demo-state reset behavior.
- [x] Correct AI EMA display and clarify conflicting factor evidence.
- [x] Add an order-book snapshot with explicit source status.
- [x] Improve the educational backtest assumptions and disclose costs.
- [ ] Verify every page and every interactive control after the latest deployment.
- [ ] Add automated smoke tests for navigation, chart initialization, data failures and demo position lifecycle.

Exit criteria: no known blocking UI/runtime errors; key workflows pass repeatable tests.

## Phase 1 — Market data foundation
- [x] Binance / OKX OHLCV ingestion for supported crypto pairs.
- [x] Binance kline WebSocket in the demo terminal.
- [x] Binance / OKX top-20 spot order-book snapshot.
- [x] Normalize provider responses behind a single market-data adapter.
- [x] Add freshness timestamps, stale-data detection, bounded retry/backoff and request pacing.
- [x] Add provider health and source provenance to terminal, market list and Market Intelligence panels.
- [ ] Add a reliable historical data store for reproducible backtests.

Exit criteria: every value has a source and timestamp; stale or missing data is clearly marked.

## Phase 2 — Research and intelligence
- [x] Multi-factor technical analysis and higher-timeframe context.
- [x] Market structure levels and conditional scenarios.
- [x] Spot order-book depth imbalance and spread snapshot.
- [ ] Add executed-trade flow / aggressor-side volume where the provider supports it.
- [ ] Add volatility regime, market breadth and cross-asset correlation.
- [ ] Add economic calendar and sourced news with timestamps and links.
- [ ] Add event-risk warnings and explain uncertainty.
- [ ] Add alert rules for price levels, volatility and signal state changes.

Exit criteria: each module uses a documented provider and can degrade gracefully.

## Phase 3 — AI research engine
- [x] Explainable rule-based technical model.
- [ ] Create versioned model configurations and immutable signal snapshots.
- [ ] Add walk-forward and out-of-sample validation.
- [ ] Track precision, recall, expectancy, calibration and drawdown by regime.
- [ ] Compare baselines against more complex models before adopting them.
- [ ] Add optional LLM explanations only after reliable structured data is available; LLM text must not invent inputs or override risk limits.

Exit criteria: publish measured model performance with sample size, period, costs and uncertainty. Never label factor score as win probability.

## Phase 4 — Portfolio and simulation
- [x] Local demo positions, journal and performance summary.
- [x] Educational EMA crossover backtest with modeled fees/slippage.
- [ ] Add position sizing based on fixed cash risk and stop distance.
- [ ] Add realized/unrealized P&L, equity curve, daily/weekly summaries and drawdown tracking.
- [ ] Add strategy comparison and parameter sensitivity.
- [ ] Add funding, spread, partial-fill and provider-specific fee assumptions where relevant.
- [ ] Add export/import and durable trade journal.
- [ ] Add scenario replay and paper-trading event log.

Exit criteria: simulation assumptions are explicit, reproducible and test-covered.

## Phase 5 — Platform infrastructure
- [ ] Select hosting and backend architecture.
- [ ] Add PostgreSQL schema, migrations and backups.
- [ ] Add authentication, session management and account recovery.
- [ ] Add server-side validation, authorization and rate limits.
- [ ] Keep provider secrets on the server; never put API secrets in browser code.
- [ ] Add observability, error reporting, uptime checks and incident procedures.
- [ ] Add data retention, export and account deletion workflows.

Exit criteria: security review, restore test, access-control tests and operational runbooks pass.

## Phase 6 — Product readiness
- [ ] Full keyboard/accessibility and mobile/desktop QA.
- [ ] Browser compatibility and performance budgets.
- [ ] Automated unit, integration, end-to-end and regression tests.
- [ ] Terms, privacy policy, risk disclosures and provider licensing review.
- [ ] Support process, changelog, onboarding and documentation.
- [ ] Staged beta with feedback and issue triage.

Exit criteria: documented release candidate with no critical or high-severity open defects.

## Explicit non-goals for the current prototype
- No real-money order routing.
- No leverage or margin simulation presented as a reliable execution engine.
- No fabricated news, institutional flow, ratings or predictive accuracy.
