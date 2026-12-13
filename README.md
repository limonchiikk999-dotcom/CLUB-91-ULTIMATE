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

## Ограничения текущей версии
Это клиентский прототип. Нет серверной базы данных, аутентификации, серверного AI, защищённого хранения секретов, реального брокерского подключения, полного симулятора ликвидации/маржи, WebSocket-потока, новостного движка и полноценного production backtesting. Эти функции требуют отдельной архитектуры и тестирования.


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
