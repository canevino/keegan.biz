import {renderLoadMode,setRenderLoadMode} from '../engine/root-quality.mjs?v=solstice36';
import {objectNames,loadObject} from './objects.mjs?v=solstice36';
import {garden,knit} from './materials.mjs?v=solstice36';
import {cameraAt} from './camera-contract.mjs?v=solstice22';
import {roomLooks} from '../engine/lighting.js?v=solstice11';
const $=s=>document.getElementById(s),menu=$('scene'),seek=$('seek'),light=$('light'),note=$('note'),c=$('canvas'),g=c.getContext('2d');
const names={midnight:'Midnight',nye:'Full countdown',stitch:'Stitch · room',tapestry:'Tapestry · standalone','room-tapestry':'Room → tapestry','ball-tapestry':'Ball → tapestry',hand:'Hand',room:'Room · orbit',lighting:'Room · lighting',panel:'Embroidered panel',telegraph:'Telegraph',orchid:'Orchid',chair:'Chair',vase:'Porcelain beaker',shell:'Shell',coral:'Coral',fossil:'Fossil',refrigerator:'Refrigerator',mansion:'Carnegie Mansion',berlin:'Berlin factory hall',headlamp:'Locomotive headlamp',church:'Prague church entry',jar:'Medieval glazed jar',interior:'Ruined building interior',hammer:'Steam hammer',wall:'Medieval masonry wall',stump:'Woodland stump',tower:'Hexenturm tower interior',coat:'Pieniny sukmana coat'};
for(const [key,label] of Object.entries(names))menu.add(new Option(label,key));
const params=new URLSearchParams(location.search),key=params.get('scene'),name=Object.hasOwn(names,key)?key:'midnight';
const berlinInterior=name==='berlin'&&params.getAll('interiorView').length===1&&params.get('interiorView')==='1';
const towerInterior=name==='tower'&&params.getAll('interiorView').length<=1&&params.get('interiorView')!=='0';
const mansionInterior=name==='mansion'&&params.getAll('interiorPassage').length===1&&params.get('interiorPassage')==='1';menu.value=name;document.title=(mansionInterior?'Carnegie Mansion · interior':berlinInterior?'Berlin factory hall · interior':towerInterior?'Hexenturm tower · interior':name==='tower'?'Hexenturm tower · section':names[name])+' | Splat';
const go=id=>{const url=new URL(location.href);url.searchParams.set('scene',id);if(id!=='mansion')url.searchParams.delete('interiorPassage');if(id!=='berlin'&&id!=='tower')url.searchParams.delete('interiorView');location.href=url};
menu.onchange=()=>go(menu.value);$('next').onclick=()=>go(menu.options[(menu.selectedIndex+1)%menu.length].value);
$('full').onclick=()=>(document.fullscreenElement||document.webkitFullscreenElement)?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document):(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement);
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true;
c.onclick=()=>{if(!$('rehearse').hidden)return;document.body.classList.toggle('clean')};
const nye=['midnight','nye'].includes(name),sourceTapestry=['room-tapestry','ball-tapestry'].includes(name),duration=sourceTapestry?38:name==='tapestry'?64:['room','lighting','stitch'].includes(name)?60:26;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches||name==='lighting',time=sourceTapestry?0:name==='lighting'?26:paused?6:0,dirty=true;
function toggle(){if(mansionInterior&&paused&&time>=duration){time=0;dirty=true}paused=!paused;$('pause').textContent=paused?'Play':'Pause'}
$('pause').textContent=paused?'Play':'Pause';$('pause').onclick=toggle;seek.max=duration;
seek.oninput=()=>{time=+seek.value;dirty=true};
window.onresize=()=>dirty=true;
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('clean');if(e.code==='Space'&&!nye&&e.target===document.body){e.preventDefault();toggle()}});
async function setup(){
 if(nye){
  const load=$('renderLoad');load.hidden=false;load.value=renderLoadMode(params);load.onchange=()=>{history.replaceState(null,'',setRenderLoadMode(load.value));note.textContent=load.value==='reduced'?'Reduced: smaller buffers and legacy room.':'High-detail room preferred.';};
  for(const id of ['pause','seek','elapsed','next'])$(id).hidden=true;
  const {install}=await import('./player.mjs?v=solstice36');
  const [{yearTargetCells},{makeJerseyAtlas},{yearPalette}]=await Promise.all([import('./numerals.mjs?v=solstice33'),import('../nye-preview/jersey-atlas.js'),import('../nye-preview/night-palette.mjs')]);
  function poster(){
   const w=c.width=Math.max(420,Math.min(1440,innerWidth)),h=c.height=Math.max(340,Math.round(w*innerHeight/innerWidth));
   const chart=yearTargetCells(w,h,'archivo-black',2027,Math.min(w/95,h/60),.49),a=makeJerseyAtlas(chart.pitch,yearPalette('midnight'),()=>document.createElement('canvas'));
   g.fillStyle='#101b30';g.fillRect(0,0,w,h);
   for(const cell of chart.cells.slice().reverse())g.drawImage(a.canvas,1+cell.variant*a.stride,1+cell.role*a.stride,a.tileWidth,a.tileWidth,cell.left,cell.top,a.tileWidth,a.tileWidth)
  }
  poster();window.onresize=poster;
  const visualOnly=params.getAll('visualOnly').length===1&&params.get('visualOnly')==='1';
  const player=install({rehearsalOnly:true,startAtMidnight:name==='midnight',visualOnly});
  $('rehearse').textContent=visualOnly?(name==='nye'?'Start silent countdown':'Play midnight silently'):(name==='nye'?'Start 60-second countdown':'Play midnight with sound');$('rehearse').hidden=false;
  note.textContent='';const tick=now=>{if(!document.hidden)player.intercept(now,false);requestAnimationFrame(tick)};requestAnimationFrame(tick);
  return
 }
 let draw,phaseAt=null;
 if(sourceTapestry){const {createTapestryRehearsal,tapestryPhase}=await import('./tapestry-rehearsal.mjs?v=solstice36');draw=await createTapestryRehearsal(name==='room-tapestry'?'room':'ball');phaseAt=tapestryPhase;}
 else if(objectNames.includes(name))draw=await loadObject(name,{interiorPassage:mansionInterior});
 else if(name==='hand'){const hand=await (await import('./hand.mjs?v=solstice36')).loadHand();draw=t=>hand.draw(t)}
 else if(name==='tapestry')draw=await garden();
 else{
  const {scan}=await import('./scan.mjs?v=solstice36'),requestFine=name==='room'&&renderLoadMode(params)!=='reduced'&&params.get('safe')!=='1';
  let render=await scan('room',{fineRoom:requestFine,density:[1,2,3].includes(+params.get('roomDensity'))?+params.get('roomDensity'):null,reducedRoomCulling:renderLoadMode(params)==='reduced'||params.get('safe')==='1'}),recovering=false,lastFrame=null;
  const stitch=name==='stitch'?await knit():null;
  if(requestFine){const badge=$('roomQuality');badge.hidden=false;badge.textContent=render.gaussian?'High detail · V39':'Legacy source';badge.title=render.gaussian?render.sourceRows.toLocaleString()+' original rows '+(render.sourceStep===1?'(full density)':'(sampled)'):'Legacy source';}
  if(name==='lighting'){
   if(render.software)throw Error('The lighting comparison needs WebGL2. Choose Room · orbit for software playback.');
   light.hidden=false;light.add(new Option('Source','-1'));roomLooks.forEach((l,i)=>light.add(new Option(l.name,i)));light.onchange=()=>dirty=true
  }
  draw=(t,w,h,_,score)=>{
   const cam=cameraAt(t,w>=h?'desktop':'portrait'),scale=Math.min(1,820/Math.max(w,h));
   if(recovering)return lastFrame;
   try{
    const frame=render(Math.round(w*scale),Math.round(h*scale),cam.eye,cam.forward,60,light.hidden?-1:+light.value);
    if(!lastFrame)lastFrame=document.createElement('canvas');
    lastFrame.width=frame.width;lastFrame.height=frame.height;lastFrame.getContext('2d').drawImage(frame,0,0);
    return stitch?stitch(t,w,h,frame,score):frame;
   }catch(e){if(!lastFrame||!render.gaussian)throw e;
    recovering=true;render.dispose?.();scan('room',{fineRoom:false,reducedRoomCulling:true}).then(next=>{render=next;recovering=false;dirty=true;$('roomQuality').textContent='Legacy source · fallback'}).catch(()=>{$('roomQuality').textContent='Holding source · retry by reload'});
    return lastFrame;
   }
  }
 }
 note.textContent='';let last=0;
 function tick(now){
  if(document.hidden){last=0;requestAnimationFrame(tick);return}
  if(dirty||(!paused&&now-last>=48)){
   if(!paused&&!dirty&&last){const next=time+Math.min(.25,(now-last)/1000);time=mansionInterior?Math.min(duration,next):next%duration;if(mansionInterior&&time>=duration){paused=true;$('pause').textContent='Replay'}}
   last=now;dirty=false;seek.value=time;$('elapsed').value=Math.floor(time)+' / '+duration+'s'+(phaseAt?' · '+phaseAt(time):'');
   const w=innerWidth,h=innerHeight,scale=Math.min(1,960/Math.max(w,h)),W=Math.round(w*scale),H=Math.round(h*scale);
   if(c.width!==W||c.height!==H){c.width=W;c.height=H}
   let image;
   try{image=draw(time,w,h,null,{pressure:.48,thread:.7,studyInterior:berlinInterior||towerInterior});}catch(e){paused=true;$('pause').textContent='Play';note.textContent=e.message;requestAnimationFrame(tick);return}
   if(!image?.width||!image.height){dirty=true;requestAnimationFrame(tick);return;}
   g.fillStyle='#0b0910';g.fillRect(0,0,W,H);
   const f=Math.min(W/image.width,H/image.height),sw=name==='hand'?image.width*f:W,sh=name==='hand'?image.height*f:H;
   g.drawImage(image,(W-sw)/2,(H-sh)/2,sw,sh);c.dataset.scene=name;if(mansionInterior){const r=draw.receipt();c.dataset.mansionInterior='source corridor';c.dataset.mansionTime=String(time);c.dataset.mansionEye=r.sourceEye.join(',');c.dataset.mansionOwned=String(r.uniqueOwnedRows);c.dataset.mansionCoverage=String(r.coverageRatio);c.dataset.mansionPhase=r.phase;}if(phaseAt){c.dataset.phase=phaseAt(time);c.dataset.tapestryTime=String(time);c.dataset.tapestrySource=name==='room-tapestry'?'V39 room':'Soccer ball';if(name==='room-tapestry'&&draw.roomQuality){const q=draw.roomQuality;c.dataset.roomQuality=q.mode;c.dataset.qualityReason=q.reason;const badge=$('roomQuality');badge.hidden=false;badge.title='V39 source: '+q.reason;badge.textContent=q.reason==='fine-runtime-recovering'?'Recovering source':q.mode==='fine'?'High detail':q.mode==='held'?'Source held':'Legacy preview';}}
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
window.addEventListener('error',e=>{note.textContent=e.message});
setup().catch(e=>{note.textContent=e.message;console.error(e)})
