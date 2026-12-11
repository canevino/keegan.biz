/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
import './geometry-kernel.js?v=84.30';
export const vs=`#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in uint splatId;
uniform sampler2D opticalHistory; uniform float opticalStrength; uniform sampler2D posTex; uniform usampler2D attrTex; uniform usampler2D shTex; uniform int texWidth;
uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport;
uniform float phase,motion,dissolution,colorAmount,glowAmount,speedAmount,travelPulse,qualityScale,openingLight;
uniform vec4 bands,rhythm,lightMix,lightAudio; uniform float visualMode,ringMix,ribbonMix,coverage; uniform bool useSh,clean; uniform float cloudSpin,vanish,glitch,chapterLight; uniform vec3 tintA,tintB,tintC,bgColor; uniform float isolate,roomDark,roomRecolor,rawMix,repairMix;uniform vec4 roomArt;uniform float arrivalRepairGate,filamentAmount,filamentBeat;uniform bool headScene; uniform vec4 sceneMix;uniform vec3 headOffset,roomOffset;uniform bool arrival;uniform float arrivalExposure,arrivalGrade;uniform vec3 arrivalMusic;uniform float formationLight;uniform mat3 headRotation;uniform mat3 headMatrix,roomMatrix;uniform vec2 headField,roomField,subjectShapes,materialMix;uniform vec4 faceRegion,faceShift,compositionColor,headLook,roomLook;uniform vec3 headLamp;uniform float peel,peelFade,peelStyle,eyeGlow;uniform vec4 fixtureHits;uniform vec4 lightingLook;uniform float eyeRole;uniform vec4 celestial;uniform vec2 celestialMotion;uniform vec4 surfaceClip;uniform vec4 copyTransform[8];uniform vec4 copyStyle[8];uniform vec3 copyTreatment[8];
out vec2 coord; out vec4 color; flat out vec3 worldPos; flat out float groupId;flat out float subjectRaw;  flat out uint grainId; flat out float headContribution;
vec3 bytes(uint x){return vec3(float(x&255u),float((x>>8u)&255u),float((x>>16u)&255u));}
vec3 view(vec3 x){return vec3(dot(x,rightV),dot(x,upV),dot(x,forwardV));}
vec3 rotateQ(vec3 v,vec3 q,float w){return v+2.0*cross(q,cross(q,v)+w*v);} vec2 jac(vec3 a,vec3 p){return focal*(a.xy-p.xy*a.z/p.z)/p.z;}
uint hash32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
float rnd(uint x){return float(hash32(x)&0x00ffffffu)/16777216.0;}
vec3 cloudTarget(uint id){float z=2.*rnd(id^0x19a2u)-1.;float a=6.283185307*rnd(id^0x94bdu);float u=rnd(id^0xafe2u);float r=2.85*pow(u,.55);float h=sqrt(max(0.,1.-z*z));r*=.72+.24*sin(a*3.+z*4.)+.16*sin(a*7.-z*5.)+.12*sin(a*13.+z*11.)+.12*(rnd(id^0x6b19u)-.5);return vec3(cos(a)*h*1.08,sin(a)*h*.94,z*.90)*r;}
vec3 roomWarp(vec3 p,float a,float t){
 float wall=smoothstep(1.5,2.6,abs(p.y))*.7+smoothstep(1.1,2.6,abs(p.x))*.3;
 float floorWeight=1.-smoothstep(.16,.78,p.z);
 float keep=1.;float clock=t*.15;
 return p+a*keep*vec3(.13*sin(p.z*2.2+p.y*1.4+clock)*(.35+.65*wall),.12*sin(p.x*2.4-p.z*1.8-clock)*(.4+.6*wall),.10*sin(p.x*2.2+p.y*1.6+clock)*(.45+.55*floorWeight));
}
${globalThis.SplatGeometry.glsl}
void main(){
 uint slot=splatId>>24u;uint id=splatId&0x00ffffffu;ivec2 uv=ivec2(int(id)%texWidth,int(id)/texWidth); vec4 pp=texelFetch(posTex,uv,0); uvec4 a=texelFetch(attrTex,uv,0);bool sourceAdditive=(a.w&256u)!=0u;bool subjectHead=(a.w&512u)!=0u;bool baseLayer=(a.w&1024u)!=0u;headContribution=subjectHead?1.:0.;a.w&=255u;float localDissolution=baseLayer?0.:(subjectHead?subjectShapes.x:subjectShapes.y);mat3 deform=subjectHead?headMatrix:roomMatrix;vec2 bend=subjectHead?headField:roomField;float subjectScale=subjectHead?sceneMix.z:sceneMix.x;float subjectOpacity=subjectHead?sceneMix.w:sceneMix.y;vec3 instanceOffset=headOffset;float instanceTint=0.;vec3 instanceStretch=vec3(1.);vec3 instanceMaterial=vec3(0.);if(subjectHead&&slot>0u){int ci=int(slot)-1;vec4 ct=copyTransform[ci];instanceOffset+=ct.xyz;subjectScale*=ct.w;subjectOpacity*=copyStyle[ci].x;instanceTint=copyStyle[ci].y;instanceStretch=vec3(copyStyle[ci].z,1.,copyStyle[ci].w);instanceMaterial=copyTreatment[ci];}
 subjectRaw=subjectHead?0.:rawMix;float subjectRawMix=subjectRaw;vec3 sceneCenter=vec3(-.65,-.55,1.45);vec3 p=pp.xyz; vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.0-.5)*(.2820948/.15),0.0,1.0); float alpha=float(a.x>>24u)/255.0;
 vec3 sourceRGB=rgb;vec3 initial=sceneCenter+(subjectHead?headRotation*((p-sceneCenter)*instanceStretch):p-sceneCenter)*subjectScale+(subjectHead?instanceOffset:roomOffset);vec3 dir=normalize(initial-eye);if(subjectHead)dir=transpose(headRotation)*dir; if(useSh&&localDissolution<.35){uvec4 sh=texelFetch(shTex,uv,0); if(sh.w!=0u){vec3 x=(bytes(sh.x)-128.0)/128.0,y=(bytes(sh.y)-128.0)/128.0,z=(bytes(sh.z)-128.0)/128.0; rgb=clamp(rgb+.34*.4886025*(1.-smoothstep(.10,.35,localDissolution))*(-dir.y*x+dir.z*y-dir.x*z),0.,1.);}}
 vec3 orig=pp.xyz; worldPos=orig;groupId=float(a.w);grainId=id; float structural=a.w==0u?1.0:0.0; float repair=a.w==3u?1.0:0.0;
 float seed=rnd(id),seed2=rnd(id^0x26c1u),seed3=rnd(id^0x71f2u);
 float lum=dot(rgb,vec3(.2126,.7152,.0722));float shape=a.w<=3u?clamp(localDissolution,0.,1.):0.; float localShape=arrival&&subjectHead?arrivalBlend(orig-sceneCenter,shape):smoothstep(seed*.48,seed*.48+.52,shape); float cloud=.5+.5*sin(phase*.23+orig.x*.78+orig.z*.4);
 float bassZone=exp(-.4*dot(orig-vec3(-.72,-1.05,.70),orig-vec3(-.72,-1.05,.70)));
 float midZone=exp(-.22*dot(orig-vec3(-.70,-2.05,1.20),orig-vec3(-.70,-2.05,1.20)));
 float highZone=clamp(exp(-.30*dot(orig-vec3(1.10,-1.30,1.64),orig-vec3(1.10,-1.30,1.64)))+exp(-.25*dot(orig-vec3(-2.20,-1.18,1.82),orig-vec3(-2.20,-1.18,1.82))),0.,1.);
 vec3 centerWorld=vec3(-.65,-.55,1.45); vec3 target=shape>0.?cloudTarget(id):vec3(0.);float rho=length(target.xy);vec2 radialXY=target.xy/max(rho,.0001);vec3 torus=vec3(radialXY*(1.65+.46*target.z),.48*(rho-1.3));target=mix(target,torus,ringMix);vec3 ribbon=vec3(radialXY*(.60+.95*abs(target.z)+.15*rho),target.z*1.22);ribbon.xy=mat2(cos(target.z*1.7),sin(target.z*1.7),-sin(target.z*1.7),cos(target.z*1.7))*ribbon.xy;target=mix(target,ribbon,ribbonMix);float cs=cos(cloudSpin),sn=sin(cloudSpin); target.xy=mat2(cs,sn,-sn,cs)*target.xy; target+=centerWorld;
 float stableMelt=clamp(subjectHead?roomField.y-headField.y:headField.y-roomField.y,0.,1.);vec3 anchored=roomWarp(orig,roomArt.x*(1.-stableMelt)*(subjectHead?0.:1.)*(1.-smoothstep(.02,.25,shape)),phase);p=arrival&&subjectHead?centerWorld+arrivalPoint(orig-centerWorld,shape,target-centerWorld):mix(anchored,target,localShape);float driftGate=smoothstep(.025,.12,shape)*(1.-smoothstep(.23,.47,shape));float loose=smoothstep(.58,.86,seed2);vec3 drift=vec3(sin(phase*.64+orig.z*3.1+seed*9.),cos(phase*.49+orig.x*2.5+seed3*8.),sin(phase*.55+orig.y*2.3+seed2*6.));p+=drift*(.06+.19*loose)*driftGate*(arrival?0.:1.);
 float keepAway=1.; float field=(arrival?0.:motion)*(.06+.24*bassZone+.12*midZone+.17*highZone)*smoothstep(.035,.24,shape);
 vec3 flow=vec3(sin(phase*.73+orig.y*2.1+orig.z*1.2),cos(phase*.62+orig.x*1.9-orig.z*.8),sin(phase*.48+orig.x*1.3+orig.y*.9));
 float beat=bands.w; float role=.5+.5*sin(phase*.046+orig.y*.72);float pulse=(rhythm.x*shape*.12+bands.x*(.44*shape))*bassZone*(.45+.55*role);
 vec3 radial=p-centerWorld; radial/=max(length(radial),.05);
 p+=(repair>.5?0.:1.)*keepAway*(field*(.006+.10*shape)*flow+radial*pulse*(.05+.15*shape));p+=(arrival?0.:localShape)*vec3(.10*sin(target.z*2.+phase*.7),.10*cos(target.x*2.+phase*.6),.07*sin(target.y*2.+phase*.5));if(a.w<3u||a.w==10u){float curl=(arrival?0.:motion)*((.18+.13*bands.x)*shape)*sin(phase*.32+orig.z*1.4+orig.y*.8);vec2 q=p.xy-centerWorld.xy;p.xy=centerWorld.xy+mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*q;}
 // Spatial tears move continuously; avoid discrete time steps or per-point jumps.
 float slice=floor((orig.z+orig.y*.19)*9.); float line=sin(slice*9.31+phase*.23); float tear=smoothstep(.68,.96,line)*glitch*clamp(.64+.36*rhythm.y,0.,1.)*localShape;
 p.x+=tear*(.5*sin(slice*2.17))*(.06+shape*.42+rhythm.y*.12); p.z+=tear*(seed2-.5)*(.025+.10*shape);

 float cloudAlpha=.16+.72*pow(seed2,1.3); alpha=mix(alpha,cloudAlpha,(arrival&&subjectHead?smoothstep(.38,.94,localShape):smoothstep(.01,.52,localShape))); if(a.w==5u)alpha*=1.-smoothstep(.16,.72,localDissolution); if(repair>.5){float reveal=min(repairMix,arrivalRepairGate);alpha*=mix(sourceAdditive?.82:0.,1.,smoothstep(seed2*.25,.58+seed2*.42,reveal))*mix(1.-smoothstep(.50,.91,localDissolution),1.-.42*smoothstep(.82,1.,localDissolution),sourceAdditive?1.:0.);}/* Captured group 0 detail participates in cloud morph; repair gate applies only to inferred groups. */ if(a.w==5u)alpha*=1.-smoothstep(.60,.96,localDissolution); alpha*=(1.-min(vanish,(a.w>=6u&&a.w<=9u)?.30:.76))*(1.-.06*sin(3.14159265*localShape));if(a.w==0u&&(orig.x< -2.91||orig.x>1.55||orig.y< -2.93||orig.y>1.15||orig.z<.12||orig.z>3.08))alpha*=1.-isolate*.22;if(a.w==1u)alpha*=mix(1.,1.28,smoothstep(.03,.72,localShape));if(a.w<3u)alpha*=mix(1.,.88,subjectRawMix);
 vec3 cloudP=target-centerWorld;float radius=length(cloudP);float az=atan(cloudP.y,cloudP.x+1e-6);float spiral=.5+.5*cos(az*3.0+radius*2.1-cloudP.z*2.8+phase*.24);float knots=.5+.5*sin(cloudP.z*3.9+az*2.0-phase*.19);float structure=.06+.94*pow(spiral,1.65)*(.16+.84*pow(knots,.8));float density=mix(.60,1.,structure);float densityCut=mix(1.,density,smoothstep(.55,.99,localShape));if(arrival&&subjectHead)densityCut=1.;alpha*=mix(.08,1.,smoothstep(seed3-.055,seed3+.055,densityCut));
 if(!subjectHead&&a.w<6u){float outside=max(max(max(-3.20-orig.x,orig.x-1.85),max(-3.20-orig.y,orig.y-1.40)),max(-.10-orig.z,orig.z-3.30));subjectOpacity*=mix(1.-smoothstep(-.15,.05,outside),1.,smoothstep(.25,.60,subjectScale));}float peelMask=subjectHead?peelWeight(orig-sceneCenter,peel):0.;if(baseLayer)alpha*=smoothstep(.008,.28,peelMask);else if(subjectHead)alpha*=(1.-.08*peelMask)*(1.-peelFade*smoothstep(.02,.48,peelMask));
 float starAmount=(!arrival&&!baseLayer&&a.w<3u)?(subjectHead?celestial.x:celestial.y):0.;float starWeight=celestialWeight(starAmount,celestial.z,seed);float starBright=pow(seed3,6.);if(starAmount>.0001){p=centerWorld+celestialPoint(p-centerWorld,cloudTarget(id),seed,seed2,starAmount,celestial.z,celestial.w,celestialMotion.x,celestialMotion.y);float sparkle=.86+.14*sin(phase*.55+seed2*6.283);float starAlpha=(subjectHead?.095:.050)+(subjectHead?.84:.64)*starBright;
 if(celestial.z==1.){starAlpha=seed<.23?.20+.74*starBright:seed<.67?.033+.068*starBright:(.12+.75*starBright)*smoothstep(.92,.985,seed3);
 alpha*=1.-.998*smoothstep(.0,.90,starAmount)*(1.-smoothstep(.08,.18,seed));}alpha=mix(alpha,starAlpha*sparkle,starWeight);}
 if(baseLayer)p.y+=.018*peelMask;p=sceneCenter+deform*bendPoint(p-sceneCenter,bend,faceRegion,faceShift,subjectHead,baseLayer,peel);if(subjectHead&&slot>0u)alpha=1.-pow(1.-clamp(alpha,0.,.999),1.28);
 alpha*=subjectOpacity;p=sceneCenter+(subjectHead?headRotation*((p-sceneCenter)*instanceStretch):p-sceneCenter)*subjectScale+(subjectHead?instanceOffset:roomOffset);if(subjectHead&&dot(surfaceClip.xyz,surfaceClip.xyz)>.5)alpha*=smoothstep(-.008,.018,dot(p,surfaceClip.xyz)-surfaceClip.w);worldPos=p;vec3 base=p-eye;vec3 v=view(base);float relativeDepth=v.z/max(.12,subjectScale);if(relativeDepth<.035||v.z>32.||alpha<(a.w>=6u&&a.w<=9u?.0001:.002)){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec2 projected=focal*v.xy/v.z;float safeReach=max(20.,2.*min(92.*qualityScale,viewport.y*.24));if(any(greaterThan(abs(projected),viewport*.5+vec2(safeReach)))){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 scale=exp(bytes(a.y)/16.-10.);scale=min(scale,vec3(1.2))*subjectScale;if(clean&&(!subjectHead||!arrival)&&a.w<3u){float cleanMix=1.-smoothstep(.45,.78,subjectRawMix);float closeFade=mix(1.,smoothstep(.035,.16,relativeDepth),smoothstep(.25,.70,pp.w));closeFade*=mix(1.,smoothstep(.06,.30,relativeDepth),smoothstep(.55,1.05,pp.w));closeFade=mix(closeFade,1.,smoothstep(.35,.80,localShape));alpha*=mix(1.,closeFade,cleanMix);}
 if(subjectHead&&!baseLayer&&peelMask>.001)scale*=mix(1.,.98,peelMask);float grainSize=.0044+.0108*pow(seed2,2.)+.0012*rhythm.z*highZone+.0022*localShape+.0015*(1.-smoothstep(.0,.5,lum));float detach=arrival&&subjectHead?smoothstep(.38,.94,localShape):max(smoothstep(.10,.38,localShape),driftGate*loose*.24);scale=mix(scale,vec3(grainSize*(1.+tear*.55),grainSize*.86,grainSize)*subjectScale,detach);if(a.w==5u)scale=clamp(scale*.72,vec3(.004),vec3(.026));if(repair>.5)scale*=sourceAdditive?.95:1.12;if(a.w==0u)scale*=mix(1.,.97,subjectRawMix);if(a.w<3u||a.w==10u)scale*=mix(clamp(pow(1./max(coverage,.12),.28),1.,1.45),1.,detach);if(a.w<3u&&(!subjectHead||!arrival)){alpha*=mix(1.,smoothstep(.20,.72,relativeDepth),smoothstep(.04,.32,shape));alpha*=1.-.80*smoothstep(.11,.32,shape)*(1.-detach)*smoothstep(.045,.08,pp.w);}
 if(starWeight>.0001){float starSize=.0020+.014*starBright+.0014*seed2;
 if(celestial.z==1.&&seed>=.23&&seed<.67)starSize=.0032+.002*starBright;scale=mix(scale,vec3(starSize)*subjectScale,starWeight);}
 vec3 q=bytes(a.z)/127.5-1.; float w=sqrt(max(0.,1.-dot(q,q))); float qn=sqrt(dot(q,q)+w*w); q/=max(.001,qn); w/=max(.001,qn);
 vec3 aq=rotateQ(vec3(scale.x,0.,0.),q,w),bq=rotateQ(vec3(0.,scale.y,0.),q,w),cq=rotateQ(vec3(0.,0.,scale.z),q,w);if(subjectHead&&!baseLayer&&peelMask>.001){float a=clamp(peelDistance(orig-sceneCenter,peel)/.30,0.,2.75)*peelMask;mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));aq.yz=rot*aq.yz;bq.yz=rot*bq.yz;cq.yz=rot*cq.yz;}if(subjectHead&&!baseLayer&&peel<.001&&localShape<.12){mat3 J=mat3(1.);vec3 at=orig-sceneCenter;if(abs(bend.x)+abs(bend.y)>.02){vec3 warped=bendPoint(at,bend,faceRegion,faceShift,true,false,0.);float eps=.012;vec3 dx=(bendPoint(at+vec3(eps,0.,0.),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;vec3 dy=(bendPoint(at+vec3(0.,eps,0.),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;vec3 dz=(bendPoint(at+vec3(0.,0.,eps),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;J=mat3(dx,dy,dz);}else if(faceShift.w>.001){vec3 delta=at-faceRegion.xyz;vec3 r=faceRegion.w*vec3(1.,1.5,1.15);vec3 d=delta/r;float w=exp(-1.65*dot(d,d))*faceShift.w;vec3 pull=delta*faceShift.xyz+vec3(0.,-.12*sign(faceShift.x),0.);vec3 grad=-3.30*w*delta/(r*r);J+=mat3(faceShift.x*w,0.,0.,0.,faceShift.y*w,0.,0.,0.,faceShift.z*w)+outerProduct(pull,grad);}J=mat3(1.)+(J-mat3(1.))*(1.-smoothstep(.06,.12,localShape));aq=J*aq;bq=J*bq;cq=J*cq;}aq=deform*aq;bq=deform*bq;cq=deform*cq;if(subjectHead){aq=headRotation*(aq*instanceStretch);bq=headRotation*(bq*instanceStretch);cq=headRotation*(cq*instanceStretch);}vec2 A=jac(view(aq),v);vec2 B=jac(view(bq),v);vec2 C=jac(view(cq),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.27, yy=A.y*A.y+B.y*B.y+C.y*C.y+.27, xy=A.x*A.y+B.x*B.y+C.x*C.y;
 // An elongated 3D Gaussian along a spatial flow field, projected with the same camera Jacobian.
 float filament=filamentAmount*(1.-starWeight*.88)*(1.-stableMelt)*(a.w<=3u?1.:0.)*(subjectHead?mix(.45,1.,smoothstep(.20,.65,shape)):1.);if(filament>.004){float amount=clamp(filament*(.65+.35*seed2),0.,1.);vec3 tangent=normalize(flow+vec3(.22,.12,.32));tangent=deform*tangent;if(subjectHead)tangent=headRotation*(tangent*instanceStretch);vec2 strand=jac(view(tangent*(.025+.095*amount+.022*filamentBeat)*subjectScale),v);float L=max(length(strand),.001);strand*=min(1.,12./L);float keep=1.-.93*amount;xx=xx*keep+strand.x*strand.x*amount;yy=yy*keep+strand.y*strand.y*amount;xy=xy*keep+strand.x*strand.y*amount;alpha*=mix(1.,.62,amount);}
 float mid=(xx+yy)*.5, rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)); float l1=max(.27,mid+rad), l2=max(.27,mid-rad); vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1.,0.):vec2(0.,1.)); vec2 ortho=vec2(-axis.y,axis.x);
 float maxRadius=min(mix(92.,66.,visualMode)*qualityScale,viewport.y*.24);maxRadius=mix(maxRadius,4.5+4.*tear,detach);maxRadius=mix(maxRadius,min(maxRadius,13.),(arrival&&subjectHead?detach:smoothstep(.12,.35,shape)));maxRadius=mix(maxRadius,max(maxRadius,21.*qualityScale),filament);maxRadius=mix(maxRadius,2.1+3.8*starBright,starWeight);if(a.w==5u)maxRadius=min(maxRadius,22.);if(a.w>=6u&&a.w<=9u)maxRadius=min(65.*qualityScale,viewport.y*.18); if(clean&&(!subjectHead||!arrival)&&localShape<.12&&subjectRawMix<.65)maxRadius=mix(min(maxRadius,48.*qualityScale),maxRadius,smoothstep(.06,.45,v.z)); vec2 e1=axis*min(maxRadius,3.*sqrt(l1)); vec2 e2=ortho*min(maxRadius,3.*sqrt(l2)); vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.); vec2 center=projected;vec2 pixel=center+corner.x*e1+corner.y*e2; gl_Position=vec4(pixel*2./viewport,0.,1.); coord=corner*3.;
 // Fixture and window sources match the atmospheric volume assets.
 if(subjectHead){
  // Continuous regions of pigment rather than individual randomly colored pixels.
  vec3 h=orig-centerWorld;float fieldA=.5+.5*sin(dot(h,vec3(2.7,1.4,2.2))+phase*.105);float fieldB=.5+.5*cos(dot(h,vec3(-2.1,2.7,1.5))-phase*.073);
  vec3 primary=mix(mix(tintA,tintB,smoothstep(0.,.5,headLook.w)),tintC,smoothstep(.5,1.,headLook.w));vec3 ink=mix(primary,mix(tintB,tintC,.50),.17+.10*fieldA);
  // Approximate hair/skin separation from scan position and source chroma; never remap skin to another natural skin tone.
  float sourceLum=dot(sourceRGB,vec3(.2126,.7152,.0722));float skinChroma=smoothstep(.025,.15,sourceRGB.r-sourceRGB.b)*smoothstep(.13,.35,sourceLum);float crown=smoothstep(.64,.86,h.z);float sides=smoothstep(.58,.79,abs(h.x))*smoothstep(-.54,-.13,h.y)*smoothstep(-.39,.03,h.z);float rear=smoothstep(.12,.55,h.y)*smoothstep(-.65,-.27,h.z);float hairZone=max(crown,max(sides,rear));float earL=1.-smoothstep(.75,1.25,length((h-vec3(-.844,.29,-.12))/vec3(.20,.27,.34)));float earR=1.-smoothstep(.75,1.25,length((h-vec3(.748,.30,-.10))/vec3(.20,.27,.34)));float hairMask=clamp(hairZone*(1.-.70*skinChroma)*(1.-.96*max(earL,earR)),0.,1.);float skinMask=(1.-hairMask)*mix(.90,1.,smoothstep(.04,.23,sourceLum));
  vec3 luma=vec3(.2126,.7152,.0722);vec3 hue=ink-vec3(dot(ink,luma));float chroma=length(hue);vec3 skinTint=clamp(sourceRGB+hue*(.27+.48*materialMix.x+.40*compositionColor.x),0.,1.);float srcL=dot(sourceRGB,luma),skinL=dot(skinTint,luma);skinTint=clamp(skinTint+vec3(srcL-skinL),0.,1.);float abstractColor=smoothstep(.09,.24,chroma)*clamp(colorAmount,0.,1.);vec3 skinPigment=mix(sourceRGB,skinTint,abstractColor*clamp(.28+.36*materialMix.x+.46*headLook.x,0.,1.));
  vec3 hairInk=mix(tintC,tintB,smoothstep(.14,.86,fieldB));vec3 hairPigment=mix(rgb,clamp(rgb*.46+hairInk*(.18+.48*lum),0.,1.),clamp(colorAmount,0.,1.)*clamp(.04+.83*materialMix.y+.28*compositionColor.y,0.,1.));vec3 pigment=mix(rgb,skinPigment,skinMask);pigment=mix(pigment,hairPigment,hairMask);if(baseLayer)pigment=sourceRGB;
  float lamp=.18+.95*exp(-.90*dot(h-headLamp,h-headLamp))*(.55+.55*headLook.y)+.15*lightAudio.y;float shading=clamp(lamp*lightingLook.x+.18*lightMix.y*lightingLook.z+.10*chapterLight-.16*(headLook.z-.5)+.30*lightingLook.w,.14,1.45);vec3 headCloud=mix(ink,vec3(.48),.30*(1.-compositionColor.z));rgb=mix(pigment*shading,headCloud*(.36+.58*lum),localShape);rgb=mix(rgb,rgb.brg,tear*.15*colorAmount);if(!baseLayer){float eyeL=1.-smoothstep(.28,1.,length((h-vec3(-.376,-.590,.078))/vec3(.091,.105,.069)));float eyeR=1.-smoothstep(.28,1.,length((h-vec3(.220,-.612,.097))/vec3(.091,.105,.069)));float e=max(eyeL,eyeR)*eyeGlow*(1.-smoothstep(.15,.55,localShape));e*=1.-smoothstep(.08,.52,peelMask);vec3 eyeInk=mix(mix(tintA,tintB,smoothstep(0.,.5,eyeRole)),tintC,smoothstep(.5,1.,eyeRole));rgb=mix(rgb,rgb*.60+mix(eyeInk,vec3(1.),.48)*.86,e);}if(arrivalGrade>0.){vec3 neutral=vec3(dot(sourceRGB,vec3(.2126,.7152,.0722)));vec3 arrivalRGB=mix(sourceRGB,neutral*vec3(.99,1.,1.02),.72*smoothstep(.08,.95,shape))*(.86+.14*exp(-.75*dot(h-vec3(-.45,-.9,.65),h-vec3(-.45,-.9,.65))));if(arrival){float glint=smoothstep(.67,.98,seed2)*(.30+.70*localShape);
 arrivalRGB*=1.+.18*arrivalMusic.x+.22*arrivalMusic.z*glint;
 arrivalRGB=mix(arrivalRGB,arrivalRGB*mix(vec3(1.),tintC,.42),.19*arrivalMusic.y*localShape);}
 rgb=mix(rgb,arrivalRGB,arrivalGrade);}if(baseLayer){float l=dot(sourceRGB,vec3(.2126,.7152,.0722));rgb=mix(sourceRGB,vec3(l),.16)*(.93+.10*shading);float inner=peelMask*smoothstep(.08,.55,peel);
 vec3 ceramic=mix(vec3(.24,.31,.36),vec3(.84,.95,.99),sqrt(clamp(l,0.,1.)));
 vec3 innerInk=mix(ceramic,ceramic*mix(tintB,vec3(1.),.58),.35);
 rgb=mix(rgb,innerInk*(.84+.16*shading+.14*lightAudio.y),.88*inner);}else rgb*=1.+.16*peelMask;rgb=mix(rgb,clamp(rgb*.72+tintB*.28,0.,1.),instanceTint);if(starWeight>.0001){vec3 st=mix(mix(tintA,tintC,seed2),vec3(.90,.94,1.),.65+.30*starBright);if(celestial.z==1.&&seed<.67)st=seed<.23?mix(vec3(1.,.85,.66),tintC,.20):mix(vec3(.64,.80,.97),tintA,.15);rgb=mix(rgb,st*((celestial.z==1.&&seed<.67?.66:.38)+.62*starBright+.16*celestialMotion.y),starWeight);}if(slot>0u){float gray=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(rgb,vec3(gray),instanceMaterial.x*.78);rgb+=instanceMaterial.y*.28*mix(tintA,tintC,seed)*smoothstep(.18,.78,gray);float ink=pow(.5+.5*sin(h.x*24.+h.z*19.+phase*.45),5.);rgb*=1.-instanceMaterial.z*.50*ink;}rgb=mix(rgb,sqrt(max(vec3(0.),rgb)),.26*formationLight);color=vec4(clamp(rgb,0.,1.)*arrivalExposure,alpha);return;
 }
 vec3 roomPrimary=mix(mix(tintA,tintB,smoothstep(0.,.5,roomLook.w)),tintC,smoothstep(.5,1.,roomLook.w));vec3 roomA=mix(tintA,roomPrimary,.62),roomB=mix(tintB,roomPrimary,.20),roomC=tintC;vec3 lp=orig;
 float overhead=.44*exp(-1.55*dot(lp-vec3(-.68,-.74,2.40),lp-vec3(-.68,-.74,2.40)))+.16*exp(-1.0*dot(lp-vec3(-.68,-.74,1.24),lp-vec3(-.68,-.74,1.24)));
 float lamp=1.32*exp(-1.90*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));
 float ribbed=1.12*exp(-2.2*dot(lp-vec3(1.08,-2.58,1.66),lp-vec3(1.08,-2.58,1.66)));
 float windows=1.08*exp(-1.28*dot(lp-vec3(.78,-2.30,1.96),lp-vec3(.78,-2.30,1.96)))+1.10*exp(-1.28*dot(lp-vec3(-1.92,-2.26,1.88),lp-vec3(-1.92,-2.26,1.88)));
 float sideBeam=.62*exp(-1.55*dot(lp-vec3(-2.66,-1.60,1.96),lp-vec3(-2.66,-1.60,1.96)))+.46*exp(-1.30*dot(lp-vec3(1.09,-2.58,1.82),lp-vec3(1.09,-2.58,1.82)));
 float rear=.28*exp(-1.12*dot(lp-vec3(-.70,.84,2.24),lp-vec3(-.70,.84,2.24)));
 float crossfade=.5+.5*sin(phase*.037+lightAudio.w*.75);float k=(.35+.48*lightAudio.x)*overhead+(.28+.46*lightAudio.x)*lamp;
 float snare=(.19+.29*lightAudio.y)*(mix(windows,sideBeam,crossfade)+ribbed*.82);float hats=(.11+.15*lightAudio.z)*(mix(sideBeam,windows,crossfade)+rear);
 k*=(.55+.65*lightMix.x)*lightingLook.x;snare*=(.55+.65*lightMix.y)*lightingLook.y;hats*=(.55+.65*lightMix.z)*lightingLook.z;float night=roomDark;vec3 sourceLight=roomA*k+roomB*snare+roomC*hats;
 float ambient=mix(1.,.075,night)*mix(.55,1.18,clamp(lightingLook.z,0.,1.));
 float wallMask=smoothstep(2.10,2.78,abs(orig.y))+smoothstep(1.95,2.78,abs(orig.x));wallMask=clamp(wallMask,0.,1.);float floorMask=1.-smoothstep(.16,.55,orig.z);
 float pigment=.5+.5*sin(orig.x*3.0+orig.z*2.8+phase*.10);
 float lampPool=clamp(lamp+ribbed,0.,1.);float windowPool=clamp(windows*.66,0.,1.);
 float stain=roomArt.y*(1.-localShape)*(.55+.75*roomLook.z);
vec3 grade=pow(max(rgb,vec3(.0)),vec3(1.10));
 vec3 shadowTint=mix(vec3(1.),mix(roomB,roomA,.38),roomRecolor*(.12+.25*roomLook.x));
 vec3 surfaceTint=mix(vec3(1.),mix(vec3(.62),roomA*1.28,.82),roomRecolor*(.55+.45*roomLook.x));
 vec3 illumination=mix(vec3(k+snare+hats),sourceLight,colorAmount);illumination+=night*(roomA*lampPool*(.28+.43*crossfade)+roomB*windowPool*(.14+.36*(1.-crossfade))+roomC*floorMask*.10);float practical=2.6*exp(-2.05*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));illumination=mix(vec3(practical+.035),illumination*(.75+1.10*roomLook.y)*(1.+1.25*lightingLook.w),openingLight);surfaceTint=mix(surfaceTint,mix(roomB,roomC,pigment)*1.55,stain*(.12+.48*wallMask+.25*floorMask));vec3 toned=grade*surfaceTint*ambient*shadowTint+grade*illumination*(.22+.74*night)*(.40+.60*night)+illumination*.018*glowAmount;toned=max(toned,grade*(.025+.012*(1.-night)));
 toned+=stain*.06*lampPool*roomA; float peak=max(toned.r,max(toned.g,toned.b));toned/=1.+.45*max(0.,peak-.78);

 toned=mix(rgb,toned,max(1.-openingLight,max(max(roomDark,roomRecolor),max(chapterLight*colorAmount,max(.28*lightAudio.w,.58*glowAmount)))));
 
 float iridescence=.5+.5*sin(seed*6.28+phase*.36+orig.z*.9);vec3 nebula=mix(mix(roomA,roomB,.5+.5*sin(az*2.+radius*1.8+cloudP.z*2.2+phase*.22)),roomC,pow(knots,7.)*.65);nebula=mix(mix(vec3(.33,.35,.37),vec3(.72,.69,.63),lum),nebula,openingLight);nebula=mix(vec3(dot(nebula,vec3(.2126,.7152,.0722)))*vec3(.86,.92,1.),nebula,clamp(.20+.48*structure+.32*compositionColor.z,0.,1.));toned=mix(toned,rgb,subjectRawMix*.18*(1.-night));rgb=mix(toned,nebula*(.14+1.18*structure+.12*lum+.26*beat),localShape*sqrt(colorAmount));
 rgb=mix(rgb,rgb.brg,tear*.52*colorAmount);rgb+=lightAudio.z*.023*highZone*roomC*(.3+.7*seed);
 
 if(a.w>=6u&&a.w<=9u){
   float lamp=a.w==6u?(.32+.06*sin(phase*.19)+.14*lightAudio.x):a.w==7u?(.23+.05*sin(phase*.17+2.)+.10*lightAudio.y):a.w==8u?(.18+.04*sin(phase*.28+1.)+.07*lightAudio.z):.16+.08*lightAudio.y;
   rgb=a.w==6u?roomA:a.w==7u?roomB:a.w==8u?roomC:mix(roomB,roomC,.65);
   
   // Emissive volume must not disappear because the surface palette is dark.
   // Preserve the original scene opacity and explicit lighting-off control.
   float brightness=max(rgb.r,max(rgb.g,rgb.b));rgb=mix(rgb/max(.22,brightness),vec3(1.),.18)*(.66+.34*brightness);
   float fixture=a.w==6u?lightingLook.x:a.w==7u?lightingLook.y:a.w==8u?lightingLook.z:.85;
   float lane=a.w==6u?fixtureHits.x:a.w==7u?fixtureHits.y:a.w==8u?fixtureHits.z:fixtureHits.w;
   float emission=(.90+.34*fixture)*(1.+.68*lightingLook.w)*(1.+2.2*lane);
   rgb=mix(rgb,vec3(1.),.22*lane);
   alpha*=mix(.65,1.,openingLight)*max(.16,lamp)*pow(glowAmount,.75)*7.8*emission*(1.-.42*smoothstep(.86,1.,localDissolution))*(1.-.10*subjectRawMix);
 }
 // Restrict the optical image to captured splats inside each frame.
 if(opticalStrength>.002 && (a.w==0u||a.w==2u) && localShape<.1){
   // Front-wall elevations use the captured window openings and their depth.
   vec2 pane=vec2((orig.x-(orig.x<-.8?-1.98:.40))/.37,(orig.z-1.83)/.62);
   float windowMask=(1.-smoothstep(.91,1.,max(abs(pane.x),abs(pane.y))))*(1.-smoothstep(.10,.19,abs(orig.y+2.89)));
   if(windowMask>.01){
     vec2 facet=abs(fract(pane*.8+.5)*2.-1.);
     vec3 glassLight=textureLod(opticalHistory,.12+.76*facet,0.).rgb;
     rgb=mix(rgb,glassLight*roomC+.12*rgb,windowMask*opticalStrength*.58);
   }

 }
 if(starWeight>.0001){vec3 st=mix(mix(tintB,tintC,seed2),vec3(.90,.94,1.),.65+.30*starBright);rgb=mix(rgb,st*(.38+.62*starBright+.16*celestialMotion.y),starWeight);}rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);
}`;
export const fs=`#version 300 es
precision highp float;precision highp int;in vec2 coord;in vec4 color;flat in vec3 worldPos;flat in highp uint grainId;flat in float subjectRaw;flat in float headContribution;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outHead;uniform float rawMix,phase;
uint hashNoise(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
void main(){float r=dot(coord,coord);if(r>9.)discard;float a=min(.995,color.a*exp(-.50*r));if(a<.003)discard;uvec2 pixel=uvec2(gl_FragCoord.xy);float g=float(hashNoise(pixel.x*73856093u^pixel.y*19349663u^grainId*83492791u^uint(floor(phase*1.5)))&0x00ffffffu)/16777216.;float region=.5+.5*sin(worldPos.x*2.7+worldPos.y*1.9+worldPos.z*3.1);float grain=mix(.035+.09*region,.54+.34*region,subjectRaw);a=mix(a,a>g?1.:0.,grain);if(a<.003)discard;outColor=vec4(color.rgb*a,a);outHead=vec4(color.rgb*a*headContribution,a);}`;
// The head contribution is already occlusion-weighted by the shared sorted draw.
// Room contribution is the residual; no separate opaque layer is placed over the other.
export const subjectFS=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D combinedTex,headTex,previousCombined,previousHead;
uniform vec4 headFx,roomFx,headTone,roomTone,headTime,roomTime;
uniform float clock,hasHistory;
uniform vec2 pixel;
const vec3 luma=vec3(.2126,.7152,.0722);
vec3 part(vec3 all,vec3 h,bool head){h=min(all,h);return head?h:max(all-h,vec3(0.));}
bool outside(vec2 p){return any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)));}
vec3 lane(vec2 p,bool head){
 if(outside(p))return vec3(0.);
 return part(texture(combinedTex,p).rgb,texture(headTex,p).rgb,head);
}
vec3 historyLane(vec2 p,bool head){
 if(outside(p))return vec3(0.);
 return part(texture(previousCombined,p).rgb,texture(previousHead,p).rgb,head);
}
vec3 treatment(vec2 p,bool head,vec4 w,vec4 tone,vec4 memory){
 if(max(max(max(w.x,w.y),max(w.z,w.w)),max(max(dot(tone,vec4(1.)),dot(memory,vec4(1.))),0.))<.001)return lane(p,head);
 float dir=head?1.:-1.,row=floor(p.y*35.),gate=pow(.5+.5*sin(row*2.17+clock*.75),5.);
 vec2 q=p+vec2(dir*(.042*w.y*sin(p.y*29.+clock*.82)+.034*w.w*gate),.011*w.y*sin(p.x*21.-clock*.64));
 if(tone.z>.001){vec2 stepSize=pixel*(1.+17.*tone.z);q=mix(q,(floor(q/stepSize)+.5)*stepSize,tone.z);}
 vec3 c=lane(q,head);
 if(w.x+w.w>.001){vec2 split=vec2(dir*(.012*w.x+.017*w.w)*(.6+.4*sin(p.y*16.+clock*.6)),.005*w.x);
   c.r=lane(q+split,head).r;c.b=lane(q-split,head).b;}
 if(w.z>.001){vec2 d=pixel*(2.+w.z*12.);vec3 bloom=(lane(q+vec2(d.x,0.),head)+lane(q-vec2(d.x,0.),head)+lane(q+vec2(0.,d.y),head)+lane(q-vec2(0.,d.y),head))*.25;
   c+=w.z*.42*max(bloom-vec3(.12),vec3(0.));}
 float lum=dot(c,luma);
 if(tone.x>.001){float cut=smoothstep(.19,.32,lum);c=mix(c,mix(c*.26,c*.42+vec3(.55),cut),tone.x);}
 if(tone.y>.001){float quant=floor(lum*5.+.5)/5.;c=mix(c,c*quant/max(lum,.025),tone.y);}
 if(tone.w>.001){float edge=length(vec2(dot(lane(q+vec2(pixel.x*2.,0.),head)-c,luma),dot(lane(q+vec2(0.,pixel.y*2.),head)-c,luma)));
   c=mix(c,c*.55+smoothstep(.04,.16,edge)*vec3(.7,.85,.92),tone.w);}
 if(memory.w>.001)c*=1.-memory.w*.40*(.5+.5*cos(p.y/pixel.y*3.14159));
 if(memory.z>.001){
   // Local rank exchange along scanlines, sorted within a four-pixel run.
   int col=int(floor(q.x/pixel.x)),rank=col-int(floor(float(col)/4.))*4;
   vec2 base=q-vec2(float(rank)*pixel.x,0.);vec3 order[4];
   for(int i=0;i<4;i++)order[i]=lane(base+vec2(float(i)*pixel.x,0.),head);
   for(int i=0;i<3;i++)for(int j=0;j<3-i;j++)if(dot(order[j],luma)>dot(order[j+1],luma)){vec3 t=order[j];order[j]=order[j+1];order[j+1]=t;}
   c=mix(c,order[clamp(rank,0,3)],memory.z);
 }
 if(hasHistory>.5&&memory.x+memory.y>.001){
   vec2 cell=floor(q/ (pixel*18.)),stepDir=vec2(sin(dot(cell,vec2(1.7,3.1))),cos(cell.y*.72+clock*.18));
   vec2 oldUV=q+pixel*stepDir*(2.+17.*memory.y);
   float hold=memory.x*(.40+.45*step(.0,sin(cell.x+cell.y+floor(clock*2.))))+memory.y*.86*gate;
   c=mix(c,historyLane(oldUV,head),min(.91,hold));
 }
 return c;
}
void main(){
 outColor=vec4(clamp(treatment(uv,true,headFx,headTone,headTime)+treatment(uv,false,roomFx,roomTone,roomTime),0.,1.),1.);
}`;
export const postVS=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const postFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D frameTex,historyTex;uniform vec2 pixel;uniform float t,echo,glow,vanish,kick,snare,hats,enabled,historyReady,aspect,colorDrift,drive,grainAmount;uniform float fx[43];uniform float beatPush;uniform float fxSeed,foldSeed,foldZoom,foldDepth,foldSymmetry;uniform vec3 eye,rightV,upV,forwardV,tintA,tintB,tintC;uniform vec2 focal,viewport;uniform float fogLevel,fogRoom;uniform vec4 beatBands;
float hash(float x){return fract(sin(x*127.1+71.7)*43758.5453);} 
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);} 
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y);} 
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.02+vec2(19.1,-7.3);a*=.5;}return v;} 
float bayer(vec2 p){ivec2 q=ivec2(mod(floor(p),4.));int a=((q.x^q.y)&1)*2+(q.y&1);int b=(((q.x>>1)^(q.y>>1))&1)*2+((q.y>>1)&1);return (float(4*a+b)+.5)/16.;}
float glyphMask(int i,ivec2 p){
 if(p.x<0||p.x>4||p.y<0||p.y>6)return 0.;
 int rows[56]=int[56](
  0,0,0,0,0,0,0,
  0,0,0,0,0,4,0,
  0,0,4,0,0,4,0,
  0,4,4,31,4,4,0,
  0,17,10,4,10,17,0,
  10,31,10,10,31,10,0,
  14,17,23,21,23,16,14,
  31,31,31,31,31,31,31
 );
 int idx=clamp(i,0,7)*7+p.y; int row=rows[idx];
 return float((row>>(4-p.x))&1);
} 
vec2 foldCoords(vec2 p,float amt,float seed){float strips=6.+floor(hash(seed+19.)*13.);float band=floor((p.y+.15*noise(vec2(p.x*5.,seed)))*strips);float gate=smoothstep(.40,.95,noise(vec2(band*1.7,seed*3.1)));float local=noise(vec2(band*2.3,seed*7.3))-.5;p.x=mix(p.x,fract(p.x*(1.15+gate*1.9)+local*.65),amt*gate);p.y+=amt*(gate-.5)*.06*(noise(vec2(seed,p.x*7.))-0.5);return p;} 
vec3 fogLight(vec3 p,vec3 source,vec3 axis,vec3 hue,float pulse){vec3 delta=p-source;float along=dot(delta,axis);float width=.12+.31*max(along,0.);float cone=exp(-dot(delta-axis*along,delta-axis*along)/(width*width))*smoothstep(0.,.20,along)*(1.-smoothstep(1.5,3.3,along));return hue*cone*(.30+.22*pulse);}
vec3 atmosphere(){if(fogLevel<.003||fogRoom<.003)return vec3(0.);vec2 q=(gl_FragCoord.xy-viewport*.5)/focal;vec3 ray=normalize(forwardV+rightV*q.x+upV*q.y);vec3 acc=vec3(0.);for(int i=0;i<8;i++){float t=.22+float(i)*.37;vec3 p=eye+ray*t;float bound=smoothstep(-2.90,-2.65,p.x)*(1.-smoothstep(1.20,1.52,p.x))*smoothstep(-2.92,-2.66,p.y)*(1.-smoothstep(.88,1.12,p.y))*smoothstep(.25,.42,p.z)*(1.-smoothstep(2.85,3.05,p.z));if(bound<.001)continue;vec3 a=fogLight(p,vec3(-2.53,-1.73,1.96),normalize(vec3(.23,.16,1.)),tintA,beatBands.x);vec3 b=fogLight(p,vec3(-.68,-.74,2.40),vec3(0.,0.,-1.),tintB,beatBands.y);vec3 c=fogLight(p,vec3(.78,-2.30,1.96),normalize(vec3(-.20,1.,-.25)),tintC,beatBands.z);vec3 d=fogLight(p,vec3(-1.92,-2.26,1.88),normalize(vec3(.20,1.,-.25)),tintB,beatBands.x);vec3 e=fogLight(p,vec3(1.08,-2.58,1.66),normalize(vec3(-.6,.35,.45)),tintB,beatBands.y);acc+=bound*(a+b+c+d+e*.65)*(.50+.50*noise(p.xy*2.+p.z+t*.1));}return acc*.065*pow(fogLevel,1.25)*fogRoom;}
void main(){
 vec2 p=.5+(uv-.5)*(1.-.065*beatPush);float seed=fxSeed;float energy=clamp(drive,0.,1.);float m=clamp(colorDrift,0.,1.);
 
 if(fx[13]>.001){vec2 q=p-.5;q.x*=aspect;float amt=fx[13];float a=.34+sin(t*.025+foldSeed)*.24;for(int j=0;j<5;j++){float w=smoothstep(float(j),float(j)+.75,foldDepth);vec2 r=abs(q)-vec2(.16+.035*sin(foldSeed*.31+float(j)),.12);r=mat2(cos(a),sin(a),-sin(a),cos(a))*r;q=mix(q,r*(1.+.055*float(j)),w);}float ang=atan(q.y,q.x),rad=length(q);float wedge=6.283185307/max(2.,foldSymmetry);float folded=abs(mod(ang+wedge*.5,wedge)-wedge*.5);q=mix(q,vec2(cos(folded),sin(folded))*rad,smoothstep(.18,.92,amt));q.x/=aspect;p=mix(p,.5+q*1.4/foldZoom,smoothstep(0.,1.,amt));}
 if(fx[34]>.001){vec2 q=(p-.5)*vec2(aspect,1.);float a=atan(q.y,q.x)+t*.025;float w=6.2831853/8.;a=abs(mod(a+w*.5,w)-w*.5);p=mix(p,.5+vec2(cos(a),sin(a))*length(q)/vec2(aspect,1.),fx[34]);}
 if(fx[36]>.001){p+=fx[36]*.18*vec2(fbm(p*4.+seed+t*.035)-.5,fbm(p*4.+seed+vec2(17.,4.)-t*.03)-.5);}
 if(fx[40]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[40]*2.5*dot(q,q));}
 if(fx[37]>.001){vec2 q=p*mix(1.,5.,fx[37]);p=mix(p,1.-abs(mod(q,2.)-1.),fx[37]);}
 if(fx[14]>.001){vec2 q=p*vec2(5.,5./aspect)+vec2(seed*.17,t*.035);float f=fbm(q),g=fbm(q+vec2(3.8,6.2));p+=fx[14]*vec2(f-.48,g-.48)*.32;}
 if(fx[16]>.001){vec2 cell=floor(p*vec2(12.,8.));float j=hash21(cell+seed);p+=fx[16]*step(.55,j)*vec2(j-.5,hash(j*17.)-.5)*.075;}
 if(fx[5]>.001){vec2 q=foldCoords(p,fx[5],seed);float variant=hash(floor(seed*3.1));if(variant>.33)q=vec2(q.y,q.x);if(variant>.66){vec2 r=(q-.5)*mat2(.7071,.7071,-.7071,.7071);r=foldCoords(r+.5,fx[5]*.8,seed+7.);q=.5+vec2(r.x*.7071-r.y*.7071,r.x*.7071+r.y*.7071);}p=mix(p,q,fx[5]*.82);}
 if(fx[9]>.001){vec2 q=p*vec2(7.,5.);float rise=sin(q.y*1.4+t*.27+sin(q.x*.8))+.4*sin(q.y*3.1-t*.35+q.x);float mask=.24+.76*smoothstep(.10,.9,.5+.5*sin(q.x*.65+q.y*.32-t*.06));p+=fx[9]*mask*vec2(rise*(.014+.018*kick),sin(q.x*1.6+t*.18)*.008);}
 if(fx[10]>.001){float band=floor(p.y*(3.+floor(hash(seed+10.)*6.)));float mask=max(.22+.16*mod(band,2.),smoothstep(.52,.88,noise(vec2(band*1.1,seed*5.1))));vec2 q=vec2(fract(p.x*(1.+1.4*fx[10])+band*.11),p.y);p=mix(p,q,fx[10]*.58*mask);}
 if(fx[24]>.001){float r=floor(p.y*(18.+floor(hash(seed+24.)*93.)));p.x+=fx[24]*(hash(r+seed*9.)-.5)*.18*step(.45,hash(r+seed));p.y=mix(p.y,(floor(p.y*80.)+.5)/80.,fx[24]*.35);} if(fx[32]>.001){p.x+=fx[32]*(.014*sin(p.y*110.+t*.35)+.035*noise(vec2(floor(p.y*28.),seed)));}
 if(fx[12]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[12]*.22*sin(length(q)*21.-t*.38));}

 // Irregular mesh-like breakup, with a coherent offset per Voronoi fragment.
 if(fx[22]>.001){vec2 g=p*vec2(11.,8.),base=floor(g),f=fract(g),best=vec2(0.);float md=10.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 k=vec2(float(x),float(y));vec2 cell=base+k;vec2 site=vec2(hash21(cell+seed),hash21(cell+seed+27.));vec2 d=k+site-f;float n=dot(d,d);if(n<md){md=n;best=cell;}}}float a=hash21(best+seed);p+=fx[22]*smoothstep(.28,.75,a)*vec2(a-.5,hash21(best+19.)-.5)*.17;}
 // Misalignment: offset selected panels in both axes, independent of chromatic effects.
 if(fx[23]>.001){vec2 block=floor((p+vec2(.03*noise(p*5.+seed),0.))*vec2(5.,9.));float h=hash21(block+seed);p+=fx[23]*step(.54,h)*vec2(h-.5,hash21(block+12.)-.5)*.085;}
 // Shader glitch: continuously evolving coordinate shearing and quantized phase.
 if(fx[21]>.001){vec2 q=p-.5;float angle=fx[21]*(.24+.13*snare)*sin(q.y*17.+t*.32+seed);q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;p=mix(p,.5+q+vec2(sin(q.y*40.+t)*.022,cos(q.x*22.-t)*.018),fx[21]);}
 p=1.-abs(mod(p,2.)-1.);vec3 col=texture(frameTex,p).rgb;
 float reg=clamp(fx[6]+m*.25,0.,1.);if(reg>.001){vec2 o=reg*vec2(.012+.010*sin(t*.11)+.012*snare,.006*cos(t*.17));vec3 c=vec3(texture(frameTex,1.-abs(mod(p+o,2.)-1.)).r,col.g,texture(frameTex,1.-abs(mod(p-o,2.)-1.)).b);col=mix(col,c,smoothstep(0.,.30,reg));}

 // RGB splitting is separate from the print-like misregistration treatment.
 if(fx[20]>.001){vec2 d=normalize(vec2(cos(seed+t*.12),sin(seed+t*.12)));vec2 o=d*fx[20]*(.009+.018*snare+.012*energy);vec3 rgb=vec3(texture(frameTex,clamp(p+o,0.,1.)).r,texture(frameTex,clamp(p-o*.35,0.,1.)).g,texture(frameTex,clamp(p-o*1.5,0.,1.)).b);col=mix(col,rgb,fx[20]);}
 // Threshold-constrained local pixel sorting: rank a bounded 1D run by luminance.
 
 // JPEG-like block chroma displacement, banding and local quantization.
 if(fx[19]>.001){vec2 block=floor(p/pixel/(4.+floor(hash(seed+19.)*7.)));float h=hash21(block+seed);vec2 center=(block*(4.+floor(hash(seed+19.)*7.))+vec2(2.+6.*hash21(block+3.1),2.+6.*hash21(block+7.4)))*pixel;vec3 c=texture(frameTex,clamp(center+vec2((h-.5)*.025*fx[19],(hash21(block+9.2)-.5)*.012*fx[19]),0.,1.)).rgb;float l0=dot(col,vec3(.299,.587,.114));float lc=dot(c,vec3(.299,.587,.114));float steps=mix(40.,6.,fx[19]);float lo=floor(steps),hi=lo+1.;float yq=mix(floor(l0*lo+.5)/lo,floor(l0*hi+.5)/hi,fract(steps));vec3 quant=vec3(yq)+(c-lc)*1.3;col=mix(col,quant,fx[19]*mix(.35,1.,smoothstep(.18,.74,h)));}
 float l=dot(col,vec3(.2126,.7152,.0722));col=mix(col,vec3(l),fx[0]);col=mix(col,col.brg,fx[1]);col=mix(col,vec3(col.r*.62+col.g*.38,col.g*.44+col.b*.56,col.b*.58+col.r*.42),fx[2]);col=mix(col,1.-col,fx[3]*smoothstep(.008,.095,max(col.r,max(col.g,col.b))));
 if(m>.001){vec3 drift=mix(col.gbr,col.brg,.5+.5*sin(t*.065));vec3 palette=mix(mix(tintA,tintB,.5+.5*sin(p.y*7.+t*.04)),tintC,.5+.5*sin(p.x*5.-t*.03));col=mix(col,drift,m*.20);col=mix(col,col*palette,m*(.08+.10*drive)*(0.45+0.55*noise(p*6.+seed)));}
 
 if(fx[16]>.001&&historyReady>.5){float cell=hash21(floor(uv*vec2(12.,8.))+seed);col=mix(col,texture(historyTex,uv).rgb,fx[16]*step(.42,cell)*.8);}
 float persistence=max(echo*.09,fx[12]*.30)*historyReady*(1.-smoothstep(.32,.88,fx[4]+fx[17]+fx[18]+fx[19])); if(persistence>.001){vec2 q=.5+(uv-.5)*(1.+fx[12]*.035);vec3 hist=texture(historyTex,clamp(q,0.,1.)).rgb;col=mix(col,mix(col,hist*.94,.82),persistence);}
 // Independent image-derived material treatments.
 if(fx[15]>.001){
  float amt=fx[15];vec2 sp=gl_FragCoord.xy;float lum=dot(col,vec3(.2126,.7152,.0722));
  float style=floor(hash(floor(seed*2.))*8.);float fine=hash21(floor(sp)+floor(seed*3.))-.5;
  float paper=noise(sp*.21+seed)*.65+noise(sp*.77+seed)*.35;
  float region=.35+.65*noise(p*6.+seed);vec3 material=col;
  if(style<1.){float toner=smoothstep(.20,.75,lum+(paper-.5)*.32);material=mix(vec3(.07,.065,.055),vec3(.96,.94,.86),toner);material=mix(material,col,.22);}
  else if(style<2.){material=col*(.67+.45*paper)+fine*.09;}
  else if(style<3.){vec2 o=pixel*(1.+4.*amt);vec3 a=texture(frameTex,clamp(p+o,0.,1.)).rgb,b=texture(frameTex,clamp(p-o,0.,1.)).rgb;material=mix(col,min(a,b),.65)+fine*.055;}
  else if(style<4.){float scan=.76+.24*cos(sp.y*3.14159265);float mask=mod(floor(sp.x),3.);vec3 phosphor=vec3(mask<.5?1.:.60,mask>.5&&mask<1.5?1.:.60,mask>1.5?1.:.60);material=col*scan*phosphor*1.25;}
  else if(style<5.){vec2 o=pixel*2.;float a=dot(texture(frameTex,clamp(p+o,0.,1.)).rgb-texture(frameTex,clamp(p-o,0.,1.)).rgb,vec3(.333));material=clamp(col*.78+vec3(.14+a*1.7),0.,1.);}
  else if(style<6.){float wave=sin(sp.x*.31+sp.y*.27)*sin(sp.x*.34-sp.y*.20);material=col*(.90+.15*wave)+fine*.08;}
  else if(style<7.){float dust=step(.996,hash21(floor(sp*.4)+floor(seed)));material=col*(.78+.35*paper)+fine*.06+dust*.10;}
  else{float levels=5.+floor(hash(seed*7.)*5.);material=floor(clamp(col+(paper-.5)*.13,0.,1.)*levels+.5)/levels+fine*.065;}
  col=mix(col,material,amt*region*smoothstep(.001,.035,max(col.r,max(col.g,col.b))));
 }
 if(grainAmount>.001){float fine=hash21(floor(gl_FragCoord.xy)+vec2(floor(t*5.),31.))-.5;float mask=fbm(uv*vec2(8.,5.)+vec2(t*.024,0.));float level=dot(col,vec3(.2126,.7152,.0722));col+=fine*grainAmount*(.012+.075*mask+.024*hats)*sqrt(max(0.,level*(1.-level)));}
 col+=atmosphere();outColor=vec4(clamp(max(col*(1.-min(vanish,.76)),vec3(0.)),0.,1.),1.);
}`;
export const copyFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D image;void main(){outColor=texture(image,uv);}`;
