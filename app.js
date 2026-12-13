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

function createDefaultState(){
  return {
    ...defaults,
    positions:[],
    history:[],
    watch:[...defaults.watch],
    academy:{...defaults.academy,completed:[]}
  };
}

let state;
try {
  const saved = JSON.parse(localStorage.getItem(STORE)||"{}");
  const fresh = createDefaultState();
  state = {
    ...fresh,
    ...saved,
    positions:Array.isArray(saved.positions)?saved.positions:[],
    history:Array.isArray(saved.history)?saved.history:[],
    watch:Array.isArray(saved.watch)?saved.watch:[...defaults.watch],
    academy:{
      ...fresh.academy,
      ...(saved.academy||{}),
      completed:Array.isArray(saved.academy?.completed)?saved.academy.completed:[]
    }
  };
} catch { state=createDefaultState(); }

function save(){
  localStorage.setItem(STORE,JSON.stringify(state));
}

const fmt=(n,d=2)=>Number.isFinite(+n)
  ? (+n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})
  : "—";
const money=n=>"$"+fmt(n);
const symbolName=s=>s.replace("USDT","/USDT");

const links=[
 ["intelligence.html","♛","Аналитический центр"],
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
 `<a href="${href}" class="${page===href.replace(".html","")?"active":""} ${href==="intelligence.html"?"nav-intelligence":""}">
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
  const bar={"1m":"1m","5m":"5m","15m":"15m","1h":"1H","4h":"4H","1d":"1D","1w":"1W"}[interval]||"15m";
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

function analyze(c,contextCandles=[],contextInterval="1h"){
 if(!Array.isArray(c)||c.length<70) throw Error("Недостаточно свечей для анализа");

 // Не используем незакрытую последнюю свечу: её значения ещё меняются.
 const tfMs={"1m":60000,"5m":300000,"15m":900000,"1h":3600000,"4h":14400000,"1d":86400000}[state.interval]||900000;
 let data=c.slice();
 const lastBar=data.at(-1);
 if(lastBar && Date.now() < lastBar.time*1000+tfMs-1500) data=data.slice(0,-1);
 if(data.length<60) throw Error("Недостаточно закрытых свечей. Подожди закрытия текущей.");

 const close=data.map(x=>x.close);
 const e20=ema(close,20), e50=ema(close,50);
 const rr=rsi(close,14), aa=atr(data,14);
 const e12=ema(close,12), e26=ema(close,26);
 const i=data.length-1, prev=i-1, slope=i-5;
 const price=close[i], fast=e20[i], slow=e50[i], rv=rr[i], av=aa[i];
 if(![price,fast,slow,rv,av].every(Number.isFinite)) throw Error("Индикаторы ещё не рассчитаны");

 const macdNow=e12[i]-e26[i];
 const macdPrev=e12[prev]-e26[prev];
 const macdSignalSeries=ema(close.map((_,n)=>n>=25?e12[n]-e26[n]:0).slice(25),9);
 const macdSignal=macdSignalSeries.at(-1);
 const macdHist=macdNow-macdSignal;
 const prevSignal=macdSignalSeries.at(-2);
 const prevHist=macdPrev-prevSignal;

 const recent=data.slice(-12), first=recent.slice(0,6), second=recent.slice(6);
 const maxHigh=a=>Math.max(...a.map(x=>x.high));
 const minLow=a=>Math.min(...a.map(x=>x.low));
 const higherHigh=maxHigh(second)>maxHigh(first);
 const higherLow=minLow(second)>minLow(first);
 const lowerHigh=maxHigh(second)<maxHigh(first);
 const lowerLow=minLow(second)<minLow(first);
 const structureLong=higherHigh&&higherLow;
 const structureShort=lowerHigh&&lowerLow;

 const volumes=data.slice(-21,-1).map(x=>x.volume||0);
 const avgVolume=volumes.length?volumes.reduce((a,b)=>a+b,0)/volumes.length:0;
 const volumeRatio=avgVolume>0?(data[i].volume||0)/avgVolume:0;
 const candleUp=data[i].close>data[i].open;
 const candleDown=data[i].close<data[i].open;
 const atrPct=av/price*100;

 let long=0,short=0;
 const reasons=[],factors=[];
 const addFactor=(name,l,s,detail)=>{
  long+=l; short+=s;
  factors.push({name,long:l,short:s,detail});
 };
 const trendLong=(fast>slow?1:0)+(price>fast?1:0)+(fast>e20[slope]?1:0);
 const trendShort=(fast<slow?1:0)+(price<fast?1:0)+(fast<e20[slope]?1:0);
 addFactor("Тренд EMA",trendLong===3?20:trendLong===2?14:trendLong===1?7:0,
  trendShort===3?20:trendShort===2?14:trendShort===1?7:0,
  "EMA 20/50, положение цены и наклон EMA 20");
 if(trendLong>=2) reasons.push("Трендовые условия поддерживают LONG: EMA и цена согласованы.");
 if(trendShort>=2) reasons.push("Трендовые условия поддерживают SHORT: EMA и цена согласованы.");

 const rsiLong=rv>=52&&rv<=68?15:(rv>50&&rv<72?8:rv>72?2:0);
 const rsiShort=rv>=32&&rv<=48?15:(rv>28&&rv<50?8:rv<28?2:0);
 addFactor("RSI / импульс",rsiLong,rsiShort,"RSI 14 с нейтральной зоной и штрафом за крайние значения");
 if(rv>=70) reasons.push("RSI близок к зоне перекупленности: погоня за LONG может быть запоздалой.");
 else if(rv<=30) reasons.push("RSI близок к зоне перепроданности: SHORT может быть запоздалым.");

 const macdLong=macdHist>0?(macdHist>prevHist?15:10):0;
 const macdShort=macdHist<0?(macdHist<prevHist?15:10):0;
 addFactor("MACD",macdLong,macdShort,"Положение гистограммы и изменение импульса");
 if(macdLong) reasons.push("MACD подтверждает положительный импульс.");
 if(macdShort) reasons.push("MACD подтверждает отрицательный импульс.");

 addFactor("Структура цены",structureLong?15:(higherHigh||higherLow?8:0),
  structureShort?15:(lowerHigh||lowerLow?8:0),
  "Сравнение последних локальных максимумов и минимумов");
 if(structureLong) reasons.push("Последние локальные максимумы и минимумы формируют восходящую структуру.");
 if(structureShort) reasons.push("Последние локальные максимумы и минимумы формируют нисходящую структуру.");

 const volLong=volumeRatio>=1.1&&candleUp?10:(volumeRatio>=0.8&&candleUp?4:0);
 const volShort=volumeRatio>=1.1&&candleDown?10:(volumeRatio>=0.8&&candleDown?4:0);
 addFactor("Объём",volLong,volShort,"Текущий объём относительно среднего за 20 закрытых свечей");
 if(volumeRatio<0.8) reasons.push("Объём ниже среднего: движение пока слабо подтверждено.");

 const volatilityScore=atrPct>=0.15&&atrPct<=2.5?10:(atrPct>=0.08&&atrPct<=3.5?6:2);
 addFactor("Волатильность",volatilityScore,volatilityScore,"ATR 14 в процентах от цены");

 // Подтверждение направления на старшем таймфрейме.
 let higherAvailable=false;
 const htfMs={"1m":60000,"5m":300000,"15m":900000,"1h":3600000,"4h":14400000,"1d":86400000,"1w":604800000}[contextInterval]||3600000;
 let htf=contextCandles.slice();
 const htfLast=htf.at(-1);
 if(htfLast && Date.now()<htfLast.time*1000+htfMs-1500) htf=htf.slice(0,-1);
 if(htf.length>=55){
  const hc=htf.map(x=>x.close);
  const he20=ema(hc,20),he50=ema(hc,50);
  const hp=hc.at(-1),h20=he20.at(-1),h50=he50.at(-1);
  if([hp,h20,h50].every(Number.isFinite)){
   higherAvailable=true;
   const hLong=hp>h20&&h20>h50?15:(hp>h50?8:0);
   const hShort=hp<h20&&h20<h50?15:(hp<h50?8:0);
   addFactor("Старший таймфрейм",hLong,hShort,contextInterval+" · EMA 20/50 и цена");
   if(hLong===15) reasons.push("Старший таймфрейм подтверждает восходящее направление.");
   if(hShort===15) reasons.push("Старший таймфрейм подтверждает нисходящее направление.");
  }
 }
 if(atrPct>3.5) reasons.push("Очень высокая относительная волатильность: риск резких движений повышен.");
 if(atrPct<0.08) reasons.push("Волатильность низкая: потенциал движения может быть ограничен.");

 const availableWeight=higherAvailable?100:85;
 const longPct=long/availableWeight*100;
 const shortPct=short/availableWeight*100;
 const difference=Math.abs(longPct-shortPct);
 const direction=Math.max(longPct,shortPct)>=58&&difference>=10?(longPct>shortPct?"LONG":"SHORT"):"WAIT";
 const score=Math.round(Math.max(longPct,shortPct));
 const confidence=score;
 if(!higherAvailable) reasons.push("Подтверждение старшего таймфрейма недоступно: оценка нормирована по остальным факторам.");
 if(direction==="WAIT") reasons.push("Факторы недостаточно согласованы: базовый сценарий — ждать, а не входить.");
 if(!reasons.length) reasons.push("Выраженного преимущества одной стороны пока нет.");

 const distance=Math.max(av*1.5,price*0.002);
 const entry=price;
 const sl=direction==="LONG"?entry-distance:direction==="SHORT"?entry+distance:0;
 const tp=direction==="LONG"?entry+distance*2:direction==="SHORT"?entry-distance*2:0;

 return {
  price,ema20:fast,ema50:slow,rsi:rv,atr:av,macd:macdNow,macdSignal,
  volumeRatio,atrPct,structureLong,structureShort,
  longScore:Math.round(longPct),shortScore:Math.round(shortPct),
  direction,score,confidence,entry,sl,tp,reasons,factors,
  closedCandleTime:data[i].time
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
  const contextInterval={"1m":"5m","5m":"15m","15m":"1h","1h":"4h","4h":"1d","1d":"1w"}[state.interval]||"1h";
  const [candles,contextCandles]=await Promise.all([
   fetchKlines(state.symbol,state.interval,250),
   fetchKlines(state.symbol,contextInterval,180).catch(()=>[])
  ]);
  if(requestId!==chartRequestId)return;

  currentCandles=candles;
  initChart(currentCandles);
  lastAnalysis=analyze(currentCandles,contextCandles,contextInterval);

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
 const score=a.confidence??a.score??0;
 const grade=a.direction==="LONG"?"СЦЕНАРИЙ LONG":
  a.direction==="SHORT"?"СЦЕНАРИЙ SHORT":"ОЖИДАНИЕ · НЕ ВХОДИТЬ";
 const leader=a.longScore>a.shortScore?"LONG":a.shortScore>a.longScore?"SHORT":"НЕТ";
 const gap=Math.abs((a.longScore||0)-(a.shortScore||0));
 const rows=(a.factors||[]).map(f=>{
  const max=f.name==="Тренд EMA"?20:
   (f.name==="RSI / импульс"||f.name==="MACD"||f.name==="Старший таймфрейм")?15:
   f.name==="Структура цены"?15:10;
  return `<div class="list-row">
   <span><b>${f.name}</b><small class="sub">${f.detail}</small></span>
   <b style="text-align:right;white-space:nowrap">L ${f.long}/${max}<br>S ${f.short}/${max}</b>
  </div>`;
 }).join("");
 const verdict=a.direction==="WAIT"
  ?`Сторона с большим баллом: ${leader}. Разница между LONG и SHORT составляет ${gap} пунктов. Этого недостаточно для порога подтверждения, поэтому модель сохраняет WAIT.`
  :`Преобладающий сценарий: ${a.direction}. Это результат согласования факторов, а не команда на открытие позиции.`;
 return `
 <div class="card ai-result-card">
  <div class="card-title">CLUB 91 · MULTI-FACTOR ANALYSIS <span class="tag warn">RULE-BASED</span></div>
  <div class="signal-box">
   <div class="sub">РЫНОЧНЫЙ СЦЕНАРИЙ</div>
   <div class="signal-main ${a.direction.toLowerCase()}">${grade}</div>
   <div class="ai-score-line"><strong>${score}/100</strong><span>Согласованность факторов</span></div>
   <p class="sub" style="margin:10px 0 0">${verdict}</p>
  </div>
  <div class="grid three">
   ${stat("RSI 14",fmt(a.rsi,1),"Momentum")}
   ${stat("EMA 20",fmt(a.ema20,2),"Trend")}
   ${stat("ATR 14",fmt(a.atr,2),fmt(a.atrPct,2)+"% от цены")}
  </div>
  <div class="panel-label">СРАВНЕНИЕ ФАКТОРОВ · LONG / SHORT</div>
  ${rows}
  <div class="panel-label">НАБЛЮДЕНИЯ МОДЕЛИ</div>
  <p class="sub">Факторы могут противоречить друг другу. Приведённые заметки показывают отдельные сигналы, а не единую направленную рекомендацию.</p>
  ${a.reasons.map(x=>`<div class="list-row"><span>${x}</span><span class="tag">DATA</span></div>`).join("")}
  ${a.direction!=="WAIT"?`
   <div class="grid three">
    ${stat("ENTRY",fmt(a.entry,2),"Последняя закрытая свеча")}
    ${stat("STOP LOSS",fmt(a.sl,2),"ATR-based")}
    ${stat("TAKE PROFIT",fmt(a.tp,2),"Цель 2R")}
   </div>`: ""}
  <div class="notice">Оценка 0–100 показывает согласованность технических факторов, а не вероятность прибыльной сделки. Модель не учитывает новости, стакан, проскальзывание и все комиссии. Результаты необходимо проверять на независимых исторических данных.</div>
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
   if(status)status.textContent="Нет данных для анализа. Проверь подключение котировок.";
   return;
  }
  scanBusy=true;
  btn.disabled=true;
  btn.textContent="АНАЛИЗИРУЕМ РЫНОК…";
  const percent=$("#scan-percent"),ring=$("#scan-ring"),status=$("#scan-status");
  const grade=$("#scan-grade");
  const labels=[$("#scan-rsi"),$("#scan-ema"),$("#scan-vol"),$("#scan-htf")];
  labels.forEach(x=>{if(x)x.textContent="ПРОВЕРКА";});
  if(grade)grade.textContent="СКАНИРОВАНИЕ РЫНОЧНЫХ ФАКТОРОВ";
  let progress=0;
  if(scanTimer)clearInterval(scanTimer);
  scanTimer=setInterval(()=>{
   progress=Math.min(100,progress+4);
   if(percent)percent.textContent=progress+"%";
   if(ring)ring.style.setProperty("--scan-progress",progress+"%");
   if(progress>=28&&labels[0])labels[0].textContent="ГОТОВО";
   if(progress>=58&&labels[1])labels[1].textContent="ГОТОВО";
   if(progress>=76&&labels[2])labels[2].textContent="ГОТОВО";
   if(progress>=92&&labels[3])labels[3].textContent=lastAnalysis.factors.some(f=>f.name==="Старший таймфрейм")?"ГОТОВО":"НЕТ ДАННЫХ";
   if(status)status.textContent=progress<100?"Проверка закрытых свечей, тренда, импульса и объёма…":"Расчёт итоговой оценки…";
   if(progress>=100){
    clearInterval(scanTimer);scanTimer=null;scanBusy=false;
    const a=lastAnalysis;
    const score=Math.max(0,Math.min(100,Number(a.confidence)||0));
    if(percent)percent.textContent=score+"%";
    if(ring)ring.style.setProperty("--scan-progress",score+"%");
    if(grade)grade.textContent=a.direction==="WAIT"?"НЕТ ПОДТВЕРЖДЁННОГО ВХОДА":(a.direction==="LONG"?"СЦЕНАРИЙ LONG":"СЦЕНАРИЙ SHORT");
    if(status)status.textContent=`Согласованность факторов: ${score}/100 · ${a.direction==="WAIT"?"лучше ждать":"учебный сценарий "+a.direction}`;
    btn.disabled=false;
    btn.textContent="ПОВТОРИТЬ АНАЛИЗ";
    renderAnalysisBits();
    const result=$("#analysis-result");
    if(result)result.scrollIntoView({behavior:"smooth",block:"start"});
   }
  },90);
 };
}

// =====================================================
// START CLUB 91 ULTIMATE
// =====================================================

// Запуск интерфейса и подключение нужных обработчиков.
render();

// WebSocket самостоятельно обновляет цену и проверяет
// автоматическое закрытие демо-позиций по SL/TP.
// Старый REST-таймер здесь намеренно не используется.

// Закрываем основную функцию приложения.
})();
