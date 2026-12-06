const $=id=>document.getElementById(id), cv=$('view');
const params=new URLSearchParams(location.search);
const test=params.has('test');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const mixAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const rgbs=(r,g,b)=>[r/255,g/255,b/255];
let gl,worker,ready=false,failed=false,sortPending=false,sortDirty=true,sortSeq=0,sortSnapshot=null;
let program,tvProgram,vao,tvVao,idBuffer,tvBuffer,tvTexture,texWidth=2048,texHeight=0,texs=[],total=0,visible=0,cut=0;
let lastSort=0,lastDraw=0,lastFrame=performance.now(),lastReport=0,phase=0,frameMean=16.7,resScale=1,budget=700000;
let frameDirty=true,lastVisualKey='',noticeTimer;
const ranges=['motion','dissolve','color','glow','speed'];
const presets={ambient:[65,0,70,64,43],club:[92,0,90,84,60],dissolve:[85,100,80,65,50],ghost:[0,0,0,0,50]};
let paused=false; let phaseIndex=0, chapterTime=0, phaseFrom=null, visual=null, manualMorph=0, orbitAngle=0, orbitMix=0, orbitAnchor=null;
const C=[-.65,-.55,1.45];
const chapters=[
 {name:'Room',length:19,shape:0,vanish:0,glitch:0,light:.36,orbit:0,colors:[[241,192,125],[113,155,185],[218,224,221]],bg:[5,7,10]},
 {name:'Nightfall',length:20,shape:0,vanish:0,glitch:.08,light:.83,orbit:0,colors:[[255,191,103],[67,144,229],[182,200,219]],bg:[4,6,11]},
 {name:'Refraction',length:18,shape:.08,vanish:0,glitch:.52,light:1,orbit:0,colors:[[237,76,44],[68,121,212],[227,215,193]],bg:[8,5,9]},
 {name:'Departure',length:20,shape:.30,vanish:.12,glitch:.22,light:.86,orbit:1,colors:[[226,172,94],[71,143,196],[211,221,232]],bg:[3,5,9]},
 {name:'Nebula',length:24,shape:1,vanish:0,glitch:.12,light:.8,orbit:1,colors:[[230,184,112],[83,128,201],[215,226,240]],bg:[3,4,8]},
 {name:'Signal',length:17,shape:.88,vanish:.32,glitch:1,light:1,orbit:1,colors:[[237,93,52],[73,110,187],[240,221,186]],bg:[7,4,7]},
 {name:'Afterimage',length:14,shape:1,vanish:.9995,glitch:.15,light:.3,orbit:1,colors:[[213,202,185],[108,125,170],[226,228,235]],bg:[2,3,5]},
 {name:'Reassembly',length:25,shape:0,vanish:0,glitch:.12,light:.49,orbit:0,colors:[[232,178,105],[101,150,179],[218,224,216]],bg:[5,7,9]}
];
const ease=(v)=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function chapterFrame(dt){
 const auto=$('autoPhases').checked&&!paused&&!reduce;
 if(auto){chapterTime+=dt*(.55+Number($('speed').value)/100*.9); if(chapterTime>=chapters[phaseIndex].length){chapterTime-=chapters[phaseIndex].length;phaseFrom=null;phaseIndex=(phaseIndex+1)%chapters.length;}}
 const dest=chapters[phaseIndex],src=phaseFrom||chapters[(phaseIndex+chapters.length-1)%chapters.length];
 const u=ease(chapterTime/Math.min(12,dest.length*.72));
 const f={name:dest.name}; for(const k of ['shape','vanish','glitch','light','orbit'])f[k]=mix(src[k],dest[k],u);
 f.colors=src.colors.map((c,i)=>mix3(c,dest.colors[i],u));f.bg=mix3(src.bg,dest.bg,u);
 const target=paused||reduce?0:Number($('dissolve').value)/100; manualMorph=mix(manualMorph,target,1-Math.exp(-dt*2.8));
 if(!auto){f.shape=0;f.vanish=0;f.glitch=0;f.light=.55;f.orbit=0;f.name='Manual';}
 if(paused||reduce){f.shape=0;f.vanish=0;f.glitch=0;f.light=0;f.orbit=0;f.name='Still';manualMorph=0;}
 f.shape=Math.max(f.shape,manualMorph);f.orbit=Math.max(f.orbit,ease((manualMorph-.22)/.78)); f.vanish*=1-manualMorph;
 if($('chapterStatus').textContent!==f.name)$('chapterStatus').textContent=f.name; return f;
}
function jumpChapter(i){phaseIndex=i;chapterTime=0;phaseFrom=visual?{...visual,colors:visual.colors.map(c=>c.slice()),bg:visual.bg.slice()}:chapters[0];$('autoPhases').checked=true;$('autoMove').checked=true;lastManual=-Infinity;paused=false;$('pauseEffects').textContent='pause effects';$('pauseEffects').setAttribute('aria-pressed','false');$('dissolve').value=0;$('dissolveOut').value=0;sortDirty=true;}
$('nextPhase').onclick=()=>jumpChapter((phaseIndex+1)%chapters.length);

function notice(text){$('notice').textContent=text; clearTimeout(noticeTimer); if(text) noticeTimer=setTimeout(()=>$('notice').textContent='',3500);}
function panel(name=null){
  const music=name==='music', effects=name==='effects';
  $('musicPanel').hidden=!music; $('effectsPanel').hidden=!effects;
  $('musicToggle').setAttribute('aria-expanded',String(music)); $('effectsToggle').setAttribute('aria-expanded',String(effects));
}
$('musicToggle').onclick=()=>panel($('musicPanel').hidden?'music':null);
$('effectsToggle').onclick=()=>panel($('effectsPanel').hidden?'effects':null);
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>panel(null));
window.addEventListener('keydown',e=>{if(e.key==='Escape') panel(null)});
window.addEventListener('openmusic',()=>panel('music'));
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
$('retry').onclick=()=>location.reload();

function preset(name){
  ranges.forEach((k,i)=>{$(k).value=presets[name][i]; $(k+'Out').value=$(k).value;});
  document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===name)));
  $('autoPhases').checked=name==='ambient'||name==='club'; if(name==='ghost'){$('autoMove').checked=false;} else {$('autoMove').checked=true;} if(name==='ambient'||name==='club'){phaseIndex=0;chapterTime=0;phaseFrom=null;} paused=false; $('pauseEffects').setAttribute('aria-pressed','false'); $('pauseEffects').textContent='pause effects';
}
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset(b.dataset.preset);lastManual=-Infinity;});
ranges.forEach(k=>$(k).oninput=()=>{if(k==='dissolve'&&Number($(k).value)>0){$('autoMove').checked=true;lastManual=-Infinity;} $(k+'Out').value=$(k).value; document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));});
$('pauseEffects').onclick=()=>{paused=!paused;if(paused){orbitAnchor=null;orbitMix=0;roam.leg=null;camera.target=camera.eye.slice();camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}else{lastManual=-Infinity;roam.leg=null;} $('pauseEffects').setAttribute('aria-pressed',String(paused)); $('pauseEffects').textContent=paused?'resume effects':'pause effects';};
preset('ambient'); $('autoMove').checked=!reduce; $('autoPhases').checked=!reduce;

const stations={
  seat:{eye:[-.78,.48,1.35],yaw:0,pitch:-.02,range:[.25,.20,.12]},
  room:{eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,range:[.28,.35,.18]},
  door:{eye:[-2.33,-.04,1.56],yaw:1.42,pitch:-.05,range:[.22,.22,.15]},
  back:{eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,range:[.28,.26,.18]}
};
const camera={eye:stations.seat.eye.slice(),target:stations.seat.eye.slice(),yaw:0,pitch:-.02,wantYaw:0,wantPitch:-.02,fov:60,wantFov:60,station:'seat'};
let transition=null,pointers=new Map(),dragging=false,lastPinch=0,keys=new Set(),lastManual=-Infinity;
const roamPoints=[
  {eye:[-.78,.48,1.35],yaw:0,pitch:-.02,hold:13000,move:21000},
  {eye:[-.1,.74,1.42],yaw:.15,pitch:-.06,hold:11000,move:18500},
  {eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,hold:13000,move:20000},
  {eye:[-.42,-.92,1.63],yaw:1.1,pitch:-.05,hold:11500,move:17000},
  {eye:[-2.33,-.04,1.56],yaw:1.42,pitch:-.05,hold:13500,move:20500},
  {eye:[-1.4,.72,1.62],yaw:2.25,pitch:-.02,hold:10000,move:18000},
  {eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,hold:12000,move:22000}
];
// Randomized camera choreography along the existing interior route. No teleporting.
const randomBetween=(a,b)=>a+Math.random()*(b-a);
const easeSine=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
const roam={index:0,previous:-1,leg:null,visits:Array(roamPoints.length).fill(0)};
function nearestWaypoint(){return roamPoints.reduce((best,p,i)=>Math.hypot(...sub(p.eye,camera.eye))<Math.hypot(...sub(roamPoints[best].eye,camera.eye))?i:best,0);}
function randomPose(i){
  const p=roamPoints[i];
  return {eye:p.eye.slice(),yaw:p.yaw+randomBetween(-.42,.42),pitch:clamp(p.pitch+randomBetween(-.14,.13),-.35,.30),fov:Math.random()<.40?randomBetween(32,43):randomBetween(51,68)};
}
function beginRoam(now,rejoin=false){
  const from={eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov};
  const n=roamPoints.length;
  let next;
  if(rejoin){roam.index=nearestWaypoint(); next=(roam.index+1)%n;roam.previous=-1;}
  else {
    // Follow neighboring waypoints rather than crossing the room blindly.
    const neighbors=[(roam.index+n-1)%n,(roam.index+1)%n];
    const weights=neighbors.map(i=>(i===roam.previous?.30:1)/(1+roam.visits[i]*.65));
    next=Math.random()<weights[0]/(weights[0]+weights[1])?neighbors[0]:neighbors[1];
  }
  const to=randomPose(next);
  const hold=randomBetween(4000,9000), move=rejoin?randomBetween(11000,15000):randomBetween(16000,29000);
  roam.leg={from,to,next,start:now,hold,move,scan:randomBetween(-.13,.13),zoom:Math.random()<.48?randomBetween(5,12):0};
}

function station(name){
  const s=stations[name]; camera.station=name; orbitAnchor=null;orbitMix=0; camera.target=s.eye.slice(); transition={from:camera.eye.slice(),to:s.eye.slice(),start:performance.now(),duration:reduce?1:900};
  camera.wantYaw=s.yaw; camera.wantPitch=s.pitch; camera.wantFov=60; lastManual=performance.now(); roam.leg=null;
  Object.keys(stations).forEach(n=>$(n).setAttribute('aria-pressed',String(n===name))); sortDirty=true;
}
Object.keys(stations).forEach(n=>$(n).onclick=()=>station(n)); $('seat').setAttribute('aria-pressed','true'); $('reset').onclick=()=>station('seat'); $('tour').onclick=()=>{$('autoMove').checked=true;lastManual=-Infinity; roam.leg=null; panel(null);};

function basis(){const y=camera.yaw,p=camera.pitch,forward=[-Math.sin(y)*Math.cos(p),-Math.cos(y)*Math.cos(p),Math.sin(p)],right=[-Math.cos(y),Math.sin(y),0],up=cross(right,forward);return {forward,right,up};}
function stopAuto(){orbitAnchor=null;orbitMix=0;lastManual=performance.now();roam.leg=null;transition=null;camera.target=camera.eye.slice();}
cv.addEventListener('pointerdown',e=>{if(!ready) return; cv.focus({preventScroll:true}); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); cv.setPointerCapture(e.pointerId); dragging=true; lastPinch=0; stopAuto(); camera.wantYaw=camera.yaw; camera.wantPitch=camera.pitch;});
cv.addEventListener('pointermove',e=>{
  const prev=pointers.get(e.pointerId); if(!prev) return; lastManual=performance.now(); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y); if(lastPinch>0) camera.wantFov=clamp(camera.wantFov*lastPinch/d,35,82); lastPinch=d;}
  else if(pointers.size===1){const sensitivity=.0036*camera.fov/60; camera.wantYaw-=(e.clientX-prev.x)*sensitivity; camera.wantPitch=clamp(camera.wantPitch+(e.clientY-prev.y)*sensitivity,-1.05,1.05);} sortDirty=true;
});
function pointerUp(e){pointers.delete(e.pointerId); dragging=pointers.size>0; lastPinch=0; lastManual=performance.now();}
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>cv.addEventListener(ev,pointerUp));
cv.addEventListener('wheel',e=>{if(!ready) return; e.preventDefault(); stopAuto(); camera.wantFov=clamp(camera.wantFov+e.deltaY*.037,35,82); sortDirty=true;},{passive:false});
cv.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','Home','+','-'].includes(e.key)) return; e.preventDefault(); stopAuto();
  if(e.key==='Home'){ station('seat'); return; }
  if(e.key.startsWith('Arrow')){ if(e.key==='ArrowLeft') camera.wantYaw-=.13; if(e.key==='ArrowRight') camera.wantYaw+=.13; if(e.key==='ArrowUp') camera.wantPitch=clamp(camera.wantPitch+.1,-1.05,1.05); if(e.key==='ArrowDown') camera.wantPitch=clamp(camera.wantPitch-.1,-1.05,1.05); }
  else if(e.key==='+') camera.wantFov=clamp(camera.wantFov-5,35,82); else if(e.key==='-') camera.wantFov=clamp(camera.wantFov+5,35,82); else {if(!keys.size) camera.manualAnchor=camera.eye.slice();keys.add(e.key);} sortDirty=true;
});
window.addEventListener('keyup',e=>keys.delete(e.key)); cv.addEventListener('blur',()=>keys.clear()); window.addEventListener('blur',()=>{keys.clear(); pointers.clear(); dragging=false;});

function updateRoam(now){
  if(!ready||paused||!$('autoMove').checked||orbitMix>.03||dragging||keys.size||transition||now-lastManual<12000){if(dragging||keys.size) lastManual=now;return 0;}
  if(!roam.leg) beginRoam(now,true);
  let l=roam.leg, t=now-l.start;
  if(t>=l.move+l.hold){roam.previous=roam.index;roam.index=l.next;roam.visits[l.next]++;beginRoam(now);l=roam.leg;t=0;}
  if(t<l.move){
    const u=clamp(t/l.move,0,1), e=easeSine(u);
    camera.target=mix3(l.from.eye,l.to.eye,e);
    camera.wantYaw=mixAngle(l.from.yaw,l.to.yaw,e);
    camera.wantPitch=mix(l.from.pitch,l.to.pitch,e);
    camera.wantFov=clamp(mix(l.from.fov,l.to.fov,e)-l.zoom*Math.sin(Math.PI*u)**2,30,72);
    return .35*Math.sin(Math.PI*u)**2;
  }
  const u=clamp((t-l.move)/l.hold,0,1), wave=Math.sin(Math.PI*u)**2;
  camera.target=l.to.eye.slice();camera.wantYaw=l.to.yaw+l.scan*wave;camera.wantPitch=l.to.pitch+.035*wave;
  camera.wantFov=clamp(l.to.fov-l.zoom*.5*wave,30,72);
  return 0;
}

function fail(error){ failed=true; console.error(error); $('loadText').textContent=String(error.message||error); $('retry').hidden=false; $('progress').hidden=true; }
function resize(){ const dpr=Math.min(devicePixelRatio||1,2)*resScale; cv.width=Math.max(1,Math.round(innerWidth*dpr)); cv.height=Math.max(1,Math.round(innerHeight*dpr)); cv.style.width=innerWidth+'px'; cv.style.height=innerHeight+'px'; if(gl) gl.viewport(0,0,cv.width,cv.height); frameDirty=true; }
function quality(){ const q=$('quality').value, mobile=innerWidth<720||navigator.hardwareConcurrency<=4; budget=q==='high'?1700000:q==='low'?320000:mobile?520000:1250000; resScale=q==='low'?.72:mobile?.9:1; if(test){budget=Number(params.get('budget'))||90000; resScale=.65;} resize(); sortDirty=true; }
$('quality').onchange=quality; window.addEventListener('resize',quality); ['captured','backing','exterior','clean','sh','portal','lighting'].forEach(k=>$(k).onchange=()=>{sortDirty=true; frameDirty=true;});

let tvCanvas=document.createElement('canvas'); tvCanvas.width=640; tvCanvas.height=360; const tc=tvCanvas.getContext('2d');
let tvDirty=true,tvLast=0,tvKey='',tvConfig={}; let artImage=null,artLoaded='';
try{tvConfig=JSON.parse(localStorage.getItem('splat.tv.v5')||'{}');}catch{}
['tvX','tvY','tvZ','tvSize'].forEach(k=>{ if(Number.isFinite(tvConfig[k])) $(k).value=tvConfig[k]; $(k).oninput=()=>{ try{localStorage.setItem('splat.tv.v5',JSON.stringify(Object.fromEntries(['tvX','tvY','tvZ','tvSize'].map(id=>[id,Number($(id).value)]))));}catch{} sortDirty=true; tvDirty=true; };});
$('tvReset').onclick=()=>{['tvX','tvY','tvZ'].forEach(k=>$(k).value=0); $('tvSize').value=100; $('tvSize').dispatchEvent(new Event('input'));};
$('testTV').onchange=$('showTV').onchange=()=>{tvDirty=true; sortDirty=true;};
window.addEventListener('roomtrack',()=>tvDirty=true);
function screenInfo(){
  const ox=Number($('tvX').value)*.009, oy=Number($('tvY').value)*.009, oz=Number($('tvZ').value)*.006, s=Number($('tvSize').value)/100;
  const xy=[[-.38545,1.56183],[-1.14545,1.56183],[-.38545,1.07558],[-1.14545,1.07558]];
  const base=xy.map(([x,z])=>[x,-.010965*x-.016049*z-2.238926+.045,z]);
  const corners=base.map(([x,y,z],i)=>[x+ox,y+oz,z+oy]);
  const center=[corners.reduce((a,p)=>a+p[0],0)/4,corners.reduce((a,p)=>a+p[1],0)/4,corners.reduce((a,p)=>a+p[2],0)/4];
  return {center,corners:corners.map(p=>[center[0]+(p[0]-center[0])*s,center[1]+(p[1]-center[1])*s,center[2]+(p[2]-center[2])*s])};
}
function loadArt(src){ if(!src||src===artLoaded) return; artLoaded=src; artImage=null; const img=new Image(); img.crossOrigin='anonymous'; img.onload=()=>{if(artLoaded===src){artImage=img; tvDirty=true;}}; img.onerror=()=>{if(artLoaded===src)artImage=null;}; img.src=src; }
function paletteNow(sec, boost=.62){
  if(visual){const [a,b,c]=visual.colors.map(v=>v.map(x=>x/255));return {tintA:a,tintB:b,tintC:c,bg:visual.bg.map(x=>x/255),strength:boost};}
  const a=.5+.5*Math.sin(sec*.065), b=.5+.5*Math.sin(sec*.041+1.6), c=.5+.5*Math.sin(sec*.052+3.1);
  const tintA=mix3(rgbs(182,122,255),rgbs(113,225,255),a);
  const tintB=mix3(rgbs(255,126,187),rgbs(255,202,104),b);
  const tintC=mix3(rgbs(183,255,195),rgbs(163,177,255),c);
  const bg=mix3(mix3(rgbs(28,23,32),rgbs(18,28,34),a),rgbs(39,30,24),c*.45+.12);
  return {tintA,tintB,tintC,bg,strength:boost};
}
function drawTVTexture(track,guide,bands,now){
  if(!tvDirty&&now-tvLast<66) return;
  const key=JSON.stringify([track?.title,track?.artist,track?.source,track?.playing,guide,Math.round(phase*3),bands.map(x=>x.toFixed(2))]);
  if(!guide&&key===tvKey&&now-tvLast<66) return;
  tvKey=key; tvDirty=false; tvLast=now;
  if(track?.source==='spotify')bands=[0,0,0,0];
  const w=640,h=360, p=paletteNow(phase, Number($('color').value)/100);
  const g=tc.createLinearGradient(0,0,w,h); g.addColorStop(0,`rgb(${Math.round(p.tintA[0]*255)},${Math.round(p.tintA[1]*255)},${Math.round(p.tintA[2]*255)})`); g.addColorStop(.55,`rgb(${Math.round(p.tintB[0]*255)},${Math.round(p.tintB[1]*255)},${Math.round(p.tintB[2]*255)})`); g.addColorStop(1,`rgb(${Math.round(p.tintC[0]*255)},${Math.round(p.tintC[1]*255)},${Math.round(p.tintC[2]*255)})`);
  tc.fillStyle='#0b0b0c'; tc.fillRect(0,0,w,h); tc.globalAlpha=.85; tc.fillStyle=g; tc.fillRect(0,0,w,h);
  for(let i=0;i<8;i++){ tc.globalAlpha=.05+.06*(i/8); tc.beginPath(); const x=w*(.15+.72*Math.abs(Math.sin(phase*.03+i*.77))); const y=h*(.12+.76*Math.abs(Math.cos(phase*.035+i*.58+bands[0]*3))); const r=70+120*(.5+.5*Math.sin(phase*.05+i)); const grad=tc.createRadialGradient(x,y,0,x,y,r); grad.addColorStop(0,'rgba(255,255,255,.75)'); grad.addColorStop(.4,'rgba(255,255,255,.08)'); grad.addColorStop(1,'rgba(255,255,255,0)'); tc.fillStyle=grad; tc.arc(x,y,r,0,Math.PI*2); tc.fill(); }
  tc.globalAlpha=.26+.28*bands[1]; tc.strokeStyle='rgba(255,255,255,.28)'; tc.lineWidth=2; tc.beginPath();
  for(let x=0;x<=w;x+=8){ const y=h*.5+Math.sin(x*.014+phase*1.6)*18*(.4+bands[0]*1.8)+Math.cos(x*.032+phase*.8)*6*(.3+bands[2]); if(x===0) tc.moveTo(x,y); else tc.lineTo(x,y); }
  tc.stroke();
  if(track?.art){ loadArt(track.art); }
  if(artImage && track?.source==='spotify' && track.art===artLoaded){ tc.globalAlpha=.88; tc.drawImage(artImage,w-172,28,132,132); tc.globalAlpha=1; }
  tc.globalAlpha=1;
  if(guide){ tc.strokeStyle='rgba(238,236,227,.95)'; tc.lineWidth=4; tc.strokeRect(7,7,w-14,h-14); tc.beginPath(); tc.moveTo(w/2,10); tc.lineTo(w/2,h-10); tc.moveTo(10,h/2); tc.lineTo(w-10,h/2); tc.stroke(); tc.fillStyle='#f1efe9'; tc.font='28px Arial'; tc.fillText('Portal alignment',26,42); }
  else if(track){
    tc.fillStyle='rgba(0,0,0,.34)'; tc.fillRect(24,h-116,w-48,84);
    tc.fillStyle='#f4f1e7'; tc.font='bold 34px Arial';
    let line='',lines=[]; for(const word of track.title.split(/\s+/)){ const test=line?line+' '+word:word; if(tc.measureText(test).width>w-90 && line){ lines.push(line); line=word; } else line=test; } if(line) lines.push(line);
    lines.slice(0,2).forEach((t,i)=>tc.fillText(t,36,h-76+i*34));
    tc.fillStyle='rgba(244,241,231,.72)'; tc.font='22px Arial'; tc.fillText(track.artist|| (track.source==='local'?'Local audio':track.source==='tab'?'Tab audio':track.source==='mic'?'Microphone':'Spotify'),36,h-28,w-210);
    ['#d2ed9f','#c3b48a','#cbd0f2'].forEach((c,i)=>{ tc.fillStyle='rgba(255,255,255,.16)'; tc.fillRect(36+i*170,26,136,5); tc.fillStyle=c; tc.fillRect(36+i*170,26,136*Math.min(1,bands[i]*1.2+.06),5); });
  }
  tc.globalAlpha=.18; for(let y=0;y<h;y+=2){ tc.fillStyle=(y%4===0)?'rgba(255,255,255,.045)':'rgba(0,0,0,.03)'; tc.fillRect(0,y,w,1); }
  tc.globalAlpha=1;
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,tvTexture); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,tvCanvas);
}

const vs=`#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in uint splatId;
uniform sampler2D posTex; uniform usampler2D attrTex; uniform usampler2D shTex; uniform int texWidth;
uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport;
uniform float phase,motion,dissolution,colorAmount,glowAmount,speedAmount,travelPulse,qualityScale;
uniform vec4 bands,rhythm; uniform bool useSh,clean,tvActive; uniform float cloudSpin,vanish,glitch,chapterLight; uniform vec4 tvBounds; uniform float tvDepth; uniform vec3 tintA,tintB,tintC,bgColor;
out vec2 coord; out vec4 color;
vec3 bytes(uint x){return vec3(float(x&255u),float((x>>8u)&255u),float((x>>16u)&255u));}
vec3 view(vec3 x){return vec3(dot(x,rightV),dot(x,upV),dot(x,forwardV));}
vec3 rotateQ(vec3 v,vec3 q,float w){return v+2.0*cross(q,cross(q,v)+w*v);} vec2 jac(vec3 a,vec3 p){return focal*(a.xy-p.xy*a.z/p.z)/p.z;}
uint hash32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
float rnd(uint x){return float(hash32(x)&0x00ffffffu)/16777216.0;}
vec3 cloudTarget(uint id){float z=2.*rnd(id^0x19a2u)-1.;float a=6.283185307*rnd(id^0x94bdu);float r=2.85*pow(rnd(id^0xafe2u),.3333333);float h=sqrt(max(0.,1.-z*z));return vec3(cos(a)*h,sin(a)*h,z)*r;}
void main(){
 ivec2 uv=ivec2(int(splatId)%texWidth,int(splatId)/texWidth); vec4 pp=texelFetch(posTex,uv,0); uvec4 a=texelFetch(attrTex,uv,0);
 vec3 p=pp.xyz; vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.0-.5)*(.2820948/.15),0.0,1.0); float alpha=float(a.x>>24u)/255.0;
 vec3 dir=normalize(p-eye); if(useSh){uvec4 sh=texelFetch(shTex,uv,0); if(sh.w!=0u){vec3 x=(bytes(sh.x)-128.0)/128.0,y=(bytes(sh.y)-128.0)/128.0,z=(bytes(sh.z)-128.0)/128.0; rgb=clamp(rgb+.34*.4886025*(-dir.y*x+dir.z*y-dir.x*z),0.,1.);}}
 vec3 orig=pp.xyz; float structural=a.w==0u?1.0:0.0; float repair=(a.w>=2u&&a.w<=4u)?1.0:0.0;
 float seed=rnd(splatId),seed2=rnd(splatId^0x26c1u),seed3=rnd(splatId^0x71f2u);
 float shape=clamp(dissolution,0.,1.); float localShape=smoothstep(seed*.64,seed*.64+.36,shape); float cloud=.5+.5*sin(phase*.23+orig.x*.78+orig.z*.4);
 float bassZone=exp(-.4*dot(orig-vec3(-.72,-1.05,.70),orig-vec3(-.72,-1.05,.70)));
 float midZone=exp(-.22*dot(orig-vec3(-.70,-2.05,1.20),orig-vec3(-.70,-2.05,1.20)));
 float highZone=clamp(exp(-.30*dot(orig-vec3(1.10,-1.30,1.64),orig-vec3(1.10,-1.30,1.64)))+exp(-.25*dot(orig-vec3(-2.20,-1.18,1.82),orig-vec3(-2.20,-1.18,1.82))),0.,1.);
 vec3 centerWorld=vec3(-.65,-.55,1.45); vec3 target=cloudTarget(splatId); float cs=cos(cloudSpin),sn=sin(cloudSpin); target.xy=mat2(cs,sn,-sn,cs)*target.xy; target+=centerWorld;
 p=mix(orig,target,localShape);
 float keepAway=smoothstep(.35,.75,length(orig-vec3(-.765,-2.24,1.319))); float field=motion*(.06+.24*bassZone+.12*midZone+.17*highZone);
 vec3 flow=vec3(sin(phase*.73+orig.y*2.1+orig.z*1.2),cos(phase*.62+orig.x*1.9-orig.z*.8),sin(phase*.48+orig.x*1.3+orig.y*.9));
 float beat=bands.w; float pulse=rhythm.x*(.012+.14*bassZone+.12*shape)+bands.x*.025*bassZone;
 vec3 radial=p-centerWorld; radial/=max(length(radial),.05);
 p+=keepAway*(field*(.12+.24*shape)*flow+radial*pulse*(.25+.8*shape));
 // Slowly moving spatial tears, not full-screen flashes. Different rows jump by different distances.
 float slice=floor((orig.z+orig.y*.19)*9.); float line=sin(slice*9.31+floor(phase*1.7)*2.11); float tear=smoothstep(.66,.97,line)*clamp(glitch+beat*.16*shape,0.,1.);
 p.x+=tear*(seed-.5)*(.10+shape*1.4+rhythm.y*.35); p.z+=tear*(seed2-.5)*(.06+.35*shape);
 // Preserve the TV frame, but remove captured screen glass in the display interior only.
 if(tvActive&&a.w<=2u&&orig.x>tvBounds.x&&orig.x<tvBounds.y&&orig.z>tvBounds.z&&orig.z<tvBounds.w&&abs(orig.y-tvDepth)<.115)alpha=0.;
 // The old opaque doorway panel becomes translucent filaments at different depths.
 if(a.w==5u){float wave=sin(orig.y*17.+orig.z*5.+phase*.55+2.5*sin(orig.z*3.-phase*.4));float ribbon=pow(.5+.5*wave,5.);p=mix(orig+vec3(-seed*.62,.045*sin(orig.z*8.+phase+seed*6.),.035*cos(orig.y*13.+phase)),target,localShape);alpha*=mix(.045+.72*ribbon,.12,localShape);}
 // Fully separate captured points; inferred architectural backing fades out during abstraction.
 float cloudAlpha=.32+.68*seed2; alpha=mix(alpha,cloudAlpha,localShape*.85); if(repair>.5||a.w==5u)alpha*=1.-smoothstep(.12,.70,localShape); alpha*=(1.-vanish)*(1.-.85*sin(3.14159265*localShape));
 vec3 cloudP=target-centerWorld;float radius=length(cloudP);float az=atan(cloudP.y,cloudP.x+1e-6);float spiral=.5+.5*cos(az*3.0+radius*2.1-cloudP.z*2.8+phase*.24);float knots=.5+.5*sin(cloudP.z*3.9+az*2.0-phase*.19);float structure=.10+.90*pow(spiral,.75)*(.30+.70*knots);float density=mix(.012,.20,structure);if(localShape>.3&&seed3>mix(1.,density,smoothstep(.3,.95,localShape)))alpha*=.001;
 vec3 base=p-eye;vec3 v=view(base);if(v.z<.075||v.z>32.||alpha<.002){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 scale=exp(bytes(a.y)/16.-10.);scale=min(scale,vec3(1.2));if(clean&&pp.w>.4&&v.z<.82)alpha*=smoothstep(.08,.82,v.z);
 float grainSize=.003+.009*seed2+.006*rhythm.z*highZone; scale=mix(scale,vec3(grainSize*(1.+tear*4.),grainSize*.8,grainSize),smoothstep(.01,.26,localShape)); if(a.w==5u)scale*=.38+.42*seed2;
 vec3 q=bytes(a.z)/127.5-1.; float w=sqrt(max(0.,1.-dot(q,q))); float qn=sqrt(dot(q,q)+w*w); q/=max(.001,qn); w/=max(.001,qn);
 vec2 A=jac(view(rotateQ(vec3(scale.x,0.,0.),q,w)),v); vec2 B=jac(view(rotateQ(vec3(0.,scale.y,0.),q,w)),v); vec2 C=jac(view(rotateQ(vec3(0.,0.,scale.z),q,w)),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.27, yy=A.y*A.y+B.y*B.y+C.y*C.y+.27, xy=A.x*A.y+B.x*B.y+C.x*C.y;
 float mid=(xx+yy)*.5, rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)); float l1=max(.27,mid+rad), l2=max(.27,mid-rad); vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1.,0.):vec2(0.,1.)); vec2 ortho=vec2(-axis.y,axis.x);
 float maxRadius=min(260.*qualityScale,viewport.y*.75); vec2 e1=axis*min(maxRadius,3.*sqrt(l1)); vec2 e2=ortho*min(maxRadius,3.*sqrt(l2)); vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.); vec2 center=focal*v.xy/v.z; vec2 pixel=center+corner.x*e1+corner.y*e2; gl_Position=vec4(pixel*2./viewport,0.,1.); coord=corner*3.;
 float lum=dot(rgb,vec3(.2126,.7152,.0722)); bool side=abs(orig.x+2.83)<.19; bool repairRegion=(side&&((orig.z>2.48&&orig.y> -1.28&&orig.y<1.05)||(orig.y>.41&&orig.y<1.05&&orig.z>.47&&orig.z<2.49)||(orig.y>-.65&&orig.y<-.43&&orig.z>.47&&orig.z<2.49)||(orig.y>-1.53&&orig.y<-1.29&&orig.z>1.25&&orig.z<2.48))); if(clean&&structural>0.5&&repairRegion){float dark=1.0-smoothstep(.06,.25,lum); alpha*=1.-dark*.97;} 
 // Four different light sources act on the captured color, not a global color wash.
 float keyLight=exp(-1.35*dot(orig-vec3(-.75,-.60,1.25),orig-vec3(-.75,-.60,1.25)));
 float sideLight=exp(-1.2*dot(orig-vec3(1.0,-1.42,1.48),orig-vec3(1.0,-1.42,1.48)));
 float rimLight=exp(-1.1*dot(orig-vec3(-2.1,-1.12,1.55),orig-vec3(-2.1,-1.12,1.55)));
 float k=(.52+.16*sin(phase*.21)+.35*rhythm.x)*keyLight;
 float snare=(.37+.15*sin(phase*.17+2.)+.43*rhythm.y)*sideLight;
 float hats=(.23+.14*sin(phase*.29+3.)+.32*rhythm.z)*rimLight;
 float night=clamp(chapterLight*colorAmount,0.,1.); vec3 neutral=vec3(.78,.83,.92);
 vec3 sourceLight=tintA*k+tintB*snare+tintC*hats;
 vec3 grade=pow(max(rgb,vec3(.0)),vec3(1.35));
 vec3 toned=mix(rgb,grade*(.17+.35*(1.-chapterLight))*neutral+grade*sourceLight*2.3+sourceLight*.047,night);
 toned+=sourceLight*glowAmount*night*.13;
 float iridescence=.5+.5*sin(seed*6.28+phase*.36+orig.z*.9);vec3 nebula=mix(mix(tintA,tintB,.5+.5*sin(az*2.+radius*1.8+cloudP.z*2.2+phase*.22)),tintC,pow(knots,2.)*.85);rgb=mix(toned,nebula*(.22+.68*structure+.10*lum+.11*beat),localShape*colorAmount);
 rgb=mix(rgb,rgb.brg,tear*.58*colorAmount);
 if(a.w==5u){float wave=sin(orig.y*17.+orig.z*5.+phase*.55+2.5*sin(orig.z*3.-phase*.4));float ribbon=pow(.5+.5*wave,5.);rgb=mix(tintA,tintC,.5+.5*sin(orig.z*4.+phase*.31));rgb*=.32+.68*ribbon;}
 if(a.w>=6u){
   float lamp=a.w==6u?(.30+.22*sin(phase*.19)+.48*rhythm.x):a.w==7u?(.19+.14*sin(phase*.17+2.)+.48*rhythm.y):a.w==8u?(.18+.13*sin(phase*.28+1.)+.37*rhythm.z):.12+.10*bands.y;
   rgb=a.w==6u?tintA:a.w==7u?tintB:a.w==8u?tintC:mix(tintB,tintC,.65);
   alpha*=lamp*night*glowAmount*2.8*(1.-smoothstep(.02,.24,shape));
 }
 rgb=clamp(rgb,0.,1.); color=vec4(rgb,alpha);
}`;
const fs=`#version 300 es
precision highp float; in vec2 coord; in vec4 color; out vec4 outColor;
void main(){ float r=dot(coord,coord); if(r>9.) discard; float a=min(.995,color.a*exp(-.46*r)); if(a<.003) discard; outColor=vec4(color.rgb*a,a); }`;
const tvVS=`#version 300 es
precision highp float; layout(location=0) in vec3 position; layout(location=1) in vec2 texcoord; uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport; out vec2 uv; void main(){ vec3 d=position-eye; vec3 v=vec3(dot(d,rightV),dot(d,upV),dot(d,forwardV)); gl_Position=vec4(focal*v.xy*2./viewport,0.,v.z); uv=texcoord; }`;
const tvFS=`#version 300 es
precision highp float; uniform sampler2D image; in vec2 uv; out vec4 outColor;
void main(){vec2 p=uv*2.-1.;vec4 c=texture(image,uv);float edge=1.-smoothstep(.92,1.0,max(abs(p.x),abs(p.y)));float vign=1.-.18*dot(p,p);float scan=.99+.01*sin(uv.y*720.);float alpha=edge*.97;outColor=vec4(c.rgb*scan*vign*alpha,alpha);}`;

function shader(type,source){const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s;}
function link(a,b){const p=gl.createProgram(),v=shader(gl.VERTEX_SHADER,a),f=shader(gl.FRAGMENT_SHADER,b); gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p); gl.deleteShader(v); gl.deleteShader(f); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p;}
const loc=new Map(); function u(p,n){ let m=loc.get(p); if(!m){m=new Map(); loc.set(p,m);} if(!m.has(n)) m.set(n,gl.getUniformLocation(p,n)); return m.get(n); }
function uniforms(p,b,focal){ gl.uniform3fv(u(p,'eye'),camera.eye); gl.uniform3fv(u(p,'rightV'),b.right); gl.uniform3fv(u(p,'upV'),b.up); gl.uniform3fv(u(p,'forwardV'),b.forward); gl.uniform2fv(u(p,'focal'),focal); gl.uniform2f(u(p,'viewport'),cv.width,cv.height); }
function texture(unit,internal,format,type,data){ gl.activeTexture(gl.TEXTURE0+unit); const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texStorage2D(gl.TEXTURE_2D,1,internal,texWidth,texHeight); const rows=Math.floor(total/texWidth); if(rows) gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,texWidth,rows,format,type,data.subarray(0,rows*texWidth*4)); const rem=total%texWidth; if(rem) gl.texSubImage2D(gl.TEXTURE_2D,0,0,rows,rem,1,format,type,data.subarray(rows*texWidth*4)); return t; }
function initData(m){ total=m.n; texWidth=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)); texHeight=Math.ceil(total/texWidth); if(texHeight>gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('GPU texture limit is too small.'); texs=[texture(0,gl.RGBA32F,gl.RGBA,gl.FLOAT,m.positions),texture(1,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.attr),texture(2,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.sh)]; if(gl.getError()!==gl.NO_ERROR) throw Error('GPU allocation failed.'); ready=true; $('loadText').textContent='Preparing first view…'; $('progress').value=90; sortDirty=true; }
function requestSort(now,b){
  if(sortPending||!ready) return; const tanY=Math.tan(camera.fov*Math.PI/360), tanX=tanY*cv.width/cv.height; const s=screenInfo(); const snapshot=[...camera.eye,camera.yaw,camera.pitch,camera.fov,visual?.shape||0,visual?.spin||0];
  const change=!sortSnapshot||snapshot.some((v,i)=>Math.abs(v-sortSnapshot[i])>(i===5?.3:i===6?.012:i===7?.025:.004)); if(!sortDirty&&!change) return; if(now-lastSort<(visual?.shape>.08?95:55)&&!test) return; sortSnapshot=snapshot; sortDirty=false; sortPending=true; lastSort=now;
  worker.postMessage({type:'sort',seq:++sortSeq,eye:camera.eye.slice(),...b,tanX,tanY,budget,mask:[true,$('exterior').checked,$('captured').checked,$('backing').checked,$('backing').checked,$('portal').checked,$('lighting').checked,$('lighting').checked,$('lighting').checked,$('lighting').checked],clean:$('clean').checked,shape:visual?.shape||0,spin:visual?.spin||0,screenDepth:dot(sub(s.center,camera.eye),b.forward)});
}
function uploadSort(m){ sortPending=false; visible=m.visible; cut=m.cut; frameDirty=true; gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.bufferData(gl.ARRAY_BUFFER,m.ids,gl.DYNAMIC_DRAW); if(!$('loading').hidden){ $('loading').hidden=true; notice('V39 · live visual set'); } }
function drawSplats(start,count){ if(count<=0) return; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,start*4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count); }
function drawScreen(b,focal,track,guide,bands,now){ drawTVTexture(track,guide,bands,now); const s=screenInfo(), data=new Float32Array(s.corners.flatMap((v,i)=>[...v, i%2, i<2?0:1])); gl.useProgram(tvProgram); uniforms(tvProgram,b,focal); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,tvTexture); gl.uniform1i(u(tvProgram,'image'),3); gl.bindVertexArray(tvVao); gl.bindBuffer(gl.ARRAY_BUFFER,tvBuffer); gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
function draw(now,b,bands,travelPulse){
  const pal=paletteNow(phase,Number($('color').value)/100); const bg=pal.bg.map(v=>v*(.72+Number($('glow').value)/220)); gl.clearColor(bg[0],bg[1],bg[2],1); gl.clear(gl.COLOR_BUFFER_BIT); if(!visible) return;
  const focal=[cv.height/(2*Math.tan(camera.fov*Math.PI/360)),cv.height/(2*Math.tan(camera.fov*Math.PI/360))];
  gl.useProgram(program); uniforms(program,b,focal);
  ['posTex','attrTex','shTex'].forEach((name,i)=>{gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texs[i]); gl.uniform1i(u(program,name),i);});
  gl.uniform1i(u(program,'texWidth'),texWidth); gl.uniform1f(u(program,'phase'),phase); gl.uniform1f(u(program,'motion'),paused?0:Number($('motion').value)/100); gl.uniform1f(u(program,'dissolution'),visual.shape); gl.uniform1f(u(program,'colorAmount'),paused?0:Number($('color').value)/100); gl.uniform1f(u(program,'glowAmount'),paused?0:Number($('glow').value)/100); gl.uniform1f(u(program,'speedAmount'),Number($('speed').value)/100); gl.uniform1f(u(program,'travelPulse'),travelPulse);gl.uniform1f(u(program,'cloudSpin'),visual.spin);gl.uniform1f(u(program,'vanish'),visual.vanish);gl.uniform1f(u(program,'glitch'),visual.glitch*Number($('motion').value)/100);gl.uniform1f(u(program,'chapterLight'),visual.light); gl.uniform1f(u(program,'qualityScale'),cv.height/Math.max(1,innerHeight)); gl.uniform4fv(u(program,'bands'),paused||reduce?[0,0,0,0]:bands);gl.uniform4fv(u(program,'rhythm'),paused||reduce?[0,0,0,0]:(window.roomMusic?.rhythm||[0,0,0,0])); gl.uniform1i(u(program,'clean'),$('clean').checked?1:0); gl.uniform1i(u(program,'useSh'),$('sh').checked?1:0); gl.uniform3fv(u(program,'tintA'),pal.tintA); gl.uniform3fv(u(program,'tintB'),pal.tintB); gl.uniform3fv(u(program,'tintC'),pal.tintC); gl.uniform3fv(u(program,'bgColor'),bg);
  const track=window.roomMusic?.track, guide=$('testTV').checked, screen=screenInfo(), dep=dot(sub(screen.center,camera.eye),b.forward); const show=visual.shape<.06&&(guide||($('showTV').checked&&track))&&camera.eye[1]>screen.center[1]+.05&&dep>.18&&screen.corners.every(p=>dot(sub(p,camera.eye),b.forward)>.10);
  const c=screen.corners;gl.uniform1i(u(program,'tvActive'),show?1:0);gl.uniform4f(u(program,'tvBounds'),Math.min(...c.map(p=>p[0]))+.012,Math.max(...c.map(p=>p[0]))-.012,Math.min(...c.map(p=>p[2]))+.01,Math.max(...c.map(p=>p[2]))-.01);gl.uniform1f(u(program,'tvDepth'),screen.center[1]-.045);
  if(show){ drawSplats(0,cut); drawScreen(b,focal,track,guide,bands,now); gl.useProgram(program); drawSplats(cut,visible-cut); }
  else { drawSplats(0,visible); tvDirty=false; }
  gl.bindVertexArray(null);
}

function loop(now){
  if(failed) return; requestAnimationFrame(loop); const dt=clamp((now-lastFrame)/1000,0,.5); lastFrame=now; if(document.hidden) return; frameMean=frameMean*.95+Math.min(dt*1000,150)*.05; const speed=Number($('speed').value)/100; if(!paused&&!reduce) phase+=dt*(.82+speed*1.6);
  visual=chapterFrame(ready?dt:0);visual.spin=visual.shape>.001?phase*.15:0;const autoOrbit=ready&&$('autoMove').checked&&!dragging&&!keys.size&&!transition&&now-lastManual>12000&&!paused&&!reduce;
  const desiredOrbit=autoOrbit?visual.orbit:0;
  if(desiredOrbit>.005&&!orbitAnchor){orbitAnchor={eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov};orbitAngle=Math.atan2(camera.eye[1]-C[1],camera.eye[0]-C[0]);}
  orbitMix=mix(orbitMix,desiredOrbit,1-Math.exp(-dt*1.4));
  const ease=reduce?1:1-Math.exp(-dt*8); const travelPulse=updateRoam(now);
  if(orbitAnchor&&autoOrbit&&orbitMix>.004){orbitAngle+=dt*.105*orbitMix;const rad=8.8+.8*Math.sin(phase*.09);const exterior=[C[0]+rad*Math.cos(orbitAngle),C[1]+rad*Math.sin(orbitAngle),C[2]+2.5+.65*Math.sin(phase*.11)];const look=sub(C,exterior),yaw=Math.atan2(-look[0],-look[1]),pitch=Math.atan2(look[2],Math.hypot(look[0],look[1]));camera.target=mix3(orbitAnchor.eye,exterior,orbitMix);camera.wantYaw=mixAngle(orbitAnchor.yaw,yaw,orbitMix);camera.wantPitch=mix(orbitAnchor.pitch,pitch,orbitMix);camera.wantFov=mix(orbitAnchor.fov,46,orbitMix);}
  if(orbitMix<.005&&orbitAnchor){orbitAnchor=null;roam.leg=null;}
  if(transition){ let u=clamp((now-transition.start)/transition.duration,0,1); u=u*u*(3-2*u); camera.eye=transition.from.map((v,i)=>mix(v,transition.to[i],u)); if(u>=1) transition=null; }
  else {
    const s=stations[camera.station]||stations.seat;
    if(keys.size){ const b=basis(),dir=[0,0,0]; [['w',b.forward],['s',b.forward.map(x=>-x)],['d',b.right],['a',b.right.map(x=>-x)]].forEach(([key,v])=>{ if(keys.has(key)){ dir[0]+=v[0]; dir[1]+=v[1]; dir[2]+=v[2]; } }); const d=normalize(dir); camera.target=camera.target.map((v,i)=>clamp(v+d[i]*dt*.46,(camera.manualAnchor||s.eye)[i]-s.range[i],(camera.manualAnchor||s.eye)[i]+s.range[i])); }
    camera.eye=camera.eye.map((v,i)=>mix(v,camera.target[i],ease));
  }
  camera.yaw=mixAngle(camera.yaw,camera.wantYaw,ease); camera.pitch=mix(camera.pitch,camera.wantPitch,ease); camera.fov=mix(camera.fov,camera.wantFov,ease);
  if(test)window.__visualTest={...visual,eye:camera.eye.slice(),fov:camera.fov,visible,phaseIndex};const b=basis(); if(ready) requestSort(now,b); const bands=window.roomMusic?.sample?.()||[0,0,0,0];
  const active=!paused&&(visual.shape>.001||$('autoPhases').checked||ranges.filter(k=>k!=='speed').some(k=>Number($(k).value)>0)||(!reduce&&bands.some(x=>x>.004))||travelPulse>.001);
  const visualKey=JSON.stringify([...camera.eye.map(x=>Math.round(x*1500)),Math.round(camera.yaw*1500),Math.round(camera.pitch*1500),Math.round(camera.fov*20),...ranges.map(k=>$(k).value),paused,$('sh').checked,$('clean').checked,$('showTV').checked,$('testTV').checked,...['tvX','tvY','tvZ','tvSize'].map(k=>$(k).value),window.roomMusic?.track?.title,window.roomMusic?.track?.source,cv.width,cv.height]);
  const moving=visualKey!==lastVisualKey;
  if(ready&&(frameDirty||moving||active||tvDirty)&&(now-lastDraw>(active?14:20))){ lastDraw=now; frameDirty=false; lastVisualKey=visualKey; draw(now,b,bands,travelPulse); }
  if(now-lastReport>1800){ lastReport=now; $('renderStatus').textContent=ready?`${visible.toLocaleString()} visible splats · ${Math.round(1000/frameMean)} fps (approx.)`:''; if(ready&&!test&&$('quality').value==='auto'&&(active||moving)&&frameMean>42&&budget>300000){ budget=Math.max(300000,Math.floor(budget*.88)); resScale=Math.max(.68,resScale*.93); resize(); sortDirty=true; } }
}

async function start(){
  try{
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:test}); if(!gl) throw Error('WebGL2 is unavailable.');
    program=link(vs,fs); tvProgram=link(tvVS,tvFS);
    vao=gl.createVertexArray(); gl.bindVertexArray(vao); idBuffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,0); gl.vertexAttribDivisor(0,1);
    tvVao=gl.createVertexArray(); gl.bindVertexArray(tvVao); tvBuffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,tvBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12); gl.bindVertexArray(null);
    tvTexture=gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,tvTexture); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,640,360,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    quality();
    const manifest=await fetch('assets/manifest.json?v=39').then(r=>{ if(!r.ok) throw Error('Scene manifest missing.'); return r.json(); });
    worker=new Worker('worker.js?v=39'); worker.onerror=e=>fail(e.message); worker.onmessage=e=>{ try{ const m=e.data; if(m.type==='progress'){ $('progress').value=m.value; $('loadText').textContent=m.text; } if(m.type==='data') initData(m); if(m.type==='sort') uploadSort(m); if(m.type==='error') fail(m.error); } catch(err){ fail(err); } };
    worker.postMessage({type:'load',files:manifest.files.map(f=>({file:new URL('assets/'+f.file+'?v='+f.sha256.slice(0,12),location.href).href,group:f.group}))});
    cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); fail('Graphics context lost. Reload with a lower quality setting.'); });
    requestAnimationFrame(loop);
  }catch(e){ fail(e); }
}
start();
