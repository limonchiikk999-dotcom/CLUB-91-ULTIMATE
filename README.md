# CLUB 91 ULTIMATE — Golden Dynasty Neon

## Что это

Обновлённый визуальный слой: Obsidian Black + Royal Gold, неоновые золотые ореолы, премиальные панели и адаптивная главная страница. Торговая логика и демо-хранилище исходного проекта сохранены.
Адаптивный статический сайт для GitHub Pages: dashboard, terminal, AI Core, markets, signals, portfolio, backtesting, academy и profile.

## Важно
- Только DEMO. Реальные ордера не отправляются.
- AI Core — прозрачная rule-based модель на EMA, RSI, ATR и MACD, а не подключённая LLM.
- Криптоданные загружаются из публичного Binance API с резервным OKX API.
- Если источники недоступны, сайт показывает ошибку вместо выдуманных котировок.
- Демо-состояние хранится в localStorage конкретного браузера.
- Forex/Stocks не показывают фиктивные цены: для них потребуется отдельный надёжный data provider.
- Это учебный прототип, не финансовый совет и не система гарантированной доходности.

## Публикация на GitHub Pages
1. Распакуйте архив.
2. Загрузите ВСЕ файлы и папку `assets` (если добавите её) в корень репозитория `club91`.
3. В GitHub откройте Settings → Pages.
4. Source: Deploy from a branch.
5. Branch: `main`, folder: `/(root)`.
6. Сохраните настройки и дождитесь публикации.

## Файлы
- `index.html` — главная
- `dashboard.html` — сводка
- `terminal.html` — график и демо-торговля
- `ai.html` — алгоритмический AI Core
- `markets.html` — список рынков
- `signals.html` — сигналы
- `portfolio.html` — позиции и журнал
- `backtest.html` — упрощённый бэктест
- `academy.html` — обучение
- `profile.html` — настройки
- `style.css` — единый дизайн
- `app.js` — логика приложения

## Текущие технические границы
- Приложение остаётся статическим клиентским прототипом: нет серверной базы данных, аутентификации и синхронизации между устройствами.
- Терминал использует Binance kline WebSocket для активного инструмента; REST-котировки Binance и резервный OKX используются для загрузки свечей.
- Market Intelligence получает публичные свечи и снимок первых 20 уровней спотового стакана через Binance Depth API с резервным OKX Books API.
- News Intelligence, экономический календарь, Forex/Stocks data и фундаментальные источники пока не подключены.
- AI Core — rule-based техническая модель, а не LLM. Балл отражает согласованность факторов, а не вероятность прибыли.
- Backtest — упрощённая EMA 20/50 crossover модель с закрытыми свечами, исполнением на следующем открытии, модельными комиссиями и проскальзыванием. Она не заменяет walk-forward / out-of-sample исследование и не моделирует полный стакан.
- Состояние демо-счёта хранится в localStorage конкретного браузера. Очистка данных браузера удалит локальную историю.
- Нет серверного мониторинга, резервного копирования, защищённого хранения пользовательских данных или production SLA.
- Реальные биржевые ордера не отправляются.


## CLUB 91 v2 additions
- Interactive Academy learning path with locally saved lesson progress.
- Knowledge check for basic risk calculations.
- Practice-task counter for demo chart review.
- Performance page with win rate, net result, profit factor and trade journal.
- New page: `performance.html`.
All progress and demo history remain local to the current browser. No real-money trading or guaranteed income features are included.

- AI Core: staged scan animation with a central royal-gold ring. During scanning it shows progress; when complete it settles on a 0–100 technical-factor confluence score. The score is not a probability of profit.
- AI analysis combines EMA trend and slope, RSI momentum, MACD histogram, recent swing structure, relative volume, ATR-based volatility filtering and a higher-timeframe EMA confirmation where data is available. It excludes the still-forming candle where possible and shows LONG / SHORT only when minimum confluence and directional separation thresholds are met; otherwise it returns WAIT.
- Entry / Stop Loss / Take Profit are educational scenario levels derived from the latest closed candle and ATR. They are not execution instructions or validated predictions.
- Improving a score does not establish predictive accuracy. Accuracy must be measured with out-of-sample and walk-forward tests including fees, spread and slippage.


## Market Intelligence Research Desk
- New `intelligence.html` research workspace with a responsive premium dashboard.
- Live public OHLCV candles from Binance with OKX fallback, selectable BTC/ETH/BNB/SOL and 15m/1h/4h/1d timeframes.
- Transparent technical factor panel: EMA trend, RSI momentum, local price structure, relative volume, ATR volatility and higher-timeframe EMA context when available.
- Local swing-high / swing-low reference levels and three conditional scenarios.
- Data coverage explicitly labels order-book/flow, news/calendar and Forex/Stocks fundamentals as not connected.
- Factor score is technical confluence, not a probability of profit. The page is research/demo only and sends no orders.


## Market Flow
- Market Intelligence показывает snapshot первых 20 уровней Binance Spot Order Book с резервным OKX Books API.
- Отображаются номинальная глубина BID/ASK, дисбаланс и спред в basis points.
- Это снимок стакана, не поток исполненных сделок и не «институциональный поток». Если оба источника недоступны, блок показывает отсутствие данных.

## Backtest methodology update
- Используются только закрытые исторические свечи.
- Сигнал EMA 20/50 определяется по закрытию предыдущей свечи, условное исполнение происходит на открытии следующей.
- В расчёт заложены модельные комиссии 0.05% на сторону и проскальзывание 0.02% на сторону.
- Отображаются net return, win rate, profit factor, max drawdown и ending equity.
- Модель использует 100% капитала на позицию без плеча. Это учебная демонстрация с ограниченной выборкой, не прогноз доходности.

## Project documentation
- `docs/TECHNICAL_AUDIT.md` — текущие результаты технического аудита.
- `docs/PRODUCT_ROADMAP.md` — этапы развития до production-ready продукта.


## Quality checks
- GitHub Actions workflow: `.github/workflows/club91-quality.yml`.
- Checks JavaScript syntax for `app.js` and `intelligence.js`.
- Runs `scripts/validate.mjs` to verify page wiring, key demo functions, research-panel selectors and the absence of real exchange order endpoints.
- The latest recorded quality run passed: 49129464527.


## Shared Market Data Infrastructure
- `market-data.js` is the shared browser-side adapter used by the terminal, markets, AI, signals, backtest and Market Intelligence pages.
- Public spot OHLCV providers: Binance, OKX, KuCoin, Gate, Coinbase and Kraken, with per-provider symbol/timeframe coverage and ordered fallback.
- The terminal accepts custom USDT-quoted pairs and exposes 1m through monthly chart intervals where the selected provider supports them.
- Terminal live candles use Binance WebSocket with automatic OKX WebSocket failover for supported USDT pairs.
- Requests use timeouts, one bounded retry for transient failures, per-origin pacing and in-flight request deduplication.
- OHLCV rows are normalized, validated, deduplicated and sorted before use.
- Candle metadata includes provider, fetch time, last candle time, candle age and a stale-data flag.
- The terminal blocks new demo entries and AI scans when its candle feed is stale; Market Intelligence suppresses its technical scenario until fresh candles arrive.
- Order-book snapshots carry provider and fetch timestamps. This is depth data, not executed trade flow.
- AI Core displays nine expandable analytics rings. Trend, momentum, structure, volume, volatility, higher-timeframe context, order-book imbalance, scenario R:R and factor confluence are derived from available inputs; unavailable inputs remain explicitly unavailable.
- Symbol changes invalidate the previous analysis until fresh candles arrive. Stale feeds block AI scans and demo entries. Demo stops use candle ranges only when the position was already open at the start of that candle, avoiding pre-entry stop triggers.
- Manual demo closes use a cached quote for the same instrument, never the currently selected pair price.
- Provider health can be inspected through `window.CLUB91MarketData.getHealth()`.
