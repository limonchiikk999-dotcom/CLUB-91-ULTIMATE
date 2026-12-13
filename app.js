(() => {
"use strict";

const $ = (s,r=document) => r.querySelector(s);
const $$ = (s,r=document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page || "home";
const STORE = "club91_v3";

const defaults = {
  balance:10000, positions:[], history:[],
  watch:["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"],
  symbol:"BTCUSDT", interval:"15m", risk:1,
  academy:{completed:[],quizBest:0,practice:0}
};

let state;
try {
  const saved = JSON.parse(localStorage.getItem(STORE)||"{}");
  state = {...defaults,...saved,
    academy:{...defaults.academy,...(saved.academy||{})}
  };
} catch { state={...defaults}; }

function save(){
  localStorage.setItem(STORE,JSON.stringify(state));
}

const fmt=(n,d=2)=>Number.isFinite(+n)
  ? (+n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})
  : "—";
const money=n=>"$"+fmt(n);
const symbolName=s=>s.replace("USDT","/USDT");

const links=[
 ["dashboard.html","▦","Dashboard"],
 ["terminal.html","⌁","Terminal"],
 ["ai.html","✳","AI Core"],
 ["markets.html","◈","Markets"],
 ["signals.html","⌁","Signals"],
 ["portfolio.html","▤","Portfolio"],
 ["backtest.html","◷","Backtesting"],
 ["academy.html","▣","Academy"],
 ["performance.html","↗","Performance"],
 ["profile.html","◉","Profile"]
];

const titles={
 home:["TRADE SMARTER","Интеллектуальная торговая платформа"],
 dashboard:["OVERVIEW","Панель управления"],
 terminal:["EXECUTION","Торговый терминал"],
 ai:["AI CORE","Аналитический центр"],
 markets:["MARKET DATA","Рынки"],
 signals:["OPPORTUNITIES","Сигналы"],
 portfolio:["RISK & PERFORMANCE","Портфель"],
 backtest:["STRATEGY LAB","Тестирование стратегий"],
 academy:["LEARN THE EDGE","Академия"],
 performance:["PERFORMANCE LAB","Статистика и прогресс"],
 profile:["YOUR WORKSPACE","Профиль"]
};

function shell(content){
 const nav=links.map(([href,ico,label])=>
 `<a href="${href}" class="${page===href.replace(".html","")?"active":""}">
 <span class="ico">${ico}</span>${label}</a>`).join("");

 $("#app").innerHTML=`
 <div class="shell">
 <aside class="sidebar" id="sidebar">
 <div class="brand"><div class="brand-mark">91</div>
 <div><b>CLUB 91</b><small>INTELLIGENCE TERMINAL</small></div></div>
 <div class="nav-label">WORKSPACE</div>
 <nav class="nav">${nav}</nav>
 <div class="sidebar-bottom"><div class="mode">
 <strong>● DEMO MODE</strong>
 <p>Виртуальный баланс. Реальные ордера не отправляются.</p>
 </div></div></aside>
 <main class="main">
 <header class="topbar">
 <div style="display:flex;align-items:center;gap:12px">
 <button class="btn ghost mobile-menu" id="menu">☰</button>
 <div class="crumb">CLUB 91 / <b>${titles[page]?.[1]||"Home"}</b></div>
 </div>
 <div class="top-actions"><span class="live-pill">MARKET FEED</span>
 <span class="demo-pill">DEMO · ${money(state.balance)}</span></div>
 </header>
 <section class="content">${content}</section>
 <footer class="footer">CLUB 91 · Educational demo terminal.
 Market data may be delayed or unavailable. Signals are algorithmic estimates.
 No real orders are sent.</footer>
 </main></div>`;

 $("#menu")?.addEventListener("click",()=>$(
 "#sidebar").classList.toggle("open"));
}

function head(k,desc,action=""){
 return `<div class="page-head"><div>
 <div class="eyebrow">${titles[k][0]}</div>
 <h1>${titles[k][1]}</h1><p>${desc}</p>
 </div>${action}</div>`;
}

function stat(label,value,sub="",cls=""){
 return `<div class="card"><div class="card-title">${label}</div>
 <div class="stat-value ${cls}">${value}</div>
 <div class="sub">${sub}</div></div>`;
}

async function fetchKlines(sym=state.symbol,interval=state.interval,limit=250){
 const url=`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${interval}&limit=${limit}`;
 try{
  const r=await fetch(url);
  if(!r.ok) throw Error("Binance "+r.status);
  const a=await r.json();
  return a.map(x=>({time:x[0]/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
 }catch(e){
  const pair=sym.replace("USDT","-USDT");
  const bar={"1m":"1m","5m":"5m","15m":"15m","1h":"1H","4h":"4H","1d":"1D"}[interval]||"15m";
  const r=await fetch(`https://www.okx.com/api/v5/market/candles?instId=${pair}&bar=${bar}&limit=${Math.min(limit,300)}`);
  if(!r.ok) throw Error("Поставщики котировок недоступны");
  const j=await r.json();
  if(j.code!=="0"||!j.data?.length) throw Error("Нет рыночных данных");
  return j.data.reverse().map(x=>({time:+x[0]/1000,open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
 }
}

function ema(values,p){
 const out=Array(values.length).fill(null),k=2/(p+1);
 if(values.length<p)return out;
 let v=values.slice(0,p).reduce((a,b)=>a+b,0)/p;
 out[p-1]=v;
 for(let i=p;i<values.length;i++){v=values[i]*k+v*(1-k);out[i]=v;}
 return out;
}

function rsi(values,p=14){
 const out=Array(values.length).fill(null);
 if(values.length<=p)return out;
 let g=0,l=0;
 for(let i=1;i<=p;i++){
  const d=values[i]-values[i-1];
  g+=Math.max(d,0);l+=Math.max(-d,0);
 }
 g/=p;l/=p;
 out[p]=l===0?100:100-100/(1+g/l);
 for(let i=p+1;i<values.length;i++){
  const d=values[i]-values[i-1];
  g=(g*(p-1)+Math.max(d,0))/p;
  l=(l*(p-1)+Math.max(-d,0))/p;
  out[i]=l===0?100:100-100/(1+g/l);
 }
 return out;
}

function atr(c,p=14){
 const tr=c.map((x,i)=>i?Math.max(
  x.high-x.low,
  Math.abs(x.high-c[i-1].close),
  Math.abs(x.low-c[i-1].close)
 ):x.high-x.low);
 const out=Array(c.length).fill(null);
 if(c.length<=p)return out;
 let v=tr.slice(1,p+1).reduce((a,b)=>a+b,0)/p;
 out[p]=v;
 for(let i=p+1;i<c.length;i++){v=(v*(p-1)+tr[i])/p;out[i]=v;}
 return out;
}

function analyze(c){
 if(!c||c.length<60) throw Error("Недостаточно свечей для анализа");

 const close=c.map(x=>x.close);
 const e20=ema(close,20);
 const e50=ema(close,50);
 const rr=rsi(close,14);
 const aa=atr(c,14);
 const i=c.length-1;

 const price=close[i];
 const fast=e20[i];
 const slow=e50[i];
 const rv=rr[i];
 const av=aa[i];

 let long=0,short=0,reasons=[];

 if(fast>slow){
  long+=2;
  reasons.push("EMA 20 выше EMA 50: краткосрочный тренд восходящий.");
 }else{
  short+=2;
  reasons.push("EMA 20 ниже EMA 50: краткосрочный тренд нисходящий.");
 }

 if(price>fast){
  long++;
  reasons.push("Цена находится выше EMA 20.");
 }else{
  short++;
  reasons.push("Цена находится ниже EMA 20.");
 }

 if(rv>50&&rv<70){
  long++;
  reasons.push("RSI подтверждает положительный импульс.");
 }else if(rv<50&&rv>30){
  short++;
  reasons.push("RSI подтверждает отрицательный импульс.");
 }else if(rv>=70){
  reasons.push("RSI показывает возможную перекупленность.");
 }else if(rv<=30){
  reasons.push("RSI показывает возможную перепроданность.");
 }

 const direction=long>short?"LONG":short>long?"SHORT":"WAIT";
 const confidence=Math.round(Math.max(long,short)/4*100);

 const distance=Math.max(av*1.5,price*0.002);
 const entry=price;
 const sl=direction==="LONG"?entry-distance:
  direction==="SHORT"?entry+distance:0;
 const tp=direction==="LONG"?entry+distance*2:
  direction==="SHORT"?entry-distance*2:0;

 return {
  price,ema20:fast,ema50:slow,rsi:rv,atr:av,
  longScore:long,shortScore:short,
  direction,confidence,entry,sl,tp,reasons
 };
}

let chart=null;
let candleSeries=null;
let currentCandles=[];
let lastAnalysis=null;
let chartResizeObserver=null;
let liveSocket=null;
let liveTradeSocket=null;
let reconnectTimer=null;
let chartRequestId=0;
let tradeLines={entry:null,sl:null,tp:null,price:null};
let scanTimer=null;
let scanBusy=false;function chartMarkup(){
 return `<div class="card chart-card">
 <div class="chart-head"><div>
 <h3 id="chart-title">${symbolName(state.symbol)} · ${state.interval}</h3>
 <div class="chart-meta" id="chart-price">Загрузка котировок...</div>
 </div><div class="timeframes">
 ${["1m","5m","15m","1h","4h","1d"].map(t=>
 `<button class="chip ${t===state.interval?"active":""}" data-tf="${t}">${t}</button>`
 ).join("")}</div></div>
 <div id="price-chart"></div></div>`;
}

function disconnectLiveFeed(){
 if(reconnectTimer){
  clearTimeout(reconnectTimer);
  reconnectTimer=null;
 }
 if(liveSocket){
  liveSocket.onopen=null;
  liveSocket.onmessage=null;
  liveSocket.onerror=null;
  liveSocket.onclose=null;
  try{liveSocket.close();}catch(e){}
  liveSocket=null;
 }
 if(liveTradeSocket){
  liveTradeSocket.onopen=null;
  liveTradeSocket.onmessage=null;
  liveTradeSocket.onerror=null;
  liveTradeSocket.onclose=null;
  try{liveTradeSocket.close();}catch(e){}
  liveTradeSocket=null;
 }
}

function clearTradeLines(){
 if(!candleSeries)return;
 Object.values(tradeLines).forEach(line=>{
  if(line){
   try{candleSeries.removePriceLine(line);}catch(e){}
  }
 });
 tradeLines={entry:null,sl:null,tp:null,price:null};
}

function drawTradeLines(){
 if(!candleSeries)return;
 clearTradeLines();

 const position=state.positions.find(p=>p.symbol===state.symbol);

 if(position){
  tradeLines.entry=candleSeries.createPriceLine({
   price:position.entry,color:"#d6b56d",
   lineWidth:2,lineStyle:0,
   axisLabelVisible:true,title:"ENTRY"
  });
  tradeLines.sl=candleSeries.createPriceLine({
   price:position.sl,color:"#ff5148",
   lineWidth:2,lineStyle:2,
   axisLabelVisible:true,title:"STOP LOSS"
  });
  tradeLines.tp=candleSeries.createPriceLine({
   price:position.tp,color:"#31d69a",
   lineWidth:2,lineStyle:2,
   axisLabelVisible:true,title:"TAKE PROFIT"
  });
 }

 const price=currentCandles.at(-1)?.close;
 if(price){
  tradeLines.price=candleSeries.createPriceLine({
   price,color:"#ffffff",lineWidth:1,lineStyle:2,
   axisLabelVisible:true,title:"PRICE"
  });
 }
}

function updatePriceLine(price){
 if(!candleSeries||!Number.isFinite(price))return;

 if(tradeLines.price){
  candleSeries.removePriceLine(tradeLines.price);
 }

 tradeLines.price=candleSeries.createPriceLine({
  price,color:"#ffffff",lineWidth:1,lineStyle:2,
  axisLabelVisible:true,title:"PRICE"
 });
}

function initChart(c){
 const el=$("#price-chart");
 if(!el||!window.LightweightCharts)return;

 if(chartResizeObserver){
  chartResizeObserver.disconnect();
  chartResizeObserver=null;
 }
 clearTradeLines();

 if(chart){
  chart.remove();
  chart=null;
  candleSeries=null;
 }

 chart=LightweightCharts.createChart(el,{
  width:Math.max(el.clientWidth,300),
  height:Math.max(el.clientHeight,300),
  layout:{
   background:{color:"#151519"},
   textColor:"#999"
  },
  grid:{
   vertLines:{color:"#24242a"},
   horzLines:{color:"#24242a"}
  },
  rightPriceScale:{borderColor:"#333"},
  timeScale:{
   borderColor:"#333",
   timeVisible:true,
   secondsVisible:false
  },
  crosshair:{mode:0}
 });

 candleSeries=chart.addCandlestickSeries({
  upColor:"#31d69a",
  downColor:"#ff5148",
  borderUpColor:"#31d69a",
  borderDownColor:"#ff5148",
  wickUpColor:"#31d69a",
  wickDownColor:"#ff5148"
 });

 candleSeries.setData(c.map(x=>({
  time:x.time,
  open:x.open,
  high:x.high,
  low:x.low,
  close:x.close
 })));

 chart.timeScale().fitContent();

 if(window.ResizeObserver){
  chartResizeObserver=new ResizeObserver(()=>{
   if(chart&&el.clientWidth){
    chart.applyOptions({
     width:el.clientWidth,
     height:Math.max(el.clientHeight,300)
    });
   }
  });
  chartResizeObserver.observe(el);
 }

 drawTradeLines();
}

function updateLiveCandle(k){
 if(!k||!candleSeries)return;

 const candle={
  time:Math.floor(Number(k.t)/1000),
  open:Number(k.o),
  high:Number(k.h),
  low:Number(k.l),
  close:Number(k.c)
 };

 if(!Number.isFinite(candle.close)||!candle.time)return;

 const last=currentCandles.at(-1);

 if(last&&last.time===candle.time){
  Object.assign(last,candle);
 }else{
  currentCandles.push(candle);
  if(currentCandles.length>500)currentCandles.shift();
 }

 candleSeries.update(candle);

 if(lastAnalysis)lastAnalysis.price=candle.close;

 const priceBox=$("#chart-price");
 if(priceBox)priceBox.textContent=`${money(candle.close)} · LIVE`;

 updatePriceLine(candle.close);
 checkStops(candle.close);
}

function scheduleReconnect(){
 if(reconnectTimer||page!=="terminal")return;

 reconnectTimer=setTimeout(()=>{
  reconnectTimer=null;
  connectLiveFeed();
 },3000);
}

function connectLiveFeed(){
 disconnectLiveFeed();
 if(page!=="terminal")return;

 const symbol=state.symbol.toLowerCase();
 const klineUrl=`wss://stream.binance.com:9443/ws/${symbol}@kline_${state.interval}`;
 const tradeUrl=`wss://stream.binance.com:9443/ws/${symbol}@aggTrade`;

 try{
  liveSocket=new WebSocket(klineUrl);
  liveTradeSocket=new WebSocket(tradeUrl);
 }catch(e){
  scheduleReconnect();
  return;
 }

 liveSocket.onopen=()=>{
  const box=$("#chart-price");
  if(box)box.textContent+=" · KLINE LIVE";
 };

 liveSocket.onmessage=event=>{
  try{
   const data=JSON.parse(event.data);
   if(data.k)updateLiveCandle(data.k);
  }catch(e){}
 };

 liveSocket.onerror=()=>{
  try{liveSocket?.close();}catch(e){}
 };

 liveSocket.onclose=()=>{
  if(page==="terminal")scheduleReconnect();
 };

 liveTradeSocket.onmessage=event=>{
  try{
   const data=JSON.parse(event.data);
   const price=Number(data.p);
   if(Number.isFinite(price)&&price>0)checkStops(price);
  }catch(e){}
 };

 liveTradeSocket.onerror=()=>{
  try{liveTradeSocket?.close();}catch(e){}
 };

 liveTradeSocket.onclose=()=>{
  if(page==="terminal")scheduleReconnect();
 };
}

async function loadChart(){
 const requestId=++chartRequestId;
 disconnectLiveFeed();

 try{
  const candles=await fetchKlines();
  if(requestId!==chartRequestId)return;

  currentCandles=candles;
  initChart(currentCandles);
  lastAnalysis=analyze(currentCandles);

  const priceBox=$("#chart-price");
  if(priceBox){
   priceBox.textContent=
    `${money(lastAnalysis.price)} · RSI ${fmt(lastAnalysis.rsi,1)} · ATR ${fmt(lastAnalysis.atr,2)}`;
  }

  const title=$("#chart-title");
  if(title)title.textContent=`${symbolName(state.symbol)} · ${state.interval}`;

  renderAnalysisBits();
  checkStops(lastAnalysis.price);

  if(page==="terminal"){
   drawTradeLines();
   connectLiveFeed();
  }

 }catch(e){
  if(requestId!==chartRequestId)return;

  const el=$("#price-chart");
  if(el)el.innerHTML=
   `<div class="empty">Не удалось загрузить котировки.<br>${e.message}</div>`;

  if($("#chart-price"))$("#chart-price").textContent="DATA UNAVAILABLE";
 }
}

function bindChart(){
 $$("[data-tf]").forEach(b=>{
  b.onclick=()=>{
   state.interval=b.dataset.tf;
   save();

   $$("[data-tf]").forEach(x=>
    x.classList.toggle("active",x===b)
   );

   loadChart();
  };
 });
}

function analysisCard(a){
 const cls=a.direction==="LONG"?"positive":
  a.direction==="SHORT"?"negative":"neutral";

 return `<div class="analysis-card">
 <div class="card-title">CLUB 91 · AI CORE</div>
 <div class="signal-direction ${cls}">${a.direction}</div>
 <div class="sub">Алгоритмическая оценка: ${a.confidence}%</div>
 <div class="grid three">
 ${stat("EMA 20",fmt(a.ema20),"Short trend")}
 ${stat("EMA 50",fmt(a.ema50),"Long trend")}
 ${stat("RSI 14",fmt(a.rsi,1),"Momentum")}
 </div>
 <div class="list-row"><span>LONG SCORE</span><b class="positive">${a.longScore}</b></div>
 <div class="list-row"><span>SHORT SCORE</span><b class="negative">${a.shortScore}</b></div>
 <div class="list-row"><span>ENTRY</span><b>${money(a.entry)}</b></div>
 <div class="list-row"><span>STOP LOSS</span><b class="negative">${a.sl?money(a.sl):"—"}</b></div>
 <div class="list-row"><span>TAKE PROFIT</span><b class="positive">${a.tp?money(a.tp):"—"}</b></div>
 <h4>ПОЧЕМУ ВЫБРАН СЦЕНАРИЙ</h4>
 <ul class="reason-list">${a.reasons.map(x=>`<li>${x}</li>`).join("")}</ul>
 <div class="notice">Это техническая оценка по EMA, RSI и ATR, а не гарантия движения цены.</div>
 </div>`;
}

function renderAnalysisBits(){
 if(!lastAnalysis)return;
 const box=$("#analysis-result");
 if(box)box.innerHTML=analysisCard(lastAnalysis);
}

function calcSetup(direction,entry,stopPct,targetPct){
 const sign=direction==="LONG"?1:-1;
 const sl=entry*(1-sign*stopPct/100);
 const tp=entry*(1+sign*targetPct/100);
 return {entry,sl,tp,rr:targetPct/stopPct};
   }function openDemo(side){
 if(!lastAnalysis){
  alert("Сначала дождись анализа рынка.");
  return;
 }

 if(lastAnalysis.direction!==side){
  alert("Направление сделки не совпадает с текущим сигналом AI Core.");
  return;
 }

 const entry=lastAnalysis.price;
 const sl=lastAnalysis.sl;
 const tp=lastAnalysis.tp;

 if(!sl||!tp||!Number.isFinite(sl)||!Number.isFinite(tp)){
  alert("Не удалось рассчитать уровни сделки.");
  return;
 }

 const riskMoney=state.balance*(state.risk/100);
 const riskDistance=Math.abs(entry-sl);

 if(riskDistance<=0){
  alert("Некорректное расстояние до стопа.");
  return;
 }

 const qty=riskMoney/riskDistance;
 const margin=entry*qty;

 if(!Number.isFinite(qty)||qty<=0||margin>state.balance){
  alert("Недостаточно демо-баланса для позиции с таким риском.");
  return;
 }

 const pos={
  id:Date.now(),
  symbol:state.symbol,
  side,
  qty,
  entry,
  sl,
  tp,
  opened:new Date().toISOString(),
  openedAtMs:Date.now(),
  margin,
  fee:0
 };

 state.balance-=margin;
 state.positions.unshift(pos);

 save();
 render();
}

function closeDemo(id,price=null,shouldRender=true){
 const i=state.positions.findIndex(p=>p.id===id);
 if(i<0)return;

 const p=state.positions[i];
 const exit=Number(price)||lastAnalysis?.price||p.entry;

 const pnl=(exit-p.entry)*p.qty*
  (p.side==="LONG"?1:-1);

 const fee=(p.entry*p.qty+exit*p.qty)*0.0005;
 const net=pnl-fee;

 state.balance+=p.margin+net;

 state.history.unshift({
  ...p,
  exit,
  pnl,
  fee,
  net,
  closed:new Date().toISOString()
 });

 state.positions.splice(i,1);

 save();

 if(shouldRender)render();
}

function checkStops(price){
 const current=Number(price);

 if(!Number.isFinite(current)||current<=0)return;

 let changed=false;

 for(const p of [...state.positions]){
  let exitReason=null;
  let exitPrice=null;

  if(p.side==="LONG"){
   if(current<=p.sl){
    exitReason="STOP LOSS";
    exitPrice=p.sl;
   }else if(current>=p.tp){
    exitReason="TAKE PROFIT";
    exitPrice=p.tp;
   }
  }else{
   if(current>=p.sl){
    exitReason="STOP LOSS";
    exitPrice=p.sl;
   }else if(current<=p.tp){
    exitReason="TAKE PROFIT";
    exitPrice=p.tp;
   }
  }

  if(exitReason){
   closeDemo(p.id,exitPrice,false);
   changed=true;

   console.log(
    `[CLUB 91] ${exitReason}: ${p.symbol} ${p.side} @ ${exitPrice}`
   );
  }
 }

 if(changed){
  save();
  render();
 }
}

function positionsTable(){
 if(!state.positions.length){
  return `<div class="empty">
   Открытых демо-позиций пока нет.
  </div>`;
 }

 return `<div class="table-wrap">
 <table>
 <thead>
 <tr>
  <th>ИНСТРУМЕНТ</th>
  <th>НАПРАВЛЕНИЕ</th>
  <th>ВХОД</th>
  <th>ОБЪЁМ</th>
  <th>SL / TP</th>
  <th>ДЕЙСТВИЕ</th>
 </tr>
 </thead>
 <tbody>
 ${state.positions.map(p=>`
 <tr>
  <td>${symbolName(p.symbol)}</td>
  <td class="${p.side==="LONG"?"positive":"negative"}">
   ${p.side}
  </td>
  <td>${fmt(p.entry,2)}</td>
  <td>${fmt(p.qty,5)}</td>
  <td>${fmt(p.sl,2)} / ${fmt(p.tp,2)}</td>
  <td>
   <button class="btn danger" data-close="${p.id}">
    Закрыть
   </button>
  </td>
 </tr>
 `).join("")}
 </tbody>
 </table>
 </div>`;
}

function historyTable(){
 if(!state.history.length){
  return `<div class="empty">
   История сделок появится после закрытия позиции.
  </div>`;
 }

 return `<div class="table-wrap">
 <table>
 <thead>
 <tr>
  <th>ИНСТРУМЕНТ</th>
  <th>СТОРОНА</th>
  <th>ВХОД → ВЫХОД</th>
  <th>NET P&L</th>
  <th>ДАТА</th>
 </tr>
 </thead>
 <tbody>
 ${state.history.slice(0,30).map(p=>`
 <tr>
  <td>${symbolName(p.symbol)}</td>
  <td>${p.side}</td>
  <td>${fmt(p.entry,2)} → ${fmt(p.exit,2)}</td>
  <td class="${p.net>=0?"positive":"negative"}">
   ${money(p.net)}
  </td>
  <td>${new Date(p.closed).toLocaleString("ru-RU")}</td>
 </tr>
 `).join("")}
 </tbody>
 </table>
 </div>`;
}

function disconnectLiveFeed(){
 if(liveSocket){
  liveSocket.onclose=null;
  liveSocket.onerror=null;
  liveSocket.close();
  liveSocket=null;
 }

 if(liveTradeSocket){
  liveTradeSocket.onclose=null;
  liveTradeSocket.onerror=null;
  liveTradeSocket.close();
  liveTradeSocket=null;
 }

 if(reconnectTimer){
  clearTimeout(reconnectTimer);
  reconnectTimer=null;
 }
}

function scheduleReconnect(){
 if(page!=="terminal")return;
 if(reconnectTimer)return;

 reconnectTimer=setTimeout(()=>{
  reconnectTimer=null;
  connectLiveFeed();
 },3000);
}function marketsMarkup(){
 const symbols=[
  {symbol:"BTCUSDT",name:"Bitcoin",category:"CRYPTO"},
  {symbol:"ETHUSDT",name:"Ethereum",category:"CRYPTO"},
  {symbol:"BNBUSDT",name:"BNB",category:"CRYPTO"},
  {symbol:"SOLUSDT",name:"Solana",category:"CRYPTO"},
  {symbol:"XRPUSDT",name:"XRP",category:"CRYPTO"},
  {symbol:"ADAUSDT",name:"Cardano",category:"CRYPTO"},
  {symbol:"DOGEUSDT",name:"Dogecoin",category:"CRYPTO"},
  {symbol:"AVAXUSDT",name:"Avalanche",category:"CRYPTO"}
 ];

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / MARKET DATA</div>
   <h1>Рынки</h1>
   <p class="sub">Инструменты и наблюдение за рынком.</p>
  </div>
  <span class="chip">DEMO DATA</span>
 </section>

 <section class="grid">
  ${symbols.map(item=>{
   const active=state.symbol===item.symbol;
   return `
   <article class="card market-card">
    <div class="row">
     <div>
      <div class="eyebrow">${item.category}</div>
      <h3>${item.name}</h3>
      <div class="sub">${item.symbol}</div>
     </div>
     <span class="chip">${active?"ВЫБРАН":"MARKET"}</span>
    </div>

    <button class="btn ${active?"primary":""}"
     data-market="${item.symbol}">
     ${active?"Выбран":"Открыть график"}
    </button>

    <button class="btn secondary"
     data-watch="${item.symbol}">
     ${state.watch.includes(item.symbol)?"Убрать из списка":"В избранное"}
    </button>
   </article>`;
  }).join("")}
 </section>`;
}

function bindMarkets(){
 $$("[data-market]").forEach(button=>{
  button.addEventListener("click",()=>{
   const symbol=button.dataset.market;
   if(!symbol)return;

   state.symbol=symbol;
   save();

   if(page==="markets"){
    render();
   }else{
    location.href="terminal.html";
   }
  });
 });

 $$("[data-watch]").forEach(button=>{
  button.addEventListener("click",()=>{
   const symbol=button.dataset.watch;
   if(!symbol)return;

   if(state.watch.includes(symbol)){
    state.watch=state.watch.filter(x=>x!==symbol);
   }else{
    state.watch.push(symbol);
   }

   save();
   render();
  });
 });
}

function bindTerminal(){
 const symbolSelect=$("#symbolSelect");
 const intervalSelect=$("#intervalSelect");
 const riskInput=$("#riskInput");

 if(symbolSelect){
  symbolSelect.value=state.symbol;

  symbolSelect.addEventListener("change",()=>{
   state.symbol=symbolSelect.value;
   save();
   loadChart();
  });
 }

 if(intervalSelect){
  intervalSelect.value=state.interval;

  intervalSelect.addEventListener("change",()=>{
   state.interval=intervalSelect.value;
   save();
   loadChart();
  });
 }

 if(riskInput){
  riskInput.value=state.risk;

  riskInput.addEventListener("input",()=>{
   const value=Number(riskInput.value);

   if(Number.isFinite(value)){
    state.risk=Math.max(0.1,Math.min(5,value));
    save();
   }

   const output=$("#riskValue");
   if(output)output.textContent=state.risk+"%";
  });
 }

 $$("[data-interval]").forEach(button=>{
  button.addEventListener("click",()=>{
   state.interval=button.dataset.interval;
   save();
   render();
  });
 });

 $$("[data-symbol]").forEach(button=>{
  button.addEventListener("click",()=>{
   state.symbol=button.dataset.symbol;
   save();
   render();
  });
 });

 $$("[data-open]").forEach(button=>{
  button.addEventListener("click",()=>{
   openDemo(button.dataset.open);
  });
 });

 $$("[data-close]").forEach(button=>{
  button.addEventListener("click",()=>{
   closeDemo(Number(button.dataset.close));
  });
 });

 bindChart();
}

function bindCommon(){
 $$("[data-page-link]").forEach(button=>{
  button.addEventListener("click",()=>{
   const target=button.dataset.pageLink;
   if(target)location.href=target;
  });
 });

 $$("[data-reset-demo]").forEach(button=>{
  button.addEventListener("click",()=>{
   const confirmed=confirm(
    "Сбросить демо-счёт и всю историю сделок?"
   );

   if(!confirmed)return;

   state.balance=10000;
   state.positions=[];
   state.history=[];
   save();
   render();
  });
 });

 $$("[data-refresh]").forEach(button=>{
  button.addEventListener("click",()=>{
   loadChart();
  });
 });
}

function dashboardMarkup(){
 const closed=state.history;
 const wins=closed.filter(p=>p.net>0).length;
 const losses=closed.filter(p=>p.net<0).length;
 const total=closed.reduce((sum,p)=>sum+(p.net||0),0);
 const winRate=closed.length
  ?wins/closed.length*100
  :0;

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / OVERVIEW</div>
   <h1>Панель управления</h1>
   <p class="sub">Состояние демо-счёта и торговой системы.</p>
  </div>
  <span class="chip">DEMO MODE</span>
 </section>

 <section class="grid">
  ${stat("ДЕМО-БАЛАНС",money(state.balance))}
  ${stat("ОТКРЫТЫЕ ПОЗИЦИИ",state.positions.length)}
  ${stat("ЗАКРЫТЫЕ СДЕЛКИ",closed.length)}
  ${stat("WIN RATE",fmt(winRate,1)+"%")}
 </section>

 <section class="grid">
  <article class="card">
   <div class="eyebrow">TRADE PERFORMANCE</div>
   <h2 class="${total>=0?"positive":"negative"}">
    ${money(total)}
   </h2>
   <p class="sub">Общий результат закрытых демо-сделок.</p>
  </article>

  <article class="card">
   <div class="eyebrow">TRADE STATISTICS</div>
   <h3 class="positive">Плюсовых: ${wins}</h3>
   <h3 class="negative">Минусовых: ${losses}</h3>
   <p class="sub">Статистика не гарантирует будущих результатов.</p>
  </article>
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">ACTIVE POSITIONS</div>
    <h2>Открытые позиции</h2>
   </div>
   <a class="btn" href="terminal.html">Терминал</a>
  </div>
  ${positionsTable()}
 </section>`;
}

function aiMarkup(){
 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / AI CORE</div>
   <h1>AI Analysis</h1>
   <p class="sub">Технический анализ рынка и объяснение сигнала.</p>
  </div>
  <span class="chip">EMA / RSI / ATR</span>
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">SELECTED MARKET</div>
    <h2>${symbolName(state.symbol)}</h2>
    <p class="sub">${state.interval} timeframe</p>
   </div>
   <button class="btn primary" data-refresh>
    Обновить анализ
   </button>
  </div>

  <div id="aiAnalysis">
   ${lastAnalysis?analysisCard(lastAnalysis):`
    <div class="empty">Ожидание данных рынка...</div>
   `}
  </div>
 </section>

 <section class="card">
  <div class="eyebrow">HOW IT WORKS</div>
  <h2>Логика AI Core</h2>
  <p>EMA 20 и EMA 50 помогают определить направление тренда.</p>
  <p>RSI 14 оценивает импульс рынка.</p>
  <p>ATR 14 используется для расчёта волатильности и уровней риска.</p>
  <p class="sub">Это алгоритмический анализ, а не гарантия прибыльной сделки.</p>
 </section>`;
}function terminalMarkup(){
 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / TRADING TERMINAL</div>
   <h1>Торговый терминал</h1>
   <p class="sub">Анализ рынка, график и управление демо-позициями.</p>
  </div>
  <span class="chip">ТОЛЬКО ДЕМО</span>
 </section>

 <section class="grid">
  ${stat("ДЕМО-БАЛАНС",money(state.balance))}
  ${stat("ОТКРЫТЫЕ ПОЗИЦИИ",state.positions.length)}
  ${stat("ИНСТРУМЕНТ",symbolName(state.symbol))}
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">MARKET SETTINGS</div>
    <h2>Настройки рынка</h2>
   </div>
   <span class="chip">LIVE DATA</span>
  </div>

  <div class="grid">
   <label>
    <span class="sub">Инструмент</span>
    <select id="symbolSelect">
     ${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","ADAUSDT","DOGEUSDT","AVAXUSDT"].map(s=>`
      <option value="${s}" ${state.symbol===s?"selected":""}>${s}</option>
     `).join("")}
    </select>
   </label>

   <label>
    <span class="sub">Таймфрейм</span>
    <select id="intervalSelect">
     ${["1m","5m","15m","1h","4h","1d"].map(t=>`
      <option value="${t}" ${state.interval===t?"selected":""}>${t}</option>
     `).join("")}
    </select>
   </label>

   <label>
    <span class="sub">Риск на сделку (%)</span>
    <input id="riskInput" type="number" min="0.1" max="5" step="0.1" value="${state.risk}">
    <small id="riskValue" class="sub">${state.risk}%</small>
   </label>
  </div>
 </section>

 <section class="card chart-card">
  <div class="row">
   <div>
    <div class="eyebrow">PRICE ACTION</div>
    <h2>${symbolName(state.symbol)}</h2>
   </div>
   <button class="btn" data-refresh>Обновить</button>
  </div>
  ${chartMarkup()}
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">AI CORE / MARKET INTELLIGENCE</div>
    <h2>Результат анализа</h2>
   </div>
   <span class="chip">EMA · RSI · ATR</span>
  </div>

  <div id="aiAnalysis">
   ${lastAnalysis?analysisCard(lastAnalysis):`
    <div class="empty">Загрузка рыночных данных и расчёт сигнала...</div>
   `}
  </div>

  <div class="grid">
   <button class="btn primary" data-open="LONG"
    ${!lastAnalysis||lastAnalysis.direction!=="LONG"?"disabled":""}>
    Открыть LONG
   </button>

   <button class="btn danger" data-open="SHORT"
    ${!lastAnalysis||lastAnalysis.direction!=="SHORT"?"disabled":""}>
    Открыть SHORT
   </button>
  </div>

  <p class="sub">Ордера виртуальные. Реальные средства не используются.</p>
 </section>

 <section class="card">
  <div class="eyebrow">OPEN POSITIONS</div>
  <h2>Активные сделки</h2>
  ${positionsTable()}
 </section>`;
}

function signalsMarkup(){
 const a=lastAnalysis;

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / SIGNAL CENTER</div>
   <h1>Торговые сигналы</h1>
   <p class="sub">Текущий результат технического анализа.</p>
  </div>
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">CURRENT SIGNAL</div>
    <h2>${symbolName(state.symbol)}</h2>
   </div>
   <button class="btn primary" data-refresh>Сканировать</button>
  </div>

  ${a?analysisCard(a):`
   <div class="empty">Данные анализа пока отсутствуют.</div>
  `}
 </section>

 <section class="card">
  <div class="eyebrow">WATCHLIST</div>
  <h2>Мой список рынков</h2>
  ${state.watch.map(s=>`
   <div class="row watch-row">
    <strong>${symbolName(s)}</strong>
    <button class="btn" data-market="${s}">Открыть</button>
   </div>
  `).join("")}
 </section>`;
}

function portfolioMarkup(){
 const total=state.history.reduce((sum,p)=>sum+(p.net||0),0);
 const wins=state.history.filter(p=>p.net>0).length;
 const winRate=state.history.length
  ?wins/state.history.length*100
  :0;

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / PORTFOLIO</div>
   <h1>Портфель</h1>
   <p class="sub">Твои виртуальные средства и торговая история.</p>
  </div>
  <span class="chip">DEMO ACCOUNT</span>
 </section>

 <section class="grid">
  ${stat("СВОБОДНЫЙ БАЛАНС",money(state.balance))}
  ${stat("ОТКРЫТО ПОЗИЦИЙ",state.positions.length)}
  ${stat("ОБЩИЙ NET P&L",money(total))}
  ${stat("WIN RATE",fmt(winRate,1)+"%")}
 </section>

 <section class="card">
  <div class="eyebrow">ACTIVE TRADES</div>
  <h2>Открытые позиции</h2>
  ${positionsTable()}
 </section>

 <section class="card">
  <div class="eyebrow">TRADE HISTORY</div>
  <h2>История сделок</h2>
  ${historyTable()}
 </section>

 <section class="card">
  <button class="btn danger" data-reset-demo>
   Сбросить демо-счёт
  </button>
 </section>`;
}

function profileMarkup(){
 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / ACCOUNT</div>
   <h1>Профиль</h1>
   <p class="sub">Локальные настройки демо-терминала.</p>
  </div>
 </section>

 <section class="card">
  <div class="eyebrow">ACCOUNT TYPE</div>
  <h2>DEMO TRADER</h2>
  <p class="sub">Данные сохраняются в локальном хранилище браузера.</p>
 </section>

 <section class="card">
  <div class="eyebrow">ACCOUNT BALANCE</div>
  <h2>${money(state.balance)}</h2>
  <p class="sub">Виртуальный баланс. Это не реальные деньги.</p>
 </section>

 <section class="card">
  <button class="btn danger" data-reset-demo>
   Сбросить данные демо-счёта
  </button>
 </section>`;
}

function render(){
 let content="";

 switch(page){
  case "home":
   content=`
    <section class="page-head">
     <div>
      <div class="eyebrow">CLUB 91 / INTELLIGENCE PLATFORM</div>
      <h1>Торгуй умнее.</h1>
      <p class="sub">Анализ рынка, торговые сигналы и управление рисками в одном терминале.</p>
     </div>
     <span class="chip">AI CORE</span>
    </section>

    <section class="grid">
     ${stat("ДЕМО-БАЛАНС",money(state.balance))}
     ${stat("АКТИВНЫЕ ПОЗИЦИИ",state.positions.length)}
     ${stat("РЫНОК",symbolName(state.symbol))}
    </section>

    <section class="card">
     <div class="eyebrow">MARKET INTELLIGENCE</div>
     <h2>Твоя торговая система</h2>
     <p class="sub">Изучай графики, проверяй сигналы и тестируй стратегию без риска реальными средствами.</p>
     <a class="btn primary" href="terminal.html">Перейти к сделкам</a>
    </section>

    <section class="grid">
     <article class="card">
      <h2>AI Core</h2>
      <p class="sub">Технический анализ EMA, RSI и ATR.</p>
      <a class="btn" href="ai.html">Открыть AI</a>
     </article>
     <article class="card">
      <h2>Рынки</h2>
      <p class="sub">Выбирай торговые инструменты.</p>
      <a class="btn" href="markets.html">Смотреть рынки</a>
     </article>
     <article class="card">
      <h2>Академия</h2>
      <p class="sub">Изучай основы анализа и управления риском.</p>
      <a class="btn" href="academy.html">Учиться</a>
     </article>
    </section>`;
   break;

  case "dashboard":
   content=dashboardMarkup();
   break;

  case "terminal":
   content=terminalMarkup();
   break;

  case "ai":
   content=aiMarkup();
   break;

  case "markets":
   content=marketsMarkup();
   break;

  case "signals":
   content=signalsMarkup();
   break;

  case "portfolio":
   content=portfolioMarkup();
   break;

  case "profile":
   content=profileMarkup();
   break;

  case "academy":
   content=academyMarkup();
   break;

  case "performance":
   content=performanceMarkup();
   break;

  case "backtest":
   content=backtestMarkup();
   break;

  default:
   content=dashboardMarkup();
 }

 shell(content);

 bindCommon();

 if(page==="terminal"){
  bindTerminal();
  loadChart();
 }

 if(page==="markets"||page==="signals"){
  bindMarkets();
 }

 if(page==="academy"){
  bindAcademy();
 }

 if(page==="performance"){
  bindPerformance();
 }

 if(page==="backtest"){
  bindBacktest();
 }
}function academyMarkup(){
 const academy=state.academy||{
  completed:[],
  quizBest:0,
  practice:0
 };

 const lessons=[
  {
   id:"basics",
   title:"Основы трейдинга",
   description:"Свечи, тренды, поддержка и сопротивление."
  },
  {
   id:"indicators",
   title:"Технические индикаторы",
   description:"EMA, RSI и ATR: что показывают индикаторы."
  },
  {
   id:"risk",
   title:"Управление риском",
   description:"Стоп-лосс, тейк-профит и размер позиции."
  },
  {
   id:"psychology",
   title:"Психология торговли",
   description:"Дисциплина, эмоции и торговый план."
  }
 ];

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / ACADEMY</div>
   <h1>Академия</h1>
   <p class="sub">Изучай рынок и развивай торговые навыки.</p>
  </div>
  <span class="chip">LEARNING MODE</span>
 </section>

 <section class="grid">
  ${stat("ЗАВЕРШЕНО УРОКОВ",academy.completed.length)}
  ${stat("ЛУЧШИЙ РЕЗУЛЬТАТ",academy.quizBest+"%")}
  ${stat("ПРАКТИКА",academy.practice)}
 </section>

 <section class="grid">
  ${lessons.map(lesson=>`
   <article class="card">
    <div class="eyebrow">TRAINING MODULE</div>
    <h2>${lesson.title}</h2>
    <p class="sub">${lesson.description}</p>
    <button class="btn ${academy.completed.includes(lesson.id)?"primary":""}"
     data-lesson="${lesson.id}">
     ${academy.completed.includes(lesson.id)?"Пройдено":"Отметить изученным"}
    </button>
   </article>
  `).join("")}
 </section>

 <section class="card">
  <div class="eyebrow">KNOWLEDGE CHECK</div>
  <h2>Мини-тест</h2>
  <p>Для чего нужен Stop Loss?</p>

  <div class="quiz-options">
   <button class="btn" data-answer="a">Для ограничения убытка</button>
   <button class="btn" data-answer="b">Для увеличения плеча</button>
   <button class="btn" data-answer="c">Для гарантии прибыли</button>
  </div>

  <p id="quizResult" class="sub"></p>
 </section>`;
}

function bindAcademy(){
 $$("[data-lesson]").forEach(button=>{
  button.addEventListener("click",()=>{
   const id=button.dataset.lesson;

   if(!state.academy){
    state.academy={
     completed:[],
     quizBest:0,
     practice:0
    };
   }

   if(!state.academy.completed.includes(id)){
    state.academy.completed.push(id);
    save();
    render();
   }
  });
 });

 $$("[data-answer]").forEach(button=>{
  button.addEventListener("click",()=>{
   const result=$("#quizResult");
   if(!result)return;

   if(button.dataset.answer==="a"){
    result.textContent="Верно. Stop Loss ограничивает возможный убыток.";
    result.className="positive";

    state.academy=state.academy||{
     completed:[],
     quizBest:0,
     practice:0
    };

    state.academy.quizBest=Math.max(
     state.academy.quizBest||0,
     100
    );

    save();
   }else{
    result.textContent="Неверно. Stop Loss нужен для ограничения убытка.";
    result.className="negative";
   }
  });
 });
}

function performanceMarkup(){
 const history=state.history||[];

 const wins=history.filter(p=>p.net>0);
 const losses=history.filter(p=>p.net<0);

 const total=history.reduce(
  (sum,p)=>sum+(Number(p.net)||0),0
 );

 const average=history.length?total/history.length:0;

 const winRate=history.length
  ?wins.length/history.length*100
  :0;

 const best=history.length
  ?Math.max(...history.map(p=>Number(p.net)||0))
  :0;

 const worst=history.length
  ?Math.min(...history.map(p=>Number(p.net)||0))
  :0;

 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / PERFORMANCE</div>
   <h1>Эффективность</h1>
   <p class="sub">Статистика закрытых демо-сделок.</p>
  </div>
  <span class="chip">ANALYTICS</span>
 </section>

 <section class="grid">
  ${stat("NET P&L",money(total))}
  ${stat("WIN RATE",fmt(winRate,1)+"%")}
  ${stat("СРЕДНИЙ РЕЗУЛЬТАТ",money(average))}
  ${stat("ВСЕГО СДЕЛОК",history.length)}
 </section>

 <section class="grid">
  <article class="card">
   <div class="eyebrow">BEST TRADE</div>
   <h2 class="positive">${money(best)}</h2>
  </article>

  <article class="card">
   <div class="eyebrow">WORST TRADE</div>
   <h2 class="negative">${money(worst)}</h2>
  </article>

  <article class="card">
   <div class="eyebrow">WINNING TRADES</div>
   <h2>${wins.length}</h2>
  </article>

  <article class="card">
   <div class="eyebrow">LOSING TRADES</div>
   <h2>${losses.length}</h2>
  </article>
 </section>

 <section class="card">
  <div class="eyebrow">TRADE HISTORY</div>
  <h2>Последние сделки</h2>
  ${historyTable()}
 </section>

 <p class="sub">Статистика основана только на сохранённой истории демо-счёта.</p>`;
}

function bindPerformance(){
 $$("[data-refresh]").forEach(button=>{
  button.addEventListener("click",()=>{
   render();
  });
 });
}

function backtestMarkup(){
 return `
 <section class="page-head">
  <div>
   <div class="eyebrow">CLUB 91 / STRATEGY TESTER</div>
   <h1>Бэктест</h1>
   <p class="sub">Проверка алгоритма на исторических свечах.</p>
  </div>
  <span class="chip">HISTORICAL DATA</span>
 </section>

 <section class="card">
  <div class="row">
   <div>
    <div class="eyebrow">TEST CONFIGURATION</div>
    <h2>${symbolName(state.symbol)}</h2>
    <p class="sub">Таймфрейм: ${state.interval}</p>
   </div>
   <button class="btn primary" id="runBacktest">
    Запустить тест
   </button>
  </div>

  <div id="backtestResult">
   <div class="empty">
    Нажми «Запустить тест», чтобы проверить стратегию.
   </div>
  </div>
 </section>`;
}

function runBacktest(){
 if(!currentCandles||currentCandles.length<60){
  return `
   <div class="empty">
    Недостаточно исторических свечей для тестирования.
   </div>`;
 }

 let balance=10000;
 let trades=0;
 let wins=0;
 let losses=0;
 let position=null;

 const candles=currentCandles;

 for(let i=55;i<candles.length;i++){
  const sample=candles.slice(0,i+1);
  const a=analyze(sample);

  if(!a)continue;

  const candle=candles[i];
  const price=candle.close;

  if(position){
   let exit=null;

   if(position.side==="LONG"){
    if(candle.low<=position.sl)exit=position.sl;
    else if(candle.high>=position.tp)exit=position.tp;
   }else{
    if(candle.high>=position.sl)exit=position.sl;
    else if(candle.low<=position.tp)exit=position.tp;
   }

   if(exit!==null){
    const pnl=(exit-position.entry)*position.qty*
     (position.side==="LONG"?1:-1);

    balance+=pnl;

    if(pnl>0)wins++;
    else losses++;

    trades++;
    position=null;
   }
  }

  if(!position&&a.direction!=="WAIT"){
   const entry=price;
   const sl=a.sl;
   const tp=a.tp;

   const riskAmount=balance*0.01;
   const distance=Math.abs(entry-sl);

   if(distance<=0)continue;

   const qty=riskAmount/distance;

   position={
    side:a.direction,
    entry,
    sl,
    tp,
    qty
   };
  }
 }

 const net=balance-10000;
 const winRate=trades?wins/trades*100:0;

 return `
 <div class="grid">
  <article class="card">
   <div class="eyebrow">START BALANCE</div>
   <h2>$10,000.00</h2>
  </article>

  <article class="card">
   <div class="eyebrow">FINAL BALANCE</div>
   <h2>${money(balance)}</h2>
  </article>

  <article class="card">
   <div class="eyebrow">NET RESULT</div>
   <h2 class="${net>=0?"positive":"negative"}">${money(net)}</h2>
  </article>

  <article class="card">
   <div class="eyebrow">WIN RATE</div>
   <h2>${fmt(winRate,1)}%</h2>
  </article>

  <article class="card">
   <div class="eyebrow">CLOSED TRADES</div>
   <h2>${trades}</h2>
  </article>
 </div>

 <p class="sub">
  Тест использует исторические свечи и упрощённую модель исполнения.
  Комиссии, проскальзывание и незакрытая последняя позиция не учитываются.
  Результат не является прогнозом будущей доходности.
 </p>`;
}

function bindBacktest(){
 const button=$("#runBacktest");
 if(!button)return;

 button.addEventListener("click",()=>{
  const result=$("#backtestResult");
  if(!result)return;

  result.innerHTML=`
   <div class="empty">Выполняется тестирование...</div>
  `;

  result.innerHTML=runBacktest();
 });
}

function bindScan(){
 if(scanBusy)return;

 scanBusy=true;

 const symbols=state.watch.length
  ?state.watch
  :["BTCUSDT","ETHUSDT","SOLUSDT"];

 Promise.all(symbols.map(async symbol=>{
  try{
   const candles=await fetchKlines(symbol,state.interval);
   return {
    symbol,
    analysis:analyze(candles)
   };
  }catch(error){
   return {
    symbol,
    analysis:null
   };
  }
 })).then(results=>{
  console.table(results.map(item=>({
   symbol:item.symbol,
   direction:item.analysis?.direction||"NO DATA",
   confidence:item.analysis?.confidence||0
  })));
 }).finally(()=>{
  scanBusy=false;
 });
}

render();

})();
