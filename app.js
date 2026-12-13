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
   }function analyze(c){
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
 const confidence=Math.round(
  Math.max(long,short)/4*100
 );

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
  time:x.time,open:x.open,
  high:x.high,low:x.low,close:x.close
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

 const url=`wss://stream.binance.com:9443/ws/${state.symbol.toLowerCase()}@kline_${state.interval}`;

 try{
  liveSocket=new WebSocket(url);
 }catch(e){
  scheduleReconnect();
  return;
 }

 liveSocket.onopen=()=>{
  const box=$("#chart-price");
  if(box)box.textContent+=" · LIVE CONNECTED";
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
   $$("[data-tf]").forEach(x=>x.classList.toggle("active",x===b));
   loadChart();
  };
 });
}

function analysisCard(a){
 return `<div class="card"><div class="card-title">
 AI CORE · RULE-BASED MODEL <span class="tag warn">NOT LLM</span>
 </div><div class="signal-box">
 <div class="sub">ТЕКУЩАЯ ОЦЕНКА</div>
 <div class="signal-main ${a.direction.toLowerCase()}">${a.direction}</div>
 <div class="sub">Сила модели: ${a.score>0?"+":""}${a.score} · не вероятность успеха</div>
 </div><div class="grid three" style="margin-top:13px">
 ${stat("RSI 14",fmt(a.rsi,1),"Momentum")}
 ${stat("EMA 20",fmt(a.e20,2),"Trend")}
 ${stat("ATR 14",fmt(a.atr,2),"Volatility")}
 </div><div class="panel-label">ПОЧЕМУ МОДЕЛЬ ВЫБРАЛА ЭТО</div>
 ${a.reasons.map(x=>`<div class="list-row"><span>${x}</span><span class="tag">DATA</span></div>`).join("")}
 <div class="notice" style="margin-top:12px">
 Учебная эвристика по историческим свечам. Не учитывает новости,
 стакан и все торговые издержки. Не является прогнозом.
 </div></div>`;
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
}

function openDemo(){
 const side=$("#trade-side")?.value||"LONG";
 const entry=lastAnalysis?.price||currentCandles.at(-1)?.close;
 const qty=Number($("#trade-qty")?.value||0);
 const slp=Number($("#trade-sl")?.value||1);
 const tpp=Number($("#trade-tp")?.value||2);

 if(!entry||!qty||qty<=0||!Number.isFinite(qty)){
  alert("Укажи корректный объём.");return;
 }
 if(slp<=0||tpp<=0){
  alert("SL и TP должны быть больше нуля.");return;
 }

 if(state.positions.some(p=>p.symbol===state.symbol)){
  alert("Для этого инструмента уже есть открытая демо-позиция.");
  return;
 }

 const s=calcSetup(side,entry,slp,tpp);
 const margin=qty*entry;

 if(margin>state.balance){
  alert("Недостаточно демо-баланса.");return;
 }

 const pos={
  id:Date.now(),symbol:state.symbol,side,qty,entry,
  sl:s.sl,tp:s.tp,opened:new Date().toISOString(),
  margin,fee:0
 };

 state.balance-=margin;
 state.positions.unshift(pos);
 save();
 render();
}

function closeDemo(id,price=null,reason="MANUAL",shouldRender=true){
 const i=state.positions.findIndex(p=>p.id===id);
 if(i<0)return;

 const p=state.positions[i];
 const exit=Number(price)||lastAnalysis?.price||p.entry;
 const pnl=(exit-p.entry)*p.qty*(p.side==="LONG"?1:-1);
 const fee=(p.entry*p.qty+exit*p.qty)*0.0005;
 const net=pnl-fee;

 state.balance+=p.margin+net;
 state.history.unshift({
  ...p,exit,pnl,fee,net,reason,
  closed:new Date().toISOString()
 });
 state.positions.splice(i,1);

 save();

 if(shouldRender){
  render();
 }else{
  drawTradeLines();
 }
}

function checkStops(price){
 if(!Number.isFinite(Number(price))||!state.positions.length)return;

 const hits=state.positions.filter(p=>
  p.side==="LONG"
   ?(price<=p.sl||price>=p.tp)
   :(price>=p.sl||price<=p.tp)
 );

 if(!hits.length)return;

 hits.forEach(p=>{
  const reason=p.side==="LONG"
   ?(price<=p.sl?"STOP LOSS":"TAKE PROFIT")
   :(price>=p.sl?"STOP LOSS":"TAKE PROFIT");

  closeDemo(p.id,price,reason,false);
 });

 render();
    }function positionsTable(){
 if(!state.positions.length){
  return `<div class="empty">
   Нет открытых демо-позиций.
  </div>`;
 }

 return `<div class="table-wrap">
 <table>
 <thead><tr>
  <th>ИНСТРУМЕНТ</th>
  <th>НАПРАВЛЕНИЕ</th>
  <th>ENTRY</th>
  <th>STOP LOSS</th>
  <th>TAKE PROFIT</th>
  <th>ОБЪЁМ</th>
  <th>ДЕЙСТВИЕ</th>
 </tr></thead>
 <tbody>
 ${state.positions.map(p=>`
 <tr>
  <td><b>${symbolName(p.symbol)}</b></td>
  <td><span class="tag ${p.side==="LONG"?"positive":"negative"}">${p.side}</span></td>
  <td>${fmt(p.entry,2)}</td>
  <td class="negative">${fmt(p.sl,2)}</td>
  <td class="positive">${fmt(p.tp,2)}</td>
  <td>${fmt(p.qty,5)}</td>
  <td><button class="btn danger" data-close="${p.id}">Закрыть</button></td>
 </tr>
 `).join("")}
 </tbody></table></div>`;
}

function historyTable(){
 if(!state.history.length){
  return `<div class="empty">История сделок пока пуста.</div>`;
 }

 return `<div class="table-wrap">
 <table>
 <thead><tr>
  <th>ИНСТРУМЕНТ</th>
  <th>СТОРОНА</th>
  <th>ВХОД</th>
  <th>ВЫХОД</th>
  <th>РЕЗУЛЬТАТ</th>
  <th>ПРИЧИНА</th>
  <th>ДАТА</th>
 </tr></thead>
 <tbody>
 ${state.history.slice(0,50).map(p=>`
 <tr>
  <td>${symbolName(p.symbol)}</td>
  <td>${p.side}</td>
  <td>${fmt(p.entry,2)}</td>
  <td>${fmt(p.exit,2)}</td>
  <td class="${p.net>=0?"positive":"negative"}">${money(p.net)}</td>
  <td>${p.reason||"MANUAL"}</td>
  <td>${new Date(p.closed).toLocaleString("ru-RU")}</td>
 </tr>
 `).join("")}
 </tbody></table></div>`;
}

function terminalMarkup(){
 const position=state.positions.find(p=>p.symbol===state.symbol);

 return `
 ${head("terminal",
 "Профессиональный торговый терминал CLUB 91. Все операции выполняются в демо-режиме.",
 '<span class="tag warn">DEMO ONLY</span>')}

 <div class="grid three">
  ${stat("DEMO BALANCE",money(state.balance),"Virtual funds")}
  ${stat("OPEN POSITIONS",state.positions.length,"Active trades")}
  ${stat("CURRENT MARKET",symbolName(state.symbol),state.interval)}
 </div>

 <div class="terminal-layout">

  <div class="terminal-main">

   <div class="card">
    <div class="card-title">
     <span>MARKET CHART</span>
     <span class="tag">LIVE FEED</span>
    </div>

    ${chartMarkup()}
   </div>

   <div class="card" id="analysis-result">
    <div class="card-title">
     <span>AI CORE ANALYSIS</span>
     <span class="tag gold">CLUB 91</span>
    </div>

    ${lastAnalysis?analysisCard(lastAnalysis):
     '<div class="empty">Ожидание анализа рынка...</div>'}
   </div>

   <div class="card">
    <div class="card-title">
     <span>ТЕКУЩИЙ СЦЕНАРИЙ</span>
     <span class="tag">MARKET SETUP</span>
    </div>

    <div class="grid three">
     ${stat("ENTRY",lastAnalysis?fmt(lastAnalysis.price,2):"—","Current price")}
     ${stat("STOP LOSS",lastAnalysis?fmt(lastAnalysis.sl,2):"—","Estimated level")}
     ${stat("TAKE PROFIT",lastAnalysis?fmt(lastAnalysis.tp,2):"—","Estimated level")}
    </div>

    <div class="notice">
     Сценарий рассчитывается по техническим индикаторам.
     Уровни могут изменяться при обновлении анализа.
    </div>
   </div>

  </div>

  <aside class="terminal-side">

   <div class="card order-ticket">
    <div class="card-title">
     <span>DEMO ORDER TICKET</span>
     <span class="tag warn">PAPER</span>
    </div>

    <label class="field-label">ИНСТРУМЕНТ</label>
    <select id="trade-symbol">
     ${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT"].map(s=>`
      <option value="${s}" ${state.symbol===s?"selected":""}>${s}</option>
     `).join("")}
    </select>

    <label class="field-label">НАПРАВЛЕНИЕ</label>
    <select id="trade-side">
     <option value="LONG">LONG / BUY</option>
     <option value="SHORT">SHORT / SELL</option>
    </select>

    <label class="field-label">ОБЪЁМ В USDT</label>
    <input id="trade-qty" type="number" min="1" step="1" value="100">

    <label class="field-label">STOP LOSS (%)</label>
    <input id="trade-sl" type="number" min="0.1" max="20" step="0.1" value="1">

    <label class="field-label">TAKE PROFIT (%)</label>
    <input id="trade-tp" type="number" min="0.1" max="50" step="0.1" value="2">

    <div class="notice">
     Объём указывается в USDT. SL и TP рассчитываются
     относительно цены входа.
    </div>

    <button class="btn primary gold-btn" id="open-demo">
     ОТКРЫТЬ ДЕМО-ПОЗИЦИЮ
    </button>

    <p class="sub">Реальные ордера на биржу не отправляются.</p>
   </div>

   <div class="card">
    <div class="card-title">POSITION STATUS</div>

    ${position?`
     <div class="tag positive">POSITION ACTIVE</div>
     <h3>${position.side} ${symbolName(position.symbol)}</h3>
     <div class="list-row">
      <span>Entry</span><b>${fmt(position.entry,2)}</b>
     </div>
     <div class="list-row">
      <span>Stop Loss</span><b class="negative">${fmt(position.sl,2)}</b>
     </div>
     <div class="list-row">
      <span>Take Profit</span><b class="positive">${fmt(position.tp,2)}</b>
     </div>
    `:`
     <div class="empty">Нет активной позиции по выбранному инструменту.</div>
    `}
   </div>

  </aside>
 </div>

 <div class="card">
  <div class="card-title">OPEN POSITIONS</div>
  ${positionsTable()}
 </div>

 <div class="card">
  <div class="card-title">TRADE HISTORY</div>
  ${historyTable()}
 </div>`;
}function dashboardMarkup(){
 const closed=state.history||[];
 const wins=closed.filter(p=>p.net>0).length;
 const total=closed.reduce((s,p)=>s+(p.net||0),0);
 const winRate=closed.length?wins/closed.length*100:0;

 return `
 ${head("dashboard","Обзор торгового счёта и активности CLUB 91.")}

 <div class="grid four">
  ${stat("DEMO BALANCE",money(state.balance),"Virtual funds")}
  ${stat("OPEN POSITIONS",state.positions.length,"Active")}
  ${stat("CLOSED TRADES",closed.length,"History")}
  ${stat("WIN RATE",fmt(winRate,1)+"%","Historical")}
 </div>

 <div class="grid two">
  <div class="card">
   <div class="card-title">TOTAL PERFORMANCE</div>
   <div class="stat-value ${total>=0?"positive":"negative"}">${money(total)}</div>
   <p class="sub">Результат закрытых демо-сделок.</p>
  </div>

  <div class="card">
   <div class="card-title">ACCOUNT STATUS</div>
   <div class="stat-value">DEMO ACTIVE</div>
   <p class="sub">Все операции виртуальные.</p>
  </div>
 </div>

 <div class="card">
  <div class="card-title">OPEN POSITIONS</div>
  ${positionsTable()}
 </div>

 <div class="card">
  <div class="card-title">RECENT ACTIVITY</div>
  ${historyTable()}
 </div>`;
}

function aiMarkup(){
 return `
 ${head("ai","Аналитический центр CLUB 91.")}
 <div class="card">
  <div class="card-title">AI CORE · MARKET INTELLIGENCE</div>
  <div id="analysis-result">
   ${lastAnalysis?analysisCard(lastAnalysis):
    '<div class="empty">Ожидание данных рынка...</div>'}
  </div>
  <button class="btn primary" id="refresh-analysis">ОБНОВИТЬ АНАЛИЗ</button>
 </div>

 <div class="grid three">
  ${stat("MODEL","EMA / RSI / ATR","Technical indicators")}
  ${stat("TIMEFRAME",state.interval,"Selected interval")}
  ${stat("MARKET",symbolName(state.symbol),"Selected instrument")}
 </div>

 <div class="card">
  <div class="card-title">КАК РАБОТАЕТ AI CORE</div>
  <div class="list-row"><span>EMA 20 / EMA 50</span><b>Определение тренда</b></div>
  <div class="list-row"><span>RSI 14</span><b>Оценка импульса</b></div>
  <div class="list-row"><span>ATR 14</span><b>Волатильность</b></div>
  <div class="notice">Текущий AI Core использует алгоритмические правила,
  а не подключённую языковую модель. Сигнал не гарантирует прибыль.</div>
 </div>`;
}

function marketsMarkup(){
 const symbols=[
  ["BTCUSDT","Bitcoin"],
  ["ETHUSDT","Ethereum"],
  ["BNBUSDT","BNB"],
  ["SOLUSDT","Solana"],
  ["XRPUSDT","XRP"],
  ["ADAUSDT","Cardano"],
  ["DOGEUSDT","Dogecoin"],
  ["AVAXUSDT","Avalanche"]
 ];

 return `
 ${head("markets","Инструменты для анализа и демо-торговли.")}

 <div class="grid four">
 ${symbols.map(([s,name])=>`
  <div class="card market-card">
   <div class="card-title">CRYPTO MARKET</div>
   <h3>${name}</h3>
   <div class="sub">${s}</div>
   <button class="btn ${state.symbol===s?"primary":""}" data-market="${s}">
    ${state.symbol===s?"SELECTED":"OPEN MARKET"}
   </button>
  </div>
 `).join("")}
 </div>`;
}

function signalsMarkup(){
 return `
 ${head("signals","Текущие алгоритмические сигналы.")}

 <div class="card">
  <div class="card-title">CURRENT MARKET SIGNAL</div>
  ${lastAnalysis?analysisCard(lastAnalysis):
   '<div class="empty">Нет актуального анализа.</div>'}
  <button class="btn primary" id="refresh-analysis">SCAN MARKET</button>
 </div>

 <div class="card">
  <div class="card-title">WATCHLIST</div>
  ${state.watch.map(s=>`
   <div class="list-row">
    <b>${symbolName(s)}</b>
    <button class="btn" data-market="${s}">OPEN</button>
   </div>
  `).join("")}
 </div>`;
}

function portfolioMarkup(){
 const total=state.history.reduce((s,p)=>s+(p.net||0),0);
 const invested=state.positions.reduce((s,p)=>s+(p.margin||0),0);

 return `
 ${head("portfolio","Управление виртуальным портфелем.")}

 <div class="grid three">
  ${stat("FREE BALANCE",money(state.balance),"Available")}
  ${stat("POSITION MARGIN",money(invested),"Reserved")}
  ${stat("REALIZED P&L",money(total),"Closed trades")}
 </div>

 <div class="card">
  <div class="card-title">ACTIVE POSITIONS</div>
  ${positionsTable()}
 </div>

 <div class="card">
  <div class="card-title">TRADE HISTORY</div>
  ${historyTable()}
 </div>

 <div class="card">
  <button class="btn danger" data-reset-demo>RESET DEMO ACCOUNT</button>
 </div>`;
}

function profileMarkup(){
 return `
 ${head("profile","Настройки рабочего пространства.")}

 <div class="card">
  <div class="card-title">ACCOUNT INFORMATION</div>
  <div class="list-row"><span>Account type</span><b>DEMO</b></div>
  <div class="list-row"><span>Virtual balance</span><b>${money(state.balance)}</b></div>
  <div class="list-row"><span>Selected market</span><b>${symbolName(state.symbol)}</b></div>
  <div class="list-row"><span>Timeframe</span><b>${state.interval}</b></div>
 </div>

 <div class="card">
  <div class="card-title">DATA MANAGEMENT</div>
  <p class="sub">Сброс удалит виртуальный баланс, позиции и историю.</p>
  <button class="btn danger" data-reset-demo>RESET DEMO ACCOUNT</button>
 </div>`;
}

function performanceMarkup(){
 const h=state.history;
 const wins=h.filter(p=>p.net>0).length;
 const losses=h.filter(p=>p.net<0).length;
 const total=h.reduce((s,p)=>s+(p.net||0),0);
 const rate=h.length?wins/h.length*100:0;

 return `
 ${head("performance","Подробная статистика торговой активности.")}

 <div class="grid four">
  ${stat("NET P&L",money(total),"Realized")}
  ${stat("WIN RATE",fmt(rate,1)+"%","Historical")}
  ${stat("WINNING TRADES",wins,"Profitable")}
  ${stat("LOSING TRADES",losses,"Unprofitable")}
 </div>

 <div class="card">
  <div class="card-title">TRADE HISTORY</div>
  ${historyTable()}
 </div>`;
}function academyMarkup(){
 const lessons=[
  ["01","Основы рынка","Что такое цена, ликвидность и волатильность."],
  ["02","Свечной анализ","Как читать японские свечи и структуру графика."],
  ["03","Тренд и EMA","Использование EMA 20 и EMA 50."],
  ["04","Индикатор RSI","Импульс, перекупленность и перепроданность."],
  ["05","Управление риском","Размер позиции, Stop Loss и Take Profit."],
  ["06","Торговая психология","Дисциплина и контроль эмоций."]
 ];

 return `
 ${head("academy","Обучение торговле и управлению рисками.")}

 <div class="grid two">
 ${lessons.map(([n,title,desc])=>`
  <div class="card">
   <div class="eyebrow">LESSON ${n}</div>
   <h3>${title}</h3>
   <p class="sub">${desc}</p>
   <button class="btn" data-lesson="${n}">ИЗУЧИТЬ</button>
  </div>
 `).join("")}
 </div>

 <div class="card">
  <div class="card-title">ВАЖНО</div>
  <p class="sub">Сначала изучай стратегию и проверяй её на демо-счёте.
  Не рискуй деньгами, которые не можешь позволить себе потерять.</p>
 </div>`;
}

function backtestMarkup(){
 return `
 ${head("backtest","Тестирование торговых идей.")}

 <div class="card">
  <div class="card-title">BACKTEST ENGINE</div>
  <p class="sub">Проверка исторических данных пока не подключена.
  Текущие сигналы AI Core не являются результатами бэктеста.</p>
  <div class="notice">Для полноценного тестирования необходимы
  исторические свечи, правила входа и выхода, комиссии и проскальзывание.</div>
 </div>`;
}

function homeMarkup(){
 return `
 ${head("home","CLUB 91 · Intelligent Trading Platform")}

 <div class="card hero-card">
  <div class="eyebrow">WELCOME TO CLUB 91</div>
  <h1>TRADE WITH<br>INTELLIGENCE.</h1>
  <p class="sub">Анализ рынка, торговые сигналы и управление рисками
  в одном терминале.</p>
  <a class="btn primary" href="terminal.html">ПЕРЕЙТИ К СДЕЛКАМ</a>
 </div>

 <div class="grid three">
  ${stat("AI CORE","ACTIVE","Technical analysis")}
  ${stat("MARKETS","CRYPTO","Market instruments")}
  ${stat("ACCOUNT","DEMO","Virtual trading")}
 </div>

 <div class="card">
  <div class="card-title">CLUB 91 ECOSYSTEM</div>
  <p class="sub">Анализируй рынок. Проверяй сценарии.
  Управляй риском. Развивай собственную торговую систему.</p>
  <a class="btn" href="dashboard.html">ОТКРЫТЬ DASHBOARD</a>
 </div>`;
}

function render(){
 const app=$("#app");
 if(!app)return;

 const pages={
  terminal:terminalMarkup,
  dashboard:dashboardMarkup,
  ai:aiMarkup,
  markets:marketsMarkup,
  signals:signalsMarkup,
  portfolio:portfolioMarkup,
  academy:academyMarkup,
  profile:profileMarkup,
  performance:performanceMarkup,
  backtest:backtestMarkup,
  home:homeMarkup
 };

 const renderPage=pages[page]||dashboardMarkup;
 app.innerHTML=shell(renderPage());

 bindEvents();

 if(page==="terminal"){
  bindChart();
  if(!currentCandles.length)loadChart();
 }
}

function bindEvents(){
 const open=$("#open-demo");
 if(open)open.addEventListener("click",openDemo);

 $$("#refresh-analysis").forEach(btn=>{
  btn.addEventListener("click",()=>{
   loadChart();
  });
 });

 $$("[data-market]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   const symbol=btn.dataset.market;
   if(!symbol)return;

   state.symbol=symbol;
   save();
   currentCandles=[];
   lastAnalysis=null;
   render();
  });
 });

 $$("[data-close]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   closeDemo(btn.dataset.close);
  });
 });

 $$("[data-reset-demo]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   if(!confirm("Сбросить демо-счёт и всю историю?"))return;

   state.balance=10000;
   state.positions=[];
   state.history=[];
   save();
   currentCandles=[];
   lastAnalysis=null;
   render();
  });
 });

 const symbolSelect=$("#trade-symbol");
 if(symbolSelect){
  symbolSelect.value=state.symbol;
  symbolSelect.addEventListener("change",()=>{
   state.symbol=symbolSelect.value;
   save();
   currentCandles=[];
   lastAnalysis=null;
   loadChart();
  });
 }

 $$("[data-lesson]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   const lesson=btn.dataset.lesson;
   alert("Урок "+lesson+" будет добавлен в учебный модуль CLUB 91.");
  });
 });
}/* =========================================
   CLUB 91 · FINAL INITIALIZATION
========================================= */

// Исправленная карточка AI Core
function analysisCard(a){
 if(!a){
  return '<div class="empty">Ожидание анализа рынка...</div>';
 }

 const direction=a.direction||"WAIT";
 const score=direction==="LONG"
  ?a.longScore
  :direction==="SHORT"
   ?a.shortScore
   :Math.max(a.longScore||0,a.shortScore||0);

 return `
 <div class="analysis-card">
  <div class="eyebrow">AI CORE SIGNAL</div>
  <h2 class="${direction==="LONG"?"positive":direction==="SHORT"?"negative":""}">
   ${direction}
  </h2>
  <div class="grid three">
   <div><span class="sub">CONFIDENCE</span><b>${fmt(a.confidence||0)}%</b></div>
   <div><span class="sub">SCORE</span><b>${fmt(score||0)}</b></div>
   <div><span class="sub">RSI</span><b>${fmt(a.rsi||0,1)}</b></div>
  </div>
  <div class="list-row"><span>ENTRY</span><b>${fmt(a.entry||a.price,4)}</b></div>
  <div class="list-row"><span>STOP LOSS</span><b>${fmt(a.sl||0,4)}</b></div>
  <div class="list-row"><span>TAKE PROFIT</span><b>${fmt(a.tp||0,4)}</b></div>
  <div class="list-row"><span>EMA 20</span><b>${fmt(a.ema20||0,4)}</b></div>
  <div class="list-row"><span>EMA 50</span><b>${fmt(a.ema50||0,4)}</b></div>
  <div class="sub">Причины сигнала:</div>
  <ul>
   ${(a.reasons||[]).map(r=>`<li>${r}</li>`).join("")}
  </ul>
 </div>`;
}

// Автоматическое обновление интерфейса
function startAutoRefresh(){
 if(scanTimer)clearInterval(scanTimer);

 scanTimer=setInterval(()=>{
  if(page==="terminal"&&!scanBusy){
   loadChart();
  }
 },60000);
}

// Запуск приложения
function start(){
 render();
 startAutoRefresh();
}

// Защита от повторного запуска
if(document.readyState==="loading"){
 document.addEventListener("DOMContentLoaded",start,{once:true});
}else{
 start();
}

})();
