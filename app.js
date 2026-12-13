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
let scanBusy=false;

function chartMarkup(){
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
}function analysisCard(a){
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

function checkStops(price, symbol = state.symbol){
  if(!Number.isFinite(Number(price)) || !state.positions.length){
    return;
  }

  const hits = state.positions.filter(p =>
    p.symbol === symbol &&
    (
      p.side === "LONG"
        ? price <= p.sl || price >= p.tp
        : price >= p.sl || price <= p.tp
    )
  );

  if(!hits.length) return;

  hits.forEach(p => {
    let reason;
    let exitPrice;

    if(p.side === "LONG"){
      if(price <= p.sl){
        reason = "STOP LOSS";
        exitPrice = p.sl;
      }else{
        reason = "TAKE PROFIT";
        exitPrice = p.tp;
      }
    }else{
      if(price >= p.sl){
        reason = "STOP LOSS";
        exitPrice = p.sl;
      }else{
        reason = "TAKE PROFIT";
        exitPrice = p.tp;
      }
    }

    closeDemo(p.id, exitPrice, reason, false);
  });

  render();
}
  
function positionsTable(){
 if(!state.positions.length){
  return `<div class="empty">Открытых демо-позиций пока нет.</div>`;
 }

 return `<div class="table-wrap"><table><thead><tr>
 <th>ИНСТРУМЕНТ</th><th>НАПРАВЛЕНИЕ</th><th>ВХОД</th>
 <th>ОБЪЁМ</th><th>SL / TP</th><th>ДЕЙСТВИЕ</th>
 </tr></thead><tbody>${state.positions.map(p=>`
 <tr><td>${symbolName(p.symbol)}</td>
 <td class="${p.side==="LONG"?"positive":"negative"}">${p.side}</td>
 <td>${fmt(p.entry,2)}</td><td>${fmt(p.qty,5)}</td>
 <td>${fmt(p.sl,2)} / ${fmt(p.tp,2)}</td>
 <td><button class="btn danger" data-close="${p.id}">Закрыть</button></td></tr>
 `).join("")}</tbody></table></div>`;
}

function historyTable(){
 if(!state.history.length){
  return `<div class="empty">История появится после закрытия позиции.</div>`;
 }

 return `<div class="table-wrap"><table><thead><tr>
 <th>ИНСТРУМЕНТ</th><th>СТОРОНА</th><th>ВХОД → ВЫХОД</th>
 <th>NET P&L</th><th>ПРИЧИНА</th>
 </tr></thead><tbody>${state.history.slice(0,30).map(p=>`
 <tr><td>${symbolName(p.symbol)}</td><td>${p.side}</td>
 <td>${fmt(p.entry,2)} → ${fmt(p.exit,2)}</td>
 <td class="${p.net>=0?"positive":"negative"}">${money(p.net)}</td>
 <td>${p.reason||"MANUAL"}</td></tr>
 `).join("")}</tbody></table></div>`;
}

const lessons=[
 {
  title:"Структура рынка",
  level:"BEGINNER",
  body:"Рынок формирует последовательности максимумов и минимумов. HH — более высокий максимум, HL — более высокий минимум. LH — более низкий максимум, LL — более низкий минимум. BOS обозначает пробой структуры, CHoCH — возможную смену характера движения.",
  task:"Открой график BTCUSDT на 1H. Найди три последовательных максимума и минимума. Отметь, растёт рынок или снижается."
 },
 {
  title:"Индикаторы",
  level:"BEGINNER",
  body:"EMA сглаживает цену и помогает оценить направление движения. RSI измеряет импульс. ATR показывает средний диапазон движения и помогает оценивать волатильность. Индикаторы запаздывают и не гарантируют правильный вход.",
  task:"Сравни EMA 20 и EMA 50 на графике. Посмотри, как меняется RSI при сильном движении цены."
 },
 {
  title:"Риск-менеджмент",
  level:"IMPORTANT",
  body:"Размер позиции зависит от допустимого денежного риска и расстояния до стопа. Нельзя выбирать объём только потому, что хочется получить большую прибыль. Серия убыточных сделок возможна даже у хорошей стратегии.",
  task:"Рассчитай денежный риск для условного счёта $1 000 при риске 1%. Затем представь, что стоп находится на расстоянии 2% от входа."
 },
 {
  title:"План сделки",
  level:"ANALYST",
  body:"До открытия позиции запиши сценарий, условия входа, уровень отмены идеи, стоп, цель и отношение потенциальной прибыли к риску. Если условия не выполнены, сделку лучше пропустить.",
  task:"Составь учебный план: направление, причина входа, уровень отмены идеи, стоп и цель. Не открывай реальную сделку."
 },
 {
  title:"Торговый журнал",
  level:"ANALYST",
  body:"Записывай причину входа, состояние рынка, соблюдение плана, результат после комиссий и вывод. Журнал помогает обнаруживать повторяющиеся ошибки.",
  task:"После демо-сделки запиши, почему ты её открыл, соблюдал ли план и что можно улучшить."
 },
 {
  title:"Бэктест и проверка стратегии",
  level:"ADVANCED",
  body:"Бэктест проверяет правила стратегии на исторических данных. Не используй будущие данные при принятии решений. Разделяй период настройки и независимый тест. Учитывай комиссии, спред и проскальзывание.",
  task:"Запусти учебный EMA-бэктест на нескольких таймфреймах. Сравни результаты, но не считай их обещанием будущей доходности."
 }
];function academyMarkup(){
 const done=state.academy.completed||[];
 const percent=Math.round(done.length/lessons.length*100);

 return head("academy","Обучение, практика и проверка понимания рынка.")+
 `<div class="card academy-progress">
 <div class="card-title">ТВОЙ ПРОГРЕСС</div>
 <div class="grid three">
 ${stat("УРОКИ",`${done.length}/${lessons.length}`,"Завершено")}
 ${stat("ПРОГРЕСС",`${percent}%`,"Учебная программа")}
 ${stat("ПРАКТИКА",state.academy.practice,"Упражнений")}
 </div>
 <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
 </div>
 <div class="grid two lesson-grid">
 ${lessons.map((l,i)=>`
 <article class="card lesson-card">
 <div class="eyebrow">${String(i+1).padStart(2,"0")} / ${l.level}</div>
 <h3>${l.title}</h3>
 <p class="sub">${l.body}</p>
 <div class="lesson-task"><b>ПРАКТИКА</b><p>${l.task}</p></div>
 <button class="btn ${done.includes(i)?"secondary":""}" data-lesson="${i}">
 ${done.includes(i)?"Урок пройден ✓":"Отметить урок пройденным"}
 </button></article>`).join("")}
 </div>
 <div class="card quiz-card">
 <div class="eyebrow">KNOWLEDGE CHECK</div>
 <h3>Мини-тест по риск-менеджменту</h3>
 <p>Как правильно определять размер позиции?</p>
 <div class="quiz-options">
 <label><input type="radio" name="academy-quiz" value="a"> По желаемой прибыли.</label>
 <label><input type="radio" name="academy-quiz" value="b"> По допустимому риску и расстоянию до стопа.</label>
 <label><input type="radio" name="academy-quiz" value="c"> Всегда использовать максимальный объём.</label>
 </div>
 <button class="btn" id="academy-quiz">Проверить ответ</button>
 <div id="quiz-result" class="sub" style="margin-top:12px">
 Лучший результат: ${state.academy.quizBest||0}%
 </div></div>`;
}

function performanceMarkup(){
 const h=state.history;
 const wins=h.filter(p=>p.net>0).length;
 const losses=h.filter(p=>p.net<=0).length;
 const net=h.reduce((a,p)=>a+p.net,0);
 const grossWin=h.filter(p=>p.net>0).reduce((a,p)=>a+p.net,0);
 const grossLoss=Math.abs(h.filter(p=>p.net<0).reduce((a,p)=>a+p.net,0));
 const winRate=h.length?wins/h.length*100:0;
 const pf=grossLoss?grossWin/grossLoss:(grossWin?Infinity:0);
 const openRisk=state.positions.reduce((a,p)=>a+Math.abs(p.entry-p.sl)*p.qty,0);

 return head("performance","Статистика демо-результатов и контроль дисциплины.")+
 `<div class="grid stats">
 ${stat("NET P&L",money(net),"После оценочных комиссий",net>=0?"up":"down")}
 ${stat("WIN RATE",fmt(winRate,1)+"%","Доля прибыльных сделок")}
 ${stat("PROFIT FACTOR",pf===Infinity?"∞":fmt(pf,2),"Gross profit / gross loss")}
 ${stat("CLOSED TRADES",h.length,"Записано сделок")}
 </div>
 <div class="grid three">
 ${stat("WINS",wins,"Прибыльные","up")}
 ${stat("LOSSES",losses,"Неприбыльные","down")}
 ${stat("OPEN RISK",money(openRisk),"До уровней стопа")}
 </div>
 <div class="card"><h3>Последние результаты</h3>
 <div style="margin-top:12px">${historyTable()}</div></div>
 <div class="card" style="margin-top:14px"><h3>Контроль дисциплины</h3>
 <div class="list-row"><span>Используй заранее заданный стоп</span><b>Обязательно</b></div>
 <div class="list-row"><span>Не увеличивай риск после убытка</span><b>Обязательно</b></div>
 <div class="list-row"><span>Проверяй комиссии и исполнение</span><b>Обязательно</b></div>
 <div class="notice" style="margin-top:12px">
 Статистика рассчитана по локальной истории демо-терминала.
 Она не подтверждает прибыльность стратегии.
 </div></div>`;
}

function render(){
 let html="";

 if(page==="home"){
  html=`<div class="hero"><div class="hero-orb"></div>
  <div class="eyebrow">♛ CLUB 91 · GOLDEN DYNASTY NEON</div>
  <h1>TRADE WITH<br><span>INTELLIGENCE.</span><br>RULE YOUR RISK.</h1>
  <p>Премиальная аналитическая платформа: рыночные данные, объяснимый AI Core, торговые сценарии и демо-терминал в единой системе.</p>
  <div class="hero-actions">
  <a class="btn" href="terminal.html">Войти в терминал ↗</a>
  <a class="btn secondary" href="ai.html">Открыть AI Core</a>
  </div>
  <div class="hero-signature"><span>♛</span><b>THE MARKET IS YOUR KINGDOM</b><i>91</i></div></div>
  <div class="grid stats">
  ${stat("DEMO BALANCE",money(state.balance),"Virtual funds")}
  ${stat("OPEN POSITIONS",state.positions.length,"Demo only")}
  ${stat("CLOSED TRADES",state.history.length,"Local history")}
  ${stat("RISK MODE","1%","Учебный ориентир")}
  </div>
  <div class="grid three">
  <div class="card"><h3>AI Core</h3><p class="sub">EMA, RSI и ATR с объяснением факторов.</p><a class="accent" href="ai.html">Перейти к анализу →</a></div>
  <div class="card"><h3>Trading Terminal</h3><p class="sub">График, сценарий и демо-исполнение.</p><a class="accent" href="terminal.html">Перейти к сделкам →</a></div>
  <div class="card"><h3>Academy</h3><p class="sub">Уроки, практика и тест знаний.</p><a class="accent" href="academy.html">Начать обучение →</a></div>
  </div>`;
 }

 if(page==="dashboard"){
  const pnl=state.history.reduce((a,p)=>a+p.net,0);
  html=head(page,"Сводка по демо-счёту, позициям и результатам.")+
  `<div class="grid stats">
  ${stat("DEMO BALANCE",money(state.balance),"Virtual funds")}
  ${stat("OPEN POSITIONS",state.positions.length,"Active")}
  ${stat("CLOSED TRADES",state.history.length,"Recorded")}
  ${stat("NET P&L",money(pnl),"After estimated fees",pnl>=0?"up":"down")}
  </div><div class="grid two">
  <div class="card"><h3>Открытые позиции</h3>${positionsTable()}</div>
  <div class="card"><h3>Последние сделки</h3>${historyTable()}</div>
  </div>`;
 }

 if(page==="terminal"){
  html=head(page,"Рыночный график и демо-исполнение. Все ордера виртуальные.")+
  `<div class="notice">DEMO ONLY. Реальные ордера не отправляются.</div>
  <div class="grid two"><div>${chartMarkup()}
  <div class="card" style="margin-top:14px"><h3>Открытые позиции</h3>
  <div id="positions">${positionsTable()}</div></div></div>
  <div class="grid" style="align-content:start">
  <div class="card"><div class="card-title">DEMO ORDER TICKET</div>
  <div class="form-grid" style="margin-top:15px">
  <div class="field full"><label>ИНСТРУМЕНТ</label>
  <select id="trade-symbol">${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT"].map(s=>`<option ${s===state.symbol?"selected":""}>${s}</option>`).join("")}</select></div>
  <div class="field"><label>НАПРАВЛЕНИЕ</label><select id="trade-side"><option>LONG</option><option>SHORT</option></select></div>
  <div class="field"><label>ОБЪЁМ (BASE)</label><input id="trade-qty" type="number" step="0.0001" min="0" value="0.001"></div>
  <div class="field"><label>STOP LOSS %</label><input id="trade-sl" type="number" min=".1" max="20" step=".1" value="1"></div>
  <div class="field"><label>TAKE PROFIT %</label><input id="trade-tp" type="number" min=".1" max="50" step=".1" value="2"></div>
  <div class="field full"><button class="btn" id="open-trade" style="width:100%">Открыть демо-позицию</button></div>
  </div><p class="sub">Без плеча. Комиссия учитывается при закрытии ориентировочно.</p>
  </div><div class="card"><h3>Текущий сценарий</h3>
  <div id="analysis-result"><div class="empty">Ожидание данных…</div></div></div>
  </div></div>`;
 }

 if(page==="ai"){
  html=head(page,"Объяснимый алгоритмический анализ. Модель не является подключённой LLM.")+
  `<div class="grid two"><div>${chartMarkup()}</div>
  <div><div id="scan-panel" class="card scan-card">
  <div class="eyebrow">CLUB 91 / AI SCANNER</div>
  <h3>Анализ рыночной структуры</h3>
  <p class="sub">Запусти проверку последних доступных свечей.</p>
  <div class="scan-ring" id="scan-ring"><span id="scan-percent">0%</span></div>
  <div class="scan-items">
  <div class="list-row"><span>RSI / Momentum</span><b id="scan-rsi">ОЖИДАНИЕ</b></div>
  <div class="list-row"><span>EMA 20 / 50</span><b id="scan-ema">ОЖИДАНИЕ</b></div>
  <div class="list-row"><span>ATR / Volatility</span><b id="scan-vol">ОЖИДАНИЕ</b></div>
  </div><button class="btn" id="run-scan">Запустить AI Scan</button>
  <div class="sub" id="scan-status">Сканирование ещё не запускалось.</div>
  </div><div id="analysis-result" style="margin-top:14px"></div></div></div>`;
 }

 if(page==="markets"){
  html=head(page,"Криптовалюты с публичными котировками.")+
  `<div class="notice">Если API недоступны, цены не подменяются выдуманными данными.</div>
  <div class="grid two"><div class="card"><h3>WATCHLIST</h3>
  <div id="market-list"><div class="empty">Загрузка рынка…</div></div></div>
  <div class="card"><h3>ИСТОЧНИКИ</h3>
  <div class="list-row"><span>Binance Spot API</span><span class="tag good">PUBLIC</span></div>
  <div class="list-row"><span>OKX Market API</span><span class="tag good">FALLBACK</span></div>
  <div class="list-row"><span>Forex / Stocks</span><span class="tag warn">NOT CONNECTED</span></div>
  </div></div>`;
 }

 if(page==="signals"){
  html=head(page,"Сигналы рассчитываются по последним загруженным свечам.")+
  `<div class="grid stats">
  ${stat("SIGNAL TYPE","RULE-BASED","EMA / RSI / ATR")}
  ${stat("TIMEFRAME",state.interval,"Current")}
  ${stat("SYMBOL",symbolName(state.symbol),"Selected")}
  ${stat("EXECUTION","MANUAL DEMO","No auto-trading")}
  </div><div id="analysis-result"><div class="empty">Загрузка…</div></div>`;
 }

 if(page==="portfolio"){
  const pnl=state.history.reduce((a,p)=>a+p.net,0);
  const risk=state.positions.reduce((a,p)=>a+Math.abs(p.entry-p.sl)*p.qty,0);
  html=head(page,"Контроль виртуального капитала, истории и риска.")+
  `<div class="grid stats">
  ${stat("AVAILABLE BALANCE",money(state.balance),"Free demo funds")}
  ${stat("CLOSED NET P&L",money(pnl),"Estimated fees",pnl>=0?"up":"down")}
  ${stat("OPEN RISK",money(risk),"Distance to stop")}
  ${stat("OPEN POSITIONS",state.positions.length,"Demo only")}
  </div><div class="grid two">
  <div class="card"><h3>Открытые позиции</h3><div id="positions">${positionsTable()}</div></div>
  <div class="card"><h3>История</h3>${historyTable()}</div>
  </div>`;
 }

 if(page==="academy")html=academyMarkup();
 if(page==="performance")html=performanceMarkup();

 if(page==="backtest"){
  html=head(page,"Учебный тест простой EMA-стратегии на исторических свечах.")+
  `<div class="notice">Упрощённая модель. Комиссии и проскальзывание не моделируются полностью. Результат не предсказывает будущую доходность.</div>
  <div class="card"><div class="form-grid">
  <div class="field"><label>ИНСТРУМЕНТ</label>
  <select id="bt-symbol">${["BTCUSDT","ETHUSDT","SOLUSDT"].map(s=>`<option>${s}</option>`).join("")}</select></div>
  <div class="field"><label>ТАЙМФРЕЙМ</label>
  <select id="bt-tf">${["15m","1h","4h","1d"].map(s=>`<option>${s}</option>`).join("")}</select></div>
  <div class="field full"><button class="btn" id="run-backtest">Запустить тест</button></div>
  </div><div id="bt-result" class="empty" style="margin-top:18px">Выбери параметры и запусти тест.</div></div>`;
 }

 if(page==="profile"){
  html=head(page,"Локальные настройки демо-терминала.")+
  `<div class="grid two"><div class="card"><h3>Профиль терминала</h3>
  <div class="list-row"><span>Режим</span><b class="accent">DEMO</b></div>
  <div class="list-row"><span>Баланс</span><b>${money(state.balance)}</b></div>
  <div class="list-row"><span>Инструмент</span><b>${symbolName(state.symbol)}</b></div>
  <div class="list-row"><span>Таймфрейм</span><b>${state.interval}</b></div>
  </div><div class="card"><h3>Управление данными</h3>
  <p class="sub">Позиции, история и обучение хранятся в localStorage этого браузера.</p>
  <button class="btn danger" id="reset-demo">Сбросить демо-счёт и историю</button>
  </div></div>`;
 }

 shell(html);
 bindCommon();

 if(["terminal","ai","signals"].includes(page)){
  bindChart();
  loadChart();
 }

 if(page==="markets")loadMarkets();
 if(page==="terminal")bindTerminal();
 if(["dashboard","portfolio"].includes(page))bindPositionButtons();
 if(page==="backtest")bindBacktest();
 if(page==="academy")bindAcademy();
 if(page==="ai")bindScan();

 if(page==="profile"){
  $("#reset-demo").onclick=()=>{
   if(confirm("Сбросить баланс, позиции, историю и прогресс обучения?")){
    state={...defaults,academy:{...defaults.academy}};
    save();render();
   }
  };
 }
}function bindCommon(){
 $("#trade-symbol")?.addEventListener("change",e=>{
  state.symbol=e.target.value;
  save();
  loadChart();
 });

 $("#trade-symbol")?.addEventListener("change",()=>{
  const title=$("#chart-title");
  if(title)title.textContent=`${symbolName(state.symbol)} · ${state.interval}`;
 });
}

function bindTerminal(){
 $("#open-trade")?.addEventListener("click",openDemo);
}

function bindPositionButtons(){
 $$("[data-close]").forEach(b=>{
  b.onclick=()=>{
   closeDemo(Number(b.dataset.close));
  };
 });
}

async function loadMarkets(){
 const box=$("#market-list");
 if(!box)return;

 box.innerHTML=`<div class="empty">Загрузка котировок...</div>`;

 const rows=await Promise.all(state.watch.map(async s=>{
  try{
   const c=await fetchKlines(s,"15m",3);
   if(c.length<2)throw Error("Недостаточно данных");

   const last=c.at(-1);
   const prev=c.at(-2);
   const chg=(last.close-prev.close)/prev.close*100;

   return `<div class="market-row">
    <div>
     <div class="symbol">${symbolName(s)}</div>
     <div class="sub">Spot · Public feed</div>
    </div>
    <div class="price">
     ${money(last.close)}
     <div class="${chg>=0?"positive":"negative"}">
      ${chg>=0?"+":""}${fmt(chg,2)}%
     </div>
    </div>
    <button class="btn secondary" data-market="${s}">Открыть</button>
   </div>`;
  }catch(e){
   return `<div class="market-row">
    <div class="symbol">${symbolName(s)}</div>
    <span class="tag warn">DATA UNAVAILABLE</span>
   </div>`;
  }
 }));

 box.innerHTML=rows.join("");

 $$("[data-market]").forEach(b=>{
  b.onclick=()=>{
   state.symbol=b.dataset.market;
   save();
   location.href="terminal.html";
  };
 });
}

async function runBacktest(){
 const sym=$("#bt-symbol")?.value||"BTCUSDT";
 const tf=$("#bt-tf")?.value||"15m";
 const box=$("#bt-result");

 if(!box)return;

 box.className="empty";
 box.textContent="Загружаем исторические свечи...";

 try{
  const c=await fetchKlines(sym,tf,300);

  if(c.length<60){
   throw Error("Недостаточно исторических свечей");
  }

  const cl=c.map(x=>x.close);
  const e1=ema(cl,20);
  const e2=ema(cl,50);

  let pos=0;
  let entry=0;
  let trades=[];

  for(let i=51;i<c.length;i++){
   const up=e1[i]>e2[i]&&e1[i-1]<=e2[i-1];
   const down=e1[i]<e2[i]&&e1[i-1]>=e2[i-1];

   if(!pos&&up){
    pos=1;
    entry=cl[i];
   }else if(pos&&down){
    trades.push((cl[i]-entry)/entry);
    pos=0;
   }
  }

  if(pos){
   trades.push((cl.at(-1)-entry)/entry);
  }

  const wins=trades.filter(x=>x>0).length;
  const losses=trades.filter(x=>x<=0).length;
  const ret=trades.reduce((a,b)=>a+b,0)*100;
  const win=trades.length?wins/trades.length*100:0;

  box.className="";
  box.innerHTML=`
   <div class="grid three">
    ${stat("CLOSED TRADES",trades.length,"EMA 20/50 cross")}
    ${stat("WIN RATE",fmt(win,1)+"%","Historical sample")}
    ${stat("SIMPLE RETURN",fmt(ret,2)+"%","Before costs",ret>=0?"up":"down")}
   </div>
   <div class="list-row">
    <span>Прибыльные сделки</span><b class="positive">${wins}</b>
   </div>
   <div class="list-row">
    <span>Неприбыльные сделки</span><b class="negative">${losses}</b>
   </div>
   <p class="sub" style="margin-top:12px">
    Период: ${new Date(c[0].time*1000).toLocaleString()} —
    ${new Date(c.at(-1).time*1000).toLocaleString()}.
    Условное исполнение по цене закрытия свечи.
    Комиссии и проскальзывание не моделируются.
   </p>`;
 }catch(e){
  box.className="empty";
  box.textContent="Бэктест не выполнен: "+e.message;
 }
}

function bindBacktest(){
 $("#run-backtest")?.addEventListener("click",runBacktest);
}// Исправленная карточка AI Core.
// Использует реальные поля, которые возвращает analyze().
function analysisCard(a){
 const score=
  a.direction==="LONG"?a.longScore:
  a.direction==="SHORT"?a.shortScore:0;

 return `
 <div class="card">
  <div class="card-title">
   AI CORE · RULE-BASED MODEL
   <span class="tag warn">NOT LLM</span>
  </div>

  <div class="signal-box">
   <div class="sub">ТЕКУЩАЯ ОЦЕНКА</div>
   <div class="signal-main ${a.direction.toLowerCase()}">
    ${a.direction}
   </div>
   <div class="sub">
    Условный score: ${score}/4 · не вероятность успеха
   </div>
  </div>

  <div class="grid three">
   ${stat("RSI 14",fmt(a.rsi,1),"Momentum")}
   ${stat("EMA 20",fmt(a.ema20,2),"Short trend")}
   ${stat("ATR 14",fmt(a.atr,2),"Volatility")}
  </div>

  <div class="panel-label">ПОЧЕМУ МОДЕЛЬ ВЫБРАЛА ЭТО</div>

  ${
   a.reasons.map(x=>`
    <div class="list-row">
     <span>${x}</span>
     <span class="tag">DATA</span>
    </div>
   `).join("")
  }

  <div class="notice">
   Анализ основан на EMA, RSI и ATR.
   Это учебная модель, а не гарантия направления рынка.
  </div>
 </div>`;
}

function bindAcademy(){
 $$("[data-lesson]").forEach(btn=>{
  btn.onclick=()=>{
   const id=Number(btn.dataset.lesson);
   const done=state.academy.completed;

   if(done.includes(id)){
    state.academy.completed=done.filter(x=>x!==id);
   }else{
    state.academy.completed=[...done,id];
   }

   save();
   render();
  };
 });

 $("#academy-quiz")?.addEventListener("click",()=>{
  const answer=$('input[name="academy-quiz"]:checked');
  const result=$("#quiz-result");

  if(!result)return;

  if(!answer){
   result.textContent="Сначала выбери ответ.";
   return;
  }

  if(answer.value==="b"){
   state.academy.quizBest=100;
   result.textContent=
    "Верно! Размер позиции зависит от допустимого риска и расстояния до стопа.";
  }else{
   result.textContent=
    "Неверно. Учитывай денежный риск и расстояние до стопа.";
  }

  save();
 });
}

function bindScan(){
 const btn=$("#run-scan");
 if(!btn)return;

 btn.onclick=()=>{
  if(scanBusy)return;

  if(!lastAnalysis){
   const status=$("#scan-status");
   if(status){
    status.textContent=
     "Нет данных для анализа. Проверь подключение котировок.";
   }
   return;
  }

  scanBusy=true;
  btn.disabled=true;
  btn.textContent="Выполняется анализ…";

  const percent=$("#scan-percent");
  const ring=$("#scan-ring");
  const status=$("#scan-status");
  const rsiLabel=$("#scan-rsi");
  const emaLabel=$("#scan-ema");
  const volLabel=$("#scan-vol");

  [rsiLabel,emaLabel,volLabel].forEach(x=>{
   if(x)x.textContent="ПРОВЕРКА";
  });

  let progress=0;

  if(scanTimer)clearInterval(scanTimer);

  scanTimer=setInterval(()=>{
   progress=Math.min(100,progress+5);

   if(percent)percent.textContent=progress+"%";

   if(ring){
    ring.style.setProperty(
     "--scan-progress",
     progress+"%"
    );
   }

   if(progress>=30&&rsiLabel){
    rsiLabel.textContent="ГОТОВО";
   }

   if(progress>=60&&emaLabel){
    emaLabel.textContent="ГОТОВО";
   }

   if(progress>=85&&volLabel){
    volLabel.textContent="ГОТОВО";
   }

   if(status){
    status.textContent=
     progress<100
      ?"Проверка индикаторов и рыночных условий…"
      :"Проверка завершена.";
   }

   if(progress>=100){
    clearInterval(scanTimer);
    scanTimer=null;
    scanBusy=false;

    btn.disabled=false;
    btn.textContent="Повторить AI Scan";

    renderAnalysisBits();

    const result=$("#analysis-result");

    if(result){
     result.scrollIntoView({
      behavior:"smooth",
      block:"start"
     });
    }
   }
  },120);
 };
}// =====================================================
// START CLUB 91 ULTIMATE
// =====================================================

// Запуск интерфейса и подключение нужных обработчиков.
render();

// WebSocket самостоятельно обновляет цену и проверяет
// автоматическое закрытие демо-позиций по SL/TP.
// Старый REST-таймер здесь намеренно не используется.

// Закрываем основную функцию приложения.
})();
