import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => {
  assert.ok(existsSync(path), `Missing required file: ${path}`);
  return readFileSync(path, "utf8");
};

const pages = {
  "index.html": "home",
  "dashboard.html": "dashboard",
  "terminal.html": "terminal",
  "ai.html": "ai",
  "markets.html": "markets",
  "signals.html": "signals",
  "portfolio.html": "portfolio",
  "backtest.html": "backtest",
  "academy.html": "academy",
  "performance.html": "performance",
  "profile.html": "profile"
};

for (const [file, page] of Object.entries(pages)) {
  const html = read(file);
  assert.match(html, new RegExp(`data-page=["']${page}["']`), `${file}: wrong or missing page identifier`);
  assert.match(html, /style\.css/, `${file}: shared stylesheet missing`);
  assert.match(html, /market-data\.js/, `${file}: shared market data adapter missing`);
  assert.match(html, /app\.js/, `${file}: application script missing`);
  assert.ok(html.includes("app.js?v=ultimate-release-20261218-3"), `${file}: application script cache version is stale`);
  assert.ok(html.includes("market-data.js?v=ultimate-release-20261218-3"), `${file}: market data cache version is stale`);
}

const adapter = read("market-data.js");
for (const marker of ["async function requestJson(", "async function getCandles(", "async function getOrderBook(", "AbortController", "retries=1", "function getHealth()"]) assert.ok(adapter.includes(marker), `market-data.js missing resilience feature: ${marker}`);

for (const marker of ["async function kucoinCandles(", "async function gateCandles(", 'KuCoin:{status:"unknown"', 'Gate:{status:"unknown"']) {
  assert.ok(adapter.includes(marker), `market-data.js missing additional public provider: ${marker}`);
}

const app = read("app.js");

for (const marker of ["strictPreferred=false", "if(strictPreferred)", "preferred.run(symbol,tf,limit)"]) {
  assert.ok(adapter.includes(marker), `market-data.js missing strict same-source selection: ${marker}`);
}
for (const marker of ["rows.meta?.stale", "marketDataSource===\"OKX\"", "SAME-SOURCE REST POLL"]) {
  assert.ok(app.includes(marker), `app.js missing same-source freshness handling: ${marker}`);
}


for (const marker of ["async function pollRestCandle()", "startSameSourcePolling()", "marketDataSource=marketDataMeta?.source||null", "fetchKlines(state.symbol,state.interval,250,marketDataSource,true)", "source.includes(\"WebSocket\")"]) {
  assert.ok(app.includes(marker), `app.js missing same-source live feed handling: ${marker}`);
}

for (const marker of [
  "function createDefaultState()",
  "function render()",
  "function checkStops(",
  "function closeDemo(",
  "async function runBacktest()",
  "function performanceMarkup()",
  "function bindScan()",
  "function setFeedStatus(",
  "marketDataStale||!lastAnalysis"
]) assert.ok(app.includes(marker), `app.js missing required behavior: ${marker}`);

assert.ok(!app.includes("/api/v3/order"), "Real exchange order endpoint must not be present in the demo app.");
assert.ok(!app.includes("api/v3/order?"), "Real exchange order endpoint must not be present in the demo app.");

const sharedCss = read("style.css");
assert.ok(!sharedCss.includes("}  gap: 5px;"), "Malformed navigation CSS fragment is present.");


const providerSource = read("market-data.js");
assert.ok(!providerSource.includes("coinbaseCandles") && !providerSource.includes("krakenCandles"), "USDT pairs must not silently fall back to USD-quoted candles.");

const researchHtml = read("intelligence.html");
assert.match(researchHtml, /market-data\.js/, "intelligence.html: shared market data adapter missing");
for (const id of ["asset", "timeframe", "intel-chart", "flow-bid", "flow-ask", "flow-imbalance", "flow-spread", "flow-levels"]) {
  assert.ok(researchHtml.includes(`id="${id}"`), `intelligence.html missing #${id}`);
}
const researchJs = read("intelligence.js");
for (const marker of ["async function getOrderBook(", "function normalizeBook(", "function renderOrderBook(", "renderOrderBook(results[2])", "DATA STALE", "meta.fetchedAt"]) {
  assert.ok(researchJs.includes(marker), `intelligence.js missing required Market Flow behavior: ${marker}`);
}


const legacyAiPage = read("ai-core-live.html");
assert.ok(legacyAiPage.includes("url=ai.html"), "legacy AI Core route must redirect to the canonical AI page.");
assert.ok(!legacyAiPage.includes("new Function"), "legacy AI Core route must not evaluate fetched source code.");

const aiPage = read("ai.html");
const chartScripts = aiPage.split("<script").slice(1).filter(part => part.slice(0, part.indexOf("</script>")).includes("lightweight-charts"));
assert.equal(chartScripts.length, 1, "ai.html must load one Lightweight Charts script element.");
assert.doesNotMatch(aiPage, /new Function\s*\(/, "ai.html must not evaluate fetched source code dynamically.");
assert.ok(aiPage.indexOf("market-data.js") < aiPage.indexOf("app.js"), "ai.html must load the shared market data adapter before app.js.");


const aiSource = read("app.js");
for (const marker of ["function metricRings(a)", "TREND", "MOMENTUM", "STRUCTURE", "VOLUME", "VOLATILITY", "MTF", "LIQUIDITY", "RISK", "CONFLUENCE", "getOrderBook(state.symbol,20)"]) {
  assert.ok(aiSource.includes(marker), `app.js missing measurable analytics ring behavior: ${marker}`);
}


assert.equal(app.split("function analysisCard(a){").length - 1, 1, "app.js must contain one authoritative analysisCard renderer.");
for (const marker of ["function normalizeSymbol(raw)", "bindSymbolInput(\"#ai-symbol-custom\",\"#apply-ai-symbol\")", "bindSymbolInput(\"#trade-symbol-custom\",\"#apply-trade-symbol\")", "OKX WebSocket", "candle1M"]) {
  assert.ok(app.includes(marker), `app.js missing multi-symbol or live-provider fallback: ${marker}`);
}


for (const marker of ["let latestPrices={}", "marketDataStale=true;", "if(!marketDataStale)connectLiveFeed()", "const cachedForPosition=latestPrices[p.symbol]", "checkStops(lastAnalysis.price,state.symbol,currentCandles.at(-1))"]) {
  assert.ok(app.includes(marker), `app.js missing safety guard for stale data or symbol-specific execution: ${marker}`);
}


for (const marker of ["const barStartedAt=Number(candleRange?.time)*1000", "const openedAt=Date.parse(p.opened||\"\")", "const rangeApplies=p=>"]) {
  assert.ok(app.includes(marker), `app.js missing entry-time-aware stop handling: ${marker}`);
}

console.log("CLUB 91 validation passed: page wiring, core demo logic, research panel and no-live-order guard.");
