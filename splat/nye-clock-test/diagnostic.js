import {createTrustedClock,requestOriginDate,validatedDate,eventForTrustedTime,browserZone} from './clock.mjs?v=solstice37';
const q=id=>document.getElementById(id),run=q('run'),cancel=q('cancel'),status=q('status'),samples=q('samples'),zoneText=q('zone'),midnight=q('midnight'),width=q('width');
let epoch=0,active=false,current=null,timer=null,wake=null;
const pause=ms=>new Promise(r=>{wake=r;timer=setTimeout(()=>{timer=null;wake=null;r()},ms)});
function interrupt(){if(timer!==null){clearTimeout(timer);timer=null;const r=wake;wake=null;r?.()}}
function showZone(){try{zoneText.textContent=browserZone()||'Unavailable';return zoneText.textContent}catch{zoneText.textContent='Unavailable';return 'Unavailable'}}
function controls(busy){active=busy;run.disabled=busy;cancel.disabled=!busy}
function clearResult(){midnight.textContent='Waiting for internet time';width.textContent='Not measured'}
function cancelRun(reason='Cancelled'){
 if(!active)return;
 epoch++;interrupt();current?.invalidate();current=null;controls(false);clearResult();status.textContent=reason;
}
function stamp(n,z){
 const event=eventForTrustedTime(n,z);
 if(!event)return null;
 // Use trusted UTC epoch and local IANA formatting, never local wall-clock time.
 const fmt=new Intl.DateTimeFormat(undefined,{timeZone:z,dateStyle:'full',timeStyle:'long'});
 midnight.textContent=fmt.format(new Date(event.end));
 width.textContent=Math.ceil(n.width)+' ms total range';
 return event;
}
function addSample(i,elapsed,observation,accepted,n){
 const item=document.createElement('li');
 const r=observation&&validatedDate(observation);
 if(!observation)item.textContent='Probe '+i+': no usable response ('+Math.round(elapsed)+' ms).';
 else if(!r)item.textContent='Probe '+i+': rejected freshness, status or timing ('+Math.round(elapsed)+' ms).';
 else item.textContent='Probe '+i+': '+new Date(r.d).toISOString()+' · '+Math.round(r.recv-r.send)+' ms round trip · '+Math.ceil(r.high-r.low)+' ms initial range'+(accepted&&n?' · trusted range '+Math.ceil(n.width)+' ms.':'.');
 samples.append(item);
}
async function check(){
 if(active||document.hidden)return;
 const z=showZone(),token=++epoch,clock=createTrustedClock();
 current=clock;controls(true);samples.replaceChildren();clearResult();status.textContent='Checking internet time';
 const gaps=[0,1100,1730,690,1390,970];
 try{
  for(let j=0;j<gaps.length;j++){
   if(gaps[j])await pause(gaps[j]);
   if(token!==epoch||document.hidden||showZone()!==z){if(token===epoch)cancelRun('Hold | browser context changed');return}
   let record=null;const before=performance.now();
   const accepted=await requestOriginDate({observe:r=>{if(token!==epoch||document.hidden||browserZone()!==z)return false;record=r;return clock.observe(r)}});
   if(token!==epoch||document.hidden||showZone()!==z){if(token===epoch)cancelRun('Hold | browser context changed');return}
   const after=performance.now(),n=clock.now(after);addSample(j+1,after-before,record,accepted,n);
   if(j>=3&&n&&n.anchorAge<6500)break;
  }
  if(token!==epoch)return;
  const n=clock.now(performance.now()),event=n&&stamp(n,z);
  if(event)status.textContent='Pass | trusted internet time established';
  else {status.textContent='Hold | not enough trusted internet-time evidence';clearResult()}
 }catch{if(token===epoch){status.textContent='Hold | check could not complete';clearResult()}}
 finally{if(token===epoch){controls(false);current=null}}
}
showZone();
run.onclick=check;cancel.onclick=()=>cancelRun();
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelRun('Hold | tab was hidden')});
globalThis.addEventListener('pagehide',()=>cancelRun('Hold | page was closed'));
