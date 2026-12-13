(()=>{"use strict";
const $=s=>document.querySelector(s);
let chart=null,series=null,request=0,last=null;
const money=n=>Number.isFinite(n)?"$"+n.toLocaleString("en-US",{maximumFractionDigits:2}):"—";
const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):"—";
function ema(v,p){const o=Array(v.length).fill(null),k=2/(p+1);if(v.length<p)return o;let x=v.slice(0,p).reduce((a,b)=>a+b,0)/p;o[p-1]=x;for(let i=p;i<v.length;i++){x=v[i]*k+x*(1-k);o[i]=x;}return o;}
function rsi(v,p=14){let g=0,l=0;for(let i=1;i<=p;i++){let d=v[i]-v[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=p;l/=p;for(let i=p+1;i<v.length;i++){let d=v[i]-v[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;}return l===0?100:100-100/(1+g/l);}
function atr(c,p=14){let tr=[];for(let i=1;i<c.length;i++)tr.push(Math.max(c[i].high-c[i].low,Math.abs(c[i].high-c[i-1].close),Math.abs(c[i].low-c[i-1].close)));return tr.slice(-p).reduce((a,b)=>a+b,0)/p;}
async function getCandles(symbol,tf,limit=250){
 if(!window.CLUB91MarketData?.getCandles)throw Error("Shared market data module is not loaded");
 return window.CLUB91MarketData.getCandles(symbol,tf,limit);
}
async function getOrderBook(symbol){
 if(!window.CLUB91MarketData?.getOrderBook)throw Error("Shared order-book module is not loaded");
 return window.CLUB91MarketData.getOrderBook(symbol,20);
}
function normalizeBook(bids,asks,source){
 const bidRows=bids.map(x=>({price:+x[0],qty:+x[1]})).filter(x=>x.price>0&&x.qty>0);
 const askRows=asks.map(x=>({price:+x[0],qty:+x[1]})).filter(x=>x.price>0&&x.qty>0);
 if(!bidRows.length||!askRows.length)throw Error("Invalid order book levels");
 const bidDepth=bidRows.reduce((s,x)=>s+x.price*x.qty,0);
 const askDepth=askRows.reduce((s,x)=>s+x.price*x.qty,0);
 const total=bidDepth+askDepth,imbalance=total?(bidDepth-askDepth)/total*100:0;
 const bestBid=Math.max(...bidRows.map(x=>x.price)),bestAsk=Math.min(...askRows.map(x=>x.price));
 const mid=(bestBid+bestAsk)/2;
 return {bidRows,askRows,bidDepth,askDepth,imbalance,spreadBps:mid?(bestAsk-bestBid)/mid*10000:NaN,source};
}
function renderOrderBook(book){
 const status=$("#flow-status"),coverage=$("#flow-coverage-status");
 if(!book){
  if(status)status.textContent="UNAVAILABLE";
  if(coverage){coverage.textContent="UNAVAILABLE";coverage.className="off";}
  $("#flow-note").textContent="Поставщики не вернули актуальный стакан. Другие блоки аналитики продолжают работать.";
  $("#flow-levels").innerHTML='<div class="intel-empty">Нет данных стакана. Значения не подменяются.</div>';
  return;
 }
 if(status)status.textContent=book.source.toUpperCase()+" · SNAPSHOT · "+Math.max(0,Math.round((Date.now()-book.fetchedAt)/1000))+"s";
 if(coverage){coverage.textContent="ACTIVE";coverage.className="ok";}
 $("#flow-bid").textContent=money(book.bidDepth);
 $("#flow-ask").textContent=money(book.askDepth);
 $("#flow-imbalance").textContent=(book.imbalance>0?"+":"")+fmt(book.imbalance,1)+"%";
 $("#flow-spread").textContent=fmt(book.spreadBps,2)+" bps";
 const bidPct=book.bidDepth+book.askDepth?book.bidDepth/(book.bidDepth+book.askDepth)*100:50;
 $("#flow-bid-bar").style.width=bidPct+"%";
 $("#flow-ask-bar").style.width=(100-bidPct)+"%";
 $("#flow-note").textContent="Источник: "+book.source+" · получено "+new Date(book.fetchedAt).toLocaleTimeString("ru-RU")+". Суммарная номинальная стоимость первых 20 уровней с каждой стороны.";
 const rows=[...book.bidRows.slice(0,4).map(x=>({...x,side:"BID"})),...book.askRows.slice(0,4).map(x=>({...x,side:"ASK"}))];
 $("#flow-levels").innerHTML=rows.map(x=>'<div class="intel-level"><span>'+x.side+' · '+fmt(x.price,2)+'</span><b>'+fmt(x.qty,4)+'</b></div>').join("");
}
function chartInit(c){const el=$("#intel-chart");if(!window.LightweightCharts||!el)return;if(chart)chart.remove();chart=LightweightCharts.createChart(el,{layout:{background:{color:"#0c0b09"},textColor:"#a99d85"},grid:{vertLines:{color:"rgba(220,174,83,.07)"},horzLines:{color:"rgba(220,174,83,.07)"}},rightPriceScale:{borderColor:"rgba(220,174,83,.2)"},timeScale:{borderColor:"rgba(220,174,83,.2)",timeVisible:true},crosshair:{mode:1}});series=chart.addCandlestickSeries({upColor:"#42c99a",downColor:"#df665d",borderUpColor:"#42c99a",borderDownColor:"#df665d",wickUpColor:"#42c99a",wickDownColor:"#df665d"});series.setData(c.map(x=>({time:x.time,open:x.open,high:x.high,low:x.low,close:x.close})));chart.timeScale().fitContent();if(window.ResizeObserver){new ResizeObserver(()=>chart&&chart.applyOptions({width:el.clientWidth})).observe(el);}}
function factor(name,detail,long,short,max){const side=long===short?"Нейтрально":long>short?"LONG":"SHORT";const points=Math.max(long,short);return {name,detail,side,points,max};}
function analyze(c,htf){const closed=c.slice(0,-1);if(closed.length<60)throw Error("Недостаточно закрытых свечей");const close=closed.map(x=>x.close),i=close.length-1,fast=ema(close,20),slow=ema(close,50),r=rsi(close),a=atr(closed),price=close[i],rv=r,atrPct=a/price*100;const trendL=(fast[i]>slow[i]?1:0)+(price>fast[i]?1:0)+(fast[i]>fast[i-5]?1:0),trendS=(fast[i]<slow[i]?1:0)+(price<fast[i]?1:0)+(fast[i]<fast[i-5]?1:0);const momentumL=rv>=52&&rv<=68?15:rv>50&&rv<72?7:0,momentumS=rv>=32&&rv<=48?15:rv>28&&rv<50?7:0;const highs=closed.slice(-12),first=highs.slice(0,6),second=highs.slice(6);const structureL=Math.max(...second.map(x=>x.high))>Math.max(...first.map(x=>x.high))&&Math.min(...second.map(x=>x.low))>Math.min(...first.map(x=>x.low));const structureS=Math.max(...second.map(x=>x.high))<Math.max(...first.map(x=>x.high))&&Math.min(...second.map(x=>x.low))<Math.min(...first.map(x=>x.low));const vols=closed.slice(-21,-1).map(x=>x.volume),avg=vols.reduce((x,y)=>x+y,0)/Math.max(1,vols.length),vr=avg?closed.at(-1).volume/avg:0;const up=closed.at(-1).close>closed.at(-1).open;const factors=[factor("EMA trend","EMA 20/50, положение цены и наклон",trendL>=3?20:trendL===2?14:trendL===1?7:0,trendS>=3?20:trendS===2?14:trendS===1?7:0,20),factor("RSI momentum","RSI 14, импульс и крайние зоны",momentumL,momentumS,15),factor("Price structure","Сравнение локальных максимумов и минимумов",structureL?15:0,structureS?15:0,15),factor("Relative volume","Объём последней закрытой свечи к среднему",vr>=1.1&&up?10:vr>=.8&&up?4:0,vr>=1.1&&!up?10:vr>=.8&&!up?4:0,10),factor("Volatility","ATR 14 в процентах цены",atrPct>=.15&&atrPct<=2.5?10:6,atrPct>=.15&&atrPct<=2.5?10:6,10)];let htfText="Нет данных";if(htf&&htf.length>55){const hc=htf.slice(0,-1).map(x=>x.close),he=ema(hc,20),hs=ema(hc,50),hp=hc.at(-1);const hl=hp>he.at(-1)&&he.at(-1)>hs.at(-1)?15:hp>hs.at(-1)?8:0,sh=hp<he.at(-1)&&he.at(-1)<hs.at(-1)?15:hp<hs.at(-1)?8:0;factors.push(factor("Higher timeframe","Старший ТФ · EMA 20/50",hl,sh,15));htfText=hl>sh?"Поддерживает LONG":sh>hl?"Поддерживает SHORT":"Нейтрально";}const totalL=factors.reduce((s,x)=>s+x.points*(x.side==="LONG"?1:0),0);const totalS=factors.reduce((s,x)=>s+x.points*(x.side==="SHORT"?1:0),0);const max=factors.reduce((s,x)=>s+x.max,0);const lp=totalL/max*100,sp=totalS/max*100,diff=Math.abs(lp-sp);const direction=Math.max(lp,sp)>=58&&diff>=10?(lp>sp?"LONG":"SHORT"):"WAIT";const score=Math.round(Math.max(lp,sp));const recent=closed.slice(-40),res=recent.map(x=>x.high).filter(x=>x>price).sort((x,y)=>x-y)[0],sup=recent.map(x=>x.low).filter(x=>x<price).sort((x,y)=>y-x)[0];let regime=fast[i]>slow[i]&&price>fast[i]?"Восходящий тренд":fast[i]<slow[i]&&price<fast[i]?"Нисходящий тренд":"Боковой / смешанный";const reasons=[];if(trendL>=2)reasons.push("EMA подтверждают восходящую структуру.");if(trendS>=2)reasons.push("EMA указывают на нисходящее давление.");if(rv>70)reasons.push("RSI выше 70: импульс перегрет.");else if(rv<30)reasons.push("RSI ниже 30: импульс в зоне перепроданности.");if(vr<.8)reasons.push("Объём ниже среднего, движение слабо подтверждено.");if(direction==="WAIT")reasons.push("Факторы не дают достаточного преимущества: базовый вывод — ждать.");if(!reasons.length)reasons.push("Выраженного преимущества одной стороны нет.");return {price,rv,a,atrPct,vr,regime,direction,score,factors,reasons,htfText,res,sup,time:closed.at(-1).time};}
function render(x){$("#price").textContent=money(x.price);$("#regime").textContent=x.regime;$("#regime-note").textContent=x.atrPct>2.5?"Высокая волатильность":x.atrPct<.15?"Низкая волатильность":"Волатильность умеренная";$("#score").textContent=x.score+"/100";$("#direction").textContent=x.direction;$("#direction-note").textContent=x.direction==="WAIT"?"Нет подтверждённого преимущества":"Учебный сценарий, не команда";$("#rsi").textContent=fmt(x.rv,1);$("#atr").textContent=fmt(x.atrPct,2)+"%";$("#volume").textContent=fmt(x.vr,2)+"×";$("#htf").textContent=x.htfText;$("#level-price").textContent=money(x.price);$("#resistance").querySelector("b").textContent=Number.isFinite(x.res)?money(x.res):"—";$("#support").querySelector("b").textContent=Number.isFinite(x.sup)?money(x.sup):"—";$("#brief").textContent=x.reasons.join(" ")+" Балл "+x.score+"/100 показывает согласованность факторов и не является вероятностью прибыли.";$("#factors").innerHTML=x.factors.map(f=>'<div class="intel-factor"><div><b>'+f.name+'</b><span>'+f.side+' · '+f.points+'/'+f.max+'</span></div><div class="intel-meter"><i style="width:'+Math.min(100,f.points/f.max*100)+'%"></i></div><small>'+f.detail+'</small></div>').join("");$("#updated").textContent="Обновлено: "+new Date().toLocaleTimeString("ru-RU");}
async function load(onProgress){
 const id=++request,symbol=$("#asset").value,tf=$("#timeframe").value;
 $("#feed-status").textContent="UPDATING";$("#feed-status").className="intel-status";
 $("#brief").textContent="Загружаем данные и проверяем факторы…";
 if(onProgress)await onProgress(12,"ПОДКЛЮЧЕНИЕ К РЫНКУ","Проверяем доступность источников данных");
 try{
  const htfTf={"15m":"1h","1h":"4h","4h":"1d","1d":"1d"}[tf];
  const results=await Promise.all([getCandles(symbol,tf),getCandles(symbol,htfTf,180).catch(()=>[]),getOrderBook(symbol).catch(()=>null)]);
  if(id!==request)return false;
  if(onProgress)await onProgress(62,"ДАННЫЕ ПОЛУЧЕНЫ","Свечи и рыночный контекст загружены");
  const meta=results[0].meta||{};
  renderOrderBook(results[2]);chartInit(results[0].slice(0,-1));
  $("#chart-title").textContent=symbol.replace("USDT"," / USDT")+" · "+tf;
  if(meta.stale){
   last=null;$("#feed-status").textContent="DATA STALE · "+(meta.source||"UNKNOWN");$("#feed-status").className="intel-status off";
   $("#brief").textContent="Источник вернул устаревшие свечи. Технический сценарий скрыт до получения свежих данных.";
   $("#factors").innerHTML="<div class='intel-empty'>Анализ приостановлен: данные устарели.</div>";
   $("#updated").textContent="Последняя свеча: "+new Date(meta.lastCandleTime*1000).toLocaleString("ru-RU");return false;
  }
  if(onProgress)await onProgress(84,"АНАЛИЗ ФАКТОРОВ","Рассчитываем структуру, импульс и волатильность");
  last=analyze(results[0],results[1]);render(last);
  $("#feed-status").textContent="CONNECTED · "+meta.source+" · "+Math.max(0,Math.round((Date.now()-meta.fetchedAt)/1000))+"s";
  $("#feed-status").className="intel-status";
  $("#updated").textContent="Источник: "+meta.source+" · Получено: "+new Date(meta.fetchedAt).toLocaleTimeString("ru-RU")+" · Возраст свечи: "+Math.round(meta.lagMs/1000)+"s";
  if(onProgress)await onProgress(100,"АНАЛИЗ ЗАВЕРШЁН","Рыночная сводка готова к просмотру");
  return true;
 }catch(e){
  if(id!==request)return false;
  $("#feed-status").textContent="DATA ERROR";$("#feed-status").className="intel-status off";
  $("#brief").textContent="Не удалось выполнить анализ: "+e.message;
  $("#factors").innerHTML="<div class='intel-empty'>Проверь подключение к источнику данных.</div>";
  return false;
 }
}
document.querySelectorAll(".intel-custom-select").forEach(box=>{
 const target=$("#"+box.dataset.select),trigger=box.querySelector(".intel-select-trigger"),menu=box.querySelector(".intel-select-menu");
 trigger.addEventListener("click",()=>{
  const opening=!box.classList.contains("open");
  document.querySelectorAll(".intel-custom-select.open").forEach(x=>{x.classList.remove("open");x.querySelector(".intel-select-trigger").setAttribute("aria-expanded","false");});
  box.classList.toggle("open",opening);trigger.setAttribute("aria-expanded",String(opening));
 });
 menu.querySelectorAll("button[data-value]").forEach(option=>option.addEventListener("click",()=>{
  target.value=option.dataset.value;
  box.querySelector(".intel-select-value").textContent=option.textContent;
  menu.querySelectorAll("button").forEach(x=>x.classList.toggle("selected",x===option));
  box.classList.remove("open");trigger.setAttribute("aria-expanded","false");
  target.dispatchEvent(new Event("change",{bubbles:true}));
 }));
});
document.addEventListener("click",e=>{if(!e.target.closest(".intel-custom-select"))document.querySelectorAll(".intel-custom-select.open").forEach(x=>{x.classList.remove("open");x.querySelector(".intel-select-trigger").setAttribute("aria-expanded","false");});});
$("#refresh").addEventListener("click",()=>{
 const button=$("#refresh");
 if(button.disabled)return;
 const original=button.innerHTML;
 button.disabled=true;button.classList.add("is-loading");
 button.innerHTML='<span class="intel-refresh-icon" aria-hidden="true">⟳</span> Обновляем исследования…';
 load().finally(()=>{
  button.disabled=false;button.classList.remove("is-loading");button.innerHTML=original;
 });
});let scanProgressValue=0,scanAnimationFrame=0;
function launchProgress(value,status,detail){
 const ring=$("#intel-scan-ring"),percent=$("#intel-scan-percent");
 $("#intel-scan-status").textContent=status;$("#intel-scan-detail").textContent=detail;
 if(scanAnimationFrame)cancelAnimationFrame(scanAnimationFrame);
 const from=scanProgressValue,to=value,duration=Math.max(850,Math.min(3000,(to-from)*42)),started=performance.now();
 return new Promise(resolve=>{
  const tick=now=>{
   const t=Math.min(1,(now-started)/duration),ease= t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   scanProgressValue=from+(to-from)*ease;
   ring.style.setProperty("--scan-progress",scanProgressValue+"%");
   percent.innerHTML=String(Math.round(scanProgressValue)).padStart(2,"0")+'<span>%</span>';
   if(t<1)scanAnimationFrame=requestAnimationFrame(tick);
   else{scanProgressValue=to;scanAnimationFrame=0;resolve();}
  };
  scanAnimationFrame=requestAnimationFrame(tick);
 });
}
$("#intel-launch-button").addEventListener("click",async()=>{
 const launch=$("#intel-launch"),button=$("#intel-launch-button");
 if(button.disabled)return;
 launch.classList.remove("has-error");launch.classList.add("is-scanning");button.disabled=true;
 launchProgress(3,"ЗАПУСК ENGINE","Инициализация аналитического ядра");
 const ok=await load(launchProgress);
 if(!ok){
  launch.classList.remove("is-scanning");launch.classList.add("has-error");button.disabled=false;
  button.innerHTML="<span>ПОВТОРИТЬ ЗАПУСК</span><i>↻</i>";
  $("#intel-launch-error").textContent="Не удалось получить свежие данные. Проверь соединение и повтори запуск.";
  return;
 }
 launch.classList.add("is-evaporating");
 await new Promise(resolve=>setTimeout(resolve,2500));
 launch.classList.add("is-exiting");document.body.classList.add("intel-ready");
});
$("#asset").addEventListener("change",load);$("#timeframe").addEventListener("change",load);
})();