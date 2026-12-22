/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// V84.54.2: one calibrated room frame and a deliberately small library of portrait rigs.
// Coordinates are Blender XYZ, Z up, face forward -Y. The portrait directions are
// WORLD directions, not attached to the head/camera. Do not interpolate source positions
// across the subject: crossfade their intensities. Virtual lights are explicitly labeled.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const C=[-.65,-.55,1.45];
// [name, position, direction of emission, near-field radius, outer cosine, linear tint, palette role]
// Window centers and TV plane come from routes.js. Three actual fixture centers come
// from the recovered V33 layers, not from the previous decorative brightness pools.
export const roomSources=[
 {name:'Chandelier',p:[-.68,-.74,2.40],axis:[0,0,-1],radius:.46,cone:-.27,tint:[1,.81,.59],role:0,physical:true},
 {name:'Bookshelf lamp',p:[-2.53,-1.73,1.96],axis:[.22,.16,.96],radius:.57,cone:-.32,tint:[1,.76,.49],role:1,physical:true},
 {name:'Ribbed lamp',p:[1.08,-2.58,1.66],axis:[-.34,.25,.91],radius:.49,cone:-.35,tint:[1,.84,.68],role:2,physical:true},
 {name:'Right window (seated)',p:[-1.96,-3.13,1.82],axis:[.24,1,-.28],radius:1.05,cone:.40,tint:[.67,.83,1],role:1,physical:true},
 {name:'Left window (seated)',p:[.45,-3.13,1.86],axis:[-.24,1,-.28],radius:1.05,cone:.40,tint:[.76,.88,1],role:2,physical:true},
 {name:'TV screen',p:[-.765,-2.24,1.32],axis:[0,1,0],radius:.77,cone:.35,tint:[.66,.83,1],role:2,physical:true},
 {name:'Virtual rear overhead spot',p:[-.65,.45,2.68],axis:[0,-.65,-.76],radius:.91,cone:.82,tint:[.46,.54,1],role:0,physical:false},
 {name:'Virtual low side spot',p:[-1.72,.05,.48],axis:[.61,-.34,.72],radius:.78,cone:.76,tint:[1,.27,.18],role:1,physical:false}
].map(x=>({...x,axis:unit(x.axis)}));
// Directions from the subject towards fixed, effectively distant soft sources.
export const portraitSources=[
 {name:'Left key',dir:[-1,-.72,.58],tint:[1,.86,.73],role:0},
 {name:'Right key',dir:[1,-.68,.35],tint:[.76,.86,1],role:1},
 {name:'Top',dir:[-.12,-.16,1],tint:[1,.91,.78],role:0},
 {name:'Under',dir:[.10,-.34,-1],tint:[1,.70,.58],role:2},
 {name:'Rear left',dir:[-.52,1,.38],tint:[.71,.86,1],role:1},
 {name:'Rear right',dir:[.65,1,.16],tint:[1,.76,.60],role:2},
 {name:'Front soft',dir:[0,-1,.17],tint:[.94,.97,1],role:0}
].map(x=>({...x,dir:unit(x.dir)}));
// A single dominant source or contrasting pair; almost no frontal fill in silhouettes.
// Gains are linear radiance multipliers, not sRGB color multipliers.
export const portraitLooks=[
 {name:'Left side / negative fill',gain:[2.05,0,0,0,.26,0,.045],ambient:.023},
 {name:'Right split',gain:[0,2.12,0,0,0,.30,.035],ambient:.021},
 {name:'Overhead',gain:[0,0,2.25,0,0,.20,.13],ambient:.025},
 {name:'Underlighting',gain:[0,0,0,2.02,.22,0,.07],ambient:.018},
 {name:'Rear silhouette',gain:[0,0,0,0,2.05,.94,0],ambient:.007},
 {name:'Soft frontal',gain:[.32,0,0,0,0,.25,1.55],ambient:.052},
 {name:'Crossed color',gain:[1.48,.93,0,0,0,.40,0],ambient:.017},
 {name:'Hard theatrical top / under',gain:[0,0,3.15,1.05,0,.38,0],ambient:.013}
];
export const roomLooks=[
 {name:'Low practical / bookshelf',gain:[0,3.9,0,0,0,0,0,0],ambient:.025},
 {name:'Window wash',gain:[0,0,0,3.0,1.05,0,0,0],ambient:.025},
 {name:'Side lamps',gain:[0,2.8,3.7,0,0,0,0,0],ambient:.030},
 {name:'Window silhouette',gain:[0,0,0,0,4.5,0,0,0],ambient:.009},
 {name:'Radical relight',gain:[0,0,0,0,0,0,8.2,6.2],ambient:.006},
 {name:'Chandelier',gain:[5.2,0,0,0,0,0,0,0],ambient:.020},
 {name:'Ribbed lamp',gain:[0,0,4.7,0,0,0,0,0],ambient:.022},
 {name:'TV spill',gain:[0,0,0,0,0,4.3,0,0],ambient:.014},
 {name:'Rear theatrical spot',gain:[0,0,0,0,0,0,9.4,0],ambient:.006},
 {name:'Low theatrical spot',gain:[0,0,0,0,0,0,0,8.4],ambient:.007},
 {name:'Left window only (seated)',gain:[0,0,0,0,3.4,0,0,0],ambient:.024},
 {name:'Right window only (seated)',gain:[0,0,0,3.6,0,0,0,0],ambient:.024},
 {name:'Moonlight',gain:[0,0,0,3.8,1.4,0,0,0],ambient:.008,windowTint:[.38,.62,1]},
 {name:'Streetlight',gain:[0,0,0,1.2,4.1,0,0,0],ambient:.012,windowTint:[1,.48,.19]},
 {name:'Overcast daylight',gain:[0,0,0,6.5,6.5,0,0,0],ambient:.062,windowTint:[.88,.94,1]},
 {name:'Saturated exterior',gain:[0,0,0,5.6,2.1,0,0,0],ambient:.008,windowTint:[.35,.85,1]},
 {name:'Blackout',gain:[0,0,0,0,0,0,0,0],ambient:.003}
];
// Reuse the existing lighting director's permission/cue clock. This rig owns only
// spatial light intensities and does not independently trigger scene changes.
export function createLightRig(random=Math.random){
 let age=0,next=16,ri=0,hi=0,historyR=[],historyH=[],r=roomLooks[0].gain.slice(),h=portraitLooks[0].gain.slice(),ra=roomLooks[0].ambient,ha=portraitLooks[0].ambient,wt=[0,0,0,0];
 const choose=(weights,last,history)=>{const w=weights.map((x,i)=>x*(i===last?.035:history.includes(i)?.32:1));let t=random()*w.reduce((a,b)=>a+b,0);const i=w.findIndex(x=>(t-=x)<0);return i<0?w.length-1:i;};
 return {reset(){age=0;next=16;ri=hi=0;historyR=[];historyH=[];r=roomLooks[0].gain.slice();h=portraitLooks[0].gain.slice();ra=roomLooks[0].ambient;ha=portraitLooks[0].ambient;wt=[0,0,0,0];},update(dt,{enabled=true,opening=false,locked=false,cue=false,story={},profile={},roomForced=null,headForced=null,snap=false}={}){
  dt=clamp(dt,0,.2);if(enabled&&!opening&&!locked)age+=dt;
  if(enabled&&!opening&&!locked&&age>=next&&(cue||age>=next+7)){
   const dark=clamp(profile.darkness||0),air=clamp(profile.atmospheric||0),e=clamp(story.energy||0),impact=clamp(story.impactLight||0);
   ri=choose([2.7+dark,1.25+air,1.45,1.35+dark,.30+impact*3.1,1.5,1.7,.85+dark,.40+e+impact,.40+e+impact,1,1,1.3+air,1.0,.18+.65*air+1.25*impact,.30+impact*1.7,.52+dark],ri,historyR);
   hi=choose([1.7,1.7,1.25,1.1,1.55+dark,.58+air,.9+e,.25+e+impact*2.2],hi,historyH);
   historyR=[...historyR.slice(-3),ri];historyH=[...historyH.slice(-3),hi];next=age+15+random()*20;
  }
  const R=roomLooks[roomForced??(opening||!enabled?0:ri)]||roomLooks[0],H=portraitLooks[headForced??(opening||!enabled?5:hi)]||portraitLooks[0];
  const f=snap?1:1-Math.exp(-dt/1.65);r=blend(r,R.gain,f);h=blend(h,H.gain,f);ra+=(R.ambient-ra)*f;ha+=(H.ambient-ha)*f;wt=blend(wt,R.windowTint?[...R.windowTint,1]:[0,0,0,0],f);
  return {room:r.slice(),head:h.slice(),ambient:[ra,ha],roomName:R.name,headName:H.name,windowTint:wt.slice()};
 }};
}
// Compute all light transforms once per rendered frame. Room-space distances stay
// in scan metres under miniaturization. Transform the fixture and a point on its
// emission axis through the same local architectural/bending kernel as geometry.
export function lightFrame(rig,palette,{color=.5,level=.58,accent=[0,0,0],impact=0,geometry=null,warpAmount=0,phase=0,enabled=true,neutral=false,screenSpill=0}={}){
 const gp=globalThis.SplatGeometry;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const gate=(1-clamp((geometry?.headField?.[1]||0)-(geometry?.roomField?.[1]||0)))*(1-smooth(.02,.25,geometry?.roomShape||0));
 const at=p=>{if(!geometry||!gp)return p.slice();const a=[0,0,0],b=[0,0,0];gp.architecturePoint(...p,geometry.architecture[0],geometry.architecture[1]*gate,warpAmount*gate,phase,a);gp.warp(a[0]-C[0],a[1]-C[1],a[2]-C[2],geometry.roomMatrix,geometry.roomField,geometry.region,geometry.shift,false,false,0,b);return b.map((x,i)=>x+C[i]);};
 const rgb=(s,amount)=>{const pal=palette[['tintA','tintB','tintC'][s.role]]||[1,1,1];const m=Math.max(.23,...pal);const chroma=pal.map(x=>.18+.82*x/m);return blend(s.tint,chroma,neutral?0:clamp(color)*amount);};
 const scale=enabled?clamp(level)*1.9:0;
 const pulse=(i)=>1+.14*clamp(accent[i%3]||0)+.20*clamp(impact||0);
 const rp=[],rd=[],re=[],he=[],planes=[];
 roomSources.forEach((s,i)=>{const p=at(s.p),q=at(s.p.map((x,j)=>x+s.axis[j]*.30));rp.push(...p,s.radius);rd.push(...unit(q.map((x,j)=>x-p[j])),s.cone);const tx=at(s.p.map((x,j)=>x+(j===0?.12:0))).map((x,j)=>x-p[j]),tz=at(s.p.map((x,j)=>x+(j===2?.12:0))).map((x,j)=>x-p[j]),inward=at(s.p.map((x,j)=>x+(j===1?.12:0))).map((x,j)=>x-p[j]);let plane=unit([tz[1]*tx[2]-tz[2]*tx[1],tz[2]*tx[0]-tz[0]*tx[2],tz[0]*tx[1]-tz[1]*tx[0]]);if(Math.hypot(...plane)<.01)plane=unit(inward);if(plane.reduce((sum,x,j)=>sum+x*inward[j],0)<0)plane=plane.map(x=>-x);planes.push(...plane,0);const t=rig.windowTint||[0,0,0,0],w=i===3||i===4?clamp(t[3]):0;const base=rgb(s,i===5?.90:s.physical?.38:.84);const tint=w>.001?blend(base,t.slice(0,3).map(x=>x/w),w):base;const baseEnergy=scale*rig.room[i]*pulse(i);const energy=baseEnergy+(enabled&&i===5?Math.max(0,3.2-baseEnergy)*clamp(screenSpill):0);re.push(...tint,energy);});
 portraitSources.forEach((s,i)=>he.push(...rgb(s,.66),scale*rig.head[i]*pulse(i)));
 return {positions:rp,axes:rd,planes,room:re,head:he,ambient:rig.ambient.map(x=>enabled?x:0),roomName:rig.roomName,headName:rig.headName};
}
const vec=v=>`vec3(${v.map(x=>Number(x).toFixed(7)).join(',')})`;
export const lightUniforms=`uniform bool relightEnabled; uniform float relightBlend; uniform vec4 roomLightPos[8],roomLightAxis[8],roomLightPlane[8],roomLightEnergy[8],portraitLightEnergy[7];uniform vec2 relightAmbient;uniform vec4 lightRoomFrame;`;
// Shared surface / atmosphere emitter geometry; no independent fog coordinates.
export const roomLightGLSL=`
vec3 safeUnitLight(vec3 a){return a/max(length(a),1e-15);}
float emitterFalloff(vec3 point,int i,out vec3 towards){
 vec3 d=roomLightPos[i].xyz-point;float r=length(d);towards=safeUnitLight(d);float cone=roomLightAxis[i].w;float c=dot(-towards,roomLightAxis[i].xyz);float radius=max(roomLightPos[i].w,.04);
 float angular=smoothstep(cone,min(.999,cone+.24),c);
 // Practical emitters are soft close to their shade; directional windows and the TV never illuminate backwards.
 if(i==3||i==4||i==5){float side=dot(-d,roomLightPlane[i].xyz);if(i==3||i==4){float upper=.22*smoothstep(.10,.70,-towards.z)*smoothstep(.05,.65,dot(-towards,roomLightPlane[i].xyz));angular=max(angular,upper);}angular*=smoothstep(-.015,.20,side);}
 else angular=mix(1.,angular,smoothstep(.035,radius*.60,r));
 return angular/(1.+pow(r/radius,(i==3||i==4)?1.65:2.));
}
float roomLightBounds(vec3 p){return smoothstep(-3.24,-2.89,p.x)*(1.-smoothstep(1.40,1.78,p.x))*smoothstep(-3.08,-2.88,p.y)*(1.-smoothstep(.92,1.28,p.y))*smoothstep(.12,.31,p.z)*(1.-smoothstep(2.94,3.15,p.z));}
vec3 roomLightPoint(vec3 p){return vec3(-.65,-.55,1.45)+(p-vec3(-.65,-.55,1.45)-lightRoomFrame.xyz)/max(.025,lightRoomFrame.w);}
vec3 roomIrradiance(vec3 p,vec3 n,float twoSided,float confidence,float bounce){vec3 v=vec3(relightAmbient.x);for(int i=0;i<8;i++){vec4 e=roomLightEnergy[i];if(e.w<=0.)continue;vec3 d;float f=emitterFalloff(p,i,d);float facing=dot(n,d);float diffuse=mix(smoothstep(-.09,.96,facing),abs(facing)*.72,twoSided);diffuse=mix(.15,.018+.982*diffuse,confidence);v+=e.rgb*e.w*f*(diffuse+.035*bounce);}return v;}
// Bounce above is local to actual active emitters, not a global wash.
float roomTargetWeight(vec3 p,float roomOpacity,float roomShape){return roomLightBounds(p)*smoothstep(.08,.85,roomOpacity)*(1.-smoothstep(.12,.68,roomShape));}
vec3 roomEmission(vec3 p,int lane){vec3 v=vec3(0.);for(int i=0;i<8;i++){vec4 e=roomLightEnergy[i];if(e.w<=0.)continue;vec3 d;float f=emitterFalloff(p,i,d);float w=lane==3?.34:.24; // atmospheric radiance, never ambient or material emission
 if(lane==0&&(i==0||i==6))w=.74;if(lane==1&&(i==1||i==2||i==7))w=.67;if(lane==2&&(i==3||i==4||i==5))w=.67;v+=e.rgb*e.w*f*w;}return v;}
`;
export const surfaceLightGLSL=`
const vec3 portraitDirections[7]=vec3[7](${portraitSources.map(s=>vec(s.dir)).join(',')});
vec3 portraitIrradiance(vec3 n,float confidence){vec3 v=vec3(relightAmbient.y);for(int i=0;i<7;i++){vec4 e=portraitLightEnergy[i];if(e.w<=0.)continue;float facing=dot(n,portraitDirections[i]);float diffuse=smoothstep(-.18,.94,facing);float lambert=mix(.18,.018+.982*diffuse,confidence);v+=e.rgb*e.w*lambert;}return v;}
// Signed surface proxy from the scan. The Gaussian shortest axis is unsigned.
// Orient it using the unwarped outward face or inward architectural reference,
// then transport the tangent plane using the already deformed covariance axes.
vec3 roomReference(vec3 p,out float twoSided){
 vec3 d=safeUnitLight(vec3(-.65-p.x,-.55-p.y,.65));
 vec3 lo=vec3(1.)-smoothstep(vec3(.055),vec3(.25),abs(p-vec3(-2.91,-2.89,.325)));
 vec3 hi=vec3(1.)-smoothstep(vec3(.055),vec3(.25),abs(p-vec3(1.52,1.05,2.94)));
 float a=max(max(max(lo.x,lo.y),lo.z),max(max(hi.x,hi.y),hi.z));twoSided=.64*(1.-a);
 return safeUnitLight(mix(d,safeUnitLight(lo-hi+d*.06),a));}
vec3 decodeFaceNormal(uint bits){vec2 e=vec2(float((bits>>12u)&255u),float((bits>>20u)&255u))/127.5-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy));return safeUnitLight(n);}
vec3 surfaceNormal(vec3 orig,vec3 rawScale,vec3 renderScale,vec3 q,float qw,vec3 ax,vec3 ay,vec3 az,bool head,mat3 rotation,uint bits,out float conf,out float twoSided){
 if(head&&(bits&0x10000000u)!=0u){vec3 b=decodeFaceNormal(bits);vec3 x=ax/max(renderScale.x,1e-7),y=ay/max(renderScale.y,1e-7),z=az/max(renderScale.z,1e-7);vec3 c0=cross(y,z),c1=cross(z,x),c2=cross(x,y);vec3 n=c0*dot(b,rotateQ(vec3(1,0,0),q,qw))+c1*dot(b,rotateQ(vec3(0,1,0),q,qw))+c2*dot(b,rotateQ(vec3(0,0,1),q,qw));float det=dot(x,c0)/max(1e-7,length(x)*length(y)*length(z));float reliability=smoothstep(.035,.22,abs(det));if(det<0.)n=-n;vec3 stable=rotation*b;vec3 transported=length(n)>.000001?safeUnitLight(n):stable;conf=mix(.76,1.,reliability);twoSided=0.;return safeUnitLight(mix(stable,transported,reliability));}
vec3 ref=head?safeUnitLight((orig-vec3(-.65,-.44,1.53))*vec3(1.0,1.10,.70)):roomReference(orig,twoSided);if(head)twoSided=0.;int k=rawScale.x<=rawScale.y&&rawScale.x<=rawScale.z?0:(rawScale.y<=rawScale.z?1:2);vec3 ca=k==0?cross(ay,az):k==1?cross(az,ax):cross(ax,ay);vec3 old=rotateQ(k==0?vec3(1,0,0):k==1?vec3(0,1,0):vec3(0,0,1),q,qw);float orient=dot(old,ref);ca=safeUnitLight(ca)*(orient<0.?-1.:1.);float lo=min(rawScale.x,min(rawScale.y,rawScale.z)),hi=max(rawScale.x,max(rawScale.y,rawScale.z)),mid=max(lo,rawScale.x+rawScale.y+rawScale.z-lo-hi);float thin=1.-lo/max(mid,1e-7);float weight=smoothstep(.12,.70,thin)*smoothstep(.10,.46,abs(orient))*(head?.35:.68);vec3 fallback=head?rotation*ref:ref;conf=head?mix(.72,1.,weight):mix(.45,.98,weight);return safeUnitLight(mix(fallback,ca,weight));}
vec3 lightTone(vec3 pigment,vec3 light){vec3 c=pow(clamp(pigment,0.,1.),vec3(2.0))*max(light,vec3(0.));float peak=max(c.r,max(c.g,c.b)); // common soft shoulder preserves hue and texture
 float shoulder=max(0.,peak-.58);float mapped=.58+shoulder/(1.+shoulder/.42);if(peak>.58)c*=mapped/peak;return sqrt(max(c,vec3(0.)));}
`;
