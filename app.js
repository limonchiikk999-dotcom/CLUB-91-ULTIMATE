(() => {
"use strict";

const $ = (s,r=document) => r.querySelector(s);
const $$ = (s,r=document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page || "home";
const STORE = "club91_v3";

const defaults = {
  balance:10000, positions:[], history:[], analysisHistory:[],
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
    lastAnalysis:saved.lastAnalysis&&typeof saved.lastAnalysis==="object"?saved.lastAnalysis:null,
    analysisHistory:Array.isArray(saved.analysisHistory)?saved.analysisHistory.slice(0,12):[],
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
 <div class="top-actions"><span class="feed-status warn" id="market-feed-status">FEED INITIALIZING</span>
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

async function fetchKlines(sym=state.symbol,interval=state.interval,limit=250,preferredSource=null,strictPreferred=false){
 if(!window.CLUB91MarketData?.getCandles)throw Error("Модуль рыночных данных не загружен. Обнови страницу.");
 return window.CLUB91MarketData.getCandles(sym,interval,limit,preferredSource,strictPreferred);
}

function setFeedStatus(meta=null,live=false){
 const pill=$("#market-feed-status");if(!pill)return;
 if(live){pill.textContent=(meta?.source||"LIVE FEED").toUpperCase()+" · LIVE";pill.className="feed-status good";pill.title="Потоковая котировка из "+(meta?.source||"источника")+".";return;}
 if(!meta){pill.textContent="FEED UNKNOWN";pill.className="feed-status warn";return;}
 const age=Math.max(0,Math.round((Date.now()-meta.fetchedAt)/1000)),stale=Boolean(meta.stale);
 pill.textContent=stale?"DATA STALE":meta.source.toUpperCase()+" · "+age+"s";
 pill.className="feed-status "+(stale?"bad":"good");
 pill.title="Источник: "+meta.source+" · Получено: "+new Date(meta.fetchedAt).toLocaleString()+" · Возраст последней свечи: "+Math.round(meta.lagMs/1000)+" сек.";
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
 const tfMs={"1m":60000,"3m":180000,"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"2h":7200000,"4h":14400000,"6h":21600000,"12h":43200000,"1d":86400000,"3d":259200000,"1w":604800000,"1M":2592000000}[state.interval]||900000;
 let data=c.slice();
 const lastBar=data.at(-1);
 const lastBarOpen=lastBar?new Date(lastBar.time*1000):null;
 const lastBarClose=lastBar&&state.interval==="1M"&&lastBarOpen?Date.UTC(lastBarOpen.getUTCFullYear(),lastBarOpen.getUTCMonth()+1,1):lastBar?lastBar.time*1000+tfMs:0;
 if(lastBar && Date.now() < lastBarClose-1500) data=data.slice(0,-1);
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
 const htfOpen=htfLast?new Date(htfLast.time*1000):null;
 const htfClose=htfLast&&contextInterval==="1M"&&htfOpen?Date.UTC(htfOpen.getUTCFullYear(),htfOpen.getUTCMonth()+1,1):htfLast?htfLast.time*1000+htfMs:0;
 if(htfLast && Date.now()<htfClose-1500) htf=htf.slice(0,-1);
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
let latestPrices={};
let lastAnalysis=null;
let chartResizeObserver=null;
let liveSocket=null;
let liveProvider="Binance";
let liveFailureCount=0;
let restPollTimer=null;
let marketDataSource=null;
let reconnectTimer=null;
let chartRequestId=0;
let tradeLines={entry:null,sl:null,tp:null,price:null};
let scanTimer=null;
let scanBusy=false;
let marketDataMeta=null;
let marketDataStale=true;

function chartMarkup(){
 const timeframes=["1m","3m","5m","15m","30m","1h","2h","4h","6h","12h","1d","3d","1w","1M"];
 return `<div class="card chart-card">
 <div class="chart-head"><div>
 <h3 id="chart-title">${symbolName(state.symbol)} · ${state.interval}</h3>
 <div class="chart-meta" id="chart-price">Загрузка котировок...</div>
 </div><div class="timeframes">
 ${timeframes.map(t=>`<button class="chip ${t===state.interval?"active":""}" data-tf="${t}">${t}</button>`).join("")}</div></div>
 <div id="price-chart"></div></div>`;
}

function disconnectLiveFeed(){
 if(reconnectTimer){
  clearTimeout(reconnectTimer);
  reconnectTimer=null;
 }
 if(restPollTimer){clearInterval(restPollTimer);restPollTimer=null;}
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

function drawFallbackChart(c){
 const el=$("#price-chart");
 if(!el)return;
 const width=Math.max(el.clientWidth||300,300);
 const height=Math.max(el.clientHeight||320,300);
 el.innerHTML="";
 const canvas=document.createElement("canvas");
 canvas.width=Math.floor(width* Math.min(window.devicePixelRatio||1,2));
 canvas.height=Math.floor(height* Math.min(window.devicePixelRatio||1,2));
 canvas.style.width="100%";
 canvas.style.height="100%";
 canvas.style.display="block";
 el.appendChild(canvas);
 const ctx=canvas.getContext("2d");
 if(!ctx)return;
 const scale=canvas.width/width;
 ctx.scale(scale,scale);
 ctx.fillStyle="#151519";ctx.fillRect(0,0,width,height);
 const data=(c||[]).filter(x=>[x.time,x.open,x.high,x.low,x.close].every(Number.isFinite));
 if(data.length<2){
  ctx.fillStyle="#d6b56d";ctx.font="14px sans-serif";
  ctx.fillText("Недостаточно свечей для графика",18,32);return;
 }
 const pad={top:18,right:68,bottom:28,left:12};
 const plotW=width-pad.left-pad.right,plotH=height-pad.top-pad.bottom;
 const min=Math.min(...data.map(x=>x.low)),max=Math.max(...data.map(x=>x.high));
 const range=(max-min)||Math.max(max*0.001,1);
 const y=v=>pad.top+(max-v)/range*plotH;
 ctx.strokeStyle="#292930";ctx.lineWidth=1;
 for(let i=0;i<=4;i++){
  const yy=pad.top+plotH*i/4;
  ctx.beginPath();ctx.moveTo(pad.left,yy);ctx.lineTo(width-pad.right,yy);ctx.stroke();
  const val=max-range*i/4;
  ctx.fillStyle="#92929b";ctx.font="10px sans-serif";ctx.fillText(val>=100?val.toFixed(0):val.toFixed(4),width-pad.right+7,yy+3);
 }
 const step=plotW/data.length,candleW=Math.max(2,Math.min(9,step*.66));
 data.forEach((v,i)=>{
  const x=pad.left+step*(i+.5),up=v.close>=v.open,color=up?"#31d69a":"#ff5148";
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x,y(v.high));ctx.lineTo(x,y(v.low));ctx.stroke();
  const top=y(Math.max(v.open,v.close)),bottom=y(Math.min(v.open,v.close));
  ctx.fillRect(x-candleW/2,top,candleW,Math.max(1,bottom-top));
 });
 const last=data[data.length-1];
 ctx.strokeStyle="#d6b56d";ctx.setLineDash([4,4]);
 ctx.beginPath();ctx.moveTo(pad.left,y(last.close));ctx.lineTo(width-pad.right,y(last.close));ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle="#d6b56d";ctx.font="bold 11px sans-serif";
 ctx.fillText(last.close.toLocaleString("en-US",{maximumFractionDigits:2}),width-pad.right+5,y(last.close)-6);
}
function initChart(c){
 const el=$("#price-chart");
 if(!el)return;
 if(chartResizeObserver){chartResizeObserver.disconnect();chartResizeObserver=null;}
 clearTradeLines();
 if(chart){chart.remove();chart=null;candleSeries=null;}
 if(!window.LightweightCharts||typeof window.LightweightCharts.createChart!=="function"){
  drawFallbackChart(c);
  if(window.ResizeObserver){
   chartResizeObserver=new ResizeObserver(()=>drawFallbackChart(currentCandles));
   chartResizeObserver.observe(el);
  }
  return;
 }
 chart=LightweightCharts.createChart(el,{
  width:Math.max(el.clientWidth,300),height:Math.max(el.clientHeight,300),
  layout:{background:{color:"#151519"},textColor:"#999"},
  grid:{vertLines:{color:"#24242a"},horzLines:{color:"#24242a"}},
  rightPriceScale:{borderColor:"#333"},
  timeScale:{borderColor:"#333",timeVisible:true,secondsVisible:false},
  crosshair:{mode:0}
 });
 candleSeries=chart.addCandlestickSeries({
  upColor:"#31d69a",downColor:"#ff5148",borderUpColor:"#31d69a",
  borderDownColor:"#ff5148",wickUpColor:"#31d69a",wickDownColor:"#ff5148"
 });
 candleSeries.setData(c.map(x=>({time:x.time,open:x.open,high:x.high,low:x.low,close:x.close})));
 chart.timeScale().fitContent();
 if(window.ResizeObserver){
  chartResizeObserver=new ResizeObserver(()=>{
   if(chart&&el.clientWidth)chart.applyOptions({width:el.clientWidth,height:Math.max(el.clientHeight,300)});
  });
  chartResizeObserver.observe(el);
 }
 drawTradeLines();
}
function updateLiveCandle(k,source="Binance WebSocket"){
 if(!k)return;
 const candle={
  time:Math.floor(Number(k.t)/1000),
  open:Number(k.o),high:Number(k.h),low:Number(k.l),close:Number(k.c)
 };
 if(![candle.time,candle.open,candle.high,candle.low,candle.close].every(Number.isFinite)||!candle.time)return;
 const last=currentCandles.at(-1);
 if(last&&last.time===candle.time)Object.assign(last,candle);
 else{currentCandles.push(candle);if(currentCandles.length>500)currentCandles.shift();}
 latestPrices[state.symbol]=candle.close;
 // Live monitoring must not depend on Lightweight Charts being available.
 if(candleSeries)candleSeries.update(candle);
 else if(page==="terminal")drawFallbackChart(currentCandles);
 marketDataStale=false;
 marketDataMeta={source,fetchedAt:Date.now(),lastCandleTime:candle.time,lagMs:0,stale:false};
 setFeedStatus(marketDataMeta,source.includes("WebSocket"));
 if(lastAnalysis)lastAnalysis.price=candle.close;
 else{try{lastAnalysis=analyze(currentCandles);renderAnalysisBits();}catch(e){}}
 const scanButton=$("#run-scan");if(scanButton)scanButton.disabled=false;
 const priceBox=$("#chart-price");
 if(priceBox)priceBox.textContent=`${money(candle.close)} · LIVE · ${source.toUpperCase()}`;
 updatePriceLine(candle.close);
 checkStops(candle.close,state.symbol,{high:candle.high,low:candle.low});
}
function scheduleReconnect(){
 if(reconnectTimer||page!=="terminal")return;
 reconnectTimer=setTimeout(()=>{
  reconnectTimer=null;
  connectLiveFeed();
 },3000);
}

async function pollRestCandle(){
 const symbol=state.symbol,interval=state.interval,source=marketDataSource;
 if(page!=="terminal"||!source)return;
 try{
  const rows=await fetchKlines(symbol,interval,3,source,true);
  if(symbol!==state.symbol||interval!==state.interval||source!==marketDataSource)return;
  if(rows.meta?.stale){marketDataStale=true;marketDataMeta=rows.meta;setFeedStatus(rows.meta);const scan=$("#run-scan");if(scan)scan.disabled=true;return;}
  const candle=rows.at(-1);if(!candle)return;
  updateLiveCandle({t:candle.time*1000,o:candle.open,h:candle.high,l:candle.low,c:candle.close,v:candle.volume},source+" REST Poll");
 }catch(error){
  const tfMs={"1m":60000,"3m":180000,"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"2h":7200000,"4h":14400000,"6h":21600000,"12h":43200000,"1d":86400000,"3d":259200000,"1w":604800000,"1M":2592000000}[interval]||900000;
  if(marketDataMeta&&Date.now()-marketDataMeta.fetchedAt>tfMs*2.5){marketDataStale=true;marketDataMeta={...marketDataMeta,stale:true};setFeedStatus(marketDataMeta);const scan=$("#run-scan");if(scan)scan.disabled=true;}
 }
}
function startSameSourcePolling(){
 if(restPollTimer)clearInterval(restPollTimer);
 pollRestCandle();restPollTimer=setInterval(pollRestCandle,5000);
 const box=$("#chart-price");if(box)box.textContent+=" · SAME-SOURCE REST POLL · 5s";
}
function connectLiveFeed(){
 disconnectLiveFeed();
 if(page!=="terminal"||!marketDataSource)return;
 liveProvider=marketDataSource==="OKX"?"OKX":marketDataSource==="Binance"?"Binance":"REST";
 if(liveProvider==="REST"){startSameSourcePolling();return;}
 if(liveProvider==="OKX"){
  const channels={"1m":"candle1m","3m":"candle3m","5m":"candle5m","15m":"candle15m","30m":"candle30m","1h":"candle1H","2h":"candle2H","4h":"candle4H","6h":"candle6H","12h":"candle12H","1d":"candle1D","3d":"candle3D","1w":"candle1W","1M":"candle1M"};
  const channel=channels[state.interval],instrument=state.symbol.endsWith("USDT")?state.symbol.slice(0,-4)+"-USDT":null;
  if(!channel||!instrument){startSameSourcePolling();return;}
  try{liveSocket=new WebSocket("wss://ws.okx.com:8443/ws/v5/public");}
  catch(e){startSameSourcePolling();return;}
  liveSocket.onopen=()=>{
   liveFailureCount=0;
   liveSocket.send(JSON.stringify({op:"subscribe",args:[{channel,instId:instrument}]}));
   const box=$("#chart-price");if(box)box.textContent+=" · OKX LIVE CONNECTING";
  };
  liveSocket.onmessage=event=>{
   try{const message=JSON.parse(event.data),row=message.data?.[0];if(row&&message.arg?.channel?.startsWith("candle"))updateLiveCandle({t:row[0],o:row[1],h:row[2],l:row[3],c:row[4]},"OKX WebSocket");}catch(e){}
  };
  liveSocket.onerror=()=>{try{liveSocket?.close();}catch(e){}};
  liveSocket.onclose=()=>{if(page==="terminal"){liveFailureCount++;if(liveFailureCount>=2)startSameSourcePolling();else scheduleReconnect();}};
  return;
 }
 const url=`wss://stream.binance.com:9443/ws/${state.symbol.toLowerCase()}@kline_${state.interval}`;
 try{liveSocket=new WebSocket(url);}
 catch(e){startSameSourcePolling();return;}
 liveSocket.onopen=()=>{liveFailureCount=0;const box=$("#chart-price");if(box)box.textContent+=" · BINANCE LIVE CONNECTED";};
 liveSocket.onmessage=event=>{try{const data=JSON.parse(event.data);if(data.k)updateLiveCandle(data.k,"Binance WebSocket");}catch(e){}};
 liveSocket.onerror=()=>{try{liveSocket?.close();}catch(e){}};
 liveSocket.onclose=()=>{if(page==="terminal"){liveFailureCount++;if(liveFailureCount>=2)startSameSourcePolling();else scheduleReconnect();}};
}

async function loadChart(){
 const requestId=++chartRequestId;
 marketDataStale=true;
 lastAnalysis=null;
 marketDataSource=null;
 setFeedStatus(null);
 const analysisBox=$("#analysis-result");if(analysisBox)analysisBox.innerHTML="<div class=empty>Получаем свежие данные для выбранного инструмента…</div>";
 const scanButton=$("#run-scan");if(scanButton)scanButton.disabled=true;
 disconnectLiveFeed();

 try{
  const contextInterval={"1m":"5m","3m":"15m","5m":"15m","15m":"1h","30m":"4h","1h":"4h","2h":"1d","4h":"1d","6h":"1d","12h":"1d","1d":"1w","3d":"1w","1w":"1M","1M":"1M"}[state.interval]||"1h";
  const candles=await fetchKlines(state.symbol,state.interval,250);
  if(requestId!==chartRequestId)return;
  const source=candles.meta?.source||null;
  const contextCandles=source?await fetchKlines(state.symbol,contextInterval,180,source,true).catch(()=>[]):[];
  if(requestId!==chartRequestId)return;

  currentCandles=candles;
  if(currentCandles.length)latestPrices[state.symbol]=currentCandles.at(-1).close;
  marketDataMeta=candles.meta||null;
  marketDataSource=marketDataMeta?.source||null;
  marketDataStale=Boolean(marketDataMeta?.stale);
  setFeedStatus(marketDataMeta);
  initChart(currentCandles);
  const chartPrice=$("#chart-price");
  if(chartPrice)chartPrice.textContent=`${symbolName(state.symbol)} · ${state.interval} · ${marketDataMeta?.source||"PUBLIC DATA"}`;
  const title=$("#chart-title");
  if(title)title.textContent=`${symbolName(state.symbol)} · ${state.interval}`;
  if(marketDataStale){
   lastAnalysis=null;
   const box=$("#analysis-result");
   if(box)box.innerHTML="<div class='notice warn'>Данные устарели. Анализ и открытие демо-позиции временно заблокированы до получения свежих котировок.</div>";
   const scan=$("#run-scan");if(scan)scan.disabled=true;
   const status=$("#scan-status");if(status)status.textContent="Сканирование отключено: источник вернул устаревшие свечи.";
   const priceBox=$("#chart-price");
   if(priceBox)priceBox.textContent=`${money(currentCandles.at(-1)?.close)} · ${marketDataMeta?.source||"UNKNOWN"} · STALE`;
  }else{
   lastAnalysis=analyze(currentCandles,contextCandles,contextInterval);
   const priceBox=$("#chart-price");
   if(priceBox)priceBox.textContent=`${money(lastAnalysis.price)} · RSI ${fmt(lastAnalysis.rsi,1)} · ATR ${fmt(lastAnalysis.atr,2)} · ${marketDataMeta.source}`;
   renderAnalysisBits();checkStops(lastAnalysis.price,state.symbol,currentCandles.at(-1));
   const scan=$("#run-scan");if(scan)scan.disabled=false;
  }
  if(page==="terminal"){
   drawTradeLines();
   if(!marketDataStale)connectLiveFeed();
  }
 }catch(e){
  if(requestId!==chartRequestId)return;
  const el=$("#price-chart");
  if(el)el.innerHTML=
   `<div class="empty">Не удалось загрузить котировки.<br>${e.message}</div>`;
  if($("#chart-price"))$("#chart-price").textContent="DATA UNAVAILABLE";
  const scan=$("#run-scan");if(scan)scan.disabled=true;
 }
}

function normalizeSymbol(raw){
 const value=String(raw||"").toUpperCase().replace(/[\s/_-]/g,"");
 return /^[A-Z0-9]{2,12}USDT$/.test(value)?value:null;
}
function setActiveSymbol(raw){
 const symbol=normalizeSymbol(raw);
 if(!symbol){alert("Укажи торговую пару в формате BTCUSDT или BTC/USDT. Поддерживаются пары с котировкой USDT.");return false;}
 state.symbol=symbol;save();
 ["#trade-symbol","#ai-symbol","#bt-symbol"].forEach(selector=>{
  const select=$(selector);if(!select)return;
  let option=[...select.options].find(item=>item.value===symbol||item.textContent.trim()===symbol);
  if(!option){option=document.createElement("option");option.value=symbol;option.textContent=symbol.replace("USDT"," / USDT");select.appendChild(option);}
  select.value=symbol;
 });
 const title=$("#chart-title");if(title)title.textContent=`${symbolName(symbol)} · ${state.interval}`;
 loadChart();return true;
}
function bindSymbolInput(inputSelector,buttonSelector){
 const input=$(inputSelector),button=$(buttonSelector);
 const apply=()=>{if(input&&setActiveSymbol(input.value))input.value="";};
 button?.addEventListener("click",apply);
 input?.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();apply();}});
}
function bindChart(){
 $("[data-tf]").forEach(b=>{
  b.onclick=()=>{
   state.interval=b.dataset.tf;
   save();
   $("[data-tf]").forEach(x=>x.classList.toggle("active",x===b));
   loadChart();
  };
 });
 const symbolPicker=$("#ai-symbol");
 if(symbolPicker)symbolPicker.onchange=()=>setActiveSymbol(symbolPicker.value);
 bindSymbolInput("#ai-symbol-custom","#apply-ai-symbol");
}function renderAnalysisBits(){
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
 if(marketDataStale||!lastAnalysis){alert("Свежих рыночных данных нет. Открытие демо-позиции заблокировано.");return;}
 const side=$("#trade-side")?.value||"LONG";
 const entry=lastAnalysis?.price||currentCandles.at(-1)?.close;
 const qty=Number($("#trade-qty")?.value||0);
 const slp=Number($("#trade-sl")?.value||1);
 const tpp=Number($("#trade-tp")?.value||2);

 if(!entry||!qty||qty<=0||!Number.isFinite(qty)){
  alert("Укажи корректный объём.");return;
 }
 if(!Number.isFinite(slp)||!Number.isFinite(tpp)||slp<0.1||slp>20||tpp<0.1||tpp>50){
  alert("SL должен быть от 0,1% до 20%, TP — от 0,1% до 50%.");return;
 }
 const plannedRisk=entry*qty*(slp/100);
 const maxRisk=state.balance*(Number(state.risk)||1)/100;
 if(plannedRisk>maxRisk+1e-8){
  alert(`Риск сделки ${money(plannedRisk)} превышает лимит ${money(maxRisk)} (${Number(state.risk)||1}% демо-баланса). Уменьши объём или расстояние до стопа.`);
  return;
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

 const sourceAnalysis=state.lastAnalysis&&state.lastAnalysis.symbol===state.symbol?state.lastAnalysis:null;
 const pos={
  id:Date.now(),symbol:state.symbol,side,qty,entry,
  sl:s.sl,tp:s.tp,opened:new Date().toISOString(),
  margin,fee:0,
  analysisSnapshot:sourceAnalysis?JSON.parse(JSON.stringify(sourceAnalysis)):null,
  analysisSide:sourceAnalysis?.direction||null,
  analysisScore:sourceAnalysis?.score??null,
  analysisInterval:sourceAnalysis?.interval||state.interval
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
 const suppliedExit=price!==null&&price!==undefined&&Number.isFinite(Number(price))?Number(price):null;
 const currentForPosition=p.symbol===state.symbol?currentCandles.at(-1)?.close:null;
 const cachedForPosition=latestPrices[p.symbol];
 const exit=suppliedExit??(Number.isFinite(currentForPosition)?currentForPosition:null)??(Number.isFinite(cachedForPosition)?cachedForPosition:p.entry);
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

function checkStops(price, symbol = state.symbol, candleRange = null){
 const current=Number(price);
 if(!Number.isFinite(current)||!state.positions.length)return;
 const high=Number(candleRange?.high),low=Number(candleRange?.low);
 const barStartedAt=Number(candleRange?.time)*1000;
 const hasRange=Number.isFinite(high)&&Number.isFinite(low)&&Number.isFinite(barStartedAt);
 const rangeApplies=p=>{
  const openedAt=Date.parse(p.opened||"");
  return hasRange&&Number.isFinite(openedAt)&&openedAt<=barStartedAt;
 };
 const hits=state.positions.filter(p=>{
  if(p.symbol!==symbol)return false;
  const useRange=rangeApplies(p);
  if(p.side==="LONG")return useRange?low<=p.sl||high>=p.tp:current<=p.sl||current>=p.tp;
  return useRange?high>=p.sl||low<=p.tp:current>=p.sl||current<=p.tp;
 });
 if(!hits.length)return;
 hits.forEach(p=>{
  const useRange=rangeApplies(p);
  let reason,exitPrice;
  if(p.side==="LONG"){
   // If both levels were crossed during a candle that began after entry, assume the adverse stop first.
   if(useRange&&low<=p.sl||current<=p.sl){reason="STOP LOSS";exitPrice=p.sl;}
   else if(useRange&&high>=p.tp||current>=p.tp){reason="TAKE PROFIT";exitPrice=p.tp;}
  }else{
   if(useRange&&high>=p.sl||current>=p.sl){reason="STOP LOSS";exitPrice=p.sl;}
   else if(useRange&&low<=p.tp||current<=p.tp){reason="TAKE PROFIT";exitPrice=p.tp;}
  }
  if(reason)closeDemo(p.id,exitPrice,reason,false);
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
 const grossWin=h.filter(p=>p.pnl>0).reduce((a,p)=>a+p.pnl,0);
 const grossLoss=Math.abs(h.filter(p=>p.pnl<0).reduce((a,p)=>a+p.pnl,0));
 const winRate=h.length?wins/h.length*100:0;
 const pf=grossLoss?grossWin/grossLoss:(grossWin?Infinity:0);
 const openRisk=state.positions.reduce((a,p)=>a+Math.abs(p.entry-p.sl)*p.qty,0);

 return head("performance","Статистика демо-результатов и контроль дисциплины.")+
 `<div class="performance-overview">
  <div class="card accuracy-card">
   <div><div class="card-title">TRADE ACCURACY</div><h3>Точность закрытых сделок</h3>
   <p class="sub">Доля сделок с положительным чистым результатом после комиссий.</p></div>
   <div class="accuracy-ring-wrap">
    <div class="accuracy-ring" style="--accuracy:${h.length?winRate:0}%"><div class="accuracy-ring-core"><strong>${h.length?fmt(winRate,1)+"%":"—"}</strong><span>WIN RATE</span></div></div>
    <div class="accuracy-count">${wins} прибыльных из ${h.length} закрытых</div>
   </div>
   <div class="accuracy-foot">${h.length?"Расчёт по фактической локальной демо-истории.":"Пока нет закрытых сделок. Процент появится после первых результатов."}</div>
  </div>
  <div class="grid stats performance-kpis">
   ${stat("NET P&L",money(net),"После оценочных комиссий",net>=0?"up":"down")}
   ${stat("PROFIT FACTOR",pf===Infinity?"∞":fmt(pf,2),"Gross profit / gross loss")}
   ${stat("CLOSED TRADES",h.length,"Записано сделок")}
  </div>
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
  html=`
  <section class="royal-hero">
   <div class="royal-hero-grid"></div><div class="royal-hero-glow"></div>
   <div class="royal-copy">
    <div class="royal-kicker"><span class="kicker-line"></span> PRIVATE MARKET INTELLIGENCE · EST. 1991</div>
    <div class="royal-title-lockup"><span class="royal-crown">♛</span><span>THE ROYAL<br><em>TRADING</em> DESK</span></div>
    <h1>READ THE MARKET.<br><span>RULE THE RISK.</span></h1>
    <p class="royal-lead">Не гадай на графике. Изучай структуру рынка, проверяй сценарии и принимай решения на основе данных.</p>
    <div class="royal-actions">
     <a class="btn royal-primary" href="intelligence.html">ОТКРЫТЬ INTELLIGENCE <span>↗</span></a>
     <a class="btn secondary royal-secondary" href="terminal.html">ДЕМО-ТЕРМИНАЛ</a>
    </div>
    <div class="royal-proof"><span><i></i> PUBLIC MARKET DATA</span><span>RULE-BASED AI CORE</span><span>RISK-FIRST WORKFLOW</span></div>
   </div>
   <div class="royal-hero-art" aria-label="Королевская сцена CLUB 91 с пантерой и троном">
    <img src="assets/royal-hero.webp" alt="Чёрная пантера рядом с королём на золотом троне на фоне футуристического ночного города" fetchpriority="high">
    <div class="royal-art-vignette"></div>
    <div class="royal-art-label"><span>♛</span> THE ROYAL DYNASTY <i>•</i> CLUB 91</div>
   </div>
   <div class="royal-scroll">SCROLL TO EXPLORE <span></span></div>
  </section>
  <section class="royal-proof-strip" aria-label="CLUB 91 platform facts">
   <div><b>04</b><span>CRYPTO ASSETS</span></div>
   <div><b>07</b><span>ANALYTICAL FACTORS</span></div>
   <div><b>DEMO</b><span>VIRTUAL EXECUTION</span></div>
   <div><b>0</b><span>REAL ORDERS SENT</span></div>
  </section>
  <section class="home-market-section">
   <div class="section-heading"><div><div class="eyebrow">THE MARKET PULSE</div><h2>РЫНОК <em>СЕЙЧАС</em></h2></div><a href="markets.html">ВСЕ РЫНКИ ↗</a></div>
   <div class="home-market-grid" id="home-market-grid">
    ${["BTC","ETH","SOL","BNB"].map(x=>`<div class="home-coin"><span>${x}/USDT</span><b>ЗАГРУЗКА</b><small>PUBLIC FEED</small></div>`).join("")}
   </div>
   <div class="home-data-note"><span class="feed-dot"></span> Цены загружаются из публичных рыночных источников. Если источник недоступен, значения не подменяются.</div>
  </section>
  <section class="home-command-section">
   <div class="section-heading"><div><div class="eyebrow">THE CLUB 91 ECOSYSTEM</div><h2>ОДНА СИСТЕМА. <em>ПОЛНЫЙ КОНТРОЛЬ.</em></h2></div></div>
   <div class="royal-feature-grid">
    <a class="royal-feature feature-main" href="intelligence.html"><span class="feature-index">01 / RESEARCH</span><span class="feature-icon">♛</span><h3>MARKET<br>INTELLIGENCE</h3><p>Мультифакторный разбор рынка, контекст старшего таймфрейма, уровни и сценарии.</p><b>ВОЙТИ В ЦЕНТР ↗</b></a>
    <a class="royal-feature" href="ai.html"><span class="feature-index">02 / ANALYSIS</span><span class="feature-icon">✳</span><h3>AI CORE</h3><p>EMA, RSI, MACD, ATR и структура цены с прозрачной разбивкой факторов.</p><b>ЗАПУСТИТЬ АНАЛИЗ ↗</b></a>
    <a class="royal-feature" href="terminal.html"><span class="feature-index">03 / EXECUTION</span><span class="feature-icon">⌁</span><h3>DEMO TERMINAL</h3><p>График, сценарные уровни, виртуальные позиции и контроль риска.</p><b>ОТКРЫТЬ ТЕРМИНАЛ ↗</b></a>
    <a class="royal-feature" href="backtest.html"><span class="feature-index">04 / VALIDATION</span><span class="feature-icon">◷</span><h3>STRATEGY LAB</h3><p>Проверяй простые правила на исторических данных до любых решений.</p><b>ТЕСТИРОВАТЬ ↗</b></a>
   </div>
  </section>
  <section class="home-discipline">
   <div class="discipline-mark">♛</div><div><div class="eyebrow">THE 91 PRINCIPLE</div><h2>СНАЧАЛА <em>РИСК.</em><br>ПОТОМ СДЕЛКА.</h2><p>CLUB 91 — учебная аналитическая среда. AI Core использует алгоритмические правила, а не подключённую языковую модель. Баллы показывают согласованность факторов, не вероятность прибыли. Все сделки здесь виртуальные.</p></div>
   <div class="discipline-links"><a href="academy.html">ИЗУЧАТЬ ОСНОВЫ ↗</a><a href="performance.html">СМОТРЕТЬ СТАТИСТИКУ ↗</a></div>
  </section>`;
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
  <div id="terminal-analysis-bridge"></div>
  <div class="grid two"><div>${chartMarkup()}
  <div class="card" style="margin-top:14px"><h3>Открытые позиции</h3>
  <div id="positions">${positionsTable()}</div></div></div>
  <div class="grid" style="align-content:start">
  <div class="card"><div class="card-title">DEMO ORDER TICKET</div>
  <div class="form-grid" style="margin-top:15px">
  <div class="field full"><label>ИНСТРУМЕНТ</label>
  <select id="trade-symbol">${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT"].map(s=>`<option value="${s}" ${s===state.symbol?"selected":""}>${s}</option>`).join("")}</select></div>
  <div class="field full"><label>ДРУГАЯ ПАРА · USDT</label><div class="symbol-entry"><input id="trade-symbol-custom" type="text" inputmode="text" autocapitalize="characters" placeholder="Например, XRPUSDT"><button type="button" class="btn secondary" id="apply-trade-symbol">ПРИМЕНИТЬ</button></div></div>
  <div class="field"><label>НАПРАВЛЕНИЕ</label>
  <div class="royal-select" id="trade-side-picker">
   <select id="trade-side" class="royal-select-native" aria-hidden="true" tabindex="-1"><option>LONG</option><option>SHORT</option></select>
   <button type="button" class="royal-select-trigger" id="trade-side-trigger" aria-haspopup="listbox" aria-expanded="false"><span id="trade-side-value">LONG</span><span class="royal-select-chevron">⌄</span></button>
   <div class="royal-select-menu" id="trade-side-menu" role="listbox" aria-label="Направление сделки" hidden>
    <button type="button" class="royal-select-option is-selected" data-side="LONG" role="option" aria-selected="true"><span>LONG</span><i></i></button>
    <button type="button" class="royal-select-option" data-side="SHORT" role="option" aria-selected="false"><span>SHORT</span><i></i></button>
   </div>
  </div>
 </div>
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
  html=head(page,"Сначала изучи график. Затем запусти глубокую проверку свежих рыночных данных.")+
  `<div class="ai-entry-screen" id="ai-entry-screen">
   <div class="ai-chart-intro"><span class="ai-kicker">CLUB 91 · LIVE MARKET VIEW</span><h2>Рыночная картина</h2><p>Выбери инструмент и таймфрейм. Каждый запуск получает новые свечи и выполняет анализ заново.</p></div>
   <div class="ai-market-picker"><label for="ai-symbol">ИНСТРУМЕНТ</label><select id="ai-symbol">${["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT"].map(s=>`<option value="${s}" ${s===state.symbol?"selected":""}>${s.replace("USDT"," / USDT")}</option>`).join("")}</select><label for="ai-symbol-custom">ДРУГАЯ ПАРА · USDT</label><div class="symbol-entry"><input id="ai-symbol-custom" type="text" inputmode="text" autocapitalize="characters" placeholder="Например, XRPUSDT"><button type="button" class="btn secondary" id="apply-ai-symbol">ПРИМЕНИТЬ</button></div></div>
   ${chartMarkup()}
   <div class="card scan-card ai-launch-card" id="ai-launch-card">
    <div class="eyebrow">♛ CLUB 91 / AI CORE</div>
    <h3>Готов к глубокому анализу?</h3>
    <p class="sub">Ядро получит свежие свечи, проверит старший таймфрейм и пересчитает все доступные факторы.</p>
    <div class="scan-ring ai-preview-ring"><span>♛</span></div>
    <div class="scan-grade">FRESH DATA · MULTI-FACTOR ANALYSIS</div>
    <button class="btn" id="run-scan">ЗАПУСТИТЬ AI CORE <span aria-hidden="true">↗</span></button>
    <div class="sub ai-launch-hint" id="scan-status">Результат появится после завершения реального анализа.</div>
   </div>
  </div>
  <section class="ai-result-view" id="ai-result-view" hidden>
   <div class="ai-result-heading"><div><div class="eyebrow">CLUB 91 · ANALYSIS REPORT</div><h2>Результат AI Core</h2><p id="ai-result-stamp">Сценарий рассчитан по последним доступным закрытым свечам.</p></div><button class="btn ghost" id="ai-back-to-market">← ИЗМЕНИТЬ РЫНОК / ТАЙМФРЕЙМ</button></div>
   <div class="ai-result-grid">
    <div class="card ai-result-card"><div class="card-title">AI CORE · FINAL VERDICT</div><div id="analysis-result"><div class="empty">Ожидание результата…</div></div></div>
    <div class="card ai-factor-card"><div class="card-title">РАЗБОР ФАКТОРОВ</div><div id="ai-factor-breakdown"><div class="empty">Факторы появятся после анализа.</div></div></div>
   </div>
   <div class="notice ai-method-note">Оценка 0–100 отражает согласованность технических факторов, а не вероятность прибыли. AI Core использует алгоритмическую модель, а не подключённую LLM. Сценарий учебный, не гарантия результата.</div>
   <div class="ai-next-step card"><div><div class="eyebrow">NEXT · LEARNING WORKSPACE</div><h3>Продолжить изучение рынка</h3><p class="sub">Сохрани разбор, сравни показатели и изучи, какие факторы совпали или разошлись. Здесь нет реальных ордеров.</p></div><a class="btn" href="academy.html">ОТКРЫТЬ АКАДЕМИЮ ↗</a></div>
   <section class="ai-history card"><div class="ai-history-head"><div><div class="eyebrow">CLUB 91 · LOCAL ARCHIVE</div><h3>История анализов</h3><p class="sub">Последние 12 учебных разборов сохраняются в этом браузере.</p></div><span class="tag">LOCAL</span></div><div id="ai-analysis-history"><div class="empty">История появится после первого анализа.</div></div></section>
  </section>`;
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
  <select id="bt-symbol">${["BTCUSDT","ETHUSDT","SOLUSDT"].map(s=>`<option value="${s}">${s}</option>`).join("")}</select><input id="bt-symbol-custom" type="text" inputmode="text" autocapitalize="characters" placeholder="Или введи пару, например XRPUSDT"></div>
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
 if(page==="home")loadHomeMarkets();
 if(page==="terminal")bindTerminal();
 if(["dashboard","portfolio"].includes(page))bindPositionButtons();
 if(page==="backtest")bindBacktest();
 if(page==="academy")bindAcademy();
 if(page==="ai")bindScan();

 if(page==="profile"){
  $("#reset-demo").onclick=()=>{
   if(confirm("Сбросить баланс, позиции, историю и прогресс обучения?")){
    state=createDefaultState();
    save();render();
   }
  };
 }
}async function loadHomeMarkets(){
 const box=$("#home-market-grid");if(!box)return;
 const symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"];
 const rows=await Promise.all(symbols.map(async symbol=>{
  try{
   const candles=await fetchKlines(symbol,"15m",3);
   if(candles.length<2)throw Error("No candles");
   const last=candles.at(-1),prev=candles.at(-2);
   const change=(last.close-prev.close)/prev.close*100;
   const meta=candles.meta||{};
   setFeedStatus(meta);
   return {symbol,price:last.close,change,source:meta.source||"PUBLIC FEED",stale:Boolean(meta.stale)};
  }catch{return {symbol,error:true};}
 }));
 box.innerHTML=rows.map(x=>x.error?`<div class="home-coin unavailable"><span>${symbolName(x.symbol)}</span><b>НЕТ ДАННЫХ</b><small>ИСТОЧНИК НЕДОСТУПЕН</small></div>`:
  `<div class="home-coin"><span>${symbolName(x.symbol)}</span><b>${money(x.price)}</b><small class="${x.change>=0?"positive":"negative"}">${x.change>=0?"+":""}${fmt(x.change,2)}% · ${x.stale?"STALE":x.source.toUpperCase()}</small></div>`).join("");
}

function bindCommon(){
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
 const carried=state.lastAnalysis&&state.lastAnalysis.symbol===state.symbol?state.lastAnalysis:null;
 const bridge=$("#terminal-analysis-bridge");
 if(carried&&bridge){
  bridge.innerHTML='<div class="card analysis-bridge"><div class="eyebrow">AI CORE · TRANSFERRED SCENARIO</div><h3>'+symbolName(carried.symbol)+' · '+carried.interval+' · '+carried.direction+'</h3><div class="analysis-bridge-score"><b>'+carried.score+'/100</b><span>согласованность факторов на момент анализа</span></div><div class="grid three"><div><small>ANALYSIS PRICE</small><b>'+money(carried.price)+'</b></div><div><small>AI ENTRY IDEA</small><b>'+fmt(carried.entry,2)+'</b></div><div><small>ANALYZED</small><b>'+new Date(carried.analyzedAt).toLocaleString("ru-RU")+'</b></div></div><p class="sub">Это сохранённый результат анализа, а не новый сигнал. Текущая цена может отличаться. Проверь параметры перед демо-входом.</p></div>';
  if(carried.direction==="LONG"||carried.direction==="SHORT"){
   const sideInput=$("#trade-side"),sideLabel=$("#trade-side-value");
   if(sideInput)sideInput.value=carried.direction;
   if(sideLabel)sideLabel.textContent=carried.direction;
   $("[data-side]").forEach(o=>{const active=o.dataset.side===carried.direction;o.classList.toggle("is-selected",active);o.setAttribute("aria-selected",String(active));});
  }
  const sl=$("#trade-sl"),tp=$("#trade-tp");
  if(sl&&tp&&carried.price>0&&carried.sl>0&&carried.tp>0){
   sl.value=fmt(Math.abs(carried.price-carried.sl)/carried.price*100,2);
   tp.value=fmt(Math.abs(carried.tp-carried.price)/carried.price*100,2);
  }
 }else if(bridge){
  bridge.innerHTML='<div class="notice">Нет сохранённого анализа для '+symbolName(state.symbol)+'. Сначала выполни AI Analysis.</div>';
 }
 const symbolSelect=$("#trade-symbol");
 if(symbolSelect)symbolSelect.onchange=()=>setActiveSymbol(symbolSelect.value);
 bindSymbolInput("#trade-symbol-custom","#apply-trade-symbol");
 const picker=$("#trade-side-picker"),native=$("#trade-side");
 const trigger=$("#trade-side-trigger"),menu=$("#trade-side-menu"),value=$("#trade-side-value");
 const closeMenu=()=>{
  if(!menu||!trigger)return;
  menu.hidden=true;trigger.setAttribute("aria-expanded","false");
  picker?.classList.remove("is-open");
 };
 trigger?.addEventListener("click",()=>{
  if(!menu)return;
  const opening=menu.hidden;
  menu.hidden=!opening;trigger.setAttribute("aria-expanded",String(opening));
  picker?.classList.toggle("is-open",opening);
 });
 $$("[data-side]",picker||document).forEach(option=>{
  option.addEventListener("click",()=>{
   const side=option.dataset.side;
   if(native){native.value=side;native.dispatchEvent(new Event("change",{bubbles:true}));}
   if(value)value.textContent=side;
   $$("[data-side]",picker).forEach(item=>{
    const selected=item.dataset.side===side;
    item.classList.toggle("is-selected",selected);
    item.setAttribute("aria-selected",String(selected));
   });
   closeMenu();
  });
 });
 document.addEventListener("click",e=>{if(picker&&!picker.contains(e.target))closeMenu();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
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
   setFeedStatus(c.meta||null);
   if(c.length<2)throw Error("Недостаточно данных");

   const last=c.at(-1);
   const prev=c.at(-2);
   const chg=(last.close-prev.close)/prev.close*100;
   const meta=c.meta||{};
   const age=meta.fetchedAt?Math.max(0,Math.round((Date.now()-meta.fetchedAt)/1000)):0;

   return `<div class="market-row">
    <div>
     <div class="symbol">${symbolName(s)}</div>
     <div class="sub">${meta.source||"Public feed"} · ${meta.stale?"STALE":"fresh"} · ${age}s ago</div>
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
 const sym=normalizeSymbol($("#bt-symbol-custom")?.value||$("#bt-symbol")?.value||"BTCUSDT"),tf=$("#bt-tf")?.value||"15m",box=$("#bt-result");
 if(!box)return;
 box.className="empty";box.textContent="Загружаем исторические свечи...";
 try{
  if(!sym)throw Error("Укажи корректную USDT-пару, например BTCUSDT.");
  const fetched=await fetchKlines(sym,tf,300),c=fetched.slice(0,-1);
  if(c.length<60)throw Error("Недостаточно закрытых исторических свечей");
  const cl=c.map(x=>x.close),fast=ema(cl,20),slow=ema(cl,50);
  const feeRate=.0005,slippageRate=.0002,startingEquity=10000;
  let equity=startingEquity,peak=startingEquity,maxDrawdown=0,position=null;
  const trades=[];
  const closePosition=(rawExit,time,reason)=>{
   const exit=rawExit*(1-slippageRate),netPct=exit*(1-feeRate)/(position.entry*(1+feeRate))-1;
   const before=equity;equity*=1+netPct;
   trades.push({netPct,pnl:equity-before,reason,entryTime:position.time,exitTime:time});
   position=null;peak=Math.max(peak,equity);maxDrawdown=Math.max(maxDrawdown,(peak-equity)/peak);
  };
  for(let i=52;i<c.length;i++){
   const up=fast[i-1]>slow[i-1]&&fast[i-2]<=slow[i-2],down=fast[i-1]<slow[i-1]&&fast[i-2]>=slow[i-2];
   if(!position&&up)position={entry:c[i].open*(1+slippageRate),time:c[i].time};
   else if(position&&down)closePosition(c[i].open,c[i].time,"EMA bearish cross");
  }
  if(position)closePosition(c.at(-1).close,c.at(-1).time,"End of sample");
  const wins=trades.filter(t=>t.netPct>0).length,losses=trades.length-wins;
  const grossWin=trades.filter(t=>t.pnl>0).reduce((a,t)=>a+t.pnl,0),grossLoss=Math.abs(trades.filter(t=>t.pnl<0).reduce((a,t)=>a+t.pnl,0));
  const pf=grossLoss?grossWin/grossLoss:(grossWin?Infinity:0),netReturn=(equity/startingEquity-1)*100,winRate=trades.length?wins/trades.length*100:0;
  box.className="";
  box.innerHTML=`
   <div class="grid three">
    ${stat("NET RETURN",fmt(netReturn,2)+"%","After modeled costs",netReturn>=0?"up":"down")}
    ${stat("WIN RATE",fmt(winRate,1)+"%","Closed sample")}
    ${stat("PROFIT FACTOR",pf===Infinity?"∞":fmt(pf,2),"Gross profit / gross loss")}
   </div>
   <div class="grid three">
    ${stat("CLOSED TRADES",trades.length,"EMA 20/50 crossover")}
    ${stat("MAX DRAWDOWN",fmt(maxDrawdown*100,2)+"%","Realized equity curve")}
    ${stat("ENDING EQUITY",money(equity),"Starting equity $10,000")}
   </div>
   <div class="list-row"><span>Прибыльные сделки</span><b class="positive">${wins}</b></div>
   <div class="list-row"><span>Убыточные сделки</span><b class="negative">${losses}</b></div>
   <p class="sub" style="margin-top:12px">Период: ${new Date(c[0].time*1000).toLocaleString()} — ${new Date(c.at(-1).time*1000).toLocaleString()}. Сигнал рассчитывается по закрытой свече, исполнение моделируется на открытии следующей. Учтены условные комиссии 0,05% на сторону и проскальзывание 0,02% на сторону. Модель использует 100% капитала на позицию, без плеча. Это учебная упрощённая модель, не прогноз.</p>`;
 }catch(e){box.className="empty";box.textContent="Бэктест не выполнен: "+e.message;}
}
function bindBacktest(){
 $("#run-backtest")?.addEventListener("click",runBacktest);
}// Девять аналитических колец. Каждое значение строится из измеренного фактора
// или явно помечается как недоступное: декоративных процентов здесь нет.
function metricRings(a){
 const factors=a.factors||[];
 const find=name=>factors.find(f=>f.name===name)||null;
 const best=f=>f?Math.max(Number(f.long)||0,Number(f.short)||0):null;
 const pct=(value,max)=>value===null?0:Math.max(0,Math.min(100,Math.round(value/max*100)));
 const trend=find("Тренд EMA"),rsiFactor=find("RSI / импульс"),macd=find("MACD");
 const structure=find("Структура цены"),volume=find("Объём"),volatility=find("Волатильность");
 const htf=find("Старший таймфрейм"),book=a.orderBook&&!a.orderBook.stale?a.orderBook:null;
 const momentumPoints=rsiFactor&&macd?Math.max((Number(rsiFactor.long)||0)+(Number(macd.long)||0),(Number(rsiFactor.short)||0)+(Number(macd.short)||0)):null;
 const rr=a.entry&&a.sl&&a.tp?Math.abs(a.tp-a.entry)/Math.abs(a.entry-a.sl):null;
 const imbalance=book?Number(book.imbalance):null;
 const rings=[
  {name:"TREND",label:"Сила тренда",value:trend?best(trend)+"/20":"НЕТ ДАННЫХ",progress:pct(best(trend),20),detail:trend?trend.detail+" · LONG "+trend.long+"/20 · SHORT "+trend.short+"/20":"Фактор тренда не рассчитан."},
  {name:"MOMENTUM",label:"Импульс",value:rsiFactor&&macd?momentumPoints+"/30":"НЕТ ДАННЫХ",progress:pct(momentumPoints,30),detail:"RSI: "+(rsiFactor?Math.max(rsiFactor.long,rsiFactor.short)+"/15":"нет данных")+" · MACD: "+(macd?Math.max(macd.long,macd.short)+"/15":"нет данных")+". Совокупный вклад двух факторов."},
  {name:"STRUCTURE",label:"Структура рынка",value:structure?best(structure)+"/15":"НЕТ ДАННЫХ",progress:pct(best(structure),15),detail:structure?structure.detail:"Структура цены не рассчитана."},
  {name:"VOLUME",label:"Давление объёма",value:volume?best(volume)+"/10":"НЕТ ДАННЫХ",progress:pct(best(volume),10),detail:volume?volume.detail:"Объёмный фактор не рассчитан."},
  {name:"VOLATILITY",label:"Условия волатильности",value:volatility?fmt(a.atrPct,2)+"% ATR":"НЕТ ДАННЫХ",progress:pct(best(volatility),10),detail:volatility?volatility.detail+" · ATR относительно цены: "+fmt(a.atrPct,3)+"%.":"ATR недоступен."},
  {name:"MTF",label:"Старший таймфрейм",value:htf?best(htf)+"/15":"НЕТ ДАННЫХ",progress:pct(best(htf),15),detail:htf?htf.detail+" · LONG "+htf.long+"/15 · SHORT "+htf.short+"/15":"Подтверждение старшего таймфрейма не получено. Значение не подменяется."},
  {name:"LIQUIDITY",label:"Ликвидность · стакан",value:book?(imbalance>0?"+":"")+fmt(imbalance,1)+"%":"НЕТ ДАННЫХ",progress:book?Math.min(100,Math.round(Math.abs(imbalance)*2)):0,detail:book?"Дисбаланс глубины BID/ASK: "+fmt(imbalance,2)+"%. Спред: "+fmt(book.spreadBps,2)+" bps. "+book.source+" snapshot от "+new Date(book.fetchedAt).toLocaleTimeString("ru-RU")+". Это снимок стакана, не поток исполненных сделок.":a.orderBook?"Снимок стакана устарел. Обнови анализ.":"Стакан не подключён к этому запуску анализа."},
  {name:"RISK",label:"Риск / доходность",value:rr!==null&&Number.isFinite(rr)?fmt(rr,1)+"R":"Н/Д",progress:rr!==null&&Number.isFinite(rr)?Math.min(100,Math.round(rr/3*100)):0,detail:rr!==null&&Number.isFinite(rr)?"Расчётное отношение расстояния до цели к расстоянию до стопа. Шкала кольца ограничена 3R. Это геометрия сценария, не вероятность результата.":"Для WAIT сценария уровни не формируются."},
  {name:"CONFLUENCE",label:"Согласованность факторов",value:Math.round(a.score||0)+"/100",progress:pct(a.score||0,100),detail:"Сводный балл согласованности технических факторов. Не является вероятностью прибыли или точностью модели."}
 ];
 return '<div class="metric-rings-grid">'+rings.map(r=>'<details class="metric-ring-card '+(r.value==="НЕТ ДАННЫХ"?"is-unavailable":"")+'"><summary><span class="metric-ring" style="--ring-progress:'+r.progress+'%"><span class="metric-ring-core"><b>'+r.value+'</b><small>'+r.name+'</small></span></span><span class="metric-ring-label">'+r.label+'</span><span class="metric-ring-hint">ОТКРЫТЬ ДЕТАЛИ</span></summary><div class="metric-ring-detail">'+r.detail+'</div></details>').join("")+'</div>';
}
// Итоговая карточка анализа: балл отражает согласованность факторов, не вероятность прибыли.
function analysisCard(a){
 const score=a.confidence??a.score??0;
 const bias=a.direction==="LONG"?"ВОСХОДЯЩИЙ УКЛОН":a.direction==="SHORT"?"НИСХОДЯЩИЙ УКЛОН":"СМЕШАННЫЕ УСЛОВИЯ";
 const leader=a.longScore>a.shortScore?"ВВЕРХ":a.shortScore>a.longScore?"ВНИЗ":"НЕТ ПРЕИМУЩЕСТВА";
 const gap=Math.abs((a.longScore||0)-(a.shortScore||0));
 const rows=(a.factors||[]).map(f=>{
  const max=f.name==="Тренд EMA"?20:(f.name==="RSI / импульс"||f.name==="MACD"||f.name==="Старший таймфрейм")?15:f.name==="Структура цены"?15:10;
  return `<div class="list-row"><span><b>${f.name}</b><small class="sub">${f.detail}</small></span><b style="text-align:right;white-space:nowrap">ВВЕРХ ${f.long}/${max}<br>ВНИЗ ${f.short}/${max}</b></div>`;
 }).join("");
 const reasons=(a.reasons||[]).map(x=>`<div class="list-row"><span>${x}</span><span class="tag">ФАКТОР</span></div>`).join("");
 const bull=(a.factors||[]).filter(f=>(f.long||0)>(f.short||0)).map(f=>f.name);
 const bear=(a.factors||[]).filter(f=>(f.short||0)>(f.long||0)).map(f=>f.name);
 const source=a.source||"Публичные OHLCV данные";
 const analysed=a.analyzedAt?new Date(a.analyzedAt).toLocaleString("ru-RU"):"Только что";
 const rangeNote=a.direction==="LONG"?"Технические факторы чаще указывают на восходящую структуру, но это не прогноз цены.":a.direction==="SHORT"?"Технические факторы чаще указывают на нисходящую структуру, но это не прогноз цены.":"Факторы расходятся. Рынок не показывает согласованной структуры.";
 return `
 <div class="card ai-result-card"><div class="card-title">CLUB 91 · MULTI-FACTOR MARKET STUDY <span class="tag warn">RULE-BASED</span></div>
 <div class="signal-box"><div class="sub">ТЕКУЩАЯ ТЕХНИЧЕСКАЯ КАРТИНА</div><div class="signal-main ${a.direction.toLowerCase()}">${bias}</div><div class="ai-score-line"><strong>${score}/100</strong><span>Согласованность факторов · не вероятность</span></div><p class="sub" style="margin:10px 0 0">${rangeNote} Сторона с большим вкладом: ${leader}; разница — ${gap} пунктов.</p></div>
 <div class="metric-rings-section"><div class="panel-label">LIVE ANALYTICS · 9 ИЗМЕРЯЕМЫХ ПОКАЗАТЕЛЕЙ</div><p class="sub">Открой кольцо, чтобы увидеть расчёт. Недоступные данные не заменяются предположениями.</p>${metricRings(a)}</div>
 <div class="grid three">${stat("RSI 14",fmt(a.rsi,1),"Импульс")}${stat("EMA 20",fmt(a.ema20,2),"Краткосрочный тренд")}${stat("ATR 14",fmt(a.atr,2),fmt(a.atrPct,2)+"% от цены")}</div>
 <div class="ai-study-grid">
  <article class="ai-study-panel"><div class="eyebrow">01 / BULLISH EVIDENCE</div><h3>Факторы в сторону роста</h3><p>${bull.length?bull.join(" · "):"Сейчас нет факторов с перевесом вверх."}</p><small>Это описание измеренных условий, не сигнал к действию.</small></article>
  <article class="ai-study-panel"><div class="eyebrow">02 / BEARISH EVIDENCE</div><h3>Факторы в сторону снижения</h3><p>${bear.length?bear.join(" · "):"Сейчас нет факторов с перевесом вниз."}</p><small>Отдельные факторы могут противоречить друг другу.</small></article>
  <article class="ai-study-panel"><div class="eyebrow">03 / NEUTRAL CHECK</div><h3>Что остаётся неясным</h3><p>${a.direction==="WAIT"?"Разница между сторонами мала или подтверждения не совпадают.":"Даже при перевесе факторов остаются риски смены режима и ложных движений."}</p><small>Технический анализ не знает будущую цену.</small></article>
 </div>
 <div class="panel-label">СРАВНЕНИЕ ИЗМЕРЕННЫХ ФАКТОРОВ · ВВЕРХ / ВНИЗ</div>${rows}
 <div class="panel-label">ПОЧЕМУ МОДЕЛЬ ОПИСЫВАЕТ РЫНОК ИМЕННО ТАК</div><p class="sub">Каждый пункт связан с рассчитанным фактором. Это объяснение модели, а не команда открыть позицию.</p>
 ${reasons}
 <div class="ai-data-foot"><b>КАЧЕСТВО ИСТОЧНИКА</b><span>${source} · ${analysed}</span><p>Модель использует закрытые свечи и доступный контекст. Она не подключена к новостному потоку, не видит всех участников рынка и не является языковой моделью. Историческая согласованность факторов не доказывает будущую точность.</p></div>
 <div class="notice">CLUB 91 в этом режиме предназначен для обучения чтению графиков. Здесь нет рекомендаций для реальных сделок, реальных ордеров или гарантированной доходности.</div></div>`;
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

function animateAiRing(ring,percentNode,target,duration=4200){
 const from=Number(ring.dataset.progress||0),to=Math.max(0,Math.min(100,target)),started=performance.now();
 return new Promise(resolve=>{
  const tick=now=>{
   const t=Math.min(1,(now-started)/duration);
   const eased=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   const value=from+(to-from)*eased;
   ring.style.setProperty("--scan-progress",value+"%");
   percentNode.textContent=String(Math.round(value)).padStart(2,"0")+"%";
   ring.dataset.progress=String(value);
   if(t<1)requestAnimationFrame(tick);
   else resolve();
  };
  requestAnimationFrame(tick);
 });
}
function renderAnalysisHistory(){
 const box=$("#ai-analysis-history");if(!box)return;
 const items=Array.isArray(state.analysisHistory)?state.analysisHistory:[];
 if(!items.length){box.innerHTML='<div class="empty">История появится после первого анализа.</div>';return;}
 box.innerHTML=items.map((item,index)=>`<button type="button" class="ai-history-item" data-analysis-index="${index}"><span><b>${symbolName(item.symbol||"—")}</b><small>${item.interval||"—"} · ${item.analyzedAt?new Date(item.analyzedAt).toLocaleString("ru-RU"):"—"}</small></span><strong>${item.direction==="LONG"?"УКЛОН ВВЕРХ":item.direction==="SHORT"?"УКЛОН ВНИЗ":"СМЕШАННО"} · ${item.score??0}/100</strong></button>`).join("");
 box.querySelectorAll("[data-analysis-index]").forEach(button=>button.addEventListener("click",()=>{
  const item=items[Number(button.dataset.analysisIndex)];if(!item)return;
  const result=$("#analysis-result");if(result)result.innerHTML=analysisCard(item);
  const stamp=$("#ai-result-stamp");if(stamp)stamp.textContent="Архивный разбор · "+(item.analyzedAt?new Date(item.analyzedAt).toLocaleString("ru-RU"):"дата не сохранена");
  $("#ai-result-view")?.scrollIntoView({behavior:"smooth",block:"start"});
 }));
}
function bindScan(){
 renderAnalysisHistory();
 const btn=$("#run-scan");
 if(!btn)return;
 const launch=$("#ai-launch-card"),entry=$("#ai-entry-screen"),resultView=$("#ai-result-view");
 const showResult=()=>{
  if(launch)launch.hidden=true;
  if(entry)entry.hidden=true;
  if(resultView){
   resultView.hidden=false;
   requestAnimationFrame(()=>resultView.classList.add("is-visible"));
  }
  setTimeout(()=>{if(chart)chart.applyOptions({width:Math.max($("#price-chart")?.clientWidth||300,300)});},80);
 };
 const run=async()=>{
  if(scanBusy)return;
  scanBusy=true;btn.disabled=true;
  const overlay=document.createElement("div");
  overlay.className="ai-scan-overlay";
  overlay.setAttribute("role","status");overlay.setAttribute("aria-live","polite");
  overlay.innerHTML=`<div class="ai-scan-backdrop"></div><div class="ai-scan-content">
   <div class="ai-scan-crown">♛</div><div class="ai-scan-eyebrow">CLUB 91 · INTELLIGENCE ENGINE</div>
   <h2>AI <em>CORE</em></h2><p class="ai-scan-subtitle">Глубокий анализ рыночной структуры</p>
   <div class="ai-cinematic-ring" id="ai-cinematic-ring"><div class="ai-ring-inner"><span id="ai-cinematic-percent">00%</span><small>ANALYSIS SCORE</small></div></div>
   <div class="ai-scan-stage-status" id="ai-scan-stage-status">ПОДКЛЮЧЕНИЕ К РЫНКУ</div>
   <div class="ai-scan-stage-detail" id="ai-scan-stage-detail">Запрашиваем свежие свечи и контекст старшего таймфрейма…</div>
   <div class="ai-scan-source" id="ai-scan-source">PUBLIC MARKET DATA · DEMO MODE</div>
  </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("ai-scan-active");
  const ring=$("#ai-cinematic-ring",overlay),percent=$("#ai-cinematic-percent",overlay);
  const stage=$("#ai-scan-stage-status",overlay),detail=$("#ai-scan-stage-detail",overlay);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  let analysis=null,meta=null;
  try{
   stage.textContent="ПОДКЛЮЧЕНИЕ К РЫНКУ";
   detail.textContent="Получаем новые свечи и контекст старшего таймфрейма…";
   const contextInterval={"1m":"5m","3m":"15m","5m":"15m","15m":"1h","30m":"4h","1h":"4h","2h":"1d","4h":"1d","6h":"1d","12h":"1d","1d":"1w","3d":"1w","1w":"1M","1M":"1M"}[state.interval]||"1h";
   const [fresh,context,orderBook]=await Promise.all([
    fetchKlines(state.symbol,state.interval,250,marketDataSource,true),
    fetchKlines(state.symbol,contextInterval,180,marketDataSource,true).catch(()=>[]),
    window.CLUB91MarketData?.getOrderBook
      ? window.CLUB91MarketData.getOrderBook(state.symbol,20).catch(()=>null)
      : Promise.resolve(null)
   ]);
   meta=fresh.meta||null;
   marketDataMeta=meta;marketDataSource=meta?.source||marketDataSource;marketDataStale=Boolean(meta?.stale);setFeedStatus(meta);
   if(marketDataStale)throw Error("Источник вернул устаревшие свечи. Анализ не выполнен.");
   stage.textContent="АНАЛИЗ РЫНОЧНЫХ ДАННЫХ";
   detail.textContent="Проверяем EMA, RSI, MACD, структуру, объём, ATR и старший таймфрейм…";
   await animateAiRing(ring,percent,18,900);
   analysis=analyze(fresh,context,contextInterval);
   analysis.orderBook=orderBook||null;
   currentCandles=fresh;lastAnalysis=analysis;
   if(candleSeries)candleSeries.setData(fresh.map(x=>({time:x.time,open:x.open,high:x.high,low:x.low,close:x.close})));
   const priceBox=$("#chart-price");
   if(priceBox)priceBox.textContent=`${money(analysis.price)} · RSI ${fmt(analysis.rsi,1)} · ATR ${fmt(analysis.atr,2)} · ${meta?.source||"PUBLIC FEED"}`;
   const score=Math.max(0,Math.min(100,Number(analysis.confidence)||0));
   stage.textContent="ФОРМИРУЕМ ИТОГОВЫЙ СЦЕНАРИЙ";
   detail.textContent="Расчёт завершён. Показываем фактическую согласованность факторов.";
   $("#ai-scan-source",overlay).textContent=`${(meta?.source||"PUBLIC FEED").toUpperCase()} · ${state.symbol} · ${state.interval}`;
   await animateAiRing(ring,percent,score,Math.max(2600,score*48));
   state.lastAnalysis={...JSON.parse(JSON.stringify(analysis)),symbol:state.symbol,interval:state.interval,analyzedAt:new Date().toISOString(),source:meta?.source||"PUBLIC FEED"};
   state.analysisHistory=Array.isArray(state.analysisHistory)?state.analysisHistory:[];
   state.analysisHistory.unshift(JSON.parse(JSON.stringify(state.lastAnalysis)));
   state.analysisHistory=state.analysisHistory.slice(0,12);
   save();renderAnalysisHistory();
   const box=$("#analysis-result");if(box)box.innerHTML=analysisCard(analysis);
   const factors=$("#ai-factor-breakdown");
   if(factors)factors.innerHTML=analysis.factors.map(f=>{
    const long=Number(f.long)||0,short=Number(f.short)||0,total=Math.max(long,short);
    const side=long>short?"LONG":short>long?"SHORT":"NEUTRAL";
    const strength=Math.max(0,Math.min(100,total/Math.max(1,f.max)*100));
    return `<div class="ai-factor-row"><div><b>${f.name}</b><span>${side} · ${Math.max(long,short)}/${f.max}</span></div><div class="ai-factor-track"><i style="width:${strength}%"></i></div></div>`;
   }).join("");
   const stamp=$("#ai-result-stamp");
   if(stamp)stamp.textContent=`Источник: ${meta?.source||"PUBLIC FEED"} · ${new Date(meta?.fetchedAt||Date.now()).toLocaleTimeString("ru-RU")}`;
   stage.textContent=analysis.direction==="WAIT"?"НЕТ ПОДТВЕРЖДЁННОГО ВХОДА":"АНАЛИЗ ЗАВЕРШЁН";
   detail.textContent=`Согласованность факторов: ${score}/100 · ${analysis.direction}`;
   await wait(2500);
   overlay.classList.add("is-evaporating");
   await wait(1050);
   overlay.remove();document.body.classList.remove("ai-scan-active");
   showResult();
  }catch(error){
   stage.textContent="АНАЛИЗ НЕ ЗАВЕРШЁН";
   detail.textContent=error?.message||"Не удалось получить свежие данные.";
   overlay.classList.add("ai-scan-error");
   await wait(2300);
   overlay.remove();document.body.classList.remove("ai-scan-active");
   if($("#scan-status"))$("#scan-status").textContent="Ошибка: "+(error?.message||"источник данных недоступен");
   btn.disabled=false;scanBusy=false;
  }
 };
 btn.onclick=run;
 $("#ai-back-to-market")?.addEventListener("click",()=>{
  if(resultView){resultView.classList.remove("is-visible");resultView.hidden=true;}
  if(launch)launch.hidden=false;
  if(entry)entry.hidden=false;
  if($("#scan-status"))$("#scan-status").textContent="Выбери инструмент или таймфрейм и запусти новый анализ.";
  const button=$("#run-scan");if(button){button.disabled=false;button.textContent="ЗАПУСТИТЬ AI CORE ↗";}
  if(chart)requestAnimationFrame(()=>chart.applyOptions({width:Math.max($("#price-chart")?.clientWidth||300,300)}));
 });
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
