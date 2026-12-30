// SPDX-License-Identifier: AGPL-3.0-only
// The public renderer owns the frame loop. A rehearsal cannot consume the real event.
import {createTrustedClock,createEventGate,indexedDBOnceClaim,createOriginClockPump} from '../nye-clock-test/clock.mjs';

export function install(){
 const by=id=>document.getElementById(id),trigger=by('rehearse'),audio=by('audio');
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d');
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 by('stage').append(layer);
 const bar=by('festivalControls'),jump=by('skipToYear'),mute=by('festivalMute'),msg=by('festivalMessage');
 let request=null,draw=null,clock=createTrustedClock(),event,gate,pending=false,armed=false,live=false,preview=false,anchor=null,finish=null;
 let last=-Infinity,lastGood=0,sound,buffer,node,muted=false,originalMuted=null,played=false,preparingSound;
 let blocked=false,manualLoading=false,autoSound=false;
 const prepare=()=>request??=(import('./sequence.mjs').then(m=>m.prepare()).then(v=>draw=v).catch(e=>{request=null;throw e}));
 function prepareSound(){
  if(!sound)return;
  if(!preparingSound)preparingSound=fetch(new URL('./midnight.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>sound.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{preparingSound=null;msg.textContent='Recording unavailable'});
 }
 function unlock(){
  try{sound??=new AudioContext();sound.resume().catch(()=>{});if(live||preview||autoSound)prepareSound()}catch{}
 }
 function restore(){
  try{node?.stop()}catch{}node=null;
  if(originalMuted!==null){audio.muted=originalMuted;originalMuted=null}
 }
 function leave(){
  if(live){gate?.retire();pump.stop();blocked=true}
  live=armed=preview=played=manualLoading=false;anchor=finish=null;restore();last=-Infinity;
  trigger.disabled=false;bar.hidden=true;layer.style.display='none';document.body.classList.remove('festival-playing');
 }
 function enter(real){
  restore();live=real;preview=!real;anchor=real?null:performance.now();finish=null;last=-Infinity;lastGood=performance.now();played=false;
  msg.textContent='';jump.hidden=real;bar.hidden=false;trigger.disabled=true;document.body.classList.add('festival-playing');
  if(!sound||sound.state!=='running')msg.textContent='Tap for sound';
  prepareSound();
 }
 function soundtrack(t){
  if(t<0||played||muted||!buffer||!sound||sound.state!=='running'||t>=buffer.duration)return;
  const gain=sound.createGain(),start=sound.currentTime;
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.93,start+.65);gain.connect(sound.destination);
  node=sound.createBufferSource();node.buffer=buffer;node.connect(gain);
  originalMuted=audio.muted;audio.muted=true;node.onended=()=>{if(node?.buffer===buffer&&originalMuted!==null&&sound.currentTime>=start+buffer.duration-t-.1)restore()};
  node.start(start,t);played=true;msg.textContent='';
 }
 trigger.onclick=()=>{
  if(live||preview||armed)return;preview=true;manualLoading=true;unlock();trigger.disabled=true;bar.hidden=false;jump.hidden=true;
  msg.textContent='Loading room and fireworks…';
  prepare().then(()=>{if(manualLoading&&!live){manualLoading=false;enter(false)}}).catch(e=>{console.warn(e);leave();trigger.textContent='Retry New Year rehearsal'});
 };
 by('festivalExit').onclick=leave;
 jump.onclick=()=>{if(preview&&!manualLoading){unlock();restore();anchor=performance.now()-60000;played=false;last=-Infinity;lastGood=performance.now()}};
 mute.onclick=()=>{muted=!muted;mute.textContent=muted?'Sound on':'Mute';if(muted){restore();played=false}else unlock()};
 msg.onclick=unlock;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(live||preview))leave()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(live||preview))leave()});
 window.addEventListener('pagehide',()=>{leave();pump.stop()});
 const pump=createOriginClockPump({clock,enabled:true,onSync:({now,event:e})=>{
  if(!now||!e||blocked||live||e.year!==2027)return;
  if(!event||event.key!==e.key){event=e;gate=createEventGate({clock,event,enabled:true,claim:indexedDBOnceClaim})}
  if(e.start-now.high<180000){autoSound=true;prepareSound();prepare().catch(console.warn)}
 }});
 const season=Date.now()>=Date.UTC(2026,11,30)&&Date.now()<Date.UTC(2027,0,2);
 if(season){pump.start();document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true})}
 function intercept(now,eligible){
  try{
   const n=clock.now(performance.now());
   if(!blocked&&gate&&draw&&eligible&&!pending&&finish===null&&n&&n.low>=event.start&&n.low<event.end+2200){
    pending=true;gate.tick(now,{current:true,visible:!document.hidden}).then(r=>{
     if(document.hidden||blocked)return;
     if(r.start&&pump.pin(event,r)){manualLoading=false;armed=true;enter(true)}
     if(r.climax&&live){finish=performance.now();pump.stop()}
     else if(live&&r.state==='off')leave()
    }).catch(e=>{console.warn(e);leave()}).finally(()=>pending=false)
   }
   if(live&&!eligible){leave();return false}
   if(manualLoading||(!preview&&!live))return false;
   if(live&&finish===null&&(!n||n.low>event.end+2200)){leave();return false}
   const t=live?(finish===null?Math.max(-60,Math.min(-.001,(n.estimate-event.end)/1000)):(now-finish)/1000):Math.max(-60,(now-anchor)/1000-60);
   if(t>=168.2){leave();return false}
   soundtrack(t);
   if(t-last<1/24&&!(t>=0&&last<0))return true;
   const frame=draw(t);
   if(!frame){if(now-lastGood>3500)leave();return layer.style.display==='block'}
   last=t;lastGood=now;
   if(layer.width!==frame.width||layer.height!==frame.height){layer.width=frame.width;layer.height=frame.height}
   ctx.drawImage(frame,0,0);layer.style.opacity=String(Math.min(1,(168.2-t)/2));layer.style.display='block';
   layer.dataset.phase=t<0?'countdown':t<5.4?'year':'fireworks';layer.dataset.sound=node?'playing':'off';return true
  }catch(e){console.warn('New Year playback',e);leave();return false}
 }
 return {intercept,leave,layer}
}
