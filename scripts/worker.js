import { loadEnvFile } from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { analyze } from '../lib/engine.js';
import { transaction } from '../lib/store.js';
try{loadEnvFile('.env');}catch(error){if(error.code!=='ENOENT')throw error;}

const { TELEGRAM_BOT_TOKEN:token, TELEGRAM_CHAT_ID:chatId }=process.env;
const frequency=process.env.DIGEST_FREQUENCY||'daily';
if(!['daily','weekly'].includes(frequency))throw new Error('DIGEST_FREQUENCY must be daily or weekly');
const interval=Number(process.env.SCAN_INTERVAL_MS||60000);
if(!Number.isSafeInteger(interval)||interval<1000||interval>2147483647)throw new Error('Invalid SCAN_INTERVAL_MS');
const timezone=process.env.INVENTORY_TIME_ZONE||'Asia/Kolkata';
const hour=Number(process.env.DIGEST_HOUR||21);
if(!Number.isInteger(hour)||hour<0||hour>23)throw new Error('DIGEST_HOUR must be between 0 and 23');
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',hourCycle:'h23'});

async function send(message){
 const response=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({chat_id:chatId,text:message}),signal:AbortSignal.timeout(10000)
 }).catch(()=>{throw new Error('Could not reach Telegram');});
 if(!response.ok||!(await response.json()).ok)throw new Error('Telegram rejected the alert (HTTP '+response.status+')');
}
function log(entry){
 console[entry.error?'error':'log'](JSON.stringify(entry));
 try{transaction(state=>{state.monitor=[entry,...(state.monitor||[])].slice(0,100);});}
 catch{console.error('Could not persist scan metrics');}
}
async function scan(){
 const time=Date.now();
 try{
  const state=transaction();
  if(!Array.isArray(state.sales)||state.sales.some(s=>!['Online','POS'].includes(s.channel)||!Number.isSafeInteger(s.units)||s.units<=0||!Number.isFinite(s.time)||!state.products.some(p=>p.id===s.sku)))throw new Error('Sales records are missing or invalid');
  const data=analyze(state,time);
  const alerts=[];
  for(const p of data.items){
   if(p.restock)alerts.push({key:'restock:'+p.id,message:`Restock warning • ${p.name}: ${p.runway.toFixed(1)} days left. Suggested order: ${p.quantity} units.`});
   if(p.dead&&p.discountRecommended>p.discount)alerts.push({key:'clearance:'+p.id,message:`Clearance trigger • ${p.name}: ${p.stock} units on hand. Suggested discount: ${p.discountRecommended}%.`});
  }
  const date=Object.fromEntries(formatter.formatToParts(time).map(p=>[p.type,p.value]));
  const digestKey='digest:'+date.year+'-'+date.month+'-'+date.day;
  if(Number(date.hour)>=hour&&(frequency==='daily'||date.weekday==='Mon')){
   alerts.push({key:digestKey,message:`Inventory digest: ${data.restocks} restock warnings, ${data.items.filter(p=>p.dead).length} dead-stock SKUs. Last 30 days: ${data.channels.Online} online units and ${data.channels.POS} POS units.`});
  }
  const active=new Set(alerts.map(a=>a.key));
  transaction(current=>{
   for(const key of Object.keys(current.sent))if(!active.has(key)&&key!==digestKey)delete current.sent[key];
  });
  let delivered=0;
  if(token&&chatId){
   for(const alert of alerts){
    if(state.sent[alert.key])continue;
    await send(alert.message);
    transaction(current=>{current.sent[alert.key]=time;});
    delivered++;
   }
  }
  log({time,durationMs:Date.now()-time,alerts:alerts.length,delivered,telegram:token&&chatId?'configured':'dry run'});
  return true;
 }catch(error){log({time,durationMs:Date.now()-time,error:error.message});return false;}
}

if(process.argv.includes('--once')){if(!await scan())process.exitCode=1;}
else while(true){await scan();await wait(interval);}
