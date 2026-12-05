import * as THREE from 'three';
import {SparkRenderer,SplatMesh,dyno} from '@sparkjsdev/spark';
const $=id=>document.getElementById(id),stage=$('stage'),loading=$('loading');
const ids=['pull','fade','wave','shimmer','warmth','speed','response'];
const read=id=>Number($(id).value)/100;
for(const id of ids){const el=$(id);el.addEventListener('input',()=>el.parentElement.querySelector('output').value=el.value);}
const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('input'));};
const presets={still:[0,0,0,0,0],ambient:[8,3,12,9,5],dissolve:[32,22,15,18,5],wave:[8,6,65,18,10],storm:[45,24,55,42,18]};
for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>{presets[b.dataset.preset].forEach((v,i)=>set(ids[i],v));$('cycle').checked=['ambient','dissolve','storm'].includes(b.dataset.preset);paused=false;$('pauseEffects').textContent='pause effects';};
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(paused){$('drift').checked=false;$('pauseEffects').textContent='resume effects';}
$('pauseEffects').onclick=()=>{paused=!paused;$('pauseEffects').textContent=paused?'resume effects':'pause effects';};
$('panelToggle').onclick=()=>{const p=$('panel');p.hidden=!p.hidden;$('panelToggle').setAttribute('aria-expanded',String(!p.hidden));};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){console.warn(e);}};
$('tvReset').onclick=()=>{for(const [id,v] of [['tvX',0],['tvY',0],['tvSize',100]])$(id).value=v;};
// Map the four corners of the measured screen onto the viewport using a projective transform.
function projective(pts,w,h){const [a,b,c,d]=pts;const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;const den=dx1*dy2-dx2*dy1;if(Math.abs(den)<1e-7)return null;const g=(dx3*dy2-dx2*dy3)/den,k=(dx1*dy3-dx3*dy1)/den;return `matrix3d(${(b.x-a.x+g*b.x)/w},${(b.y-a.y+g*b.y)/w},0,${g/w},${(d.x-a.x+k*d.x)/h},${(d.y-a.y+k*d.y)/h},0,${k/h},0,0,1,0,${a.x},${a.y},0,1)`;}
async function start(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x171713);
 const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.025,80);
 const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});stage.appendChild(renderer.domElement);
 const spark=new SparkRenderer({renderer});scene.add(spark);
 // Source coordinates (x,y,z) become (x,z,-y). Sofa is at source y~0.4; TV at y~-2.25.
 const base=new THREE.Vector3(-.78,1.35,-.48),target=new THREE.Vector3(-.765,1.32,2.25);
 const homeYaw=Math.atan2(target.x-base.x,target.z-base.z),homePitch=Math.atan2(target.y-base.y,Math.hypot(target.x-base.x,target.z-base.z));
 let yaw=homeYaw,pitch=homePitch,wantYaw=yaw,wantPitch=pitch,turnStart=null,turnSide=1,lastInteraction=performance.now();
 function reset(){yaw=wantYaw=homeYaw;pitch=wantPitch=homePitch;turnStart=null;lastInteraction=performance.now();camera.fov=60;camera.updateProjectionMatrix();}reset();$('homeView').onclick=reset;
 function turn(now){turnStart=now;turnSide*=-1;lastInteraction=now;} $('lookBack').onclick=()=>turn(performance.now());
 let drag=null;const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);turnStart=null;lastInteraction=performance.now();});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;wantYaw-=(e.clientX-drag.x)*.004;wantPitch=Math.max(-1.2,Math.min(1.2,wantPitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;lastInteraction=performance.now();});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();camera.fov=Math.max(30,Math.min(85,camera.fov+e.deltaY*.035));camera.updateProjectionMatrix();lastInteraction=performance.now();},{passive:false});
 const resize=()=>{renderer.setPixelRatio($('low').checked?.65:Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);$('low').onchange=resize;
 const uniforms={};for(const k of ['t','pull','fade','wave','shimmer','warmth','bass','mid','treble'])uniforms[k]=dyno.dynoFloat(0);
 // GPU operations are applied to the original splat, never cumulatively.
 const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>({gsplat:new dyno.Dyno({inTypes:{gsplat:dyno.Gsplat,...Object.fromEntries(Object.keys(uniforms).map(k=>[k,'float']))},outTypes:{gsplat:dyno.Gsplat},inputs:{gsplat,...uniforms},statements:({inputs:i,outputs:o})=>dyno.unindentLines(`
 ${o.gsplat} = ${i.gsplat};
 vec3 p = ${i.gsplat}.center;
 vec3 d = p - vec3(-0.78, 1.35, -0.48);
 float r = length(d);
 vec3 direction = d / max(r, 0.001);
 vec3 rnd = fract(sin(p * vec3(127.1, 311.7, 74.7) + p.yzx * 49.1) * 43758.5453) - 0.5;
 float mask = smoothstep(0.65,1.35,length(p-vec3(-0.765,1.32,2.25)));
 float pullAmt = ${i.pull} * mask;
 float waveAmt = ${i.wave} * mask;
 float shimmerAmt = ${i.shimmer} * mask;
 float t = ${i.t};
 ${o.gsplat}.center += direction * (pullAmt * (0.25 + 0.8 * min(r,3.0)) + ${i.bass} * 0.12 * mask) + rnd * pullAmt * 1.2;
 ${o.gsplat}.center += waveAmt * 0.20 * vec3(sin(p.y*3.0+t),sin(p.z*2.2-t*0.7),cos(p.x*2.6+t*0.8));
 ${o.gsplat}.center += (shimmerAmt*0.06 + ${i.treble}*0.04*mask) * rnd * sin(t*3.0+r*9.0);
 float dissolve = clamp((${i.fade} + ${i.mid}*0.13)*mask,0.0,1.0);
 ${o.gsplat}.rgba.a *= 1.0-dissolve;
 ${o.gsplat}.scales *= max(0.10,1.0-0.72*dissolve-0.22*pullAmt+${i.bass}*0.12);
 ${o.gsplat}.rgba.rgb = clamp(${o.gsplat}.rgba.rgb * (vec3(1.0) + ${i.warmth}*vec3(0.15,0.025,-0.18) + mask*pullAmt*0.16*vec3(sin(t+p.x*2.0),cos(t*0.8+p.y),sin(t*0.7+p.z)) + ${i.treble}*0.08),0.0,1.0);
 `)}).outputs.gsplat}));

 const meshes=[];let exterior;
 async function load(file,visible=true){const mesh=new SplatMesh({url:new URL('assets/'+file,location.href).href,worldModifiers:[modifier],raycastable:false});mesh.rotation.x=-Math.PI/2;mesh.visible=visible;scene.add(mesh);await mesh.initialized;meshes.push(mesh);return mesh;}
 const manifest=await fetch('assets/manifest.json').then(r=>{if(!r.ok)throw new Error('Scene manifest missing');return r.json();});
 let count=0;for(const f of manifest.files.filter(f=>f.file.startsWith('room-'))){loading.textContent=`Loading room ${++count} of 3…`;await load(f.file);}
 loading.hidden=true;
 $('exterior').onchange=async()=>{if(exterior){exterior.visible=$('exterior').checked;return;}if(!$('exterior').checked)return;$('exterior').disabled=true;try{exterior=await load('exterior.spz');exterior.visible=$('exterior').checked;}catch(e){$('exterior').checked=false;console.error(e);}finally{$('exterior').disabled=false;}};
 const look=new THREE.Vector3(),tv=$('tv');
 function placeTV(){if(!window.splatTrack||!$('showTV').checked){tv.hidden=true;return;}const scale=read('tvSize'),ox=read('tvX')*.4,oy=read('tvY')*.4;
 // TV screen samples: source x -1.145..-.385, z 1.076..1.562, y -2.266..-2.243.
 const cx=-.765+ox,cy=1.319+oy,hw=.38*scale,hh=.214*scale,depth=2.23;
 // Facing +Z from the sofa, positive X is the left side of the screen.
 const corners=[[cx+hw,cy+hh],[cx-hw,cy+hh],[cx-hw,cy-hh],[cx+hw,cy-hh]].map(([x,y])=>new THREE.Vector3(x,y,depth+(x-cx)*-.021));
 const points=[];for(const p of corners){const v=p.clone().applyMatrix4(camera.matrixWorldInverse);if(v.z>=-.08){tv.hidden=true;return;}p.project(camera);points.push({x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2});}const w=Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),h=Math.hypot(points[3].x-points[0].x,points[3].y-points[0].y);if(w<35||h<15||points.every(p=>p.x<0)||points.every(p=>p.x>innerWidth)||points.every(p=>p.y<0)||points.every(p=>p.y>innerHeight)){tv.hidden=true;return;}const left=Math.max(points[0].x,points[3].x),right=Math.min(points[1].x,points[2].x),top=Math.max(points[0].y,points[1].y),bottom=Math.min(points[2].y,points[3].y);const fit=Math.min((right-left)/640,(bottom-top)/360);if(fit<.10){tv.hidden=true;return;}const px=(left+right-640*fit)/2,py=(top+bottom-360*fit)/2;tv.style.transform=`translate(${px}px,${py}px) scale(${fit})`;tv.hidden=false;
 }
 let last=performance.now(),phase=0,lastUpdate=0,prev=null;
 renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;if(!paused)phase+=dt*(.18+read('speed')*1.3);
 if(!paused&&$('drift').checked&&!drag&&turnStart===null&&now-lastInteraction>26000)turn(now);
 if(turnStart!==null){const u=(now-turnStart)/12500;if(u>=1){turnStart=null;wantYaw=homeYaw;wantPitch=homePitch;lastInteraction=now;}else{const f=Math.sin(Math.PI*u)**2;wantYaw=homeYaw+turnSide*2.55*f;wantPitch=homePitch+.12*Math.sin(2*Math.PI*u);}}
 yaw+=(wantYaw-yaw)*Math.min(1,dt*6);pitch+=(wantPitch-pitch)*Math.min(1,dt*6);
 camera.position.copy(base);look.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));camera.lookAt(base.clone().add(look));camera.updateMatrixWorld();
 const [bass,mid,treble]=paused?[0,0,0]:window.roomAudio?.()||[0,0,0];const cycle=!paused&&$('cycle').checked?((1-Math.cos(phase*.42))/2)**3:0;
 const vals=paused?{t:phase,pull:0,fade:0,wave:0,shimmer:0,warmth:0,bass:0,mid:0,treble:0}:{t:phase,pull:Math.min(1,read('pull')+cycle*.48),fade:Math.min(.92,read('fade')+cycle*.32),wave:read('wave')+mid*.15,shimmer:read('shimmer'),warmth:read('warmth'),bass,mid,treble};
 const animated=vals.wave>0||vals.shimmer>0||vals.pull>0;const changed=!prev||Object.keys(vals).some(k=>(k!=='t'||animated)&&Math.abs(vals[k]-prev[k])>.001);
 if(changed&&now-lastUpdate>75){for(const k of Object.keys(vals))uniforms[k].value=vals[k];for(const m of meshes)if(m.visible)m.updateVersion();prev=vals;lastUpdate=now;}
 renderer.render(scene,camera);placeTV();});
}
start().catch(e=>{console.error(e);loading.hidden=false;loading.textContent='Could not load the room. '+e.message;});
