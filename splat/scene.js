import * as THREE from 'three';
import {SparkRenderer,SplatMesh,dyno} from '@sparkjsdev/spark';
const $=id=>document.getElementById(id),stage=$('stage'),loading=$('loading');
const ids=['pull','fade','wave','shimmer','warmth','lights','speed','response'];
const read=id=>Number($(id).value)/100;
for(const id of ids){const el=$(id);el.addEventListener('input',()=>el.parentElement.querySelector('output').value=el.value);}
const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('input'));};
const presets={still:[0,0,0,0,0,0],ambient:[0,0,10,5,32,45],dissolve:[33,12,12,10,45,65],wave:[10,0,62,12,54,55],storm:[72,25,56,34,70,80]};
for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>{presets[b.dataset.preset].forEach((v,i)=>set(ids[i],v));$('cycle').checked=['ambient','dissolve','storm'].includes(b.dataset.preset);$('drift').checked=b.dataset.preset!=='still';phaseReset=true;paused=b.dataset.preset==='still';$('pauseEffects').textContent=paused?'resume effects':'pause effects';};
let phaseReset=false;let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(paused){$('drift').checked=false;$('pauseEffects').textContent='resume effects';}
$('pauseEffects').onclick=()=>{paused=!paused;phaseReset=true;$('pauseEffects').textContent=paused?'resume effects':'pause effects';};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){console.warn(e);}};
$('tvReset').onclick=()=>{for(const [id,v] of [['tvX',0],['tvY',0],['tvSize',100]])$(id).value=v;};
// Map the four corners of the measured screen onto the viewport using a projective transform.
function projective(pts,w,h){const [a,b,c,d]=pts;const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;const den=dx1*dy2-dx2*dy1;if(Math.abs(den)<1e-7)return null;const g=(dx3*dy2-dx2*dy3)/den,k=(dx1*dy3-dx3*dy1)/den;return `matrix3d(${(b.x-a.x+g*b.x)/w},${(b.y-a.y+g*b.y)/w},0,${g/w},${(d.x-a.x+k*d.x)/h},${(d.y-a.y+k*d.y)/h},0,${k/h},0,0,1,0,${a.x},${a.y},0,1)`;}
async function start(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x171713);
 const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.025,80);
 const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});stage.appendChild(renderer.domElement);
 const spark=new SparkRenderer({renderer});scene.add(spark);
 // Source coordinates (x,y,z) become (x,z,-y). Sofa is at source y~0.4; TV at y~-2.25.
 const base=new THREE.Vector3(-.78,1.35,-.48),target=new THREE.Vector3(-.765,1.32,2.25);
 const homeYaw=Math.atan2(target.x-base.x,target.z-base.z),homePitch=Math.atan2(target.y-base.y,Math.hypot(target.x-base.x,target.z-base.z));
 let yaw=homeYaw,pitch=homePitch,wantYaw=yaw,wantPitch=pitch,turnStart=null,turnSide=1,lastInteraction=performance.now();
 function reset(){yaw=wantYaw=homeYaw;pitch=wantPitch=homePitch;turnStart=null;lastInteraction=performance.now();camera.fov=54;camera.updateProjectionMatrix();}reset();$('homeView').onclick=reset;
 function turn(now){turnStart=now;turnSide*=-1;lastInteraction=now;} $('lookBack').onclick=()=>turn(performance.now());
 let drag=null;const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);turnStart=null;lastInteraction=performance.now();});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;wantYaw-=(e.clientX-drag.x)*.004;wantPitch=Math.max(-1.2,Math.min(1.2,wantPitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;lastInteraction=performance.now();});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();camera.fov=Math.max(30,Math.min(85,camera.fov+e.deltaY*.035));camera.updateProjectionMatrix();lastInteraction=performance.now();},{passive:false});
 const resize=()=>{renderer.setPixelRatio($('low').checked?.65:Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);$('low').onchange=resize;
 const uniforms={};for(const k of ['t','pull','fade','wave','shimmer','warmth','lights','bass','mid','treble'])uniforms[k]=dyno.dynoFloat(0);
 // GPU operations are applied to the original splat, never cumulatively.
 const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>({gsplat:new dyno.Dyno({inTypes:{gsplat:dyno.Gsplat,...Object.fromEntries(Object.keys(uniforms).map(k=>[k,'float']))},outTypes:{gsplat:dyno.Gsplat},inputs:{gsplat,...uniforms},statements:({inputs:i,outputs:o})=>dyno.unindentLines(`
 ${o.gsplat} = ${i.gsplat};
 vec3 p = ${i.gsplat}.center;
 float t = ${i.t};
 // World-space source positions measured in V33. Keep ONLY the TV plane stable.
 vec3 tv = abs(p-vec3(-0.765,1.322,2.253));
 float screen = (1.0-smoothstep(0.37,0.43,tv.x))*(1.0-smoothstep(0.23,0.29,tv.y))*(1.0-smoothstep(0.035,0.085,tv.z));
 float mask = 1.0-screen;
 vec3 d = p-vec3(-0.72,1.28,0.95);
 float r=length(d);
 vec3 direction = d/max(r,0.001);
 // Coherent spatial waves and small grain, rather than independent white noise.
 vec3 cell=floor(p*13.0);
 vec3 rnd=fract(sin(cell*vec3(127.1,311.7,74.7)+cell.yzx*49.1)*43758.5453)-0.5;
 float pull=clamp(${i.pull}+${i.bass}*0.58,0.0,1.0);
 float front=0.22+pull*3.9;
 float release=(1.0-smoothstep(front-0.45,front+0.5,r))*mask;
 float amount=release*pull;
 vec3 swirl=vec3(-d.z,0.25*sin(p.x*2.0+t),d.x)/max(r,0.45);
 ${o.gsplat}.center += amount*(direction*(0.12+0.95*pull)+swirl*(0.15+0.45*pull)+rnd*0.35*pull);
 float wave=(${i.wave}+${i.mid}*0.45)*mask;
 float ribbon=sin(p.y*4.0+p.z*2.1-t*1.5);
 ${o.gsplat}.center += wave*0.11*vec3(ribbon,0.65*sin(p.x*3.5+p.z*1.9+t),cos(p.x*2.4-p.y*2.0+t*1.2));
 ${o.gsplat}.center += rnd*mask*(${i.shimmer}*0.018+${i.treble}*0.055)*sin(t*5.0+r*7.0);
 float fade=clamp(${i.fade},0.0,1.0)*mask;
 float dissolve=clamp(fade*(0.3+0.7*release)+amount*0.38,0.0,0.88);
 ${o.gsplat}.rgba.a *= 1.0-dissolve;
 ${o.gsplat}.scales *= max(0.26,1.0-amount*0.48-fade*0.22);
 // Local emissive-looking pools: ribbed shade, torchiere, chandelier.
 float l1=exp(-dot(p-vec3(1.08,1.56,2.58),p-vec3(1.08,1.56,2.58))*1.8);
 float l2=exp(-dot(p-vec3(-2.49,1.87,1.72),p-vec3(-2.49,1.87,1.72))*2.0);
 float l3=exp(-dot(p-vec3(-0.68,2.43,0.74),p-vec3(-0.68,2.43,0.74))*2.5);
 float lighting=clamp(${i.lights}*(0.75+0.25*sin(t*0.55))+${i.bass}*0.7+${i.treble}*0.3,0.0,1.0);
 vec3 c=${o.gsplat}.rgba.rgb;
 float lum=dot(c,vec3(0.2126,0.7152,0.0722));
 float grade=${i.warmth}*mask;
 // Violet shadows, amber highlights, and slowly drifting blue/rose light.
 vec3 graded=mix(c,vec3(lum)*vec3(0.84,0.84,1.14),0.28*(1.0-lum));
 graded*=mix(vec3(0.66,0.73,0.94),vec3(1.13,0.98,0.80),smoothstep(0.12,0.88,lum));
 c=mix(c,graded,grade);
 vec3 rose=mix(vec3(0.95,0.30,0.20),vec3(0.60,0.26,0.94),0.5+0.5*sin(t*0.27));
 vec3 blue=mix(vec3(0.22,0.48,0.94),vec3(0.20,0.90,0.72),0.5+0.5*sin(t*0.31+1.8));
 vec3 gold=vec3(1.0,0.69,0.27);
 c+=mask*lighting*(l1*rose+l2*blue+l3*gold)*(0.12+0.52*lum);
 ${o.gsplat}.rgba.rgb=clamp(c,0.0,1.0);
 `)}).outputs.gsplat}));

 const meshes=[];let exterior;
 async function load(file,visible=true){const mesh=new SplatMesh({url:new URL('assets/'+file,location.href).href,worldModifiers:[modifier],raycastable:false});mesh.rotation.x=-Math.PI/2;mesh.visible=visible;scene.add(mesh);await mesh.initialized;meshes.push(mesh);return mesh;}
 const manifest=await fetch('assets/manifest.json').then(r=>{if(!r.ok)throw new Error('Scene manifest missing');return r.json();});
 let count=0;for(const f of manifest.files.filter(f=>f.file.startsWith('room-'))){loading.textContent=`Loading room ${++count} of 3…`;await load(f.file);}
 loading.hidden=true;
 $('exterior').onchange=async()=>{if(exterior){exterior.visible=$('exterior').checked;exterior.updateVersion();return;}if(!$('exterior').checked)return;$('exterior').disabled=true;try{exterior=await load('exterior.spz');exterior.visible=$('exterior').checked;}catch(e){$('exterior').checked=false;console.error(e);}finally{$('exterior').disabled=false;}};
 const look=new THREE.Vector3(),tv=$('tv');
 function placeTV(){
  if(!window.splatTrack||!$('showTV').checked||$('tvArt').hidden){tv.hidden=true;return;}
  const scale=read('tvSize'),ox=read('tvX')*.4,oy=read('tvY')*.4;
  const cx=-.765+ox,cy=1.322+oy,hw=.365*scale,hh=.226*scale,depth=2.234;
  if(camera.position.z>=depth-.04){tv.hidden=true;return;}
  const corners=[[cx+hw,cy+hh],[cx-hw,cy+hh],[cx-hw,cy-hh],[cx+hw,cy-hh]].map(([x,y])=>new THREE.Vector3(x,y,depth+(x-cx)*-.021));
  const points=[];for(const p of corners){const v=p.clone().applyMatrix4(camera.matrixWorldInverse);if(v.z>=-.08){tv.hidden=true;return;}p.project(camera);points.push({x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2});}
  const w=Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),h=Math.hypot(points[3].x-points[0].x,points[3].y-points[0].y);
  if(w<35||h<15||points.every(p=>p.x<0)||points.every(p=>p.x>innerWidth)||points.every(p=>p.y<0)||points.every(p=>p.y>innerHeight)){tv.hidden=true;return;}
  const transform=projective(points,640,400);if(!transform){tv.hidden=true;return;}tv.style.transform=transform;tv.hidden=false;
 }
 let last=performance.now(),phase=0,cycleTime=0,lastUpdate=0,prev=null;
 renderer.setAnimationLoop(now=>{const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;
 if(phaseReset){cycleTime=0;phaseReset=false;}if(!paused){phase+=dt*(.22+read('speed')*1.5);cycleTime+=dt*(.45+read('speed')*1.5);}
 if(!paused&&$('drift').checked&&!drag&&turnStart===null&&now-lastInteraction>48000)turn(now);
 if(turnStart!==null){const u=(now-turnStart)/28000;if(u>=1){turnStart=null;wantYaw=homeYaw;wantPitch=homePitch;lastInteraction=now;}else{const f=Math.sin(Math.PI*u)**2;wantYaw=homeYaw+turnSide*1.55*f;wantPitch=homePitch+.065*Math.sin(2*Math.PI*u);}}
 yaw+=(wantYaw-yaw)*Math.min(1,dt*3);pitch+=(wantPitch-pitch)*Math.min(1,dt*3);
 camera.position.copy(base);look.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));camera.lookAt(base.clone().add(look));camera.updateMatrixWorld();
 const [bass,mid,treble]=paused?[0,0,0]:window.roomAudio?.()||[0,0,0];
 const u=Math.max(0,cycleTime-6)%32/32;
 const cycle=!paused&&$('cycle').checked?Math.sin(Math.PI*u)**6:0;
 const vals=paused?{t:phase,pull:0,fade:0,wave:0,shimmer:0,warmth:0,lights:0,bass:0,mid:0,treble:0}:{t:phase,pull:Math.min(1,read('pull')+cycle*.72),fade:Math.min(1,read('fade')+cycle*.18),wave:read('wave'),shimmer:read('shimmer'),warmth:read('warmth'),lights:read('lights'),bass,mid,treble};
 const animated=vals.wave>0||vals.shimmer>0||vals.lights>0||vals.pull>0||bass>0||mid>0||treble>0;const changed=!prev||Object.keys(vals).some(k=>(k!=='t'||animated)&&Math.abs(vals[k]-prev[k])>.001);
 if(changed&&now-lastUpdate>40){for(const k of Object.keys(vals))uniforms[k].value=vals[k];for(const m of meshes)if(m.visible)m.updateVersion();prev=vals;lastUpdate=now;}
 renderer.render(scene,camera);placeTV();});
}
start().catch(e=>{console.error(e);loading.hidden=false;loading.textContent='Could not load the room. '+e.message;});
