import * as THREE from 'three';
import {SparkRenderer,SplatMesh,dyno} from '@sparkjsdev/spark';

const $=id=>document.getElementById(id),stage=$('stage'),loading=$('loading');
const sliderIds=['pull','fade','wave','shimmer','warmth','lights','speed','response'];
const read=id=>Number($(id).value)/100;
for(const id of sliderIds){ const el=$(id); if(el) el.addEventListener('input',()=>{ const out=el.parentElement?.querySelector('output'); if(out) out.value=el.value; }); }
const set=(id,v)=>{ $(id).value=v; $(id).dispatchEvent(new Event('input')); };

const presets={
  a:{values:[10,8,16,4,30,34],palette:0,cycle:true,drift:true},
  b:{values:[18,18,26,9,78,72],palette:1,cycle:true,drift:true},
  c:{values:[8,42,10,2,10,18],palette:2,cycle:true,drift:true},
  d:{values:[24,36,42,10,92,64],palette:3,cycle:true,drift:true}
};
let paletteMode=0,phaseReset=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,currentPreset='a';
function syncPresetButtons(){ for(const b of document.querySelectorAll('[data-preset]')) b.setAttribute('aria-pressed',String(b.dataset.preset===currentPreset)); }
function applyPreset(name){ const preset=presets[name]; if(!preset) return; currentPreset=name; paletteMode=preset.palette; ['pull','fade','wave','shimmer','warmth','lights'].forEach((id,i)=>set(id,preset.values[i])); $('cycle').checked=!!preset.cycle; $('drift').checked=!!preset.drift; phaseReset=true; syncPresetButtons(); }
for(const b of document.querySelectorAll('[data-preset]')) b.onclick=()=>applyPreset(b.dataset.preset);
applyPreset('a');
if(paused){ $('drift').checked=false; $('pauseEffects').textContent='resume effects'; }
$('pauseEffects').onclick=()=>{ paused=!paused; phaseReset=true; $('pauseEffects').textContent=paused?'resume effects':'pause effects'; };
$('full').onclick=async()=>{ try{ if(document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }catch(e){ console.warn(e); } };
$('tvReset').onclick=()=>{ for(const [id,v] of [['tvX',0],['tvY',0],['tvSize',100]]) $(id).value=v; };

function projective(pts,w,h){
  const [a,b,c,d]=pts; const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y; const den=dx1*dy2-dx2*dy1;
  if(Math.abs(den)<1e-7) return null;
  const g=(dx3*dy2-dx2*dy3)/den,k=(dx1*dy3-dx3*dy1)/den;
  return `matrix3d(${(b.x-a.x+g*b.x)/w},${(b.y-a.y+g*b.y)/w},0,${g/w},${(d.x-a.x+k*d.x)/h},${(d.y-a.y+k*d.y)/h},0,${k/h},0,0,1,0,${a.x},${a.y},0,1)`;
}

function makeModifier(uniforms,effectStrength){
  return dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>({gsplat:new dyno.Dyno({
    inTypes:{gsplat:dyno.Gsplat,...Object.fromEntries(Object.keys(uniforms).map(k=>[k,'float']))},
    outTypes:{gsplat:dyno.Gsplat},
    inputs:{gsplat,...uniforms},
    statements:({inputs:i,outputs:o})=>dyno.unindentLines(`
      ${o.gsplat} = ${i.gsplat};
      vec3 p = ${i.gsplat}.center;
      float t = ${i.t};
      float strength = ${effectStrength.toFixed(3)};

      vec3 tv = abs(p-vec3(-0.765,1.322,2.253));
      float screen = (1.0-smoothstep(0.37,0.45,tv.x))*(1.0-smoothstep(0.23,0.31,tv.y))*(1.0-smoothstep(0.03,0.10,tv.z));
      float screenGuard = screen*0.35;
      float mask = 1.0-screenGuard;

      vec3 center = vec3(-0.60,1.18,0.96);
      vec3 d = p-center;
      float r = length(d);
      vec3 dir = d/max(r,0.001);
      float centerField = exp(-dot(d*vec3(0.82,1.10,0.72),d*vec3(0.82,1.10,0.72))*0.78);
      float exteriorField = smoothstep(0.95,2.6,r);
      float roomField = clamp(centerField*1.18 + (1.0-exteriorField)*0.18, 0.0, 1.0);

      vec3 doorD = (p-vec3(1.08,1.22,0.52))*vec3(1.25,0.85,1.85);
      float portal = exp(-dot(doorD,doorD)*0.85);
      float portalRing = smoothstep(0.18,0.72,portal);

      float pull = clamp((${i.pull}+${i.bass}*0.95)*strength,0.0,1.0);
      float fade = clamp(${i.fade}*strength,0.0,1.0);
      float motion = clamp((${i.wave}+${i.mid}*0.55)*strength,0.0,1.0);
      float grain = clamp((${i.shimmer}+${i.treble}*0.70)*strength,0.0,1.0);
      float color = ${i.warmth};
      float glow = clamp(${i.lights}*(0.72+0.28*sin(t*0.38))+${i.bass}*0.55+${i.treble}*0.22,0.0,1.0);

      vec3 flow = vec3(
        sin(p.y*2.1+t*0.85)-cos(p.z*1.9-t*0.60),
        sin(p.z*1.7+t*0.72)-cos(p.x*2.3+t*0.35),
        sin(p.x*2.5-t*0.76)-cos(p.y*1.8+t*0.22)
      );
      vec3 waveDrift = normalize(flow+vec3(0.001));
      vec3 grainDrift = vec3(sin(p.x*6.1+t*1.2),cos(p.y*5.4-t*1.1),sin(p.z*6.7+t*0.7))*0.5;
      float pulse = 0.55+0.45*sin(t*0.9 + r*3.8);
      float dissolveField = clamp(roomField*(0.62+0.38*pulse),0.0,1.0);
      float amount = pull*dissolveField*mask;

      ${o.gsplat}.center += amount*(dir*(0.08+0.82*pull)+waveDrift*(0.08+0.48*motion)+grainDrift*(0.04+0.20*grain));
      ${o.gsplat}.center += motion*0.08*mask*vec3(
        sin(p.y*3.2+p.z*1.7-t*1.0),
        0.7*sin(p.x*2.6+p.z*1.1+t*0.7),
        cos(p.x*2.2-p.y*1.9+t*0.9)
      );
      ${o.gsplat}.center += portal*(0.08+0.15*motion)*vec3(-doorD.z,0.15*sin(t+doorD.y*2.0),doorD.x);

      float baseFade = fade*(0.14 + 0.50*dissolveField) + amount*0.26;
      float exteriorKeep = mix(1.0, 0.45, exteriorField)*(1.0-0.18*fade);
      float kitchenHide = portal*(0.45 + 0.45*fade);
      float alpha = (1.0-baseFade) * exteriorKeep * mix(1.0, 0.72, kitchenHide);
      alpha = mix(alpha, alpha*(1.0-0.35*(pull+fade)), screenGuard);
      ${o.gsplat}.rgba.a *= clamp(alpha,0.18,1.0);
      ${o.gsplat}.scales *= clamp(1.0 - amount*0.10 + motion*0.04*sin(t*0.6+r*5.0), 0.88, 1.15);

      float l1=exp(-dot(p-vec3(1.08,1.56,2.58),p-vec3(1.08,1.56,2.58))*1.6);
      float l2=exp(-dot(p-vec3(-2.49,1.87,1.72),p-vec3(-2.49,1.87,1.72))*1.8);
      float l3=exp(-dot(p-vec3(-0.68,2.43,0.74),p-vec3(-0.68,2.43,0.74))*2.2);
      float l4=exp(-dot(p-vec3(-2.25,0.95,1.60),p-vec3(-2.25,0.95,1.60))*2.4);

      vec3 c = ${o.gsplat}.rgba.rgb;
      float lum = dot(c,vec3(0.2126,0.7152,0.0722));
      vec3 dream = mix(c, vec3(lum), fade*0.14);
      dream *= mix(vec3(0.82,0.82,0.90), vec3(1.08,0.98,0.84), smoothstep(0.10,0.95,lum));
      vec3 vivid = dream * mix(vec3(0.82,0.70,1.10), vec3(1.10,0.92,0.70), 0.5+0.5*sin(t*0.31));
      vec3 noir = mix(vec3(lum), vec3(lum)*vec3(0.92,0.92,1.02), 0.55);
      vec3 inverted = 1.0-dream;
      float p1 = step(0.5, ${i.palette});
      float p2 = step(1.5, ${i.palette});
      float p3 = step(2.5, ${i.palette});
      float isA = 1.0-p1;
      float isB = p1*(1.0-p2);
      float isC = p2*(1.0-p3);
      float isD = p3;
      c = dream*isA + vivid*isB + noir*isC + inverted*isD;

      vec3 magenta = mix(vec3(0.72,0.12,0.95), vec3(0.35,0.65,1.0), 0.5+0.5*sin(t*0.55));
      vec3 cyan = mix(vec3(0.12,0.55,1.0), vec3(0.10,0.92,0.76), 0.5+0.5*sin(t*0.41+1.8));
      vec3 amber = vec3(1.0,0.68,0.26);
      vec3 rose = vec3(1.0,0.45,0.68);
      c += glow*(l1*amber + l2*magenta + l3*rose + l4*cyan)*(0.07+0.48*lum);
      vec3 portalColor = mix(vec3(0.04,0.04,0.08), mix(magenta, cyan, 0.5+0.5*sin(t*0.42)), 0.82);
      c = mix(c, portalColor, portal*(0.28 + 0.58*fade + 0.18*motion));
      c = mix(c, 1.0-c, isD*(0.22 + 0.42*fade));
      c = mix(c, vec3(dot(c,vec3(0.2126,0.7152,0.0722))), isC*(0.25 + 0.55*fade));
      c = mix(c, c*vec3(1.2,0.94,1.15), color*0.30);
      ${o.gsplat}.rgba.rgb = clamp(c,0.0,1.0);
    `)
  }).outputs.gsplat}));
}

async function start(){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x161411);
  const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.025,80);
  const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
  stage.appendChild(renderer.domElement);
  const spark=new SparkRenderer({renderer});
  scene.add(spark);

  const base=new THREE.Vector3(-0.78,1.35,-0.48);
  const homeTarget=new THREE.Vector3(-0.765,1.32,2.25);
  const look=new THREE.Vector3();
  const homeYaw=Math.atan2(homeTarget.x-base.x,homeTarget.z-base.z);
  const homePitch=Math.atan2(homeTarget.y-base.y,Math.hypot(homeTarget.x-base.x,homeTarget.z-base.z));
  let yaw=homeYaw,pitch=homePitch,wantYaw=yaw,wantPitch=pitch,lastInteraction=performance.now();
  let cameraOffset=new THREE.Vector3(),cameraOffsetTarget=new THREE.Vector3();
  const homeFov=54;
  let tourStart=null;
  const tour=[
    {pos:base.clone(),target:homeTarget.clone(),fov:54},
    {pos:new THREE.Vector3(-0.56,1.46,-0.26),target:new THREE.Vector3(1.04,1.22,0.58),fov:58},
    {pos:new THREE.Vector3(-0.72,1.96,-0.06),target:new THREE.Vector3(-0.66,2.36,0.82),fov:60},
    {pos:new THREE.Vector3(-0.68,1.02,-0.22),target:new THREE.Vector3(-0.36,0.92,1.24),fov:56},
    {pos:base.clone(),target:homeTarget.clone(),fov:54}
  ];

  function startTour(now){ tourStart=now; lastInteraction=now; }
  function stopTour(){ tourStart=null; cameraOffsetTarget.set(0,0,0); wantYaw=homeYaw; wantPitch=homePitch; camera.fov=homeFov; camera.updateProjectionMatrix(); }
  function reset(){ stopTour(); yaw=wantYaw=homeYaw; pitch=wantPitch=homePitch; cameraOffset.set(0,0,0); cameraOffsetTarget.set(0,0,0); lastInteraction=performance.now(); }
  $('homeView').onclick=reset;
  $('lookBack').onclick=()=>startTour(performance.now());

  let drag=null;
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY,id:e.pointerId}; canvas.setPointerCapture(e.pointerId); tourStart=null; lastInteraction=performance.now(); });
  canvas.addEventListener('pointermove',e=>{ if(!drag||drag.id!==e.pointerId) return; wantYaw-=(e.clientX-drag.x)*.004; wantPitch=Math.max(-1.2,Math.min(1.2,wantPitch+(e.clientY-drag.y)*.004)); drag.x=e.clientX; drag.y=e.clientY; lastInteraction=performance.now(); });
  for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>drag=null);
  canvas.addEventListener('wheel',e=>{ e.preventDefault(); camera.fov=Math.max(30,Math.min(85,camera.fov+e.deltaY*.035)); camera.updateProjectionMatrix(); lastInteraction=performance.now(); },{passive:false});

  const resize=()=>{ renderer.setPixelRatio($('low').checked?.65:Math.min(devicePixelRatio,1.25)); renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); };
  resize(); window.addEventListener('resize',resize); $('low').onchange=resize;

  const uniforms={};
  for(const k of ['t','pull','fade','wave','shimmer','warmth','lights','bass','mid','treble','palette']) uniforms[k]=dyno.dynoFloat(0);
  const roomModifier=makeModifier(uniforms,1.0);
  const exteriorModifier=makeModifier(uniforms,0.42);
  const meshes=[]; let exteriorMesh=null;
  async function load(file,modifier){ const mesh=new SplatMesh({url:new URL('assets/'+file,location.href).href,worldModifiers:[modifier],raycastable:false}); mesh.rotation.x=-Math.PI/2; scene.add(mesh); await mesh.initialized; meshes.push(mesh); return mesh; }

  const manifest=await fetch('assets/manifest.json').then(r=>{ if(!r.ok) throw new Error('Scene manifest missing'); return r.json(); });
  let count=0;
  for(const f of manifest.files.filter(f=>f.file.startsWith('room-'))){ loading.textContent=`Loading room ${++count} of 3…`; await load(f.file,roomModifier); }
  loading.hidden=true;

  async function toggleExterior(force){
    const on=typeof force==='boolean'?force:$('exterior').checked;
    if(exteriorMesh){ exteriorMesh.visible=on; exteriorMesh.updateVersion(); return; }
    if(!on) return;
    $('exterior').disabled=true;
    try{ exteriorMesh=await load('exterior.spz',exteriorModifier); exteriorMesh.visible=on; }
    catch(e){ $('exterior').checked=false; console.error(e); }
    finally{ $('exterior').disabled=false; }
  }
  $('exterior').onchange=()=>toggleExterior();
  if($('exterior').checked) toggleExterior(true);

  const tv=$('tv');
  function placeTV(effectValues){
    if(!window.splatTrack||!$('showTV').checked||$('tvArt').hidden){ tv.hidden=true; return; }
    const scale=read('tvSize'),ox=read('tvX')*.4,oy=read('tvY')*.4;
    const cx=-.765+ox,cy=1.322+oy,hw=.365*scale,hh=.226*scale,depth=2.234;
    if(camera.position.z>=depth-.04){ tv.hidden=true; return; }
    const corners=[[cx+hw,cy+hh],[cx-hw,cy+hh],[cx-hw,cy-hh],[cx+hw,cy-hh]].map(([x,y])=>new THREE.Vector3(x,y,depth+(x-cx)*-.021));
    const points=[];
    for(const p of corners){ const v=p.clone().applyMatrix4(camera.matrixWorldInverse); if(v.z>=-.08){ tv.hidden=true; return; } p.project(camera); points.push({x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}); }
    const w=Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),h=Math.hypot(points[3].x-points[0].x,points[3].y-points[0].y);
    if(w<35||h<15||points.every(p=>p.x<0)||points.every(p=>p.x>innerWidth)||points.every(p=>p.y<0)||points.every(p=>p.y>innerHeight)){ tv.hidden=true; return; }
    const transform=projective(points,640,400); if(!transform){ tv.hidden=true; return; }
    tv.style.transform=transform;
    const dissolve=Math.min(0.85,effectValues.fade*0.45+effectValues.pull*0.38+(effectValues.cycle||0)*0.14);
    const grayscale=paletteMode===2?0.95+effectValues.fade*0.05:0;
    const invert=paletteMode===3?0.85:0;
    const hue=paletteMode===1?` hue-rotate(${Math.round(effectValues.t*8)%360}deg) saturate(${1.35+effectValues.warmth*0.9})`:` saturate(${1+effectValues.warmth*0.65})`;
    tv.style.opacity=String(1-dissolve);
    tv.style.filter=`grayscale(${grayscale}) invert(${invert}) contrast(${1.02+effectValues.lights*0.45}) brightness(${0.96+effectValues.lights*0.18})${hue}`;
    tv.hidden=false;
  }

  let last=performance.now(),phase=0,cycleTime=0,lastUpdate=0,prev=null;
  renderer.setAnimationLoop(now=>{
    const dt=Math.max(0,Math.min((now-last)/1000,.05)); last=now;
    if(phaseReset){ cycleTime=0; phaseReset=false; }
    if(!paused){ phase+=dt*(.18+read('speed')*1.2); cycleTime+=dt*(.28+read('speed')*1.1); }

    if(!paused&&$('drift').checked&&!drag&&tourStart===null&&now-lastInteraction>56000) startTour(now);
    if(tourStart!==null){
      const elapsed=(now-tourStart)/1000, duration=40, u=Math.min(1,elapsed/duration), span=tour.length-1, scaled=u*span, index=Math.min(span-1,Math.floor(scaled)), local=scaled-index;
      const a=tour[index],b=tour[index+1],eased=local*local*(3-2*local);
      const pos=a.pos.clone().lerp(b.pos,eased), target=a.target.clone().lerp(b.target,eased), fov=a.fov+(b.fov-a.fov)*eased;
      cameraOffsetTarget.copy(pos.clone().sub(base));
      wantYaw=Math.atan2(target.x-pos.x,target.z-pos.z);
      wantPitch=Math.atan2(target.y-pos.y,Math.hypot(target.x-pos.x,target.z-pos.z));
      camera.fov += (fov-camera.fov)*Math.min(1,dt*2.6); camera.updateProjectionMatrix();
      if(u>=1){ stopTour(); lastInteraction=now; }
    } else if(!drag && $('drift').checked && !paused){
      const idle=Math.max(0,now-lastInteraction-3000)/1000;
      cameraOffsetTarget.set(Math.sin(now*0.00012)*0.02, Math.sin(now*0.00008)*0.01, Math.cos(now*0.00009)*0.015);
      wantYaw=homeYaw + Math.sin(idle*0.07)*0.06;
      wantPitch=homePitch + Math.sin(idle*0.05)*0.03;
    } else {
      cameraOffsetTarget.multiplyScalar(Math.max(0,1-dt*3));
    }

    yaw+=(wantYaw-yaw)*Math.min(1,dt*2.8);
    pitch+=(wantPitch-pitch)*Math.min(1,dt*2.8);
    cameraOffset.lerp(cameraOffsetTarget,Math.min(1,dt*2.4));

    const pos=base.clone().add(cameraOffset);
    camera.position.copy(pos);
    look.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(pos.clone().add(look));
    camera.updateMatrixWorld();

    const [bass,mid,treble]=paused?[0,0,0]:window.roomAudio?.()||[0,0,0];
    const cycle=!paused&&$('cycle').checked?(0.5+0.5*Math.sin(cycleTime*0.75))*0.55:0;
    const values=paused?{t:phase,pull:0,fade:0,wave:0,shimmer:0,warmth:0,lights:0,bass:0,mid:0,treble:0,palette:paletteMode,cycle:0}:{
      t:phase,
      pull:Math.min(1,read('pull')+cycle*0.34),
      fade:Math.min(1,read('fade')+cycle*0.18),
      wave:read('wave'),
      shimmer:read('shimmer'),
      warmth:read('warmth'),
      lights:read('lights'),
      bass,mid,treble,palette:paletteMode,cycle
    };
    const animated=values.wave>0||values.shimmer>0||values.lights>0||values.pull>0||values.fade>0||bass>0||mid>0||treble>0;
    const changed=!prev||Object.keys(values).some(k=>(k!=='t'||animated)&&Math.abs(values[k]-prev[k])>.001);
    if(changed&&now-lastUpdate>40){ for(const k of ['t','pull','fade','wave','shimmer','warmth','lights','bass','mid','treble','palette']) uniforms[k].value=values[k]; for(const m of meshes) if(m.visible!==false) m.updateVersion(); prev=values; lastUpdate=now; }
    renderer.render(scene,camera);
    placeTV(values);
  });
}

start().catch(e=>{ console.error(e); loading.hidden=false; loading.textContent='Could not load the room. '+e.message; });
