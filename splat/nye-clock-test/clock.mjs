// UTC New Year event, private isolated core. No audio, query or renderer logic.
const fmts=new Map();
function localParts(t,zone){
 let fmt=fmts.get(zone);if(!fmt){fmt=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});fmts.set(zone,fmt);}
 const p=Object.fromEntries(fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return {year:+p.year,month:+p.month,day:+p.day,hour:+p.hour,minute:+p.minute,second:+p.second};
}
const dateKey=p=>p.year*10000+p.month*100+p.day;
export function localNewYear(zone,year){
 if(!Number.isInteger(year)||year<2020||year>2099)return null;
 try{const desired=year*10000+101,utc=Date.UTC(year,0,1);let lo=utc-48*3600000,hi=utc+48*3600000;
 if(dateKey(localParts(lo,zone))>=desired||dateKey(localParts(hi,zone))<desired)return null;
 // Determine first local Jan1 instant from actual IANA rules. Fail closed if local midnight is skipped.
 while(hi-lo>1){const mid=Math.floor((hi+lo)/2);if(dateKey(localParts(mid,zone))>=desired)hi=mid;else lo=mid;}
 const p=localParts(hi,zone),pre=localParts(hi-1,zone),post=localParts(hi+60000,zone);
 if(dateKey(p)!==desired||p.hour!==0||p.minute!==0||p.second!==0||hi%1000!==0||dateKey(pre)!==(year-1)*10000+1231||dateKey(post)!==desired||post.hour!==0||post.minute!==1)return null;
 return Object.freeze({key:'new-year:'+year+':'+zone,claimKey:'new-year:'+year,zone,year,start:hi-60000,end:hi});
 }catch{return null;}
}
export function eventForTrustedTime(n,zone){
 if(!n||!Number.isFinite(n.low)||!Number.isFinite(n.high)||n.low>n.high)return null;
 try{const l=localParts(n.low,zone),h=localParts(n.high,zone);if(l.year!==h.year)return null;return localNewYear(zone,l.year+1);}catch{return null;}
}
export const browserZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
const MAX_RTT=5500,MAX_AGE=240000,MAX_WIDTH=1800,DRIFT=.00015,GRACE=2200,MIN_SAMPLES=4,MAX_SAMPLES=6,SAMPLE_AGE=45000;
const finite=Number.isFinite;
export function validatedDate({date,age,status,cacheControl,send,recv,redirected=false,originOK=true}){
 if(![200,404].includes(status)||redirected||!originOK||!finite(send)||!finite(recv)||recv<send||recv-send>MAX_RTT)return null;
 if(typeof date!=='string'||!/^\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(date))return null;
 if(age==null||!/^\d+$/.test(String(age))||Number(age)!==0)return null;
 // HTTP-date has whole-second representation; allow ±1s encoding/rounding, not exact UTC.\n // Corrected Age is a freshness estimate, not independent time authority. Age must be zero.
 const d=Date.parse(date);if(!finite(d)||new Date(d).toUTCString()!==date)return null;
 return Object.freeze({low:d-1000-recv,high:d+1000-send,send,recv,d});
}
// Optional playback fallback. Keep the original network bounds for
// diagnostics. A separate device schedule may be used only when four
// independent fresh origin observations all corroborate that clock.
export function createTrustedClock({deviceNow=null}={}){
 let accepted=null,samples=[],last=-Infinity,revision=0;
 function invalidate(){accepted=null;samples=[];revision++;}
 function observe(r){
  const p=validatedDate(r);if(!p)return false;
  if(p.recv<last){invalidate();return false;}
  last=p.recv;
  const previous=samples.at(-1);
  // A stuck Date can be cached or a whole-second tie. It never contributes
  // as an independent sample. A backward impossible Date revokes the anchor.
  if(previous){
   if(p.d===previous.d)return false;
   const delta=p.d-previous.d,spent=p.recv-previous.recv;
   if(delta<0||Math.abs(delta-spent)>2000+MAX_RTT){invalidate();samples=[p];return false;}
  }
  samples=samples.filter(x=>p.recv-x.recv<=SAMPLE_AGE);
  samples.push(p);if(samples.length>MAX_SAMPLES)samples.shift();
  // A contradictory fresh interval revokes even a previous anchor. Ordinary
  // delay, timeout, or wide intervals do not revoke an otherwise valid one.
  const old=accepted&&p.recv-accepted.at<=MAX_AGE?accepted:null;
  if(old){
   const pad=DRIFT*(p.recv-old.at);
   if(p.low>old.high+pad||p.high<old.low-pad){invalidate();samples=[p];return false;}
  }
  if(samples.length<MIN_SAMPLES||p.recv-samples[0].recv<2000)return false;
  let low=-Infinity,high=Infinity;
  for(const q of samples){const pad=DRIFT*(p.recv-q.recv);low=Math.max(low,q.low-pad);high=Math.min(high,q.high+pad);}
  if(old){const pad=DRIFT*(p.recv-old.at);low=Math.max(low,old.low-pad);high=Math.min(high,old.high+pad);}
  if(low>high){invalidate();samples=[p];return false;}
  if(high-low>MAX_WIDTH-80){
   if(old&&!old.device&&old.high-old.low+2*DRIFT*(p.recv-old.at)<MAX_WIDTH)return false;
   if(!deviceNow||high-low>5500)return false;
   const offset=deviceNow()-p.recv;
   if(!finite(offset)||offset<low||offset>high)return false;
   accepted=Object.freeze({low,high,offset,device:true,at:p.recv,revision:++revision,samples:samples.length});return true;
  }
  accepted=Object.freeze({low,high,at:p.recv,revision:++revision,samples:samples.length});return true;
 }
 function now(t){
  if(!accepted||!finite(t)||t<accepted.at||t<last||t-accepted.at>MAX_AGE){
   if(accepted&&(!finite(t)||t<accepted.at||t<last))invalidate();return null;
  }
  const drift=DRIFT*(t-accepted.at),low=t+accepted.low-drift,high=t+accepted.high+drift;
  if(accepted.device){
   const estimate=t+accepted.offset;
   if(estimate<low||estimate>high)return null;
   return {low,high,estimate,width:high-low,device:true,revision:accepted.revision,anchorAge:t-accepted.at,samples:accepted.samples};
  }
  if(high-low>MAX_WIDTH)return null;return {low,high,estimate:(low+high)/2,width:high-low,revision:accepted.revision,anchorAge:t-accepted.at,samples:accepted.samples};
 }
 return {observe,now,invalidate};
}
// Scheduling uses the device reading only in corroborated fallback mode.
// The original network bounds remain available on the clock and in status.
export function scheduleReading(n){
 if(!n?.device)return n;
 return {...n,originLow:n.low,originHigh:n.high,low:n.estimate,high:n.estimate};
}
// Caller supplies atomic onceClaim (IndexedDB unique key); fail closed if unavailable.
export function createEventGate({clock,claim,enabled=false,event,monotonic=()=>performance.now(),zone=browserZone,leadMs=0}){
 if(leadMs!==0&&leadMs!==60000)throw Error('Invalid New Year lead');
 event=event&&Object.freeze({...event});let state='idle',owner=null,claiming=false,visibilityEpoch=0;const earliest=event?event.start-leadMs:Infinity;
 function retire(){visibilityEpoch++;if(state==='armed'||claiming)state='retired';owner=null;}
 async function tick(t,{visible=true,current=true}={}){
  if(!enabled||!event||!visible||!current||zone()!==event.zone){retire();return {state:'off'};}
  const n=scheduleReading(clock.now(t));if(!n){if(state==='armed')retire();return {state:'hold'};}
  if(state==='idle'&&!claiming&&n.low>=earliest&&n.high<event.end){
   claiming=true;const epoch=visibilityEpoch;
   let won=false;try{won=await claim(event.claimKey);}catch{}claiming=false;
   // Resample using real performance clock, not the pre-IDB timestamp.
   const fresh=scheduleReading(clock.now(monotonic()));
   if(!won||zone()!==event.zone||epoch!==visibilityEpoch||state!=='idle'||!fresh||fresh.low<earliest||fresh.high>=event.end){state='retired';return {state:'off'};}
   owner=Object.freeze({key:event.key,epoch});state='armed';
   return {state:'armed',start:true,owner,progress:Math.max(0,Math.min(1,(fresh.estimate-event.start)/60000)),uncertainty:fresh.width};
  }
  if(state!=='armed')return {state:'off'};
  if(n.low>=event.end){
   if(n.high>event.end+GRACE){retire();return {state:'off'};}
   state='done';const token=owner;owner=null;return {state:'done',climax:true,owner:token,uncertainty:n.width};
  }
  if(n.high>=event.end)return {state:'boundaryHold',owner,progress:1,uncertainty:n.width};
  if(n.low<earliest){retire();return {state:'off'};}
  return {state:'armed',owner,progress:Math.max(0,Math.min(1,(n.estimate-event.start)/60000)),uncertainty:n.width};
 }
 return {tick,retire};
}
export async function requestOriginDate(clock,origin=location.origin){
 // Query-busting static pages is not sufficient at GitHub Pages: observed HIT/Age5 on a different query.
// A unique nonexistent path is a safe read-only HEAD, with verified 404 and fresh zero-age Date.
 const url=new URL('/splat/__clock_probe_'+crypto.randomUUID(),origin);if(url.origin!==origin)throw Error('clock origin mismatch');
 const send=performance.now();
 try{const r=await fetch(url,{method:'HEAD',cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(MAX_RTT)}),recv=performance.now();
 if(r.status!==404||new URL(r.url).pathname!==url.pathname)return false;
 return clock.observe({date:r.headers.get('Date'),age:r.headers.get('Age'),status:r.status,send,recv,redirected:r.redirected,originOK:new URL(r.url).origin===origin});
 }catch{return false;}
}
export function indexedDBOnceClaim(key){
 return new Promise(resolve=>{
  if(!globalThis.indexedDB)return resolve(false);
  let done=false;const finish=x=>{if(!done){done=true;resolve(x);}};
  const req=indexedDB.open('keegan-splat-event-ledger',1);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('events'))db.createObjectStore('events');};
  req.onerror=()=>finish(false);req.onblocked=()=>finish(false);
  req.onsuccess=()=>{const db=req.result;if(done){db.close();return;}
   try{const tx=db.transaction('events','readwrite');tx.objectStore('events').add({reserved:true},key);tx.oncomplete=()=>{db.close();finish(true);};tx.onabort=tx.onerror=()=>{db.close();finish(false);};}
   catch{db.close();finish(false);}
  };
 });
}

// Optional caller-owned clock sync pump. No network until explicitly started.
// No creation in demo/test route; stop on page teardown and resume via visibility event.
export function createOriginClockPump({clock,enabled=false,zone=browserZone,onSync=()=>{},probe=requestOriginDate}){
 let timer=null,stopped=true,busy=false,epoch=0,lastZone=zone(),pinnedEvent=null;
 const clear=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
 const schedule=(ms)=>{clear();if(!stopped&&!document.hidden)timer=setTimeout(run,ms);};
 async function run(){
  if(stopped||document.hidden||busy)return;
  busy=true;const stamp=epoch;
  if(zone()!==lastZone){lastZone=zone();clock.invalidate();pinnedEvent=null;}
  try{
   const sink={observe:r=>!stopped&&!document.hidden&&epoch===stamp&&zone()===lastZone?clock.observe(r):false};
   const gaps=[0,1100,1730,690,1390,970];
   for(let j=0;j<gaps.length;j++){
    if(gaps[j])await new Promise(r=>setTimeout(r,gaps[j]));
    if(stopped||document.hidden||epoch!==stamp)return;
    await probe(sink);
    if(j>=3&&clock.now(performance.now())?.anchorAge<6500)break;
   }
   if(stopped||document.hidden||epoch!==stamp)return;
   const n=clock.now(performance.now()),ev=getEvent(n);
   try{onSync({now:n,event:ev,zone:lastZone});}catch{}
   const until=ev&&n?ev.start-n.high:null;
   // Recheck often near the event; far away wait a bounded monotonic duration.
   // No trust in wall-clock Date.now even to select midnight.
   schedule(until===null?8000:until<120000?5000:Math.min(150000,Math.max(10000,until-240000)));
  }finally{busy=false;if(!stopped&&!document.hidden&&epoch!==stamp)schedule(0);}
 }
 function visibility(){
  epoch++;clear();clock.invalidate();
  if(!document.hidden&&!stopped&&!busy)schedule(0);
 }
 function getEvent(n){if(zone()!==lastZone)return null;return pinnedEvent||eventForTrustedTime(n,lastZone);}
 return {getEvent,pin(event,receipt){const exact=event&&localNewYear(lastZone,event.year);if(!exact||event.key!==exact.key||event.start!==exact.start||event.end!==exact.end||event.zone!==lastZone||receipt?.state!=='armed'||receipt.start!==true||receipt.owner?.key!==event.key)return false;pinnedEvent=exact;return true;},unpin(){pinnedEvent=null;},start(){if(!enabled||!stopped)return false;stopped=false;document.addEventListener('visibilitychange',visibility);globalThis.addEventListener('pageshow',visibility);schedule(0);return true;},stop(){stopped=true;epoch++;clear();clock.invalidate();pinnedEvent=null;document.removeEventListener('visibilitychange',visibility);globalThis.removeEventListener('pageshow',visibility);}};
}

