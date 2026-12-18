(()=>{"use strict";
const VERSION="1.0.0";
const TIMEFRAMES={"1m":60000,"3m":180000,"5m":300000,"15m":900000,"30m":1800000,"1h":3600000,"2h":7200000,"4h":14400000,"6h":21600000,"8h":28800000,"12h":43200000,"1d":86400000,"3d":259200000,"1w":604800000,"1M":2592000000};
const health={Binance:{status:"unknown",lastSuccess:null,lastError:null},OKX:{status:"unknown",lastSuccess:null,lastError:null},KuCoin:{status:"unknown",lastSuccess:null,lastError:null},Gate:{status:"unknown",lastSuccess:null,lastError:null},Coinbase:{status:"unknown",lastSuccess:null,lastError:null},Kraken:{status:"unknown",lastSuccess:null,lastError:null}};
const inflight=new Map(),lastRequest=new Map();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function candleInterval(tf){return TIMEFRAMES[tf]||900000;}
function mark(source,ok,error){
 const h=health[source];if(!h)return;
 h.status=ok?"online":"degraded";
 if(ok){h.lastSuccess=Date.now();h.lastError=null;}
 else h.lastError=String(error?.message||error||"Unknown error").slice(0,180);
}
async function requestJson(url,source,{timeoutMs=6500,retries=1}={}){
 const key=url;
 if(inflight.has(key))return inflight.get(key);
 const task=(async()=>{
  let lastError;
  for(let attempt=0;attempt<=retries;attempt++){
   try{
    const origin=new URL(url).origin,elapsed=Date.now()-(lastRequest.get(origin)||0);
    if(elapsed<300)await wait(300-elapsed);
    lastRequest.set(origin,Date.now());
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{
     const response=await fetch(url,{signal:controller.signal,headers:{Accept:"application/json"}});
     if(!response.ok){
      const error=new Error(source+" HTTP "+response.status);
      error.status=response.status;
      if(attempt<retries&&(response.status===429||response.status>=500)){lastError=error;await wait(350*Math.pow(2,attempt));continue;}
      throw error;
     }
     const data=await response.json();
     mark(source,true);
     return {data,fetchedAt:Date.now(),source};
    }finally{clearTimeout(timer);}
   }catch(error){
    lastError=error;
    if(attempt<retries&&(!error.status||error.status===429||error.status>=500)){
     await wait(350*Math.pow(2,attempt));
     continue;
    }
   }
  }
  mark(source,false,lastError);
  throw lastError||new Error(source+" request failed");
 })();
 inflight.set(key,task);
 try{return await task;}finally{inflight.delete(key);}
}
function normalizeCandles(rows,provider){
 const candles=rows.map(row=>{
  if(provider==="Binance")return {time:Number(row[0])/1000,open:+row[1],high:+row[2],low:+row[3],close:+row[4],volume:+row[5]};
  return {time:Number(row[0])/1000,open:+row[1],high:+row[2],low:+row[3],close:+row[4],volume:+row[5]};
 }).filter(x=>[x.time,x.open,x.high,x.low,x.close,x.volume].every(Number.isFinite)&&x.time>0&&x.open>0&&x.high>0&&x.low>0&&x.close>0&&x.volume>=0&&x.high>=Math.max(x.open,x.close,x.low)&&x.low<=Math.min(x.open,x.close,x.high));
 const unique=[...new Map(candles.map(x=>[x.time,x])).values()].sort((a,b)=>a.time-b.time);
 if(unique.length<2)throw new Error("Provider returned too few valid candles");
 return unique;
}
function attachMeta(rows,source,fetchedAt,tf){
 const interval=candleInterval(tf),last=rows[rows.length-1],now=Date.now();
 const expectedClose=last.time*1000+interval;
 const lagMs=Math.max(0,now-expectedClose);
 rows.meta={source,fetchedAt,lastCandleTime:last.time,intervalMs:interval,lagMs,stale:lagMs>interval*2.5,version:VERSION};
 return rows;
}
async function binanceCandles(symbol,tf,limit){
 const url="https://api.binance.com/api/v3/klines?symbol="+encodeURIComponent(symbol)+"&interval="+encodeURIComponent(tf)+"&limit="+Math.min(1000,Math.max(2,limit));
 const r=await requestJson(url,"Binance");
 if(!Array.isArray(r.data))throw new Error("Binance returned an invalid candle payload");
 return attachMeta(normalizeCandles(r.data,"Binance"),r.source,r.fetchedAt,tf);
}
async function okxCandles(symbol,tf,limit){
 const bar={"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1H","2h":"2H","4h":"4H","6h":"6H","12h":"12H","1d":"1D","3d":"3D","1w":"1W","1M":"1M"}[tf];
 if(!bar)throw new Error("Unsupported OKX timeframe: "+tf);
 const pair=symbol.endsWith("USDT")?symbol.slice(0,-4)+"-USDT":symbol;
 const url="https://www.okx.com/api/v5/market/candles?instId="+encodeURIComponent(pair)+"&bar="+bar+"&limit="+Math.min(300,Math.max(2,limit));
 const r=await requestJson(url,"OKX");
 if(r.data.code!=="0"||!Array.isArray(r.data.data)||!r.data.data.length)throw new Error("OKX returned no candle data");
 return attachMeta(normalizeCandles(r.data.data,"OKX"),r.source,r.fetchedAt,tf);
}
async function kucoinCandles(symbol,tf,limit){
 const interval={"1m":"1min","3m":"3min","5m":"5min","15m":"15min","30m":"30min","1h":"1hour","2h":"2hour","4h":"4hour","6h":"6hour","12h":"12hour","1d":"1day","1w":"1week","1M":"1month"}[tf];
 if(!interval)throw new Error("Unsupported KuCoin timeframe: "+tf);
 const pair=symbol.endsWith("USDT")?symbol.slice(0,-4)+"-USDT":symbol;
 const url="https://api.kucoin.com/api/v1/market/candles?symbol="+encodeURIComponent(pair)+"&type="+interval;
 const r=await requestJson(url,"KuCoin");
 if(r.data.code!=="200000"||!Array.isArray(r.data.data)||!r.data.data.length)throw new Error("KuCoin returned no candle data");
 const rows=r.data.data.map(x=>[Number(x[0])*1000,x[1],x[3],x[4],x[2],x[5]]);
 return attachMeta(normalizeCandles(rows,"KuCoin"),r.source,r.fetchedAt,tf);
}
async function gateCandles(symbol,tf,limit){
 const interval={"1m":"1m","5m":"5m","15m":"15m","30m":"30m","1h":"1h","4h":"4h","8h":"8h","1d":"1d","1w":"7d"}[tf];
 if(!interval)throw new Error("Unsupported Gate timeframe: "+tf);
 const pair=symbol.endsWith("USDT")?symbol.slice(0,-4)+"_USDT":symbol;
 const url="https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair="+encodeURIComponent(pair)+"&interval="+interval+"&limit="+Math.min(1000,Math.max(2,limit));
 const r=await requestJson(url,"Gate");
 if(!Array.isArray(r.data)||!r.data.length)throw new Error("Gate returned no candle data");
 const rows=r.data.map(x=>[Number(x[0])*1000,x[5],x[3],x[4],x[2],x[6]]);
 return attachMeta(normalizeCandles(rows,"Gate"),r.source,r.fetchedAt,tf);
}
async function coinbaseCandles(symbol,tf,limit){
 const granularity={"1m":60,"5m":300,"15m":900,"1h":3600,"4h":14400,"1d":86400}[tf];
 if(!granularity)throw new Error("Coinbase does not support timeframe "+tf);
 const base=symbol.endsWith("USDT")?symbol.slice(0,-4):symbol;
 const product=base+"-USD";
 const url="https://api.exchange.coinbase.com/products/"+encodeURIComponent(product)+"/candles?granularity="+granularity;
 const r=await requestJson(url,"Coinbase",{timeoutMs:6500,retries:0});
 if(!Array.isArray(r.data)||!r.data.length)throw new Error("Coinbase returned no candle data");
 const rows=r.data.map(row=>[row[0],row[3],row[2],row[1],row[4],row[5]]);
 return attachMeta(normalizeCandles(rows,"Coinbase"),r.source,r.fetchedAt,tf);
}
async function krakenCandles(symbol,tf,limit){
 const interval={"1m":1,"5m":5,"15m":15,"1h":60,"4h":240,"1d":1440}[tf];
 if(!interval)throw new Error("Kraken does not support timeframe "+tf);
 const base=symbol.endsWith("USDT")?symbol.slice(0,-4):symbol;
 const pair=({BTC:"XBTUSD",ETH:"ETHUSD",SOL:"SOLUSD",BNB:"BNBUSD"})[base];
 if(!pair)throw new Error("Unsupported Kraken asset "+base);
 const url="https://api.kraken.com/0/public/OHLC?pair="+pair+"&interval="+interval;
 const r=await requestJson(url,"Kraken",{timeoutMs:6500,retries:0});
 if(!r.data||r.data.error?.length)throw new Error((r.data?.error||["Invalid response"]).join(", "));
 const key=Object.keys(r.data.result||{}).find(k=>k!=="last");
 const raw=key?r.data.result[key]:null;
 if(!Array.isArray(raw)||!raw.length)throw new Error("Kraken returned no candle data");
 const rows=raw.slice(-Math.min(720,limit)).map(x=>[x[0],x[1],x[2],x[3],x[4],x[6]]);
 return attachMeta(normalizeCandles(rows,"Kraken"),r.source,r.fetchedAt,tf);
}
async function getCandles(symbol,tf="15m",limit=250){
 if(!/^[A-Z0-9]{5,20}$/.test(symbol))throw new Error("Invalid market symbol");
 const errors=[];
 for(const provider of [binanceCandles,okxCandles,kucoinCandles,gateCandles,coinbaseCandles,krakenCandles]){
  try{return await provider(symbol,tf,limit);}
  catch(error){errors.push(provider.name.replace("Candles","")+": "+error.message);}
 }
 throw new Error("Не удалось получить рыночные данные. "+errors.join(" · "));
}
function normalizeBook(bids,asks,source,fetchedAt){
 const clean=rows=>rows.map(x=>({price:+x[0],qty:+x[1]})).filter(x=>Number.isFinite(x.price)&&Number.isFinite(x.qty)&&x.price>0&&x.qty>0);
 const bidRows=clean(bids),askRows=clean(asks);
 if(!bidRows.length||!askRows.length)throw new Error("Empty order book");
 const bestBid=Math.max(...bidRows.map(x=>x.price)),bestAsk=Math.min(...askRows.map(x=>x.price));
 if(bestBid>=bestAsk)throw new Error("Invalid or crossed order book");
 const bidDepth=bidRows.reduce((s,x)=>s+x.price*x.qty,0),askDepth=askRows.reduce((s,x)=>s+x.price*x.qty,0);
 const total=bidDepth+askDepth,mid=(bestBid+bestAsk)/2;
 return {bidRows,askRows,bidDepth,askDepth,imbalance:total?(bidDepth-askDepth)/total*100:0,bestBid,bestAsk,spreadBps:(bestAsk-bestBid)/mid*10000,source,fetchedAt,stale:Date.now()-fetchedAt>30000,version:VERSION};
}
async function getOrderBook(symbol,limit=20){
 if(!/^[A-Z0-9]{5,20}$/.test(symbol))throw new Error("Invalid market symbol");
 let firstError;
 try{
  const r=await requestJson("https://api.binance.com/api/v3/depth?symbol="+encodeURIComponent(symbol)+"&limit="+Math.min(100,Math.max(5,limit)),"Binance");
  if(!Array.isArray(r.data.bids)||!Array.isArray(r.data.asks))throw new Error("Invalid Binance depth payload");
  return normalizeBook(r.data.bids,r.data.asks,r.source,r.fetchedAt);
 }catch(error){firstError=error;}
 try{
  const pair=symbol.endsWith("USDT")?symbol.slice(0,-4)+"-USDT":symbol;
  const r=await requestJson("https://www.okx.com/api/v5/market/books?instId="+encodeURIComponent(pair)+"&sz="+Math.min(400,Math.max(5,limit)),"OKX");
  const book=r.data.data?.[0];
  if(r.data.code!=="0"||!book?.bids||!book?.asks)throw new Error("Invalid OKX order book payload");
  return normalizeBook(book.bids,book.asks,r.source,r.fetchedAt);
 }catch(error){throw new Error("Order book unavailable. Binance: "+firstError.message+" · OKX: "+error.message);}
}
function getHealth(){return JSON.parse(JSON.stringify(health));}
window.CLUB91MarketData={version:VERSION,getCandles,getOrderBook,getHealth,requestJson};
})();