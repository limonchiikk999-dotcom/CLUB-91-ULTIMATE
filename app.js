(() => {
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page || "home";
const STORE = "club91_v2";
const defaults = {balance:10000,positions:[],history:[],watch:["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"],symbol:"BTCUSDT",interval:"15m",risk:1};
let state;
try { state = {...defaults,...JSON.parse(localStorage.getItem(STORE)||"{}")}; } catch { state={...defaults}; }
function save(){localStorage.setItem(STORE,JSON.stringify(state));}
const fmt=(n,d=2)=>Number.isFinite(+n)?(+n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
const money=n=>"$"+fmt(n);
const symbolName=s=>s.replace("USDT","/USDT");
const links=[["dashboard.html","▦","Dashboard"],["terminal.html","⌁","Terminal"],["ai.html","✳","AI Core"],["markets.html","◈","Markets"],["signals.html","⌁","Signals"],["portfolio.html","▤","Portfolio"],["backtest.html","◷","Backtesting"],["academy.html","▣","Academy"],["profile.html","◉","Profile"]];
const titles={home:["TRADE SMARTER","Интеллектуальная торговая платформа"],dashboard:["OVERVIEW","Панель управления"],terminal:["EXECUTION","Торговый терминал"],ai:["AI CORE","Аналитический центр"],markets:["MARKET DATA","Рынки"],signals:["OPPORTUNITIES","Сигналы"],portfolio:["RISK & PERFORMANCE","Портфель"],backtest:["STRATEGY LAB","Тестирование стратегий"],academy:["LEARN THE EDGE","Академия"],profile:["YOUR WORKSPACE","Профиль"]};
function shell(content){
 const nav=links.map(([href,ico,label])=>`<a href="${href}" class="${page===href.replace(".html","")?"active":""}"><span class="ico">${ico}</span>${label}</a>`).join("");
 $("#app").innerHTML=`<div class="shell"><aside class="sidebar" id="sidebar"><div class="brand"><div class="brand-mark">91</div><div><b>CLUB 91</b><small>INTELLIGENCE TERMINAL</small></div></div><div class="nav-label">WORKSPACE</div><nav class="nav">${nav}</nav><div class="sidebar-bottom"><div class="mode"><strong>● DEMO MODE</strong><p>Виртуальный баланс. Реальные ордера не отправляются.</p></div></div></aside><main class="main"><header class="topbar"><div style="display:flex;align-items:center;gap:12px"><button class="btn ghost mobile-menu" id="menu">☰</button><div class="crumb">CLUB 91 / <b>${titles[page]?.[1]||"Home"}</b></div></div><div class="top-actions"><span class="live-pill">MARKET FEED</span><span class="demo-pill">DEMO · ${money(state.balance)}</span></div></header><section class="content">${content}</section><footer class="footer">CLUB 91 · Educational demo terminal. Market data may be delayed or unavailable. Signals are algorithmic estimates, not financial advice. No real orders are sent.</footer></main></div>`;
 $("#menu")?.addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
}
function head(k,desc,action=""){return `<div class="page-head"><div><div class="eyebrow">${titles[k][0]}</div><h1>${titles[k][1]}</h1><p>${desc}</p></div>${action}</div>`}
function stat(label,value,sub="",cls=""){return `<div class="card"><div class="card-title">${label}</div><div class="stat-value ${cls}">${value}</div><div class="sub">${sub}</div></div>`}
async function fetchKlines(sym=state.symbol,interval=state.interval,limit=250){
 const binance=`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${interval}&limit=${limit}`;
 try{const r=await fetch(binance);if(!r.ok)throw Error("Binance "+r.status);const a=await r.json();return a.map(x=>({time:x[0]/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));}catch(e){
 const pair=sym.replace("USDT","-USDT");
 const okint={"1m":"1m","5m":"5m","15m":"15m","1h":"1H","4h":"4H","1d":"1D"}[interval]||"15m";
 const r=await fetch(`https://www.okx.com/api/v5/market/candles?instId=${pair}&bar=${okint}&limit=${Math.min(limit,300)}`);
 if(!r.ok)throw Error("Market providers unavailable");
 const j=await r.json();if(j.code!=="0"||!j.data?.length)throw Error("No market data");
 return j.data.reverse().map(x=>({time:+x[0]/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
 }
}
function ema(values,p){let k=2/(p+1),out=Array(values.length).fill(null),v=values.slice(0,p).reduce((a,b)=>a+b,0)/p;out[p-1]=v;for(let i=p;i<values.length;i++){v=values[i]*k+v*(1-k);out[i]=v;}return out;}
function rsi(values,p=14){let out=Array(values.length).fill(null);if(values.length<=p)return out;let g=0,l=0;for(let i=1;i<=p;i++){let d=values[i]-values[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=p;l/=p;out[p]=l===0?100:100-100/(1+g/l);for(let i=p+1;i<values.length;i++){let d=values[i]-values[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;out[i]=l===0?100:100-100/(1+g/l);}return out;}
function atr(c,p=14){let tr=c.map((x,i)=>i?Math.max(x.high-x.low,Math.abs(x.high-c[i-1].close),Math.abs(x.low-c[i-1].close)):x.high-x.low);let out=Array(c.length).fill(null);if(c.length<=p)return out;let v=tr.slice(1,p+1).reduce((a,b)=>a+b,0)/p;out[p]=v;for(let i=p+1;i<c.length;i++){v=(v*(p-1)+tr[i])/p;out[i]=v;}return out;}
function analyze(c){
 const cl=c.map(x=>x.close),e20=ema(cl,20),e50=ema(cl,50),rs=rsi(cl),at=atr(c),i=c.length-1,price=cl[i];
 const fast=ema(cl,12),slow=ema(cl,26),macd=fast[i]-slow[i],sigArr=ema(fast.map((v,j)=>v===null||slow[j]===null?0:v-slow[j]),9),hist=macd-sigArr[i];
 let score=0,reasons=[];
 if(e20[i]>e50[i]){score+=2;reasons.push("EMA 20 выше EMA 50: краткосрочный тренд направлен вверх.");}else{score-=2;reasons.push("EMA 20 ниже EMA 50: краткосрочный тренд направлен вниз.");}
 if(price>e20[i]){score++;reasons.push("Цена выше EMA 20.");}else{score--;reasons.push("Цена ниже EMA 20.");}
 if(rs[i]>52&&rs[i]<70){score++;reasons.push("RSI подтверждает бычий импульс без явной перекупленности.");}
 else if(rs[i]<48&&rs[i]>30){score--;reasons.push("RSI подтверждает слабость без явной перепроданности.");}
 else if(rs[i]>=70)reasons.push("RSI в зоне перекупленности: риск отката повышен.");
 else if(rs[i]<=30)reasons.push("RSI в зоне перепроданности: возможен отскок, но подтверждения нет.");
 if(hist>0){score++;reasons.push("MACD-гистограмма положительная.");}else{score--;reasons.push("MACD-гистограмма отрицательная.");}
 let direction=score>=3?"LONG":score<=-3?"SHORT":"WAIT";
 return {price,e20:e20[i],e50:e50[i],rsi:rs[i],atr:at[i],macd,hist,score,direction,reasons};
}
let chart=null,candleSeries=null,volumeSeries=null,currentCandles=[],lastAnalysis=null;
function chartMarkup(){return `<div class="card chart-card"><div class="chart-head"><div><h3 id="chart-title">${symbolName(state.symbol)} · ${state.interval}</h3><div class="chart-meta" id="chart-price">Загрузка котировок…</div></div><div class="timeframes">${["1m","5m","15m","1h","4h","1d"].map(t=>`<button class="chip ${t===state.interval?"active":""}" data-tf="${t}">${t}</button>`).join("")}</div></div><div id="price-chart"></div></div>`}
function initChart(c){
 const el=$("#price-chart");if(!el||!window.LightweightCharts)return;
 if(chart)chart.remove();
 chart=LightweightCharts.createChart(el,{width:el.clientWidth,height:el.clientHeight,layout:{background:{color:"#151519"},textColor:"#999"},grid:{vertLines:{color:"#24242a"},horzLines:{color:"#24242a"}},rightPriceScale:{borderColor:"#333"},timeScale:{borderColor:"#333",timeVisible:true},crosshair:{mode:0}});
 candleSeries=chart.addCandlestickSeries({upColor:"#31d69a",downColor:"#ff5148",borderUpColor:"#31d69a",borderDownColor:"#ff5148",wickUpColor:"#31d69a",wickDownColor:"#ff5148"});
 candleSeries.setData(c.map(x=>({time:x.time,open:x.open,high:x.high,low:x.low,close:x.close})));
 chart.timeScale().fitContent();
 const ro=new ResizeObserver(()=>{if(chart&&el.clientWidth)chart.applyOptions({width:el.clientWidth,height:el.clientHeight});});ro.observe(el);
                                                                                                                }async function loadChart(){
 try{currentCandles=await fetchKlines();initChart(currentCandles);const a=analyze(currentCandles);lastAnalysis=a;$("#chart-price").textContent=`${money(a.price)} · RSI ${fmt(a.rsi,1)} · ATR ${fmt(a.atr,2)}`;$("#chart-title").textContent=`${symbolName(state.symbol)} · ${state.interval}`;renderAnalysisBits();}
 catch(e){const el=$("#price-chart");if(el)el.innerHTML=`<div class="empty">Не удалось загрузить котировки.<br>${e.message}<br><br>Проверь интернет или попробуй позже.</div>`;$("#chart-price")&&($("#chart-price").textContent="DATA UNAVAILABLE");}
}
function bindChart(){ $$("[data-tf]").forEach(b=>b.onclick=()=>{state.interval=b.dataset.tf;save();$$("[data-tf]").forEach(x=>x.classList.toggle("active",x===b));loadChart();});}
function analysisCard(a){return `<div class="card"><div class="card-title">AI CORE · RULE-BASED MODEL <span class="tag warn">NOT LLM</span></div><div class="signal-box"><div class="sub">ТЕКУЩАЯ ОЦЕНКА</div><div class="signal-main ${a.direction.toLowerCase()}">${a.direction}</div><div class="sub">Сила модели: ${a.score>0?"+":""}${a.score} · не вероятность успеха</div></div><div class="grid three" style="margin-top:13px">${stat("RSI 14",fmt(a.rsi,1),"Momentum")}${stat("EMA 20",fmt(a.e20,2),"Trend")}${stat("ATR 14",fmt(a.atr,2),"Volatility")}</div><div class="panel-label">ПОЧЕМУ МОДЕЛЬ ВЫБРАЛА ЭТО</div>${a.reasons.map(x=>`<div class="list-row"><span>${x}</span><span class="tag">DATA</span></div>`).join("")}<div class="notice" style="margin-top:12px">Сигнал — учебная эвристика по историческим свечам. Он не учитывает новости, стакан, проскальзывание и комиссии полностью. Не является прогнозом.</div></div>`}
function renderAnalysisBits(){if(!lastAnalysis)return;const box=$("#analysis-result");if(box)box.innerHTML=analysisCard(lastAnalysis);}
function calcSetup(direction,entry,stopPct,targetPct){
 const sign=direction==="LONG"?1:-1,sl=entry*(1-sign*stopPct/100),tp=entry*(1+sign*targetPct/100);
 const risk=Math.abs(entry-sl),reward=Math.abs(tp-entry);return {entry,sl,tp,rr:reward/risk};
}
function openDemo(){
 const side=$("#trade-side")?.value||"LONG",entry=lastAnalysis?.price||currentCandles.at(-1)?.close;
 const qty=Number($("#trade-qty")?.value||0),slp=Number($("#trade-sl")?.value||1),tpp=Number($("#trade-tp")?.value||2);
 if(!entry||!qty||qty<=0||!Number.isFinite(qty)){alert("Укажи корректный объём.");return;}
 const s=calcSetup(side,entry,slp,tpp),notional=qty*entry,margin=notional/1;
 if(margin>state.balance){alert("Недостаточно демо-баланса для позиции без плеча.");return;}
 const pos={id:Date.now(),symbol:state.symbol,side,qty,entry,sl:s.sl,tp:s.tp,opened:new Date().toISOString(),margin,fee:0};
 state.balance-=margin;state.positions.unshift(pos);save();render();
}
function closeDemo(id,price=null){
 const i=state.positions.findIndex(p=>p.id===id);if(i<0)return;const p=state.positions[i],exit=price||lastAnalysis?.price||p.entry;
 const pnl=(exit-p.entry)*p.qty*(p.side==="LONG"?1:-1),fee=(p.entry*p.qty+exit*p.qty)*0.0005,net=pnl-fee;
 state.balance+=p.margin+net;state.history.unshift({...p,exit,pnl,fee,net,closed:new Date().toISOString()});state.positions.splice(i,1);save();render();
}
function positionsTable(){
 if(!state.positions.length)return `<div class="empty">Открытых демо-позиций пока нет.</div>`;
 return `<div class="table-wrap"><table><thead><tr><th>ИНСТРУМЕНТ</th><th>НАПРАВЛЕНИЕ</th><th>ВХОД</th><th>ОБЪЁМ</th><th>SL / TP</th><th>ДЕЙСТВИЕ</th></tr></thead><tbody>${state.positions.map(p=>`<tr><td>${symbolName(p.symbol)}</td><td class="${p.side==="LONG"?"positive":"negative"}">${p.side}</td><td>${fmt(p.entry,2)}</td><td>${fmt(p.qty,5)}</td><td>${fmt(p.sl,2)} / ${fmt(p.tp,2)}</td><td><button class="btn danger" data-close="${p.id}">Закрыть</button></td></tr>`).join("")}</tbody></table></div>`;
}
function historyTable(){
 if(!state.history.length)return `<div class="empty">История сделок появится после закрытия позиции.</div>`;
 return `<div class="table-wrap"><table><thead><tr><th>ИНСТРУМЕНТ</th><th>СТОРОНА</th><th>ВХОД → ВЫХОД</th><th>NET P&L</th><th>ДАТА</th></tr></thead><tbody>${state.history.slice(0,30).map(p=>`<tr><td>${symbolName(p.symbol)}</td><td>${p.side}</td><td>${fmt(p.entry,2)} → ${fmt(p.exit,2)}</td><td class="${p.net>=0?"positive":"negative"}">${money(p.net)}</td><td>${new Date(p.closed).toLocaleString("ru-RU")}</td></tr>`).join("")}</tbody></table></div>`;
}
function render(){
 let html="";
 if(page==="home"){
 html=`<div class="hero"><div class="hero-orb"></div><div class="eyebrow">CLUB 91 · INTELLIGENT TRADING PLATFORM</div><h1>АНАЛИЗИРУЙ.<br><span>ДЕЙСТВУЙ.</span><br>КОНТРОЛИРУЙ РИСК.</h1><p>Рыночные данные, алгоритмический анализ, торговые сценарии и демо-терминал в единой рабочей среде. Без обещаний лёгких денег и выдуманных сигналов.</p><div class="hero-actions"><a class="btn" href="terminal.html">Открыть терминал ↗</a><a class="btn secondary" href="ai.html">Запустить AI Core</a></div></div><div class="grid stats">${stat("DEMO BALANCE",money(state.balance),"Virtual funds")}${stat("OPEN POSITIONS",state.positions.length,"Demo only")}${stat("CLOSED TRADES",state.history.length,"Local history")}${stat("RISK MODE","1%","Default risk per idea")}</div><div class="grid three"><div class="card"><h3>AI Core</h3><p class="sub">EMA, RSI, ATR и MACD с объяснением каждого фактора.</p><a class="accent" href="ai.html">Перейти к анализу →</a></div><div class="card"><h3>Trading Terminal</h3><p class="sub">График, сценарий, контроль объёма и демо-исполнение.</p><a class="accent" href="terminal.html">Перейти к сделкам →</a></div><div class="card"><h3>Risk Engine</h3><p class="sub">Расчёт риска, стопа, цели и отношения риск/прибыль.</p><a class="accent" href="portfolio.html">Управление риском →</a></div></div>`;
 }
 if(page==="dashboard"){
 html=head(page,"Сводка по демо-счёту, позициям и результатам.")+`<div class="grid stats">${stat("DEMO BALANCE",money(state.balance),"Available virtual funds")}${stat("OPEN POSITIONS",state.positions.length,"Active")}${stat("CLOSED TRADES",state.history.length,"Recorded locally")}${stat("NET P&L",money(state.history.reduce((a,p)=>a+p.net,0)),"After estimated fees",state.history.reduce((a,p)=>a+p.net,0)>=0?"up":"down")}</div><div class="grid two"><div class="card"><h3>Открытые позиции</h3><div style="margin-top:12px">${positionsTable()}</div></div><div class="card"><h3>Последние сделки</h3><div style="margin-top:12px">${historyTable()}</div></div></div>`;
 }
 if(page==="terminal"){
 html=head(page,"Рыночный график и демо-исполнение. Все ордера виртуальные.")+`<div class="notice">DEMO ONLY. Используется виртуальный баланс. Здесь нет подключения к биржевому аккаунту и нет отправки реальных ордеров.</div><div class="grid two"><div>${chartMarkup()}<div class="card" style="margin-top:14px"><h3>Открытые позиции</h3><div id="positions" style="margin-top:10px">${positionsTable()}</div></div></div><div class="grid" style="align-content:start"><div class="card"><div class="card-title">DEMO ORDER TICKET <span class="tag warn">PAPER</span></div><div class="form-grid" style="margin-top:15px"><div class="field full"><label>ИНСТРУМЕНТ</label><select id="trade-symbol">${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT"].map(s=>`<option ${s===state.symbol?"selected":""}>${s}</option>`).join("")}</select></div><div class="field"><label>НАПРАВЛЕНИЕ</label><select id="trade-side"><option>LONG</option><option>SHORT</option></select></div><div class="field"><label>ОБЪЁМ (BASE)</label><input id="trade-qty" type="number" step="0.0001" min="0" value="0.001"></div><div class="field"><label>STOP LOSS %</label><input id="trade-sl" type="number" min=".1" max="20" step=".1" value="1"></div><div class="field"><label>TAKE PROFIT %</label><input id="trade-tp" type="number" min=".1" max="50" step=".1" value="2"></div><div class="field full"><button class="btn" id="open-trade" style="width:100%">Открыть демо-позицию</button></div></div><div class="sub" style="margin-top:12px">Исполнение по последней доступной цене. Плечо отключено. Комиссия учитывается при закрытии ориентировочно.</div></div><div class="card"><h3>Текущий сценарий</h3><div id="analysis-result" style="margin-top:12px"><div class="empty">Ожидание рыночных данных…</div></div></div></div></div>`;
 }
 if(page==="ai"){
 html=head(page,"Объяснимый алгоритмический анализ. Модель не является подключённой LLM.")+`<div class="grid two"><div>${chartMarkup()}</div><div id="analysis-result"><div class="empty">Загрузка анализа…</div></div></div><div class="grid three" style="margin-top:14px">${stat("MODEL","EMA / RSI / ATR","Deterministic rules")}${stat("DECISION","LONG / SHORT / WAIT","No forced signal")}${stat("DATA","Public market APIs","No private keys")}</div>`;
 }
 if(page==="markets"){
 html=head(page,"Криптовалюты с публичными котировками. Forex и акции добавляются только после подключения надёжных источников.")+`<div class="notice">Для криптовалют используются публичные API Binance с резервным источником OKX. Если API недоступны, данные не подменяются выдуманными ценами.</div><div class="grid two"><div class="card"><h3>WATCHLIST</h3><div id="market-list"><div class="empty">Загрузка рынка…</div></div></div><div class="card"><h3>ПОДКЛЮЧЕНИЕ ДАННЫХ</h3><div class="list-row"><span>Binance Spot API</span><span class="tag good">PUBLIC</span></div><div class="list-row"><span>OKX Market API</span><span class="tag good">FALLBACK</span></div><div class="list-row"><span>Forex / Stocks</span><span class="tag warn">NOT CONNECTED</span></div><p class="sub">Не отображаем фиктивные цены для рынков, у которых нет источника данных.</p></div></div>`;
 }
 if(page==="signals"){
 html=head(page,"Сигналы рассчитываются по последним загруженным свечам. Это не торговые рекомендации.")+`<div class="grid stats">${stat("SIGNAL TYPE","RULE-BASED","EMA / RSI / MACD")}${stat("TIMEFRAME",state.interval,"Current selected")}${stat("SYMBOL",symbolName(state.symbol),"Current instrument")}${stat("EXECUTION","MANUAL DEMO","No auto-trading")}</div><div class="card" id="analysis-result"><div class="empty">Загрузка данных для сигнала…</div></div>`;
 }
 if(page==="portfolio"){
 const pnl=state.history.reduce((a,p)=>a+p.net,0),gross=state.balance+state.positions.reduce((a,p)=>a+p.margin,0);
 html=head(page,"Контроль виртуального капитала, истории и риска.")+`<div class="grid stats">${stat("AVAILABLE BALANCE",money(state.balance),"Free demo funds")}${stat("CLOSED NET P&L",money(pnl),"Estimated fees included",pnl>=0?"up":"down")}${stat("OPEN RISK",money(state.positions.reduce((a,p)=>a+Math.abs(p.entry-p.sl)*p.qty,0)),"Distance to stop")}${stat("EQUITY (APPROX.)",money(gross+pnl),"Demo estimate")}</div><div class="grid two"><div class="card"><h3>Открытые позиции</h3><div id="positions" style="margin-top:12px">${positionsTable()}</div></div><div class="card"><h3>История закрытых сделок</h3><div style="margin-top:12px">${historyTable()}</div></div></div><div class="card" style="margin-top:14px"><h3>Risk rules</h3><div class="list-row"><span>Риск на идею (ориентир)</span><b>1% капитала</b></div><div class="list-row"><span>Плечо</span><b>Отключено</b></div><div class="list-row"><span>Реальные средства</span><b class="positive">Не используются</b></div></div>`;
 } if(page==="backtest"){
 html=head(page,"Учебный тест простой EMA-стратегии на исторических свечах без использования будущих данных.")+`<div class="notice">Бэктест — упрощённая модель без полной симуляции ликвидности, спреда, проскальзывания и биржевых комиссий. Результаты не предсказывают будущую доходность.</div><div class="card"><div class="form-grid"><div class="field"><label>ИНСТРУМЕНТ</label><select id="bt-symbol">${["BTCUSDT","ETHUSDT","SOLUSDT"].map(s=>`<option>${s}</option>`).join("")}</select></div><div class="field"><label>ТАЙМФРЕЙМ</label><select id="bt-tf">${["15m","1h","4h","1d"].map(s=>`<option>${s}</option>`).join("")}</select></div><div class="field full"><button class="btn" id="run-backtest">Запустить тест</button></div></div><div id="bt-result" style="margin-top:18px" class="empty">Выбери параметры и запусти тест.</div></div>`;
 }
 if(page==="academy"){
 html=head(page,"Короткая база знаний для дисциплинированной работы с рынком.")+`<div class="grid three">${[["01","Структура рынка","HH, HL, LH, LL, BOS и CHoCH описывают последовательность максимумов и минимумов. Сначала научись видеть контекст, затем ищи вход."],["02","Индикаторы","EMA показывает сглаженное направление, RSI измеряет импульс, ATR оценивает волатильность. Ни один индикатор не даёт гарантированного сигнала."],["03","Риск-менеджмент","Размер позиции определяется расстоянием до стопа и допустимым денежным риском, а не желанием быстро заработать."],["04","План сделки","До входа определи сценарий, точку отмены идеи, стоп, цель и отношение потенциальной прибыли к риску."],["05","Журнал","Записывай причину входа, эмоции, соблюдение плана, результат после комиссий и вывод на будущее."],["06","Бэктест","Проверяй стратегию на разных периодах, избегай lookahead bias и отделяй выбор параметров от финального теста."]].map(x=>`<div class="card"><div class="eyebrow">${x[0]} / LESSON</div><h3 style="margin:12px 0">${x[1]}</h3><p class="sub" style="line-height:1.8">${x[2]}</p></div>`).join("")}</div>`;
 }
 if(page==="profile"){
 html=head(page,"Локальные настройки демо-терминала на этом устройстве.")+`<div class="grid two"><div class="card"><h3>Профиль терминала</h3><div class="list-row"><span>Режим</span><b class="accent">DEMO</b></div><div class="list-row"><span>Виртуальный баланс</span><b>${money(state.balance)}</b></div><div class="list-row"><span>Выбранный рынок</span><b>${symbolName(state.symbol)}</b></div><div class="list-row"><span>Таймфрейм</span><b>${state.interval}</b></div></div><div class="card"><h3>Управление данными</h3><p class="sub">Позиции, история и настройки сохраняются в localStorage текущего браузера. Очистка данных браузера удалит локальную историю.</p><button class="btn danger" id="reset-demo">Сбросить демо-счёт и историю</button></div></div>`;
 }
 shell(html);
 bindCommon();
 if(["terminal","ai","signals"].includes(page)){bindChart();loadChart();}
 if(page==="markets")loadMarkets();
 if(page==="terminal")bindTerminal();
 if(page==="dashboard"||page==="portfolio")bindPositionButtons();
 if(page==="backtest")bindBacktest();
 if(page==="profile")$("#reset-demo").onclick=()=>{if(confirm("Сбросить баланс, позиции и историю?")){state={...defaults};save();render();}};
}
function bindCommon(){
 $("#trade-symbol")?.addEventListener("change",e=>{state.symbol=e.target.value;save();loadChart();});
}
function bindTerminal(){
 $("#open-trade").onclick=openDemo;
}
function bindPositionButtons(){
 $$("[data-close]").forEach(b=>b.onclick=()=>closeDemo(Number(b.dataset.close)));
}
async function loadMarkets(){
 const box=$("#market-list");let rows=[];
 for(const s of state.watch){try{const c=await fetchKlines(s,"15m",3),last=c.at(-1),prev=c.at(-2),chg=(last.close-prev.close)/prev.close*100;rows.push(`<div class="market-row"><div><div class="symbol">${symbolName(s)}</div><div class="sub">Spot · Public feed</div></div><div class="price">${money(last.close)}<div class="${chg>=0?"positive":"negative"}">${chg>=0?"+":""}${fmt(chg,2)}%</div></div></div>`);}catch{rows.push(`<div class="market-row"><div class="symbol">${symbolName(s)}</div><span class="tag warn">DATA UNAVAILABLE</span></div>`);}}
 box.innerHTML=rows.join("");
}
async function runBacktest(){
 const sym=$("#bt-symbol").value,tf=$("#bt-tf").value,box=$("#bt-result");box.className="empty";box.textContent="Загружаем исторические свечи…";
 try{
 const c=await fetchKlines(sym,tf,300),cl=c.map(x=>x.close),e1=ema(cl,20),e2=ema(cl,50);let pos=0,entry=0,trades=[];
 for(let i=51;i<c.length;i++){
  const crossUp=e1[i]>e2[i]&&e1[i-1]<=e2[i-1],crossDn=e1[i]<e2[i]&&e1[i-1]>=e2[i-1];
  if(!pos&&crossUp){pos=1;entry=cl[i];}
  else if(pos&&crossDn){trades.push((cl[i]-entry)/entry);pos=0;}
 }
 if(pos)trades.push((cl.at(-1)-entry)/entry);
 const wins=trades.filter(x=>x>0).length,ret=trades.reduce((a,b)=>a+b,0)*100,win=trades.length?wins/trades.length*100:0;
 box.className="";box.innerHTML=`<div class="grid three">${stat("CLOSED TRADES",trades.length,"EMA 20/50 cross")}${stat("WIN RATE",fmt(win,1)+"%","Historical sample")}${stat("SIMPLE RETURN",fmt(ret,2)+"%","Uncompounded, before costs",ret>=0?"up":"down")}</div><p class="sub" style="margin-top:12px">Период: ${new Date(c[0].time*1000).toLocaleString()} — ${new Date(c.at(-1).time*1000).toLocaleString()}. Тест использует сигнал на закрытии свечи и условное исполнение по её close. Комиссии и проскальзывание не моделируются.</p>`;
 }catch(e){box.textContent="Бэктест не выполнен: "+e.message;}
}
function bindBacktest(){$("#run-backtest").onclick=runBacktest;}
render();
})();
