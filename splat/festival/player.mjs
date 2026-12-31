// SPDX-License-Identifier: AGPL-3.0-only
// Only the main player's frame loop advances the sequence. Rehearsals never claim midnight.
import {renderLoadMode} from '../engine/root-quality.mjs?v=solstice36';
import {scheduleReading,createTrustedClock,createEventGate,indexedDBOnceClaim,createOriginClockPump} from '../nye-clock-test/clock.mjs?v=solstice37';

// The source owns its transport and may change while the recording is playing.
// Retire by node identity, so a late ended event cannot unmute a new run.
export function createInterruption(audio,duck){
 let owner=null,ducked=false,managed=false;
 function setDuck(active,seconds){
  if(ducked===active)return managed;
  ducked=active;managed=duck(active,seconds)===true;
  return managed;
 }
 function release(){
  const prior=owner;owner=null;
  if(prior){
   prior.node.onended=null;
   try{prior.node.stop()}catch{}
   prior.node.disconnect();prior.gain.disconnect();
   if(prior.forcedMute&&audio.muted)audio.muted=false;
  }
  setDuck(false,1.25);
 }
 function start(sound,buffer,offset){
  if(owner||!sound||sound.state!=='running'||!buffer||offset<0||offset>=buffer.duration)return false;
  const gain=sound.createGain(),node=sound.createBufferSource(),at=sound.currentTime;
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.93,at+.65);
  node.buffer=buffer;node.connect(gain);gain.connect(sound.destination);
  const run=owner={node,gain,forcedMute:false};
  node.onended=()=>{if(owner===run)release()};
  try{
   const controlled=setDuck(true,.15);
   // The main player fades its own gain. Only mute a still-playing direct
   // media element if it has no app-owned output path; don't overwrite an
   // independently muted element or a later user unmute.
   if(!controlled&&!audio.paused&&!audio.muted){audio.muted=true;run.forcedMute=true}
   node.start(at,offset);return true
  }
  catch(e){release();throw e}
 }
 return {release,start,prepareDuck:seconds=>setDuck(true,seconds),get active(){return !!owner}}
}

export function revealTime(t,offset=0){
 const p=Math.min(1,Math.max(0,(t-offset)/3.8));
 return Math.max(0,t-offset*(1-p*p*(3-2*p)));
}
export function festivalRelativeTime(n,event,leadMs=0){if(!n||!event)return null;const t=Math.max(-60-leadMs/1000,Math.min(-.001,(n.estimate-event.end)/1000));return leadMs&&n.low<event.start?Math.min(-60.001,t):t;}
// Gate admission already proved the entire trusted interval crosses midnight.
 // Preserve that sample's monotonic origin rather than restarting coda at callback time.
export function festivalClimaxAnchor(n,event,observedAt){
 if(!n||!event||!Number.isFinite(observedAt)||![n.low,n.high,n.estimate,event.end].every(Number.isFinite)||n.low<event.end||n.high>event.end+2200||n.estimate<n.low||n.estimate>n.high)return null;
 return observedAt-(n.estimate-event.end);
}
const manualFadeNotice='Pause your original audio, then tap here for New Year sound.';
const manualResumeNotice='Resume your original audio.';
// Direct tab/system capture cannot be faded by the app. A tap on the
// explicit pause instruction is valid only for that capture/track owner.
export function createFestivalManualGate(){
 let approved=null;
 function state(music){const required=music?.festivalManualFadeRequired===true,serial=music?.trackEvent?.serial,sourceKey=Number.isSafeInteger(serial)&&serial>0&&typeof music?.input==='string'?music.input+':'+serial:null,key=required?sourceKey:null;if(approved!==null&&approved!==sourceKey)approved=null;return {required,key,allowed:!required||key!==null&&approved===key};}
 return {state,confirm(music){const s=state(music);if(!s.required||s.key===null)return false;approved=s.key;return true;},reset(){approved=null;},get confirmed(){return approved!==null;}};
}
export function festivalManualFadeNotice(current,required,countdown){
 const prior=typeof current==='string'?current:'';
 const clean=prior===manualFadeNotice?'':prior.endsWith(' · '+manualFadeNotice)?prior.slice(0,-(' · '+manualFadeNotice).length):prior;
 return required===true&&countdown===true?(clean?clean+' · '+manualFadeNotice:manualFadeNotice):clean;
}
// Each cue has a time, normalized center, radius and thread palette.
// The first pair frames the type. The willow takes the center as it clears.
const score=[
 [2.32,.19,.205,.22,0],[2.69,.81,.205,.22,1],
 [4.12,.51,.135,.19,0],[5.35,.13,.71,.19,2],[5.64,.87,.71,.19,2],
 [7.68,.5,.365,.43,0],[9.16,.22,.45,.27,1],[9.52,.78,.43,.27,1],
 [10.82,.47,.32,.34,2]
];
const threads=['#ffbd55','#79d6cb','#f59074'];
const unit=x=>Math.min(1,Math.max(0,x));
export function salute(g,w,h,t){
 if(!(t>1.32&&t<14.62))return;
 const side=Math.min(w,h),pitch=Math.max(3,Math.round(side/130));
 g.save();
 g.globalCompositeOperation='screen';
 g.font='bold '+Math.round(pitch*2.3)+'px monospace';
 g.textAlign='center';g.textBaseline='middle';
 function stitch(x,y,alpha,ink,glyph){
  // Reserve the knit silhouette until its last loops fall away.
  const clearance=unit((Math.abs(y/h-.445)-(w<h?.065:.14))*16);
  alpha*=clearance+(1-clearance)*unit(t-6.75);
  if(alpha<.035)return;
  g.globalAlpha=unit(alpha);
  g.fillStyle=ink;
  g.fillText(glyph,x,y);
 }
 for(const [at,cx,cy,size,ink] of score){
  const age=t-at,willow=size>.3,life=willow?3.8:2.65;
  if(age<=-1||age>=life)continue;
  const x=cx*w,y=cy*h,color=threads[ink];
  // A rising seam, with a slightly curved path and a short trailing tail.
  if(age<.38){
   for(let k=0;k<16;k++){
    const a=age+1-k*.025;
    if(a<=0||a>1)continue;
    const f=1-(1-a)**1.65;
    stitch(x+(w*.5-x)*(1-f)**1.5,y+(.89*h-y)*(1-f),
      (1-k/16)*unit(a*5),k<2?'#fff6d9':color,k===0?'*':k<5?'+':'.');
   }
  }
  if(age<=0)continue;
  const u=age/life,arms=willow?62:34;
  for(let i=0;i<arms;i++){
   const theta=i*2*Math.PI/arms+at;
   const dx=Math.cos(theta),dy=Math.sin(theta);
   const inner=i%3===0;
   const r=side*size*(inner?.55:1)*(.88+.12*Math.sin(i*7+at));
   const count=willow?13:8;
   for(let j=0;j<count;j++){
    const v=u-j*.017;
    if(v<=0)break;
    const span=r*(1-Math.exp(-5*v));
    const X=x+dx*span+side*.046*v*v;
    const Y=y+dy*span+side*(willow?.5:.23)*v*v;
    const alpha=unit(v*22)*unit((1-u)*1.7)*(1-j/count)**.8;
    stitch(X,Y,alpha,j===0?'#fff4d1':inner?'#ffda95':color,
      j===0?'*':j<3?'+':j%3===0?'x':'.');
   }
  }
 }
 g.restore();
}
export function install({rehearsalOnly=false,startAtMidnight=false,preludeRehearsal=false,visualOnly=false}={}){
 const silentRehearsal=rehearsalOnly===true&&visualOnly===true;
 const preludeEnabled=!rehearsalOnly||preludeRehearsal===true,leadMs=preludeEnabled?60000:0,leadSeconds=leadMs/1000;
 const by=id=>document.getElementById(id),trigger=by('rehearse'),loadControl=by('renderLoad');
 const interruption=createInterruption(by('audio'),(on,seconds)=>window.roomMusic?.setFestivalDucked?.(on,seconds)),manualGate=createFestivalManualGate();
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d');
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:2';
 by('stage').append(layer);
 const bar=by('festivalControls'),jump=by('skipToYear'),mute=by('festivalMute'),msg=by('festivalMessage');
 const clock=createTrustedClock({deviceNow:()=>Date.now()});
 const timing=by('nyeTiming');
 const report=text=>{if(timing&&!rehearsalOnly)timing.textContent=text;};
 if(!rehearsalOnly)report('Checking midnight time…');
 let event,gate,claim=null,request=null,draw=null,run=null,last=-Infinity,lastGood=0,leaseSerial=0,normalState=null;
 let sound,buffer,preparingSound,muted=silentRehearsal,autoSound=false,blocked=false;
 if(silentRehearsal)mute.hidden=true;
 // Silent reviews use the existing frame owner. A seek is committed only
 // after the requested packet and the correctly oriented scan are ready.
 const review=silentRehearsal&&!preludeEnabled;
 const slider=by('reviewTime'),pause=by('reviewPause'),at=by('reviewAt'),replay=by('reviewReplay');
 const showTime=t=>{slider.value=t;at.value=(t<0?'−':'+')+Math.abs(t).toFixed(1)+'s';};
 if(review&&slider){
  const seek=(target,paused)=>{
   if(!run||run.loading)return;
   run.pending=target;run.paused=paused;pause.textContent=paused?'Play':'Pause';
   lastGood=performance.now();slider.value=target;at.value='…';
  };
  window.addEventListener('resize',()=>{
   if(run?.paused&&run.pending==null&&Number.isFinite(last))seek(last,true);
  });
  slider.oninput=()=>seek(Number(slider.value),true);
  replay.onclick=()=>seek(startAtMidnight?0:-60,false);
  pause.onclick=()=>{if(run&&!run.loading)seek(run.pending??last,!run.paused)};
 }
 let preparedLoad=null,prepareGeneration=0;
 const prepare=(budgetMs=Infinity)=>{
  const load=renderLoadMode(new URLSearchParams(location.search));
  if(request&&(preparedLoad===load||run?.live))return request;
  if(draw){draw.dispose?.();draw=null;}
  preparedLoad=load;const generation=++prepareGeneration;
  request=import('./sequence.mjs?v=solstice38').then(m=>m.prepare({prelude:preludeEnabled,budgetMs,loadMode:load})).then(v=>{if(generation!==prepareGeneration){v.dispose?.();throw Error('Rendering load changed');}draw=v;if(v.roomQuality){layer.dataset.roomQuality=v.roomQuality.mode;layer.dataset.qualityReason=v.roomQuality.reason;layer.dataset.renderLoad=load;}return v;}).catch(e=>{if(generation===prepareGeneration)request=null;throw e});return request;
 };
 function prepareSound(){
  if(silentRehearsal||!sound||preparingSound)return;
  preparingSound=fetch(new URL('./midnight.mp3',import.meta.url))
   .then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()})
   .then(b=>sound.decodeAudioData(b)).then(b=>buffer=b)
   .catch(()=>{preparingSound=null;if(run)msg.textContent='Retry sound'});
 }
 function unlock(){
  if(silentRehearsal)return;
  try{
   if(!sound||sound.state==='closed')sound=new AudioContext();
   if(sound.state!=='running')sound.resume().catch(()=>{if(run)msg.textContent='Tap for sound'});
   if(run||autoSound)prepareSound();
  }catch{if(run)msg.textContent='Sound unavailable'}
 }
 function leave(){
  if(run?.live){gate?.retire();pump.stop();blocked=true;report('New Year sequence ended')}
  run=null;normalState=null;interruption.release();manualGate.reset();last=-Infinity;
  mute.hidden=silentRehearsal;msg.hidden=silentRehearsal;trigger.disabled=false;if(loadControl)loadControl.disabled=false;bar.hidden=true;layer.style.display='none';document.body.classList.remove('festival-playing');
 }
 function enter(live){
  interruption.release();manualGate.reset();
  last=-Infinity;normalState=null;lastGood=performance.now();run={live,anchor:lastGood,finish:null,played:false,leaseId:++leaseSerial};
  msg.textContent='';
  msg.hidden=silentRehearsal||live;jump.hidden=live;bar.hidden=false;trigger.disabled=true;if(loadControl)loadControl.disabled=true;document.body.classList.add('festival-playing');
  if(!silentRehearsal&&(!sound||sound.state!=='running'))msg.textContent='Tap for sound';
  prepareSound();
 }
 // Standalone silent rehearsal only: prepare and copy the actual first
 // accepted source plate before starting the rehearsal's own clock. The
 // trusted/live midnight gate, normal ownership, and audio path never enter here.
 function enterSilentFirstPlate(target){
  if(!silentRehearsal||preludeEnabled)throw Error('Not a standalone silent rehearsal');
  const frame=draw(target);
  if(!frame||!Number.isSafeInteger(frame.width)||!Number.isSafeInteger(frame.height)||frame.width<285||frame.height<220)throw Error('Exact first rehearsal source plate unavailable');
  if(layer.width!==frame.width||layer.height!==frame.height){layer.width=frame.width;layer.height=frame.height}
  ctx.drawImage(frame,0,0);
  salute(ctx,layer.width,layer.height,target);
  enter(false);
  if(target===0){run.anchor-=60000+leadMs;run.rehearsalFloor=0;}
  last=target;lastGood=performance.now();
  if(slider){for(const el of [slider,pause,replay,at])el.hidden=false;pause.textContent='Pause';showTime(target);}
  layer.style.opacity='1';layer.style.display='block';layer.dataset.phase=target<0?'countdown':'year';layer.dataset.sound='off';
 }
 trigger.onclick=()=>{
  if(run||claim)return;
  // Do not start a 288-second rehearsal across the live reservation.
  const reading=clock.now(performance.now());
  if(event&&reading&&reading.high>=event.start-leadMs-300000&&reading.low<event.end+2200){
   report('Midnight show reserved · starts automatically');return;
  }
  if(review&&slider)for(const el of [slider,pause,replay,at])el.hidden=true;
  const loading=run={loading:true};unlock();trigger.disabled=true;if(loadControl)loadControl.disabled=true;bar.hidden=false;jump.hidden=true;
  if(silentRehearsal)msg.hidden=false;msg.textContent='Loading room and fireworks…';
  prepare().then(()=>{if(run===loading&&!document.hidden){if(silentRehearsal&&!preludeEnabled){enterSilentFirstPlate(startAtMidnight?0:-60);return;}enter(false);if(startAtMidnight){run.anchor-=60000+leadMs;if(silentRehearsal)run.rehearsalFloor=0;}}})
   .catch(e=>{if(run!==loading)return;console.warn(e);leave();trigger.textContent='Retry New Year rehearsal'});
 };
 by('festivalExit').onclick=leave;
 jump.onclick=()=>{if(run&&!run.live&&!run.loading){if(silentRehearsal&&!preludeEnabled){try{enterSilentFirstPlate(0)}catch(e){console.warn(e);leave();trigger.textContent='Retry New Year rehearsal'}return;}unlock();enter(false);run.anchor-=60000+leadMs;if(silentRehearsal)run.rehearsalFloor=0;}};
 mute.onclick=()=>{
  if(silentRehearsal)return;
  muted=!muted;mute.textContent=muted?'Sound on':'Mute';
  if(muted){interruption.release();if(run)run.played=false}else unlock()
 };
 msg.onclick=()=>{if(!silentRehearsal&&run&&!run.loading&&msg.textContent.includes(manualFadeNotice))manualGate.confirm(window.roomMusic);unlock();};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&run)leave()});
 function interrupt(){
  if(claim){claim.retire();claim=null}
  leave()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 window.addEventListener('pagehide',()=>{interrupt();pump.stop()});
 const pump=createOriginClockPump({clock,enabled:true,onSync:({now,event:e})=>{
  if(blocked||run?.live)return;
  if(!now||!e){report('Midnight time unconfirmed · retrying');return}
  if(e.year===2027)report((now.device?'Device time checked against server':'Internet time synced')+' · '+e.zone+' · countdown at 11:59 PM'+(draw?' · visuals loaded':''));
  else report('');
  if(e.year!==2027){if(e.year>2027)pump.stop();return}
  if(!event||event.key!==e.key){
   gate?.retire();claim=null;event=e;
   gate=createEventGate({clock,event,enabled:true,claim:indexedDBOnceClaim,leadMs})
  }
  if(e.start-now.high<300000){autoSound=true;prepareSound();prepare(Math.max(0,e.start-leadMs-now.high)).catch(console.warn)}
 }});
 // Select the season from a trusted observation. A wrong device date must not
 // disable the event. Avoid holding an audio device when the event is distant.
 if(!rehearsalOnly)pump.start();
 window.addEventListener('pageshow',e=>{if(!rehearsalOnly&&e.persisted&&!blocked)pump.start()});
 const gesture=()=>{if(autoSound||run||(!event&&Math.abs(Date.now()-Date.UTC(2027,0,1))<172800000)||event&&event.start-(clock.now(performance.now())?.high??0)<86400000)unlock()};
 document.addEventListener('pointerdown',gesture,{capture:true});
 document.addEventListener('keydown',gesture,{capture:true});
 function advanceGate(now,n){
  const current=claim=gate;
  current.tick(now,{current:true,visible:!document.hidden}).then(r=>{
   if(current!==claim||current!==gate||document.hidden||blocked)return;
   if(r.start&&pump.pin(event,r)){report('New Year sequence active');enter(true);}
   if(r.climax&&run?.live){const anchor=festivalClimaxAnchor(n,event,now);if(anchor===null){leave();return}run.finish=anchor;pump.stop()}
   else if(run?.live&&r.state==='off')leave()
  }).catch(e=>{if(current===claim){console.warn(e);leave()}})
   .finally(()=>{if(current===claim)claim=null})
 }
 // The root renderer reads only accepted seasonal presentations. Rehearsal
 // and trusted-live claim both use the same local owner token; no third clock.
 function normalLease(){return run&&!run.loading&&normalState?.id===run.leaseId?normalState:null;}
 function ownNormal(t,phase,accepted){
  if(!run||run.loading||!Number.isSafeInteger(run.leaseId)||!Number.isFinite(t))return null;
  if(phase==='prelude'){
   if(!(t>=-120&&t< -60))return null;
   if(accepted&&draw?.roomQuality?.prelude!==true)return null;
   // A missing first frame cannot invent a seasonal owner. Once admitted,
   // hold that same accepted owner through bounded missing samples.
   if(!accepted&&!(normalState?.id===run.leaseId&&normalState.phase==='prelude'))return null;
   return Object.freeze({id:run.leaseId,phase,normalOwns:true,accepted,elapsed:Math.max(0,120+t),remaining:-60-t,roomQuality:draw?.roomQuality?.mode??normalState?.roomQuality??null});
  }
  if(phase==='recovery'){
   if(!(t>=166.2&&t<168.2))return null;
   // Normal has already resumed beneath an actual previously accepted coda,
   // never grant ownership if there is no genuine seasonal plate to release.
   if(!accepted&&!(layer.style.display==='block'&&Number.isFinite(last)&&last>=0))return null;
   return Object.freeze({id:run.leaseId,phase,normalOwns:true,accepted,elapsed:t-166.2,remaining:168.2-t,roomQuality:draw?.roomQuality?.mode??null});
  }
  return null;
 }
 function intercept(now,eligible,normalCurrent=false){
  try{
   const n=scheduleReading(clock.now(now));
   if(!eligible&&claim){claim.retire();claim=null}
   // A rehearsal started before sync must yield before claiming midnight.
   if(run&&!run.live&&event&&n&&n.high>=event.start-leadMs&&n.low<event.end+2200)leave();
   if(!blocked&&gate&&draw&&eligible&&(run?.live||normalCurrent===true)&&!claim&&run?.finish==null&&n&&n.low>=event.start-leadMs&&n.low<event.end+2200)advanceGate(now,n);
   if(!run||run.loading)return false;
   if(run.live&&(!eligible||run.finish===null&&(!n||n.low>event.end+2200))){leave();return false}
   let t=run.live?(run.finish===null?festivalRelativeTime(n,event,leadMs):(now-run.finish)/1000):Math.max(run.rehearsalFloor??-60-leadSeconds,(now-run.anchor)/1000-60-leadSeconds);
   // A rehearsal without an already-presenting normal source cannot honestly
   // blend from it. Fall straight into the existing countdown, not black.
   if(!run.live&&!eligible&&t< -60){run.anchor-=(-60-t)*1000;t=-60;}
   const seeking=review&&slider&&run.pending!=null;
   if(seeking)t=run.pending;
   else if(review&&slider&&run.paused)return true;
   if(t>=168.2){leave();return false}
   const manual=manualGate.state(window.roomMusic);
   // An external player cannot be paused by this page. Keep its audio
   // intact throughout this live run, even if the input changes again.
   if(run.live&&manual.required){
    run.external=true;
    mute.hidden=true;
    interruption.release();
   }
   const needsManual=!silentRehearsal&&!run.live&&manual.required&&!manual.allowed;
   const quiet=muted||run.external;
   const notice=festivalManualFadeNotice(msg.textContent,needsManual,!run.played);
   // A newly selected direct external source is not covered by a prior tap.
   if(t>=0&&interruption.active&&needsManual){interruption.release();run.played=false;}

   if(notice!==msg.textContent)msg.textContent=notice;
   // Quantize the admission slot, never the camera time. A relative 41.67 ms
   // delay would otherwise fall to 20 fps on 60 Hz and 15 fps on 30 Hz.
   const prelude=t< -60,tail=t>=166.2;
   // The normal renderer must have actually presented its source. Geometry
   // readiness alone is insufficient. A prior accepted seasonal lease may
   // hold through a temporary sort/resize gap, but cannot mint new credit.
   if(prelude&&normalCurrent!==true){normalState=ownNormal(t,'prelude',false);layer.style.display='none';return false;}
   const slots=prelude?12:24;if(!prelude&&!tail)normalState=null;if(!seeking&&Math.floor(t*slots)<=Math.floor(last*slots)){if(tail&&!normalState)normalState=ownNormal(t,'recovery',false);return !prelude&&!tail;}
   // Never skip the beginning of the yarn movement when the trusted
   // lower bound clears midnight after its midpoint. Rejoin absolute
   // visual time during the hold. Sound stays on the absolute clock.
   if(run.live&&t>=0&&run.revealOffset==null)run.revealOffset=Math.min(1.25,t);
   const visualTime=run.live&&t>=0?revealTime(t,run.revealOffset):t;
   const frame=draw(visualTime);if(draw.roomQuality){layer.dataset.roomQuality=draw.roomQuality.mode;layer.dataset.qualityReason=draw.roomQuality.reason;layer.dataset.roomRows=String(draw.roomQuality.sourceRows??'legacy');}
   if(!frame){if(prelude){normalState=ownNormal(t,'prelude',false);layer.style.display='none';return false;}if(tail){normalState=ownNormal(t,'recovery',false);layer.style.opacity=String(Math.max(0,(168.2-t)/2));return false;}if(now-lastGood>(seeking?15000:draw.roomQuality?.recovering===true?8000:3500))leave();return layer.style.display==='block'}
   if(layer.width!==frame.width||layer.height!==frame.height){layer.width=frame.width;layer.height=frame.height}
   if(prelude)ctx.clearRect(0,0,layer.width,layer.height);
   ctx.drawImage(frame,0,0);
   salute(ctx,layer.width,layer.height,visualTime);
   layer.style.opacity=String(Math.min(1,(168.2-t)/2));layer.style.display='block';
   last=t;lastGood=now;
   if(review&&slider){
    if(seeking){run.anchor=performance.now()-(t+60)*1000;run.pending=null;run.rehearsalFloor=-60;}
    showTime(t);
   }
   if(prelude){normalState=ownNormal(t,'prelude',draw?.roomQuality?.prelude===true);layer.dataset.phase='prelude';layer.dataset.sound='off';return false;}
   if(tail)normalState=ownNormal(t,'recovery',true);
   // Fade monitored source output to zero before the last ten seconds. Only
   // do so when this accepted rehearsal/live frame has decoded and unlocked
   // festival audio; never silence existing music for a blocked recording.
   if(t>=-15&&t<0){
    if(!quiet&&!needsManual&&sound?.state==='running'&&buffer)interruption.prepareDuck(Math.max(.08,Math.min(3.5,-10.5-t)));
    else interruption.release();
   }
   // Only an accepted reveal can own sound. If preparation took time, join at
   // the current offset instead of replaying from zero over later fireworks.
   if(t>=0&&!run.played&&!quiet){
    if(needsManual){interruption.release();msg.textContent=manualFadeNotice;}
    else if(!sound||sound.state!=='running'){interruption.release();msg.textContent='Tap for sound'}
    else if(buffer&&t>=buffer.duration){interruption.release();run.played=true;msg.textContent=''}
    else if(interruption.start(sound,buffer,t)){run.played=true;msg.textContent=''}
    else interruption.release();
   }
   if(t>=0&&run.played&&!interruption.active&&manualGate.confirmed)msg.textContent=manualResumeNotice;
   layer.dataset.phase=t<0?'countdown':t<7.85?'year':tail?'recovery':'fireworks';layer.dataset.sound=interruption.active?'playing':'off';return !tail
  }catch(e){console.warn('New Year playback',e);draw?.dispose?.();request=draw=null;leave();return false}
 }
 return {intercept,leave:interrupt,normalLease,layer}
}
