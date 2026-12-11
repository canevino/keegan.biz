/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
export function openingProgress(t,hold=2.5,total=15){return ease((t-hold)/(total-hold));}
export function slew(value,target,dt,seconds=5,maxRate=.18){const delta=(target-value)*(1-Math.exp(-Math.max(0,dt)/seconds));return value+Math.max(-maxRate*dt,Math.min(maxRate*dt,delta));}
export function createPaletteTransition(seconds=20){let from=null,target=null,elapsed=seconds;const blend=(a,b,u)=>a.map((c,i)=>paletteBlend(c,b[i],u));return {update(colors,dt,moving=false){if(!target){from=colors.map(c=>c.slice());target=from.map(c=>c.slice());}const current=blend(from,target,ease(elapsed/seconds));if(moving){from=current.map((c,i)=>c.map((v,j)=>slew(v,colors[i][j],dt,5,30)));target=from.map(c=>c.slice());elapsed=seconds;return {colors:from.map(c=>c.slice()),progress:1};}if(colors.some((c,i)=>c.some((v,j)=>v!==target[i][j]))){from=current;target=colors.map(c=>c.slice());elapsed=0;}elapsed=Math.min(seconds,elapsed+Math.max(0,dt));return {colors:blend(from,target,ease(elapsed/seconds)),progress:elapsed/seconds};}};}

// First shot should continue out of the reveal, not pause and then suddenly begin.
// Keep every lane continuous, but let camera, effects, and geometry enter at different rates.
export function portraitArrival(age){const t=Math.max(0,age);return {clock:ease((t-.15)/5.8),camera:ease((t-.35)/11.5),material:ease((t-1.1)/13.5),effects:ease((t-.6)/10.5),geometry:ease((t-4.2)/14.5),scene:ease((t-6.5)/11.5)};}
// Two continuous stages keep a target switch from instantly changing visible velocity.
// Releases are slightly longer than attacks so effect families can hand off without obvious popping.
export function createEffectTransition(count=43){const inner=new Float64Array(count),out=new Float64Array(count);return {reset(values=[]){for(let i=0;i<count;i++)inner[i]=out[i]=values[i]||0;},update(values,dt,profiles,quick=false){dt=Math.max(0,Math.min(.2,dt));for(let i=0;i<count;i++){const target=clamp(values[i]||0),p=profiles[i],rising=target>inner[i],seconds=quick? .85 : (rising?Math.max(3.2,p.attack*.82):Math.max(4.4,p.release*.86));inner[i]=slew(inner[i],target,dt,seconds*.58,quick?.55:.19);out[i]=slew(out[i],inner[i],dt,seconds*.52,quick?.50:.16);}return out;}};}

export const celestialNames=['Galactic band','Constellation portrait','Layered star fields','Spiral filaments'];
export function createCelestialDirector(random=Math.random){
 let age=0,next=17+random()*17,event=null,last=-1,amount=0,wave=0,angle=0,tilt=0,mode=0,scope=[0,0],forcedKey=null;
 const zero=()=>({values:[0,0,mode,tilt],motion:[angle,0],amount:0,name:'',mode});
 const ramp=(x)=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
 function reset(){age=0;next=17+random()*17;event=null;last=-1;amount=wave=angle=tilt=mode=0;scope=[0,0];forcedKey=null;}
 return {reset,pending(){return !!event||amount>.002||age>=next;},update(dt,{allowed=false,settled=true,head=1,room=0,story={},profile={},cue=false,forced=null,forcedProgress=0,forcedScope=null,enabled=true}={}){
 dt=Math.max(0,Math.min(.2,dt));if(!enabled){event=null;amount=wave=0;return zero();}age+=dt;
 if(forced!==null){if(forcedKey!==forced){reset();forcedKey=forced;mode=forced;tilt=mode===1?.8:.50;scope=forcedScope||[head>.05?1:0,room>.05?1:0];}const target=settled?ramp(forcedProgress/.22)*ramp((1-forcedProgress)/.28):0;amount=slew(amount,target,dt,.8,.45);angle+=dt*.045;}
 else{if(forcedKey!==null){forcedKey=null;event=null;next=age+35;}
 if(event&&(!allowed||age-event.start>=event.length)){event=null;next=age+20+random()*24;}
 if(!event&&amount<.001&&allowed&&settled&&age>=next){const energy=clamp(story.energy||0),air=clamp(profile.atmospheric||0),texture=clamp(story.texture||0),impact=clamp(story.impact||0);if(random()<.68+.12*air+.08*texture+.08*(cue?1:0)+.04*impact){const weights=[1+air*1.7,head>.1?2.8:0,1+texture,1+energy+impact].map((v,i)=>v*(i===last ? .28 : 1));let pick=random()*weights.reduce((a,b)=>a+b,0);mode=weights.findIndex(v=>(pick-=v)<0);if(mode<0)mode=0;last=mode;tilt=(random()<.5?-1:1)*(.25+random()*.9);angle=random()*Math.PI*2;scope=head>.05&&room>.05?(random()<.55?[1,.0]:[.0,1]):[head>.05?1:0,room>.05?1:0];event={start:age,length:25+random()*19,peak:mode===1?.89:.94+random()*.06,rate:(random()<.5?-1:1)*(.025+.055*energy)};}else next=age+4+random()*7;}
 const t=event?age-event.start:0,target=event?event.peak*ramp(t/5)*ramp((event.length-t)/7):0;amount=slew(amount,target,dt,event ? .85 : 1.1,.33);if(event||amount>.001)angle+=dt*(event?.rate||.025);}
 if(amount<.0008&&!event&&forced===null)amount=0;
 const impulse=clamp(Math.max(story.beat||0,(story.impactGeometry||0)*1.2));wave=slew(wave,amount>0?impulse:0,dt,impulse>wave ? .07 : .55,8);
 return {values:[amount*scope[0],amount*scope[1],mode,tilt],motion:[angle,wave],amount,name:amount>.002?celestialNames[mode]:'',mode};
 }};
}

// Separate image-space lanes, retaining the full original effect deck in global mode.
export const subjectEffectIndices=[6,9,29,24,11,25,4,30,16,17,18,33];
export function createSubjectEffects(random=Math.random){
 let age=0,next=10,until=0,scope='',gain=0,last='';
 function reset(){age=0;next=10;until=0;scope=last='';gain=0;}
 return {reset,update(dt,{allowed=false,weights=[],story={},cue=false,forced='',directed=null,performance=17}={}){
   dt=clamp(dt,0,.2);age+=dt;
   const enabled=allowed&&(performance<(gain>.1?53:43)||!!forced);
   if(enabled&&(forced||directed)){
     scope=forced||directed.target;until=age+dt;next=age+8;
   }else if(enabled&&age>=next&&age>=until&&gain<.012){
     if(cue||random()<.55){const h=(.55+.55*(story.voice||0))*(last==='head'?.48:1);
       const r=(.55+.55*(story.space||0))*(last==='room'?.48:1);
       scope=random()*(h+r)<h?'head':'room';last=scope;until=age+12+random()*17;next=until+10+random()*14;
     }else next=age+5+random()*8;
   }
   const target=enabled&&(forced||directed||age<until)?1:0;
   gain=slew(gain,target,dt,target>gain?1.4:2,.6);
   if(gain<.002&&!target)scope='';
   const h=new Float32Array(12),r=new Float32Array(12),result={head:h,room:r,global:null,scope,gain,active:false,temporal:false};
   if(!scope||gain<.002)return result;
   const lane=scope==='head'?h:r;
   for(let i=0;i<subjectEffectIndices.length;i++){
     const k=subjectEffectIndices[i];
     lane[i]=clamp((forced?([.52,.38,.35,.26,.25,.15,.0,.14,.36,.0,.0,.0][i]):weights[k]||0)*gain);
   }
   if(!lane.some(v=>v>.003))return result;
   const global=Float32Array.from(weights);
   if(directed||forced){for(let i=0;i<global.length;i++)global[i]*=1-gain;}
   else for(const k of subjectEffectIndices)global[k]*=1-gain;
   result.global=global;result.active=true;result.temporal=lane[8]>.003||lane[9]>.003;
   return result;
 }};
}

// Perceptual palette interpolation: preserve hue through saturated transitions;
// interpolate through neutral in OKLab when either endpoint is near gray.
const linear=x=>{x=clamp(x/255);return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const gamma=x=>255*(x<=.0031308?12.92*x:1.055*Math.max(0,x)**(1/2.4)-.055);
function lab(c){const [r,g,b]=c.map(linear),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.7936177850*m-.0040720468*s,1.9779984951*l-2.4285922050*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s];}
function rgbLinear([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.2914855480*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s];}
export function paletteBlend(a,b,u){u=clamp(u);if(u===0)return a.slice();if(u===1)return b.slice();const A=lab(a),B=lab(b),mix=(x,y)=>x+(y-x)*u,L=mix(A[0],B[0]),ca=Math.hypot(A[1],A[2]),cb=Math.hypot(B[1],B[2]);let x=mix(A[1],B[1]),y=mix(A[2],B[2]);if(Math.min(ca,cb)>.045){const h0=Math.atan2(A[2],A[1]),h1=Math.atan2(B[2],B[1]),h=h0+u*Math.atan2(Math.sin(h1-h0),Math.cos(h1-h0)),c=mix(ca,cb);x=c*Math.cos(h);y=c*Math.sin(h);}let rgb=rgbLinear([L,x,y]);if(rgb.some(v=>v<0||v>1)){let lo=0,hi=1;for(let k=0;k<13;k++){const f=(lo+hi)/2;rgb=rgbLinear([L,x*f,y*f]);if(rgb.every(v=>v>=0&&v<=1))lo=f;else hi=f;}rgb=rgbLinear([L,x*lo,y*lo]);}return rgb.map(v=>gamma(clamp(v)));}

// A sustained lighting composition with a separate, fast musical accent lane.
// Only actual music / guided tests can initiate an eye-light event.
export const lightingLooks=['Low practical','Window wash','Side pools','Silhouette','Full relight'];
export function createLightingDirector(random=Math.random){
 const neutral=[1,1,1,0],looks=[[.72,.64,.22,0],[.98,1.45,.62,.08],[1.40,.70,.42,.08],[.58,1.12,.12,.12],[1.40,1.48,1.0,.26]];
 let age=0,chosen=0,next=12+random()*10,history=[],value=neutral.slice(),accent=0,eye=0,eyeUntil=0,eyeNext=15+random()*18,eyeRole=0,role=0,eyeLevel=0;
 function reset(){age=0;chosen=0;next=12+random()*10;history=[];value=neutral.slice();accent=eye=eyeUntil=0;eyeNext=15+random()*18;eyeRole=role=eyeLevel=0;}
 return {reset,update(dt,{enabled=true,active=false,opening=false,locked=false,head=1,story={},profile={},cue=false,forced=null,forceEyes=false}={}){dt=Math.max(0,Math.min(.2,dt));age+=dt;const energy=clamp(story.energy||0),impact=clamp(story.impactLight||0),beat=clamp(story.beat||0),air=clamp(profile.atmospheric||0),dark=clamp(profile.darkness||0);if(enabled&&!opening&&!locked&&forced===null&&age>=next&&(cue||age>=next+6)){const weights=[1+dark*2,1+air*1.4,1+energy,1+dark, .55+energy*1.6+impact*2].map((w,k)=>w*(k===chosen?.18:history.includes(k)?.52:1));let r=random()*weights.reduce((a,b)=>a+b,0);const k=weights.findIndex(w=>(r-=w)<0);chosen=k<0?0:k;history.push(chosen);if(history.length>3)history.shift();next=age+12+random()*23;}
 const target=enabled&&!opening?looks[forced===null?chosen:Math.max(0,Math.min(4,forced))]:neutral;value=value.map((v,i)=>slew(v,target[i],dt,3.0,.32));
 const a=enabled&&active&&!opening?clamp(.28*beat+.92*impact):0;accent=slew(accent,a,dt,a>accent?.11:.85,5);
 if(enabled&&active&&!opening&&!locked&&head>.55&&age>=eyeNext&&(cue||impact>.38||energy>.62&&beat>.55)){if(random()<.48+.32*impact){eyeUntil=age+10+random()*18;eyeNext=eyeUntil+54+random()*38;eyeRole=Math.floor(random()*3)/2;eyeLevel=.60+.30*energy;}else eyeNext=age+6+random()*9;}
 const e=enabled&&!opening&&head>.05&&(forceEyes||active&&!locked&&age<eyeUntil)?(forceEyes?.85:eyeLevel):0;eye=slew(eye,e,dt,e>eye?3.2:3.5,.20);role=slew(role,eyeRole,dt,2.2,.28);
 return {values:[...value.slice(0,3),Math.min(1,value[3]+accent*.72)],eye,eyeRole:role,name:lightingLooks[forced===null?chosen:forced]||lightingLooks[0],accent};}};
}
