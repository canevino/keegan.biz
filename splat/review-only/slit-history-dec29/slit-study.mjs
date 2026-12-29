/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Source-only PHRO-inspired temporal strip study. No live imports, native authorization, or audio.
export const SLIT_LAYERS=8,SLIT_CADENCE=.125,SLIT_MAX_GAP=.25;
export function slitHistoryProfile(w,h){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<8||h<8||w>8192||h>8192)return null;
 const scale=Math.min(.5,512/w,320/h);
 const width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale));
 return Object.freeze({width,height,layers:SLIT_LAYERS,bytes:width*height*SLIT_LAYERS*4});
}
export function slitEnvelope(age){
 if(!Number.isFinite(age)||age<0)return 0;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return e((age-3)/5)*e((33-age)/7);
}
// The caller must first prove actual source/coverage/worker/frame identity and exclusive ownership.
// This controller cannot grant native eligibility or infer it from publicly visible state.
export function createSlitHistoryController(){
 let owner=null,serial=0,lastSeq=-1,lastTime=-Infinity,lastCapture=-Infinity,write=0,pending=null,slots=[];
 const reset=()=>{owner=null;serial++;lastSeq=-1;lastTime=lastCapture=-Infinity;write=0;pending=null;slots=[];};
 function begin(token){reset();if(token===null||typeof token!=='object')return false;owner=token;return true;}
 function offer(receipt){
  if(!receipt||owner===null||receipt.owner!==owner||receipt.verified!==true||receipt.discontinuity!==false||pending||
     !Number.isSafeInteger(receipt.seq)||receipt.seq<=lastSeq||!Number.isFinite(receipt.time)||receipt.time<0||
     receipt.time<=lastTime||receipt.time-lastTime>SLIT_MAX_GAP&&lastSeq>=0){reset();return {kind:'hold'};}
  lastSeq=receipt.seq;lastTime=receipt.time;
  if(lastTime-lastCapture+1e-9<SLIT_CADENCE)return {kind:'render'};
  pending=Object.freeze({epoch:serial,seq:lastSeq,time:lastTime,layer:write});
  return {kind:'capture',ticket:pending};
 }
 function commit(ticket,success){
  if(!pending||ticket!==pending||success!==true||ticket.epoch!==serial){reset();return false;}
  slots=slots.filter(s=>s.layer!==ticket.layer);
  slots.unshift({layer:ticket.layer,time:ticket.time});
  lastCapture=ticket.time;write=(ticket.layer+1)%SLIT_LAYERS;pending=null;return true;
 }
 function plan(token){
  if(owner===null||token!==owner||pending||slots.length<2)return null;
  const valid=slots.filter(s=>lastTime-s.time<=1.0&&lastTime>=s.time);
  if(valid.length<2)return null;
  return Object.freeze({count:valid.length,layers:Object.freeze(valid.map(s=>s.layer)),ages:Object.freeze(valid.map(s=>lastTime-s.time)),epoch:serial,seq:lastSeq});
 }
 return {begin,offer,commit,plan,reset};
}
export function slitSelectAge(ages,target,tolerance=.105){
 if(!Array.isArray(ages)||ages.length<2||ages.length>8||!Number.isFinite(target)||!Number.isFinite(tolerance)||tolerance<0)return -1;
 let best=-1,delta=tolerance;
 for(let i=0;i<ages.length;i++){const age=ages[i];if(!Number.isFinite(age)||age<.02||age>1)continue;const d=Math.abs(age-target);if(d<delta){delta=d;best=i;}}
 return best;
}
export const slitCaptureBody=`
uniform sampler2D coverageTex;
void main(){vec3 c=texture(image,bound(uv)).rgb;float a=texture(coverageTex,bound(uv)).a;outColor=vec4(c,a);}
`;
export const slitDisplayBody=`
uniform highp sampler2DArray slitHistory;
uniform sampler2D coverageTex;
uniform int slitCount,slitDirection;uniform int slitLayer[8];uniform float slitAge[8],slitAmount;
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);
 vec3 original=texelFetch(image,px,0).rgb;
 float amount=clamp(slitAmount,0.,1.);
 if(amount<=0.||slitCount<2||slitCount>8){outColor=vec4(original,1.);return;}
 float support=texelFetch(coverageTex,px,0).a;
 // The historical image may never create a ghost outside the current visible source.
 if(support<=.04||lum(original)/max(support,.06)<.035){outColor=vec4(original,1.);return;}
 float axis=slitDirection==1?uv.y:uv.x;
 // Retain a protected recognizable center; the other 12 fixed bands look back by actual age.
 if(abs(axis-.5)<.10){outColor=vec4(original,1.);return;}
 float coord=axis*12.,strip=floor(coord),frac=fract(coord),target=.12+.70*strip/11.;
 int choice=-1;float delta=.105;
 for(int i=0;i<8;i++){if(i>=slitCount)break;float a=slitAge[i];if(a<.02||a>1.)continue;
   float d=abs(a-target);if(d<delta&&slitLayer[i]>=0&&slitLayer[i]<8){delta=d;choice=i;}}
 if(choice<0){outColor=vec4(original,1.);return;}
 vec4 old=texture(slitHistory,vec3(bound(uv),float(slitLayer[choice])));
 if(old.a<.08){outColor=vec4(original,1.);return;}
 float edge=min(frac,1.-frac);
 float feather=smoothstep(0.,.085,edge);
 vec3 past=clamp(old.rgb/max(old.a,.08),0.,1.)*support;
 outColor=vec4(mix(original,past,amount*feather),1.);
}
`;
