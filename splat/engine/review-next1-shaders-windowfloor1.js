/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
import './geometry-kernel.js?v=r5-35a195a294ac';
import {lightUniforms,roomLightGLSL,surfaceLightGLSL} from './lighting.js?v=solstice10';
export const vs=`#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in uint splatId;
uniform sampler2D opticalHistory; uniform float opticalStrength; uniform sampler2D posTex; uniform usampler2D attrTex; uniform usampler2D shTex; uniform int texWidth;
uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport;
uniform float phase,motion,dissolution,colorAmount,glowAmount,speedAmount,travelPulse,qualityScale,openingLight;
uniform vec3 faceLamps; uniform vec4 bandLamps; uniform vec4 bands,rhythm,lightMix,lightAudio; uniform float visualMode,ringMix,ribbonMix,coverage; uniform bool useSh,clean,sourceInspection,guidedParticle; uniform float cloudSpin,vanish,glitch,chapterLight; uniform vec3 tintA,tintB,tintC,bgColor; uniform float isolate,roomDark,roomRecolor,rawMix,repairMix;uniform vec4 roomArt;uniform vec2 architecture;uniform float roomWarpAmount;uniform float arrivalRepairGate,filamentAmount,filamentBeat;uniform bool headScene; uniform vec4 sceneMix;uniform vec3 headOffset,roomOffset;uniform bool arrival;uniform float arrivalExposure,arrivalGrade;uniform vec3 arrivalMusic;uniform float formationLight;uniform mat3 headRotation;uniform mat3 serpentCopyRotation[8];uniform bool serpentFacingEnabled;uniform mat3 headMatrix,roomMatrix;uniform vec2 headField,roomField,subjectShapes,materialMix;uniform vec4 faceRegion,faceShift,compositionColor,headLook,roomLook;uniform vec3 headLamp,regionalMorph,roomPools;uniform vec4 regionMaterial;uniform float peel,peelFade,peelStyle,peelRelease,eyeGlow;uniform vec4 fixtureHits;uniform vec4 lightingLook;uniform float eyeRole;uniform vec4 celestial;uniform vec3 celestialMotion;uniform vec4 surfaceClip;uniform vec4 pileState;uniform vec2 isolationMask;uniform vec4 isolationRegion;uniform vec4 copyTransform[8];uniform vec4 copyStyle[8];uniform vec3 copyTreatment[8];
out vec2 coord; out vec4 color; out float clipDistance; flat out vec3 worldPos; flat out float groupId;flat out float subjectRaw;  flat out uint grainId; flat out float headContribution; flat out float faceSurface;
vec3 bytes(uint x){return vec3(float(x&255u),float((x>>8u)&255u),float((x>>16u)&255u));}
vec3 view(vec3 x){return vec3(dot(x,rightV),dot(x,upV),dot(x,forwardV));}
vec3 rotateQ(vec3 v,vec3 q,float w){return v+2.0*cross(q,cross(q,v)+w*v);} vec2 jac(vec3 a,vec3 p){return focal*(a.xy-p.xy*a.z/p.z)/p.z;}
uint hash32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
float rnd(uint x){return float(hash32(x)&0x00ffffffu)/16777216.0;}
vec3 cloudTarget(uint id){float z=2.*rnd(id^0x19a2u)-1.;float a=6.283185307*rnd(id^0x94bdu);float u=rnd(id^0xafe2u);float r=2.85*pow(u,.55);float h=sqrt(max(0.,1.-z*z));r*=.72+.24*sin(a*3.+z*4.)+.16*sin(a*7.-z*5.)+.12*sin(a*13.+z*11.)+.12*(rnd(id^0x6b19u)-.5);return vec3(cos(a)*h*1.08,sin(a)*h*.94,z*.90)*r;}

${globalThis.SplatGeometry.glsl}
${lightUniforms}
${roomLightGLSL}
${surfaceLightGLSL}
uniform vec4 objectPos[4],objectStyle[4],objectInfo[4];uniform mat3 objectMatrix[4];uniform vec2 objectFaceFade;
uniform float neutralGrade;uniform float roomWindowPaneGrade;uniform float capturedRoomDaylight;
uniform vec4 objectDensityGain;
uniform float headNaturalGrade;
uniform float guidedRoomAdditive;
uniform int paperPeelPass;uniform float paperMaskReveal;
uniform bool spongeNaturalAuto;
uniform bool spongeGuideNeutral;
// Source-local, measured lettering patch; trim just captured bright neutral
// highlights. No lamp, glow, silhouette change or altered hue.
float spongeLabelGain(vec3 p,vec3 captured){
 float az=atan(p.y,p.x),mask=smoothstep(-.435,-.39,p.z)*(1.-smoothstep(-.237,-.19,p.z))*smoothstep(-2.05,-1.82,az)*(1.-smoothstep(-.83,-.55,az));
 float l=dot(captured,vec3(.2126,.7152,.0722)),chroma=max(captured.r,max(captured.g,captured.b))-min(captured.r,min(captured.g,captured.b));
 return 1.-.23*mask*smoothstep(.62,.89,l)*(1.-smoothstep(.20,.43,chroma));
}

vec3 neutralPigment(vec3 src,vec3 irradiance){float gain=relightEnabled?clamp(sqrt(max(0.,dot(irradiance,vec3(.2126,.7152,.0722)))),.55,1.18):1.;return src*min(gain,1./max(.000001,max(src.r,max(src.g,src.b))));}
vec3 naturalHeadPigment(vec3 src,vec3 irradiance,float confidence){
 float l=max(0.,dot(irradiance,vec3(.2126,.7152,.0722)));
 float gain=relightEnabled?mix(1.,clamp(sqrt(l),.78,1.13),.65*clamp(confidence,0.,1.)):1.;
 return src*min(gain,1./max(.000001,max(src.r,max(src.g,src.b))));
}
void renderObject(uint id,int k,vec4 pp,uvec4 a){
 vec4 os=objectStyle[k],op=objectPos[k],oi=objectInfo[k];if(uint(oi.w)!= (a.w&255u)){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}mat3 M=objectMatrix[k];float seed=rnd(id^0x26c1u),h=os.w;faceSurface=1.-smoothstep(.14,.65,h);vec3 local=pp.xyz*(1.+h*(1.2+1.8*seed))+h*(vec3(rnd(id^0x914u),rnd(id^0x927u),rnd(id^0x939u))-.5)*.65;float tw=oi.z*local.z,ct=cos(tw),st=sin(tw);mat2 tr=mat2(ct,st,-st,ct);local.xy=tr*local.xy;mat3 J=mat3(ct,st,0.,-st,ct,0.,-oi.z*local.y,oi.z*local.x,1.);vec3 p=op.xyz+M*(local*op.w);worldPos=p;groupId=float(a.w&255u);grainId=id;subjectRaw=0.;headContribution=isolationMask.x==4.?((isolationMask.y<.5||int(isolationMask.y)==k+1)?1.:0.):isolationMask.x==0.&&oi.x<.5?1.:0.;
 vec3 v=view(p-eye);float alpha=float(a.x>>24u)/255.*os.x;if(objectDensityGain[k]>1.&&os.x>.998&&h<.002&&oi.x<.002&&os.y<.002&&os.z<.002)alpha=(1.-pow(1.-clamp(alpha/os.x,0.,1.),objectDensityGain[k]))*os.x;if(v.z<.01||v.z>32.||alpha<.002){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 q=bytes(a.z)/127.5-1.;float w=sqrt(max(0.,1.-dot(q,q)));float qn=max(.001,length(vec4(q,w)));q/=qn;w/=qn;vec3 sc=exp(bytes(a.y)/16.-10.)*op.w;sc*=mix(clamp(pow(1./max(.08,oi.y),.34),1.,2.4),.65,h);vec3 aq=M*J*rotateQ(vec3(sc.x,0,0),q,w),bq=M*J*rotateQ(vec3(0,sc.y,0),q,w),cq=M*J*rotateQ(vec3(0,0,sc.z),q,w);vec2 A=jac(view(aq),v),B=jac(view(bq),v),D=jac(view(cq),v);float xx=dot(vec3(A.x,B.x,D.x),vec3(A.x,B.x,D.x))+.27,yy=dot(vec3(A.y,B.y,D.y),vec3(A.y,B.y,D.y))+.27,xy=A.x*A.y+B.x*B.y+D.x*D.y;float mid=(xx+yy)*.5,rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy));float l1=max(.27,mid+rad),l2=max(.27,mid-rad);vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1,0):vec2(0,1));vec2 ortho=vec2(-axis.y,axis.x);vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.);float cap=min(80.*qualityScale,viewport.y*.24);vec2 pixel=focal*v.xy/v.z+corner.x*axis*min(cap,3.*sqrt(l1))+corner.y*ortho*min(cap,3.*sqrt(l2));gl_Position=vec4(pixel*2./viewport,0.,1.);coord=corner*3.;
 vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.-.5)*(.2820948/.15),0.,1.);vec3 objectSource=rgb;if(spongeGuideNeutral&&sourceInspection&&(a.w&255u)==14u&&h<=.002)objectSource*=spongeLabelGain(pp.xyz,objectSource);vec3 neutralLight=vec3(1.);if(!sourceInspection&&useSh&&h<.35){uvec4 sh=texelFetch(shTex,ivec2(int(id)%texWidth,int(id)/texWidth),0);if(sh.w!=0u){vec3 d=normalize(inverse(M)*(p-eye));vec3 x=(bytes(sh.x)-128.)/128.,y=(bytes(sh.y)-128.)/128.,z=(bytes(sh.z)-128.)/128.;rgb=clamp(rgb+.34*.4886025*(-d.y*x+d.z*y-d.x*z),0.,1.);}}
 float lum=dot(rgb,vec3(.2126,.7152,.0722));vec3 ink=((a.w&255u)==12u||(a.w&255u)==14u)?tintC:tintA;rgb=mix(rgb,rgb*.48+ink*(.25+.55*lum),os.y*colorAmount);vec3 n=normalize(pp.xyz+vec3(.0001));if(((a.w&255u)==12u||((a.w&255u)==14u&&neutralGrade<=.00001))){float capN=smoothstep(.43,.49,abs(pp.z));n=normalize(mix(vec3(pp.xy,.0001),vec3(0,0,sign(pp.z)),capN));}n=normalize(transpose(inverse(M*J))*n);if(relightEnabled){vec3 rp=roomLightPoint(p);float roomWeight=clamp(oi.x,0.,1.)*roomTargetWeight(rp,sceneMix.y,subjectShapes.y);vec3 light=portraitIrradiance(n,1.);if(roomWeight>.0001)light=mix(light,roomIrradiance(rp,n,0.,1.,1.),roomWeight);neutralLight=light;rgb=mix(rgb,lightTone(rgb,light),relightBlend);rgb+=os.z*glowAmount*relightBlend*mix(ink,vec3(1),.35)*(.12+.36*lum);}
 rgb=mix(rgb,mix(ink,vec3(.86,.91,1.),pow(seed,7.))*(.3+.7*seed),h*.8);alpha=mix(alpha,os.x*(.15+.70*pow(seed,3.)),h);
 if(relightEnabled&&!sourceInspection&&((a.w&255u)==12u||(a.w&255u)==14u)){
   float edge=1.-abs(n.z);
   float response=(a.w&255u)==12u?bandLamps.w:bandLamps.y;
   rgb+=mix(ink,vec3(1.,.62,.28),.32)*(.12*response+.08*bandLamps.z*edge)*(1.-h)*relightBlend;
 }
 float pigmentFloor=spongeNaturalAuto&&(a.w&255u)==14u?.70:0.;float nw=max(neutralGrade,pigmentFloor)*(1.-smoothstep(.08,.60,h));vec3 outPigment=sourceInspection?objectSource:mix(clamp(rgb,0.,1.)*arrivalExposure,neutralPigment(objectSource,neutralLight),nw);
 // Apply the verified source-coordinate highlight trim only to intact automatic SpongeBob.
 // Keep source inspection, deliberate/manual palette, dissolved shape and other objects exactly as before.
 if(!sourceInspection&&spongeNaturalAuto&&(a.w&255u)==14u)outPigment*=mix(1.,spongeLabelGain(pp.xyz,objectSource),1.-smoothstep(.002,.08,h));
 color=vec4(outPigment,alpha);
}
// Measured front-wall aperture masks, in original scan coordinates. Exclude sash/mullions.
float edgeBox(float x,float lo,float hi){return smoothstep(lo,lo+.018,x)*(1.-smoothstep(hi-.018,hi,x));}
float paneMask(vec3 p,int i){float x=p.x,z=p.z;float a,b;if(i==3){a=max(edgeBox(x,-2.29,-2.085),max(edgeBox(x,-2.05,-1.825),edgeBox(x,-1.80,-1.59)));b=max(edgeBox(z,1.12,1.47),max(edgeBox(z,1.51,1.85),edgeBox(z,1.89,2.23)));}else{a=max(edgeBox(x,.13,.35),max(edgeBox(x,.37,.58),edgeBox(x,.61,.79)));b=max(edgeBox(z,1.15,1.49),max(edgeBox(z,1.53,1.89),edgeBox(z,1.93,2.28)));}return a*b*(1.-smoothstep(.10,.23,abs(p.y+2.91)));}
vec3 windowRadiance(vec3 p,int i){vec4 e=roomLightEnergy[i];float sky=.72+.28*smoothstep(1.12,2.30,p.z);return e.rgb*(1.-exp(-e.w*.30))*sky;}
vec3 fixtureEmission(vec3 p,vec3 material){vec3 outLight=vec3(0.);float bright=dot(material,vec3(.2126,.7152,.0722));
 // Chandelier shade cluster, upper pole shade, ribbed shade, and measured TV screen.
 float radial=length(p.xy-vec2(-.68,-.74));float ch=smoothstep(.11,.19,radial)*(1.-smoothstep(.33,.41,radial))*edgeBox(p.z,2.31,2.73)*smoothstep(.18,.56,bright);
 float book=(1.-smoothstep(.07,.21,length(p.xy-vec2(-2.53,-1.73))))*edgeBox(p.z,1.73,2.12)*smoothstep(.12,.48,bright);
 float rib=(1.-smoothstep(.09,.24,length(p.xy-vec2(1.08,-2.58))))*edgeBox(p.z,1.46,1.94)*smoothstep(.12,.46,bright);
 float tv=edgeBox(p.x,-1.14,-.39)*edgeBox(p.z,1.08,1.56)*(1.-smoothstep(.020,.064,abs(p.y+2.253)))*mix(.48,1.,1.-smoothstep(.20,.48,bright));
 float masks[4]=float[4](ch,book,rib,tv);for(int k=0;k<4;k++){int i=k==3?5:k;vec4 e=roomLightEnergy[i];outLight+=e.rgb*(1.-exp(-e.w*(k==3?.20:.47)))*masks[k]*(k==3?.72:1.05);}return outLight;}
void main(){
 clipDistance=1.;faceSurface=0.;
 bool piled=(splatId&0x80000000u)!=0u;uint pileIndex=(splatId>>17u)&2047u;bool core=!piled&&(splatId&0x10000000u)!=0u;uint slot=piled?0u:(splatId>>24u)&15u;uint id=piled?uint(pileState.y)+(splatId&131071u):splatId&0x00ffffffu;ivec2 uv=ivec2(int(id)%texWidth,int(id)/texWidth); vec4 pp=texelFetch(posTex,uv,0); uvec4 a=texelFetch(attrTex,uv,0);if((a.w&255u)>=11u){if(paperPeelPass==1||paperPeelPass==3){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}renderObject(id,int(slot)-9,pp,a);return;}bool sourceAdditive=(a.w&256u)!=0u;bool subjectHead=(a.w&512u)!=0u;bool baseLayer=(a.w&1024u)!=0u;if((paperPeelPass==1||paperPeelPass==3)&&(!subjectHead||baseLayer||piled||core||slot!=0u)){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}headContribution=subjectHead?1.:0.;uint normalBits=a.w;bool windowBacking=(normalBits&2048u)!=0u;a.w&=255u;float localDissolution=baseLayer?0.:(subjectHead?subjectShapes.x:subjectShapes.y);faceSurface=subjectHead?1.-smoothstep(.14,.65,localDissolution):0.;mat3 deform=subjectHead?headMatrix:roomMatrix;vec2 bend=subjectHead?headField:roomField;float subjectScale=subjectHead?sceneMix.z:sceneMix.x;float subjectOpacity=subjectHead?sceneMix.w:sceneMix.y;vec3 instanceOffset=headOffset;float instanceTint=0.;vec3 instanceStretch=vec3(1.);vec3 instanceMaterial=vec3(0.);if(subjectHead&&slot>0u){int ci=int(slot)-1;vec4 ct=copyTransform[ci];instanceOffset+=ct.xyz;subjectScale*=ct.w;subjectOpacity*=copyStyle[ci].x;instanceTint=copyStyle[ci].y;instanceStretch=vec3(copyStyle[ci].z,1.,copyStyle[ci].w);instanceMaterial=copyTreatment[ci];}
 if(piled){vec4 pc=pilePose(float(pileIndex),pileState.w);instanceOffset+=pc.xyz*subjectScale;subjectScale*=pc.w;subjectOpacity*=pileState.x*pileVisibility(float(pileIndex),pileState.z);instanceTint=.15+.25*rnd(pileIndex);localDissolution=0.;deform=mat3(1.);bend=vec2(0.);}subjectRaw=subjectHead?0.:rawMix;float subjectRawMix=subjectRaw;vec3 sceneCenter=vec3(-.65,-.55,1.45);vec3 p=pp.xyz; vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.0-.5)*(.2820948/.15),0.0,1.0); float alpha=float(a.x>>24u)/255.0;
 mat3 instanceRotation=headRotation;if(serpentFacingEnabled&&subjectHead&&!piled&&slot>0u&&slot<=8u)instanceRotation=serpentCopyRotation[int(slot)-1];
 vec3 sourceRGB=rgb;vec3 initial=sceneCenter+(subjectHead?instanceRotation*((p-sceneCenter)*instanceStretch):p-sceneCenter)*subjectScale+(subjectHead?instanceOffset:roomOffset);vec3 dir=normalize(initial-eye);if(subjectHead)dir=transpose(instanceRotation)*dir; if(!sourceInspection&&useSh&&localDissolution<.35){uvec4 sh=texelFetch(shTex,uv,0); if(sh.w!=0u){vec3 x=(bytes(sh.x)-128.0)/128.0,y=(bytes(sh.y)-128.0)/128.0,z=(bytes(sh.z)-128.0)/128.0; rgb=clamp(rgb+.34*.4886025*(1.-smoothstep(.10,.35,localDissolution))*(-dir.y*x+dir.z*y-dir.x*z),0.,1.);}}
 if(subjectHead&&relightEnabled)rgb=mix(rgb,sourceRGB,.72*relightBlend);vec3 orig=pp.xyz;if(windowBacking&&(!relightEnabled||sourceInspection||roomLightEnergy[orig.x<-.8?3:4].w<.005)){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}vec3 inspectedRGB=rgb;float inspectedAlpha=alpha;
 // The contribution is premultiplied and uses the original shared draw order.
 // Every untargeted splat still attenuates the selected lane normally.
 if(isolationMask.x==1.)headContribution=subjectHead&&!piled&&slot==uint(isolationMask.y)?1.:0.;
 else if(isolationMask.x==2.){vec3 delta=(orig-sceneCenter-isolationRegion.xyz)/max(.03,isolationRegion.w);headContribution=subjectHead&&!baseLayer&&!piled?1.-smoothstep(.48,1.20,length(delta)):0.;}
 else if(isolationMask.x==4.)headContribution=0.;
 else if(isolationMask.x==3.)headContribution=!subjectHead&&(sourceAdditive||(a.w>=3u&&a.w<=9u))?1.:0.;
 worldPos=orig;groupId=float(a.w);grainId=id; float structural=a.w==0u?1.0:0.0; float repair=a.w==3u?1.0:0.0;
 float seed=rnd(id),seed2=rnd(id^0x26c1u),seed3=rnd(id^0x71f2u);
 float lum=dot(rgb,vec3(.2126,.7152,.0722));float shape=a.w<=3u?clamp(localDissolution,0.,1.):0.; float localShape=arrival&&subjectHead?arrivalBlend(orig-sceneCenter,shape):smoothstep(seed*.48,seed*.48+.52,shape); float cloud=.5+.5*sin(phase*.23+orig.x*.78+orig.z*.4);
 float bassZone=exp(-.4*dot(orig-vec3(-.72,-1.05,.70),orig-vec3(-.72,-1.05,.70)));
 float midZone=exp(-.22*dot(orig-vec3(-.70,-2.05,1.20),orig-vec3(-.70,-2.05,1.20)));
 float highZone=clamp(exp(-.30*dot(orig-vec3(1.10,-1.30,1.64),orig-vec3(1.10,-1.30,1.64)))+exp(-.25*dot(orig-vec3(-2.20,-1.18,1.82),orig-vec3(-2.20,-1.18,1.82))),0.,1.);
 vec3 centerWorld=vec3(-.65,-.55,1.45); vec3 target=shape>0.?cloudTarget(id):vec3(0.);float rho=length(target.xy);vec2 radialXY=target.xy/max(rho,.0001);vec3 torus=vec3(radialXY*(1.65+.46*target.z),.48*(rho-1.3));target=mix(target,torus,ringMix);vec3 ribbon=vec3(radialXY*(.60+.95*abs(target.z)+.15*rho),target.z*1.22);ribbon.xy=mat2(cos(target.z*1.7),sin(target.z*1.7),-sin(target.z*1.7),cos(target.z*1.7))*ribbon.xy;target=mix(target,ribbon,ribbonMix);float cs=cos(cloudSpin),sn=sin(cloudSpin); target.xy=mat2(cs,sn,-sn,cs)*target.xy; target+=centerWorld;
 float stableMelt=clamp(subjectHead?roomField.y-headField.y:headField.y-roomField.y,0.,1.);float roomAnchorGate=(1.-stableMelt)*(1.-smoothstep(.02,.25,localDissolution));vec3 anchored=subjectHead?orig:architecturePoint(orig,architecture.x,architecture.y*roomAnchorGate,roomWarpAmount*roomAnchorGate,phase);p=arrival&&subjectHead?centerWorld+arrivalPoint(orig-centerWorld,shape,target-centerWorld):mix(anchored,target,localShape);float driftGate=guidedParticle?0.:smoothstep(.025,.12,shape)*(1.-smoothstep(.23,.47,shape));float loose=smoothstep(.58,.86,seed2);vec3 drift=vec3(sin(phase*.64+orig.z*3.1+seed*9.),cos(phase*.49+orig.x*2.5+seed3*8.),sin(phase*.55+orig.y*2.3+seed2*6.));p+=drift*(.06+.19*loose)*driftGate*(arrival?0.:1.);
 float keepAway=1.; float field=(arrival||guidedParticle?0.:motion)*(.06+.24*bassZone+.12*midZone+.17*highZone)*smoothstep(.035,.24,shape);
 vec3 flow=vec3(sin(phase*.73+orig.y*2.1+orig.z*1.2),cos(phase*.62+orig.x*1.9-orig.z*.8),sin(phase*.48+orig.x*1.3+orig.y*.9));
 float beat=bands.w; float role=.5+.5*sin(phase*.046+orig.y*.72);float pulse=(guidedParticle?0.:(rhythm.x*shape*.12+bands.x*(.44*shape)))*bassZone*(.45+.55*role);
 vec3 radial=p-centerWorld; radial/=max(length(radial),.05);
 p+=(repair>.5?0.:1.)*keepAway*(field*(.006+.10*shape)*flow+radial*pulse*(.05+.15*shape));p+=(arrival||guidedParticle?0.:localShape)*vec3(.10*sin(target.z*2.+phase*.7),.10*cos(target.x*2.+phase*.6),.07*sin(target.y*2.+phase*.5));if(a.w<3u||a.w==10u){float curl=(arrival||guidedParticle?0.:motion)*((.18+.13*bands.x)*shape)*sin(phase*.32+orig.z*1.4+orig.y*.8);vec2 q=p.xy-centerWorld.xy;p.xy=centerWorld.xy+mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*q;}
 // Spatial tears move continuously; avoid discrete time steps or per-point jumps.
 float slice=floor((orig.z+orig.y*.19)*9.); float line=sin(slice*9.31+phase*.23); float tear=smoothstep(.68,.96,line)*glitch*clamp(.64+.36*rhythm.y,0.,1.)*localShape*(subjectHead?smoothstep(.42,.85,localShape):1.);
 p.x+=tear*(.5*sin(slice*2.17))*(.06+shape*.42+rhythm.y*.12); p.z+=tear*(seed2-.5)*(.025+.10*shape);

 float cloudAlpha=.16+.72*pow(seed2,1.3); alpha=mix(alpha,cloudAlpha,(arrival&&subjectHead?smoothstep(.38,.94,localShape):smoothstep(.01,.52,localShape))); if(a.w==5u)alpha*=1.-smoothstep(.16,.72,localDissolution); if(repair>.5){float reveal=min(repairMix,arrivalRepairGate);alpha*=mix(sourceAdditive?.82:0.,1.,smoothstep(seed2*.25,.58+seed2*.42,reveal))*mix(1.-smoothstep(.50,.91,localDissolution),1.-smoothstep(.85,1.,localDissolution),sourceAdditive?1.:0.);}/* Captured group 0 detail participates in cloud morph; repair gate applies only to inferred groups. */ if(a.w==5u)alpha*=1.-smoothstep(.60,.96,localDissolution); alpha*=(1.-min(vanish,(a.w>=6u&&a.w<=9u)?.30:.76))*(1.-.06*sin(3.14159265*localShape));if(a.w==0u&&(orig.x< -2.91||orig.x>1.55||orig.y< -2.93||orig.y>1.15||orig.z<.12||orig.z>3.08))alpha*=1.-isolate*.22;if(a.w==1u)alpha*=mix(1.,1.28,smoothstep(.03,.72,localShape));if(a.w<3u)alpha*=mix(1.,.88,subjectRawMix);
 vec3 cloudP=target-centerWorld;float radius=length(cloudP);float az=atan(cloudP.y,cloudP.x+1e-6);float spiral=.5+.5*cos(az*3.0+radius*2.1-cloudP.z*2.8+phase*.24);float knots=.5+.5*sin(cloudP.z*3.9+az*2.0-phase*.19);float structure=mix(.12+.88*(localShape>.001?nebulaDensity(cloudP):0.),.06+.94*pow(spiral,1.65)*(.16+.84*pow(knots,.8)),arrival?0.:max(ringMix,ribbonMix));float density=mix(.60,1.,structure);float densityCut=mix(1.,density,smoothstep(.55,.99,localShape));if(arrival&&subjectHead)densityCut=mix(.65,1.,densityCut);alpha*=mix(.08,1.,smoothstep(seed3-.055,seed3+.055,densityCut));
 if(!subjectHead&&a.w<6u){float outside=max(max(max(-3.20-orig.x,orig.x-1.85),max(-3.20-orig.y,orig.y-1.40)),max(-.10-orig.z,orig.z-3.30));subjectOpacity*=mix(1.-smoothstep(-.15,.05,outside),1.,smoothstep(.25,.60,subjectScale));}if(subjectHead){alpha*=1.-objectFaceFade.x;if(!piled&&slot==0u){vec3 p0=orig-sceneCenter;float maskEye=max(1.-smoothstep(.09,.155,length(p0-vec3(-.376,-.590,.078))),1.-smoothstep(.09,.155,length(p0-vec3(.220,-.612,.097))));alpha*=1.-objectFaceFade.y*maskEye;}}vec3 canonical=orig-sceneCenter;float sheetPeel=subjectHead&&!piled?peel:0.;float peelMask=peelWeight(canonical,sheetPeel);vec3 lifted=peelMask>0.?peelPoint(canonical,sheetPeel,peelStyle,peelRelease):canonical;float reveal=peelClearance(lifted-canonical,peelMask,pp.w);
 // Anatomically bounded frontal mask only in the guided optical study.
 // The canonical hair/ear masks come from the existing captured head, not
 // a screen-space rectangle, and maximal old peel support proves every pair.
 if(paperPeelPass==1||paperPeelPass==2){
  vec4 fm;vec2 fe;faceMasks(canonical,fm,fe);
  float y=(canonical.z+.22)/.86;
  float width=.73*(1.-.23*smoothstep(.25,1.,-y));
  float oval=length(vec2((canonical.x+.065)/width,y));
  float frontal=1.-smoothstep(-.30,-.04,canonical.y);
  float edge=1.-smoothstep(.94,1.035,oval);
  float border=(1.-smoothstep(.13,.48,fm.x))*(1.-smoothstep(.18,.50,fe.y));
  float paired=smoothstep(0.,.03,peelWeight(canonical,2.));
  reveal=edge*frontal*border*paired*clamp(paperMaskReveal,0.,1.);
 }
 float deepReveal=baseLayer&&peelStyle>=3.?innerReveal(canonical,sheetPeel)*reveal:0.;
 // Only an actually cleared part of the scan receives its paired underlayer.
 // No ghost duplicate at the hinge; the detached sheet loses opacity only once clear.
 if(baseLayer){alpha*=reveal*(1.-smoothstep(.15,.55,subjectShapes.x))*(1.-smoothstep(.05,.42,celestial.x));if(core)alpha*=smoothstep(.025,.40,deepReveal)*(peelStyle==4.?.52:.36);else if(peelStyle>=3.)alpha*=1.-.24*smoothstep(.12,.65,deepReveal);}
 else if(subjectHead&&!piled){if(paperPeelPass==1)alpha*=reveal;else if(paperPeelPass==2)alpha*=1.-reveal;else if(paperPeelPass==0)alpha*=1.-peelFade*reveal*smoothstep(1.4,1.9,sheetPeel);}
 float starAmount=(!arrival&&!baseLayer&&a.w<3u)?(subjectHead?celestial.x:celestial.y):0.;float starWeight=celestialWeight(starAmount,celestial.z,seed);float starBright=pow(seed3,6.);vec3 dustP=vec3(0.);if(starAmount>.0001){dustP=cloudTarget(id);p=centerWorld+celestialPoint(p-centerWorld,dustP,seed,seed2,starAmount,celestial.z,celestial.w,celestialMotion.x,celestialMotion.y,celestialMotion.z);float sparkle=.86+.14*sin(phase*.55+seed2*6.283);float starAlpha=(subjectHead?.095:.050)+(subjectHead?.84:.64)*starBright;
 if(celestial.z==1.){starAlpha=.022+.80*pow(seed3,9.);alpha*=1.-.70*smoothstep(.1,.95,starAmount); }else if(celestial.z>=4.){float density=nebulaDensity(dustP),veil=smoothstep(.06,.65,density);starAlpha=.004+.24*veil*pow(seed3,1.6)+.49*pow(seed3,23.);if(celestial.z==5.)starAlpha*=.65+.55*celestialMotion.z;}alpha=mix(alpha,starAlpha*sparkle,starWeight);}
 if(baseLayer)p=sceneCenter+innerPoint(canonical,sheetPeel,peelStyle,core,seed2);else if(subjectHead&&!piled&&paperPeelPass==0)p+=lifted-canonical;
 vec3 localP=p-sceneCenter;if(subjectHead&&!piled&&dot(abs(regionalMorph),vec3(1.))>.0001)localP=regionalPoint(localP,regionalMorph);p=sceneCenter+deform*bendPoint(localP,bend,faceRegion,faceShift,subjectHead,baseLayer,0.);if(subjectHead&&slot>0u)alpha=1.-pow(1.-clamp(alpha,0.,.999),1.28);
 if(!subjectHead&&a.w>=3u)alpha*=roomSupport(localDissolution,celestial.y);if(windowBacking&&roomSupport(localDissolution,celestial.y)<=.0001)alpha=0.;alpha*=subjectOpacity;if(sourceInspection&&!subjectHead&&a.w<=3u)alpha=inspectedAlpha*subjectOpacity;p=sceneCenter+(subjectHead?instanceRotation*((p-sceneCenter)*instanceStretch):p-sceneCenter)*subjectScale+(subjectHead?instanceOffset:roomOffset);if(subjectHead&&dot(surfaceClip.xyz,surfaceClip.xyz)>.5){clipDistance=dot(p,surfaceClip.xyz)-surfaceClip.w;alpha*=smoothstep(0.,.045*max(.12,subjectScale),clipDistance);}worldPos=p;vec3 base=p-eye;vec3 v=view(base);float relativeDepth=v.z/max(.12,subjectScale);if(relativeDepth<.035||v.z>32.||alpha<(a.w>=6u&&a.w<=9u?.0001:.002)){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec2 projected=focal*v.xy/v.z;float safeReach=max(20.,2.*min(92.*qualityScale,viewport.y*.24));if(any(greaterThan(abs(projected),viewport*.5+vec2(safeReach)))){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 rawScale=exp(bytes(a.y)/16.-10.);vec3 scale=rawScale;scale=min(scale,vec3(1.2))*subjectScale;if(piled){scale=max(scale*mix(3.0,4.9,smoothstep(4.,14.,v.z)),vec3(.026)*subjectScale);alpha=1.-pow(1.-clamp(alpha,0.,.999),1.6);}if(clean&&(!subjectHead||!arrival)&&a.w<3u){float cleanMix=1.-smoothstep(.45,.78,subjectRawMix);float closeFade=mix(1.,smoothstep(.035,.16,relativeDepth),smoothstep(.25,.70,pp.w));closeFade*=mix(1.,smoothstep(.06,.30,relativeDepth),smoothstep(.55,1.05,pp.w));closeFade=mix(closeFade,1.,smoothstep(.35,.80,localShape));alpha*=mix(1.,closeFade,cleanMix);}
 if(core&&peelStyle==4.)scale=mix(scale,vec3(.007+.012*seed3)*subjectScale,.85);else if(core)scale*=1.15;if(subjectHead&&!baseLayer&&peelMask>.001&&paperPeelPass==0)scale*=mix(1.,.98,peelMask);float grainSize=.0044+.0108*pow(seed2,2.)+.0012*rhythm.z*highZone+.0022*localShape+.0015*(1.-smoothstep(.0,.5,lum));float detach=arrival&&subjectHead?smoothstep(.38,.94,localShape):max(smoothstep(.10,.38,localShape),driftGate*loose*.24);scale=mix(scale,vec3(grainSize*(1.+tear*.55),grainSize*.86,grainSize)*subjectScale,detach);if(a.w==5u)scale=clamp(scale*.72,vec3(.004),vec3(.026));if(repair>.5)scale*=sourceAdditive?1.:1.12;if(a.w==0u)scale*=mix(1.,.97,subjectRawMix);if(a.w<3u||a.w==10u)scale*=mix(clamp(pow(1./max(coverage,.12),.28),1.,1.45),1.,detach);if(a.w<3u&&(!subjectHead||!arrival)){alpha*=mix(1.,smoothstep(.20,.72,relativeDepth),smoothstep(.04,.32,shape));alpha*=1.-.80*smoothstep(.11,.32,shape)*(1.-detach)*smoothstep(.045,.08,pp.w);}
 if(sourceInspection&&!subjectHead&&a.w<=3u){scale=rawScale*subjectScale;alpha=inspectedAlpha*subjectOpacity;}if(starWeight>.0001){float starSize=.0020+.014*starBright+.0014*seed2;
 if(celestial.z==1.)starSize=.0015+.009*starBright;else if(celestial.z>=4.)starSize=.002+.056*nebulaDensity(dustP)*pow(1.-seed3,2.)+.009*starBright;scale=mix(scale,vec3(starSize)*subjectScale,starWeight);}
 vec3 q=bytes(a.z)/127.5-1.; float w=sqrt(max(0.,1.-dot(q,q))); float qn=sqrt(dot(q,q)+w*w); q/=max(.001,qn); w/=max(.001,qn);
 vec3 aq=rotateQ(vec3(scale.x,0.,0.),q,w),bq=rotateQ(vec3(0.,scale.y,0.),q,w),cq=rotateQ(vec3(0.,0.,scale.z),q,w);if(subjectHead&&!baseLayer&&!piled&&peelMask>.0001&&paperPeelPass==0){
 // Same local deformation derivative as the displaced centers, for projected
 // Gaussian axes and the derived normal. Limit exceptional edge stretching.
 float e=.008;vec3 jx=(peelPoint(canonical+vec3(e,0,0),sheetPeel,peelStyle,peelRelease)-peelPoint(canonical-vec3(e,0,0),sheetPeel,peelStyle,peelRelease))/(2.*e),jy=(peelPoint(canonical+vec3(0,e,0),sheetPeel,peelStyle,peelRelease)-peelPoint(canonical-vec3(0,e,0),sheetPeel,peelStyle,peelRelease))/(2.*e),jz=(peelPoint(canonical+vec3(0,0,e),sheetPeel,peelStyle,peelRelease)-peelPoint(canonical-vec3(0,0,e),sheetPeel,peelStyle,peelRelease))/(2.*e);
 mat3 J=mat3(jx/max(1.,length(jx)/2.8),jy/max(1.,length(jy)/2.8),jz/max(1.,length(jz)/2.8));aq=J*aq;bq=J*bq;cq=J*cq;
 }if(subjectHead&&!baseLayer&&peel<.001&&localShape<.12){mat3 J=mat3(1.);vec3 at=orig-sceneCenter;if(!piled&&dot(abs(regionalMorph),vec3(1.))>.001){float eps=.012;vec3 a=regionalPoint(at,regionalMorph);J=mat3((regionalPoint(at+vec3(eps,0.,0.),regionalMorph)-a)/eps,(regionalPoint(at+vec3(0.,eps,0.),regionalMorph)-a)/eps,(regionalPoint(at+vec3(0.,0.,eps),regionalMorph)-a)/eps);}else if(abs(bend.x)+abs(bend.y)>.02){vec3 warped=bendPoint(at,bend,faceRegion,faceShift,true,false,0.);float eps=.012;vec3 dx=(bendPoint(at+vec3(eps,0.,0.),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;vec3 dy=(bendPoint(at+vec3(0.,eps,0.),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;vec3 dz=(bendPoint(at+vec3(0.,0.,eps),bend,faceRegion,faceShift,true,false,0.)-warped)/eps;J=mat3(dx,dy,dz);}else if(faceShift.w>.001){vec3 delta=at-faceRegion.xyz;vec3 r=faceRegion.w*vec3(1.,1.5,1.15);vec3 d=delta/r;float w=exp(-1.65*dot(d,d))*faceShift.w;vec3 pull=delta*faceShift.xyz+vec3(0.,-.12*sign(faceShift.x),0.);vec3 grad=-3.30*w*delta/(r*r);J+=mat3(faceShift.x*w,0.,0.,0.,faceShift.y*w,0.,0.,0.,faceShift.z*w)+outerProduct(pull,grad);}J=mat3(1.)+(J-mat3(1.))*(1.-smoothstep(.06,.12,localShape));aq=J*aq;bq=J*bq;cq=J*cq;}if(!subjectHead&&abs(architecture.y)>.001&&shape<.12){float aa=architecture.y*roomAnchorGate,old=roomWarpAmount*roomAnchorGate;vec3 d=anchored-orig;if(dot(d,d)>.000001){float e=.025;mat3 J=mat3((architecturePoint(orig+vec3(e,0,0),architecture.x,aa,old,phase)-anchored)/e,(architecturePoint(orig+vec3(0,e,0),architecture.x,aa,old,phase)-anchored)/e,(architecturePoint(orig+vec3(0,0,e),architecture.x,aa,old,phase)-anchored)/e);J=mat3(1.)+(J-mat3(1.))*(1.-smoothstep(.06,.12,shape));aq=J*aq;bq=J*bq;cq=J*cq;}}aq=deform*aq;bq=deform*bq;cq=deform*cq;if(subjectHead){aq=instanceRotation*(aq*instanceStretch);bq=instanceRotation*(bq*instanceStretch);cq=instanceRotation*(cq*instanceStretch);}vec2 A=jac(view(aq),v);vec2 B=jac(view(bq),v);vec2 C=jac(view(cq),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.27, yy=A.y*A.y+B.y*B.y+C.y*C.y+.27, xy=A.x*A.y+B.x*B.y+C.x*C.y;
 // An elongated 3D Gaussian along a spatial flow field, projected with the same camera Jacobian.
 float filament=filamentAmount*(1.-starWeight*.88)*(1.-stableMelt)*(a.w<=3u?1.:0.)*(subjectHead?mix(.45,1.,smoothstep(.20,.65,shape)):1.);if(filament>.004){float amount=clamp(filament*(.65+.35*seed2),0.,1.);vec3 tangent=normalize(flow+vec3(.22,.12,.32));tangent=deform*tangent;if(subjectHead)tangent=instanceRotation*(tangent*instanceStretch);vec2 strand=jac(view(tangent*(.025+.095*amount+.022*filamentBeat)*subjectScale),v);float L=max(length(strand),.001);strand*=min(1.,12./L);float keep=1.-.93*amount;xx=xx*keep+strand.x*strand.x*amount;yy=yy*keep+strand.y*strand.y*amount;xy=xy*keep+strand.x*strand.y*amount;alpha*=mix(1.,.62,amount);}
 float mid=(xx+yy)*.5, rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)); float l1=max(.27,mid+rad), l2=max(.27,mid-rad); vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1.,0.):vec2(0.,1.)); vec2 ortho=vec2(-axis.y,axis.x);
 float maxRadius=min(mix(92.,66.,visualMode)*qualityScale,viewport.y*.24);maxRadius=mix(maxRadius,4.5+4.*tear,detach);maxRadius=mix(maxRadius,min(maxRadius,13.),(arrival&&subjectHead?detach:smoothstep(.12,.35,shape)));maxRadius=mix(maxRadius,max(maxRadius,21.*qualityScale),filament);maxRadius=mix(maxRadius,celestial.z==4.?2.0+8.0*nebulaDensity(dustP)*pow(1.-seed3,2.)+3.*starBright:2.1+3.8*starBright,starWeight);if(a.w==5u)maxRadius=min(maxRadius,22.);if(a.w>=6u&&a.w<=9u)maxRadius=min(65.*qualityScale,viewport.y*.18); if(clean&&(!subjectHead||!arrival)&&localShape<.12&&subjectRawMix<.65)maxRadius=mix(min(maxRadius,48.*qualityScale),maxRadius,smoothstep(.06,.45,v.z)); vec2 e1=axis*min(maxRadius,3.*sqrt(l1)); vec2 e2=ortho*min(maxRadius,3.*sqrt(l2)); vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.); vec2 center=projected;vec2 pixel=center+corner.x*e1+corner.y*e2; gl_Position=vec4(pixel*2./viewport,0.,1.); coord=corner*3.;if(subjectHead&&dot(surfaceClip.xyz,surfaceClip.xyz)>.5){vec2 footprint=corner.x*e1+corner.y*e2;vec3 wp=rightV*(footprint.x*v.z/focal.x)+upV*(footprint.y*v.z/focal.y);clipDistance+=dot(wp,surfaceClip.xyz);}
 // Guided particle recovery keeps the original captured pigment at every
 // position and shape. Skip expensive normal/light/palette shading entirely
 // for this isolated shell; opacity, sorting and geometry remain unchanged.
 if(guidedParticle&&subjectHead&&!baseLayer&&!piled&&slot==0u){color=vec4(sourceRGB,alpha);return;}
 // The normal is estimated from the transported Gaussian tangent plane, not from view direction.
 float normalConfidence=0.,twoSided=0.;vec3 normal=vec3(0,0,1);if(relightEnabled&&a.w<6u)normal=surfaceNormal(orig,rawScale,scale,q,w,aq,bq,cq,subjectHead,instanceRotation,normalBits,normalConfidence,twoSided);
 vec3 rp=roomLightPoint(p);float inRoom=roomLightBounds(rp);
 if(subjectHead){
  // Continuous regions of pigment rather than individual randomly colored pixels.
  vec3 h=orig-centerWorld;vec4 masks;vec2 extra;faceMasks(h,masks,extra);
  vec3 luma=vec3(.2126,.7152,.0722);float sourceLum=dot(sourceRGB,luma),skinChroma=smoothstep(.035,.17,sourceRGB.r-sourceRGB.b)*smoothstep(.13,.40,sourceLum);float hairMask=masks.x*(1.-.82*skinChroma);float lipMask=extra.x*(.40+.60*smoothstep(.025,.14,sourceRGB.r-sourceRGB.g))*(1.-hairMask);float eyeMask=masks.w*(1.-hairMask);float skinMask=1.-max(hairMask,max(lipMask,eyeMask));
  vec3 primary=mix(mix(tintA,tintB,smoothstep(0.,.5,headLook.w)),tintC,smoothstep(.5,1.,headLook.w));vec3 ink=mix(primary,tintB,.14+.12*regionMaterial.x);
  // Source-relative chroma change with a common gamut factor: preserve captured luminance without per-channel clipping bands.
  vec3 hue=ink-vec3(dot(ink,luma));float chroma=length(hue);float abstractColor=smoothstep(.09,.24,chroma)*clamp(colorAmount,0.,1.);vec3 change=hue*(.26+.30*materialMix.x+.24*regionMaterial.x+.25*headLook.x)*abstractColor;vec3 limit=vec3(1.);for(int i=0;i<3;i++){if(change[i]>.00001)limit[i]=(1.-sourceRGB[i])/change[i];else if(change[i]<-.00001)limit[i]=sourceRGB[i]/-change[i];}float gamut=min(1.,min(limit.r,min(limit.g,limit.b)));vec3 skinPigment=sourceRGB+change*clamp(gamut,0.,1.);
  // A broad crown-to-back transition rather than repeating stripes.
  float back=smoothstep(-.20,.72,h.y);vec3 hairInk=mix(tintC,tintB,.20+.50*back);vec3 hairPigment=mix(rgb,clamp(rgb*(.73-.10*regionMaterial.x)+hairInk*(.06+.34*lum),0.,1.),clamp(colorAmount,0.,1.)*clamp(.08+.60*materialMix.y+.24*regionMaterial.x,0.,1.));
  vec3 lipPigment=mix(rgb,clamp(rgb*.66+tintB*(.18+.30*sourceLum),0.,1.),colorAmount*regionMaterial.y*.73);vec3 eyePigment=mix(rgb,clamp(rgb*.72+tintC*(.20+.25*sourceLum),0.,1.),colorAmount*regionMaterial.z*.64);
  vec3 pigment=mix(rgb,skinPigment,skinMask);pigment=mix(pigment,hairPigment,hairMask);pigment=mix(pigment,lipPigment,lipMask);pigment=mix(pigment,eyePigment,eyeMask);// Shell and revealed face share the same canonical material. Strata accents below are explicit exceptions.
  vec3 irradiance=vec3(1.);if(relightEnabled){irradiance=portraitIrradiance(normal,normalConfidence);float roomBlend=roomTargetWeight(rp,sceneMix.y,subjectShapes.y);if(roomBlend>.0001)irradiance=mix(irradiance,roomIrradiance(rp,normal,0.,normalConfidence,1.),roomBlend);}float shading=clamp(sqrt(dot(irradiance,luma)),.035,1.5);vec3 headCloud=mix(ink,vec3(.48),.30*(1.-compositionColor.z));rgb=mix(relightEnabled?mix(pigment,lightTone(pigment,irradiance),relightBlend):pigment,headCloud*(.36+.58*lum),localShape);rgb=mix(rgb,rgb.brg,tear*.15*colorAmount);if(!core){float e=eyeMask*eyeGlow*(relightEnabled?1.:0.)*(1.-smoothstep(.15,.55,localShape))*(baseLayer?reveal:1.-reveal);vec3 eyeInk=mix(mix(tintA,tintB,smoothstep(0.,.5,eyeRole)),tintC,smoothstep(.5,1.,eyeRole));rgb=mix(rgb,rgb*.62+mix(eyeInk,vec3(1.),.55)*(.66+.14*regionMaterial.w),e);}if(arrivalGrade>0.){vec3 neutral=vec3(dot(sourceRGB,vec3(.2126,.7152,.0722)));vec3 arrivalRGB=mix(sourceRGB,neutral*vec3(.99,1.,1.02),.72*smoothstep(.08,.95,shape));if(arrival){float glint=smoothstep(.67,.98,seed2)*(.30+.70*localShape);
 arrivalRGB*=1.+.18*arrivalMusic.x+.22*arrivalMusic.z*glint;
 arrivalRGB=mix(arrivalRGB,arrivalRGB*mix(vec3(1.),tintC,.42),.19*arrivalMusic.y*localShape);}
 rgb=mix(rgb,arrivalRGB,arrivalGrade);}if(baseLayer){float l=dot(sourceRGB,vec3(.2126,.7152,.0722));
 // Retain the original face texture and normal-based lighting. Strata and
 // embers remain derived scan material with restrained, source-relative accents.
 if(peelStyle>=3.)rgb=mix(rgb,rgb*mix(vec3(1.),tintB,.28),deepReveal*.28);
 if(core){vec3 accent=mix(tintA,tintC,seed2);vec3 inner=sourceRGB*.79+accent*(.08+.18*l);rgb=mix(rgb,relightEnabled?mix(inner,lightTone(inner,irradiance),relightBlend):inner,.32);if(peelStyle==4.)rgb+=accent*(.06+.24*pow(seed3,5.))*deepReveal;}
 }rgb=mix(rgb,clamp(rgb*.72+tintB*.28,0.,1.),instanceTint);if(starWeight>.0001){vec3 st=mix(mix(tintA,tintC,seed2),vec3(.90,.94,1.),.65+.30*starBright);if(celestial.z==4.)st=mix(mix(tintA,tintC,nebulaDensity(dustP))*.70,vec3(.91,.93,1.),pow(seed3,9.));if(celestial.z==1.&&seed<.67)st=seed<.23?mix(vec3(1.,.85,.66),tintC,.20):mix(vec3(.64,.80,.97),tintA,.15);rgb=mix(rgb,st*((celestial.z==1.&&seed<.67?.66:.38)+.62*starBright+.16*celestialMotion.y),starWeight);}if(slot>0u){float gray=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(rgb,vec3(gray),instanceMaterial.x*.78);rgb+=instanceMaterial.y*.28*mix(tintA,tintC,seed)*smoothstep(.18,.78,gray);float ink=smoothstep(.10,.84,.45*hairMask+.30*masks.y+.22*(1.-sourceLum)+.13*smoothstep(-.6,.55,h.x));rgb*=1.-instanceMaterial.z*.23*ink;}
 if(relightEnabled&&!sourceInspection&&!piled&&slot<3u){
   float glow=faceLamps[int(slot)]*relightBlend*(1.-starWeight);
   vec3 lamp=slot==2u?tintA:(slot==1u?tintC:tintB);
   rgb+=glow*(.105*rgb+.10*mix(lamp,vec3(1.,.67,.34),.36)*clamp(sourceLum*2.,0.,1.));
 }
 if(paperPeelPass==2&&baseLayer&&!core&&!sourceInspection){float paperNW=neutralGrade*(1.-smoothstep(.08,.60,localShape));vec3 originalBase=mix(clamp(rgb,0.,1.)*arrivalExposure,neutralPigment(sourceRGB,irradiance),paperNW);vec3 matte=vec3(.20,.19,.17)+vec3(.12,.115,.105)*sqrt(sourceLum);color=vec4(mix(originalBase,matte,.96*smoothstep(.08,.92,reveal)),alpha);return;}
 float nw=neutralGrade*(1.-smoothstep(.08,.60,localShape));float hn=headNaturalGrade*(1.-smoothstep(.08,.60,localShape))*(core?0.:1.);vec3 standard=mix(clamp(rgb,0.,1.)*arrivalExposure,neutralPigment(sourceRGB,irradiance),nw);color=vec4(sourceInspection?sourceRGB:mix(standard,naturalHeadPigment(sourceRGB,irradiance,normalConfidence),hn),alpha);return;
 }
 // Keep the luminous backing out of the camera path until inside the room.
 if(windowBacking){int wi=orig.x<-.8?3:4;float fade=smoothstep(-2.60,-2.12,roomLightPoint(eye).y)*(1.-smoothstep(.06,.70,localDissolution))*(1.-smoothstep(.04,.65,celestial.y));float lane=orig.z+(wi==3?0.:.42);
 float power=mix(bandLamps.x,bandLamps.y,smoothstep(1.15,1.35,lane));
 power=mix(power,bandLamps.z,smoothstep(1.85,2.05,lane));
 color=vec4(windowRadiance(orig,wi)*(1.+power*vec3(.28,.17,.08)),alpha*fade*relightBlend*smoothstep(.005,.18,roomLightEnergy[wi].w));return;}
 if(sourceInspection&&a.w<=3u){color=vec4(inspectedRGB,alpha);return;}
 vec3 roomPrimary=mix(mix(tintA,tintB,smoothstep(0.,.5,roomLook.w)),tintC,smoothstep(.5,1.,roomLook.w));vec3 roomA=mix(tintA,roomPrimary,.62),roomB=mix(tintB,roomPrimary,.20),roomC=tintC;vec3 lp=orig;
 float night=roomDark;
 float wallMask=clamp(smoothstep(2.10,2.78,abs(orig.y))+smoothstep(1.95,2.78,abs(orig.x)),0.,1.);float floorMask=1.-smoothstep(.16,.55,orig.z);
 float pigment=smoothstep(-2.35,1.05,orig.x+.22*(orig.z-1.4));float stain=roomArt.y*(1.-localShape)*(.55+.75*roomLook.z);
 vec3 surfaceTint=mix(vec3(1.),mix(vec3(.72),roomA*1.18,.62),roomRecolor*(.40+.38*roomLook.x));surfaceTint=mix(surfaceTint,mix(roomB,roomC,pigment)*1.40,stain*(.12+.40*wallMask+.20*floorMask));
 vec3 material=clamp(rgb*surfaceTint,0.,1.);vec3 toned=material;
 if(relightEnabled){vec3 light=roomIrradiance(rp,normal,twoSided,normalConfidence,.35+.65*(1.-night));float interior=roomLightBounds(orig);vec3 guidedIrradiance=mix(vec3(relightAmbient.x*.35),light,interior);
 // A bounded, neutral indoor diffuse component prevents black unlit architectural material.
 // Existing verified V39 window-wash lease only; do not alter source/alpha, shapes, emitters or panes.
 if(a.w<=3u&&roomWindowPaneGrade>0.)guidedIrradiance+=vec3(clamp(roomWindowPaneGrade,0.,1.)*max(0.,.185-dot(guidedIrradiance,vec3(.2126,.7152,.0722))));
 toned=lightTone(material,guidedIrradiance);
 // Local self-emission only at measured practical fixtures; no decorative floating pool.
 vec3 emitted=fixtureEmission(orig,sourceRGB);toned+=emitted*(1.-localShape);
 // Recolor only dark captured glass inside the measured panes. Bright frame points keep their scan material.
 if(a.w<=3u){int wi=orig.x<-.8?3:4;float paneLuma=dot(sourceRGB,vec3(.2126,.7152,.0722));float originalGlass=1.-smoothstep(.10,.32,paneLuma);float midGlass=.48*clamp(roomWindowPaneGrade,0.,1.)*smoothstep(.16,.30,paneLuma)*(1.-smoothstep(.48,.72,paneLuma));float glass=paneMask(orig,wi)*max(originalGlass,midGlass);float visible=glass*(1.-exp(-roomLightEnergy[wi].w*.45))*(1.-localShape);toned=mix(toned,windowRadiance(orig,wi),visible);}
 toned=mix(material,toned,relightBlend);
 // Same measured neutral daylight conservation as Root. Emission, actual
 // pane/fixture sources, alpha, coverage, motion and geometry remain unchanged.
 toned=mix(toned,sourceRGB,clamp(capturedRoomDaylight,0.,1.)*(a.w<=3u?1.:0.));
 }else{toned=material;}
 float iridescence=.5+.5*sin(seed*6.28+phase*.36+orig.z*.9);vec3 nebula=mix(mix(roomA,roomB,.5+.5*sin(az*2.+radius*1.8+cloudP.z*2.2+phase*.22)),roomC,pow(knots,7.)*.65);nebula=mix(mix(vec3(.33,.35,.37),vec3(.72,.69,.63),lum),nebula,openingLight);nebula=mix(vec3(dot(nebula,vec3(.2126,.7152,.0722)))*vec3(.86,.92,1.),nebula,clamp(.20+.48*structure+.32*compositionColor.z,0.,1.));toned=mix(toned,rgb,subjectRawMix*.06*(1.-night));rgb=mix(toned,nebula*(.14+1.18*structure+.12*lum+.26*beat),localShape*sqrt(colorAmount));
 rgb=mix(rgb,rgb.brg,tear*.52*colorAmount);
 
 if(a.w>=6u&&a.w<=9u){
   // Keep all existing additive geometry. Only its radiance now comes from the same
   // calibrated active sources as the room. Radiance uses the transformed room-space fixture frame.
   vec3 light=relightEnabled?roomEmission(rp,int(a.w)-6):vec3(0.);float e=max(light.r,max(light.g,light.b));rgb=mix(light/max(.10,e),vec3(1.),.08)*(.28+.40*min(1.,e));
   float fixtureGlow=max(glowAmount,guidedRoomAdditive);alpha*=fixtureGlow>0.?pow(fixtureGlow,.75)*min(.70,.30*e)*(1.-smoothstep(.40,.86,max(localDissolution,celestial.y)))*(1.-.10*subjectRawMix):0.;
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
 if(starWeight>.0001){vec3 st=mix(mix(tintB,tintC,seed2),vec3(.90,.94,1.),.65+.30*starBright);if(celestial.z>=4.){float vein=nebulaDensity(dustP);vec3 dust=mix(tintA,tintC,smoothstep(.18,.82,vein));st=mix(dust*.63,vec3(.91,.93,1.),pow(seed3,9.));}rgb=mix(rgb,st*(.38+.62*starBright+.16*celestialMotion.y),starWeight);}rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);
}`;
// Lazy separate geometry material variant; baseline vertex source is byte-identical.
export function clusterVertexSource(){
 let source=vs;
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('Cluster vertex anchor mismatch');source=source.replace(a,b);};
 once('out vec2 coord; out vec4 color;', 'uniform vec4 clusterRegion; uniform float clusterStrength;\nout vec2 coord; out vec4 color;');
 once('vec3 q=bytes(a.z)/127.5-1.; float w=', `float clusterWeight=0.;
 if(clusterStrength>0.&&subjectHead&&!baseLayer&&!piled&&slot==0u&&a.w==0u&&!sourceInspection&&!arrival&&localShape<.001&&peel<.001){
   vec3 clusterLocal=(orig-sceneCenter-clusterRegion.xyz)/max(.03,clusterRegion.w);
   clusterWeight=clamp(clusterStrength,0.,1.)*(1.-smoothstep(.48,1.20,length(clusterLocal)));
   if(clusterWeight>0.){
     float beadRadius=min(max(scale.x,max(scale.y,scale.z))*.72,.019*subjectScale);
     scale=mix(scale,vec3(max(0.,beadRadius)),clusterWeight);
     alpha*=mix(1.,.87,clusterWeight);
   }
 }
 vec3 q=bytes(a.z)/127.5-1.; float w=`);
 once('float nw=neutralGrade*(1.-smoothstep(.08,.60,localShape));float hn=headNaturalGrade*(1.-smoothstep(.08,.60,localShape))*(core?0.:1.);vec3 standard=mix(clamp(rgb,0.,1.)*arrivalExposure,neutralPigment(sourceRGB,irradiance),nw);color=vec4(sourceInspection?sourceRGB:mix(standard,naturalHeadPigment(sourceRGB,irradiance,normalConfidence),hn),alpha);return;', `if(clusterWeight>0.){
  ivec3 voxel=ivec3(floor((orig-sceneCenter-clusterRegion.xyz)/.055))+ivec3(128);
  uint cell=uint(voxel.x)*73856093u ^ uint(voxel.y)*19349663u ^ uint(voxel.z)*83492791u;
  float choice=rnd(cell^0x2b7a13u);
  vec3 bead=choice<.55?vec3(.12,.41,1.):choice<.81?vec3(.75,.90,1.):vec3(.98,.24,.10);
  bead*=mix(.37,1.,smoothstep(.02,.74,sourceLum));
  rgb=mix(rgb,bead,clusterWeight);
 }
 float nw=neutralGrade*(1.-smoothstep(.08,.60,localShape));float hn=headNaturalGrade*(1.-smoothstep(.08,.60,localShape))*(core?0.:1.);vec3 standard=mix(clamp(rgb,0.,1.)*arrivalExposure,neutralPigment(sourceRGB,irradiance),nw);color=vec4(sourceInspection?sourceRGB:mix(standard,naturalHeadPigment(sourceRGB,irradiance,normalConfidence),hn),alpha);return;`);
 return source;
}
export const fs=`#version 300 es
precision highp float;precision highp int;in vec2 coord;in vec4 color;in float clipDistance;flat in vec3 worldPos;flat in highp uint grainId;flat in float subjectRaw;flat in float headContribution;flat in float faceSurface;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outHead;uniform float rawMix,phase;uniform bool sourceInspection;
uint hashNoise(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
void main(){float r=dot(coord,coord);if(r>9.)discard;float a=min(.995,color.a*exp(-.50*r));if(a<.003||clipDistance<=0.)discard;uvec2 pixel=uvec2(gl_FragCoord.xy);float g=float(hashNoise(pixel.x*73856093u^pixel.y*19349663u^grainId*83492791u^uint(floor(phase*1.5)))&0x00ffffffu)/16777216.;float region=.5+.5*sin(worldPos.x*2.7+worldPos.y*1.9+worldPos.z*3.1);float grain=mix(.035+.09*region,.54+.34*region,subjectRaw);a=mix(a,a>g?1.:0.,sourceInspection?0.:grain*(1.-faceSurface));a*=smoothstep(0.,.012,clipDistance);if(a<.003)discard;outColor=vec4(color.rgb*a,a);outHead=vec4(color.rgb*a*headContribution,a);}`;
// The head contribution is already occlusion-weighted by the shared sorted draw.
// Room contribution is the residual; no separate opaque layer is placed over the other.
export const subjectFS=`#version 300 es
precision highp float;
in vec2 uv;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outLane;
uniform sampler2D combinedTex,headTex,previousHead,previousRoom;
uniform float headFx[43],roomFx[43];
uniform float clock,hasHistory,seed;
uniform bool memoryPass;
uniform vec2 pixel;
uniform vec3 paletteA,paletteC;
const vec3 luma=vec3(.2126,.7152,.0722);
float lum(vec3 c){return dot(c,luma);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+seed*1.37)*43758.5453);}
float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+vec2(1)),f.x),f.y);}
float fb(vec2 p){return .58*n(p)+.28*n(p*2.17+11.)+.14*n(p*4.41-7.);}
bool outside(vec2 p){return any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)));}
vec3 lane(vec2 p,bool head){if(outside(p))return vec3(0.);vec3 all=texture(combinedTex,p).rgb,part=min(all,texture(headTex,p).rgb);return head?part:max(all-part,vec3(0.));}
vec3 historyLane(vec2 p,bool head){if(outside(p))return vec3(0.);return head?texture(previousHead,p).rgb:texture(previousRoom,p).rgb;}
vec3 treatment(vec2 p,bool head,float f[43]){
 float sum=0.;for(int i=0;i<43;i++)sum+=f[i];if(sum<.001)return lane(p,head);
 float dir=head?1.:-1.,row=floor(p.y*35.),gate=pow(.5+.5*sin(row*2.17+clock*.75),5.);vec2 q=p;
 if(f[40]>.001){vec2 d=q-.5;q=.5+d*(1.+2.5*f[40]*dot(d,d));}
 if(f[34]>.001){vec2 d=q-.5;float a=atan(d.y,d.x),w=6.2831853/8.;a=abs(mod(a+w*.5,w)-w*.5);q=mix(q,.5+vec2(cos(a),sin(a))*length(d),f[34]);}
 if(f[37]>.001)q=mix(q,1.-abs(mod(q*3.,2.)-1.),f[37]);
 if(f[5]>.001){float band=floor(q.y*8.);q.x=mix(q.x,abs(mod(q.x*2.4+band*.24,2.)-1.),f[5]*(.3+.7*h(vec2(band,3.))));}
 if(f[10]>.001){float band=floor(q.y*5.);q.x=mix(q.x,fract(q.x+dir*.22*(mod(band,2.)*2.-1.)),f[10]);}
 if(f[14]>.001){vec2 v=q*8.+vec2(clock*.025,0.);q+=f[14]*.27*vec2(fb(v)-.5,fb(v+vec2(15.,9.))-.5);}
 if(f[36]>.001){vec2 v=q*3.6+vec2(clock*.025,0.);q+=f[36]*.30*vec2(n(v)-.5,n(v+vec2(6.,7.))-.5);}
 if(f[21]>.001){vec2 cell=floor(q*vec2(13.,9.));q+=f[21]*.13*step(.52,h(cell))*vec2(h(cell+1.)-.5,h(cell+3.)-.5);}
 if(f[22]>.001){vec2 cell=floor(q*vec2(7.,9.));q+=f[22]*.21*(vec2(h(cell+2.),h(cell+4.))-.5)*step(.38,h(cell));}
 if(f[23]>.001){vec2 quadrant=floor(q*2.);q+=f[23]*.09*(vec2(h(quadrant),h(quadrant+2.))-.5);}
 q+=vec2(dir*(.042*f[9]*sin(p.y*29.+clock*.82)+.034*f[24]*gate),.011*f[9]*sin(p.x*21.-clock*.64));
 if(f[4]>.001){float block=1.+f[4]*f[4]*48.;vec2 st=pixel*block;q=mix(q,(floor(q/st)+.5)*st,smoothstep(0.,.3,f[4]));}
 vec3 c=lane(q,head);
 if(f[6]+f[20]+f[41]>.001){vec2 split=dir*(vec2(.016*f[6],.004*f[6])+vec2(.027*f[20]*sin(p.y*8.+seed),.016*f[20])+(.5-p)*.095*f[41]);vec3 separated=vec3(lane(q+split,head).r,c.g,lane(q-split,head).b);c=mix(c,separated,clamp((f[6]+f[20]+f[41])*2.,0.,1.));}
 if(f[32]>.001){vec2 d=vec2(pixel.x*16.*f[32],0.);c=mix(c,(lane(q-d,head)+lane(q-d*2.,head)*.65+lane(q-d*4.,head)*.35)/2.,f[32]*.8);}
 if(f[19]>.001){vec2 st=pixel*8.;vec2 block=(floor(q/st)+.5)*st;vec3 dc=lane(block,head);vec3 err=c-dc;c=mix(c,dc+floor(err*9.+.5)/9.,f[19]);}
 if(f[18]>.001){ // bounded rank sorting; preserve the full global contiguous-run sort separately
   bool vertical=h(vec2(18.,0.))>.5;vec2 ax=vertical?vec2(0.,pixel.y):vec2(pixel.x,0.);float coord=vertical?q.y/pixel.y:q.x/pixel.x;int rank=int(mod(floor(coord),8.));vec2 base=q-float(rank)*ax;vec3 order[8];
   for(int i=0;i<8;i++)order[i]=lane(base+float(i)*ax,head);
   for(int i=0;i<7;i++)for(int j=0;j<7-i;j++)if(lum(order[j])>lum(order[j+1])){vec3 v=order[j];order[j]=order[j+1];order[j+1]=v;}
   c=mix(c,order[clamp(rank,0,7)],f[18]);
 }
 if(f[26]+f[29]+f[31]+f[30]+f[35]>.001){vec2 d=pixel*(1.+f[26]*8.+f[29]*6.);vec3 a=lane(q+vec2(d.x,0.),head),b=lane(q-vec2(d.x,0.),head),e=lane(q+vec2(0.,d.y),head),g=lane(q-vec2(0.,d.y),head);vec3 avg=(a+b+e+g)*.25;float edge=length(vec2(lum(a-b),lum(e-g)));c=mix(c,avg,f[26]*.9);c+=f[29]*.8*max(avg-vec3(.07),vec3(0.));c+=f[31]*(c-avg)*2.;c=mix(c,c*.35+paletteC*smoothstep(.025,.17,edge),f[30]);float support=smoothstep(.005,.09,max(lum(c),lum(avg)));c=mix(c,vec3(clamp(.48+lum(a-b+e-g)*2.,0.,1.))*support,f[35]);}
 if(hasHistory>.5&&f[12]+f[16]+f[17]+f[42]>.001){
   // Persistent, independently advected premultiplied histories. No random
   // per-frame block reseeding, and no samples from the other subject.
   vec2 cell=floor(q*vec2(24.,16.));vec2 stepDir=vec2(h(cell+2.)-.5,h(cell+5.)-.5);float gate=h(cell);
   if(f[12]>.001){vec2 old=.5+(q-.5)*(1.+.075*f[12]);c=mix(c,historyLane(old,head),min(.82,f[12]*.9));}
   if(f[16]>.001)c=mix(c,historyLane(q,head),f[16]*(.30+.60*step(.47,gate)));
   if(f[17]>.001){vec2 old=q+stepDir*pixel*(3.+22.*f[17])+vec2(.004*sin(clock*.42),0.);float block=1.-smoothstep(f[17]*.75,f[17]*.75+.16,gate);c=mix(c,historyLane(old,head),min(.965,block*f[17]*1.18));}
   if(f[42]>.001)c=mix(c,(historyLane(q,head)+lane(q+pixel*vec2(5.,2.),head))*.5,f[42]*.75);
 }
 float l=lum(c),support=smoothstep(.002,.08,max(c.r,max(c.g,c.b)));
 if(f[0]>.001)c=mix(c,vec3(l),f[0]);
 if(f[1]>.001)c=mix(c,c.gbr,f[1]);
 if(f[2]>.001)c=mix(c,abs(2.*c-1.)*support,f[2]);
 if(f[3]>.001)c=mix(c,(1.-c)*support,f[3]);
 if(f[11]>.001){float local=(lum(lane(q+vec2(.022,0.),head))+lum(lane(q-vec2(.022,0.),head)))*.5;float th=clamp(local*.82,.025,.42);c=mix(c,vec3(smoothstep(th-.014,th+.014,l)*support),f[11]);}
 if(f[25]>.001){float levels=mix(32.,3.,f[25]);c=mix(c,floor(c*levels+.5)/levels,smoothstep(0.,.25,f[25]));}
 if(f[38]>.001){vec3 reversed=mix(c,1.-c,smoothstep(vec3(.16),vec3(.43),c));c=mix(c,reversed*support,f[38]);}
 if(f[39]>.001)c=mix(c,mix(paletteA*.15,paletteC,smoothstep(.02,.85,l))*support,f[39]);
 if(f[33]>.001)c*=1.-f[33]*.40*(.5+.5*cos(p.y/pixel.y*3.14159));
 return clamp(c,0.,1.);
}
void main(){vec3 h=treatment(uv,true,headFx),r=treatment(uv,false,roomFx);outColor=vec4(memoryPass?h:clamp(h+r,0.,1.),1.);outLane=vec4(r,1.);}
`;
export const postVS=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const postFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D frameTex,historyTex;uniform vec2 pixel;uniform float t,echo,glow,vanish,kick,snare,hats,enabled,historyReady,aspect,colorDrift,drive,grainAmount;uniform float fx[43];uniform float compressionPrintStudy;uniform float beatPush;uniform float fxSeed,foldSeed,foldZoom,foldDepth,foldSymmetry,stitchAmount,crossStitchAmount,stitchPaletteKind,paperFiberVariant;uniform vec3 previewBg;uniform vec3 eye,rightV,upV,forwardV,tintA,tintB,tintC;uniform vec2 focal,viewport;uniform float fogLevel,fogRoom;uniform vec4 beatBands;
${lightUniforms}
${roomLightGLSL}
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
vec3 atmosphere(){if(!relightEnabled||fogLevel<.003||fogRoom<.003)return vec3(0.);vec2 q=(gl_FragCoord.xy-viewport*.5)/focal;vec3 ray=normalize(forwardV+rightV*q.x+upV*q.y);vec3 acc=vec3(0.);for(int i=0;i<8;i++){float t=(.18+float(i)*.40)*max(.025,lightRoomFrame.w);vec3 p=roomLightPoint(eye+ray*t);float bound=roomLightBounds(p);if(bound<.001)continue;acc+=bound*roomEmission(p,3)*(.55+.45*noise(p.xy*2.+p.z+t*.1));}return acc*.018*pow(fogLevel,1.25)*fogRoom*relightBlend;}

// Fixed yarn loops; restrained source-colour relief, not a moving grid or halftone.
vec3 stitchOptic(vec2 point,vec3 source){
 float pitch=clamp(viewport.y/58.,11.,23.);vec2 gauge=vec2(pitch,pitch*.82);
 vec2 cells=gl_FragCoord.xy/gauge;float stagger=.5*mod(floor(cells.y),2.);cells.x+=stagger;
 vec2 cell=floor(cells),q=fract(cells)-.5;vec2 center=(cell+.5-vec2(stagger,0.))*gauge/viewport;
 vec2 p=vec2(abs(q.x),q.y),start=vec2(.025,-.32),leg=vec2(.29,.68);
 float along=clamp(dot(p-start,leg)/dot(leg,leg),0.,1.);
 float dist=length(p-start-leg*along),radius=.090+.043*sin(along*3.14159265);
 float aa=.62/pitch,body=1.-smoothstep(radius-aa,radius+aa,dist);
 float shadow=1.-smoothstep(radius+.02,radius+.095,dist);
 float roundness=sqrt(max(0.,1.-(dist/radius)*(dist/radius)));
 float crossFiber=dot(p-start,vec2(-leg.y,leg.x))/length(leg);
 float seed=hash21(cell+vec2(17.,41.)),crossPly=sin(along*25.+crossFiber*45.+seed*6.2831853);
 float thread=.96+.04*crossPly;float tone=.96+.04*sin(t*.43+seed*6.2831853);
 vec3 donor=texture(frameTex,clamp(center,vec2(0.),vec2(1.))).rgb;
 float sampleGate=smoothstep(.015,.10,max(donor.r,max(donor.g,donor.b)));
 vec3 yarn=mix(source,donor,.32*body*sampleGate);
 vec3 colorWave=mix(tintA,tintC,.5+.5*sin(t*.28+seed*6.2831853));
 yarn*=mix(vec3(1.),vec3(.88)+.24*colorWave,.16*body);
 float relief=mix(.67+.065*shadow,.75+.38*roundness,body)*thread*tone;
 float edge=smoothstep(.002,.038,max(source.r,max(source.g,source.b)));
 return mix(source,yarn*relief,clamp(stitchAmount,0.,1.)*edge);
}
// Stockinette reconstruction: source-sampled yarn color, fixed V-loop cells, black ground.
// Relief follows the existing Misc yarn renderer's tucked ends, round cross-section and ply.
float stitchSupport(vec3 c){return smoothstep(.003,.038,max(c.r,max(c.g,c.b)));}
vec2 knitThread(vec2 q,float side,float seed,float pitch){
 float u=clamp((q.y+.42)/.84,0.,1.),phase=6.2831853*seed;
 float center=side*(.049+(.345+.035*seed)*u+.016*sin(7.*u+phase));
 float radius=.74*(.114+.136*pow(max(0.,sin(3.14159265*u)),.58));
 float crossPly=(q.x-center)/radius,cap=max(abs(q.y)-.42,0.)/.09;
 float shape=length(vec2(crossPly,cap)),aa=clamp(.48/(pitch*radius),.06,.27);
 float cover=1.-smoothstep(1.-aa,1.+aa,shape),d=clamp(crossPly,-1.,1.);
 float light=sqrt(max(0.,1.-d*d))*.70+.32-.16*d;
 float tuck=u<.19?mix(.42,.82,u/.19):u<.48?mix(.82,1.,(u-.19)/.29):u<.71?mix(1.,.92,(u-.48)/.23):mix(.92,.28,(u-.71)/.29);
 float ply=.92+.08*cos(d*7.+phase+u*16.),fiber=.97+.03*sin(d*25.+u*41.+phase);
 return vec2(cover,clamp(1.05*light*tuck*ply*fiber,0.,1.12));
}

// Stable six-yarn deck picked by subject before rendering; no temporal color modulation.
// Nearest fixed yarn selected from the whole counted cell. Relief only changes yarn luminance.
vec3 countedYarn(vec3 source){
 vec3 p[6];
 if(stitchPaletteKind<0.5){p[0]=vec3(0.129412,0.105882,0.105882);p[1]=vec3(0.286275,0.211765,0.215686);p[2]=vec3(0.501961,0.333333,0.301961);p[3]=vec3(0.717647,0.501961,0.407843);p[4]=vec3(0.858824,0.764706,0.662745);p[5]=vec3(0.933333,0.886275,0.815686);}
 else if(stitchPaletteKind<1.5){p[0]=vec3(0.062745,0.105882,0.137255);p[1]=vec3(0.262745,0.286275,0.317647);p[2]=vec3(0.447059,0.486275,0.494118);p[3]=vec3(0.000000,0.415686,0.266667);p[4]=vec3(0.721569,0.745098,0.698039);p[5]=vec3(0.960784,0.941176,0.858824);}
 else if(stitchPaletteKind<2.5){p[0]=vec3(0.090196,0.168627,0.129412);p[1]=vec3(0.192157,0.364706,0.227451);p[2]=vec3(0.705882,0.482353,0.145098);p[3]=vec3(0.643137,0.235294,0.160784);p[4]=vec3(0.866667,0.745098,0.423529);p[5]=vec3(0.949020,0.913725,0.807843);}
 else if(stitchPaletteKind<3.5){p[0]=vec3(0.137255,0.082353,0.098039);p[1]=vec3(0.376471,0.250980,0.188235);p[2]=vec3(0.615686,0.400000,0.188235);p[3]=vec3(0.803922,0.643137,0.239216);p[4]=vec3(0.905882,0.811765,0.584314);p[5]=vec3(1.000000,0.945098,0.847059);}
 else if(stitchPaletteKind<4.5){p[0]=vec3(0.145098,0.149020,0.164706);p[1]=vec3(0.384314,0.431373,0.211765);p[2]=vec3(0.729412,0.552941,0.149020);p[3]=vec3(0.913725,0.749020,0.211765);p[4]=vec3(0.956863,0.894118,0.619608);p[5]=vec3(0.956863,0.925490,0.878431);}
 else if(stitchPaletteKind<5.5){p[0]=vec3(0.125490,0.105882,0.133333);p[1]=vec3(0.298039,0.274510,0.243137);p[2]=vec3(0.517647,0.419608,0.309804);p[3]=vec3(0.647059,0.533333,0.364706);p[4]=vec3(0.737255,0.705882,0.607843);p[5]=vec3(0.949020,0.882353,0.756863);}
 else if(stitchPaletteKind<6.5){p[0]=vec3(0.082353,0.125490,0.113725);p[1]=vec3(0.254902,0.278431,0.262745);p[2]=vec3(0.439216,0.286275,0.200000);p[3]=vec3(0.674510,0.525490,0.341176);p[4]=vec3(0.807843,0.741176,0.647059);p[5]=vec3(0.956863,0.898039,0.776471);}
 else if(stitchPaletteKind<7.5){p[0]=vec3(0.156863,0.137255,0.105882);p[1]=vec3(0.333333,0.200000,0.168627);p[2]=vec3(0.737255,0.270588,0.207843);p[3]=vec3(0.847059,0.678431,0.337255);p[4]=vec3(0.831373,0.788235,0.674510);p[5]=vec3(0.976471,0.945098,0.858824);}
 else {p[0]=vec3(0.129412,0.105882,0.105882);p[1]=vec3(0.286275,0.211765,0.215686);p[2]=vec3(0.501961,0.333333,0.301961);p[3]=vec3(0.717647,0.501961,0.407843);p[4]=vec3(0.858824,0.764706,0.662745);p[5]=vec3(0.933333,0.886275,0.815686);}
 vec3 best=p[0];float bestCost=1e4;
 for(int i=0;i<6;i++){
  vec3 d=source-p[i];float l=dot(d,vec3(.2126,.7152,.0722));
  float cost=dot(d*d,vec3(.75,1.1,.65))+1.4*l*l;
  if(cost<bestCost){bestCost=cost;best=p[i];}
 }
 return best;
}
vec3 knitReconstructionOptic(vec3 source){
 float pitch=clamp(viewport.y/111.,6.,10.);vec2 size=vec2(pitch,.75*pitch);
 vec2 cell=floor(gl_FragCoord.xy/size),q=fract(gl_FragCoord.xy/size)-.5;
 vec2 center=(cell+.5)*size/viewport,off=.27*size/viewport;
 bool colored=max(previewBg.r,max(previewBg.g,previewBg.b))>0.;vec4 sa=texture(frameTex,clamp(center,vec2(0.),vec2(1.)));vec3 a=sa.rgb;
 vec4 sb=texture(frameTex,clamp(center+vec2(-off.x,-off.y),vec2(0.),vec2(1.)));vec3 b=sb.rgb;
 vec4 sc=texture(frameTex,clamp(center+vec2(off.x,-off.y),vec2(0.),vec2(1.)));vec3 c=sc.rgb;
 vec4 sd=texture(frameTex,clamp(center+vec2(-off.x,off.y),vec2(0.),vec2(1.)));vec3 d=sd.rgb;
 vec4 se=texture(frameTex,clamp(center+off,vec2(0.),vec2(1.)));vec3 e=se.rgb;
 vec4 w=vec4(stitchSupport(b),stitchSupport(c),stitchSupport(d),stitchSupport(e));float wa=2.*stitchSupport(a);
 if(colored){w=smoothstep(vec4(.003),vec4(.038),vec4(sb.a,sc.a,sd.a,se.a));wa=2.*smoothstep(.003,.038,sa.a);}
 float weight=wa+dot(w,vec4(1.));vec3 sewn=vec3(0.);float sewnCoverage=0.;
 if(weight>=1.5){
  float seed=hash21(cell+vec2(53.,19.));
  q-=vec2(.03*sin(seed*6.2831853),.025*cos(seed*6.2831853));
  vec3 yarn=countedYarn(clamp((a*wa+b*w.x+c*w.y+d*w.z+e*w.w)/weight,0.,1.));
  vec2 left=knitThread(q,-1.,seed,pitch),right=knitThread(q,1.,fract(seed+.41),pitch);
  float relief=left.x*left.y*(1.-right.x)+right.x*right.y;
  if(colored)sewnCoverage=(left.x*(1.-right.x)+right.x)*clamp((sa.a*wa+dot(w,vec4(sb.a,sc.a,sd.a,se.a)))/weight,0.,1.);
  float support=colored?smoothstep(.003,.038,texture(frameTex,uv).a):stitchSupport(source);
  sewn=yarn*relief*(.94+.06*weight/6.)*support;sewnCoverage*=support;
 }
 vec3 result=mix(source,sewn,clamp(crossStitchAmount,0.,1.));if(colored){float sourceCoverage=texture(frameTex,uv).a;result+=previewBg*(1.-mix(sourceCoverage,sewnCoverage,clamp(crossStitchAmount,0.,1.)));}return result;
}
void main(){
 if(crossStitchAmount>.001){outColor=vec4(clamp(knitReconstructionOptic(texture(frameTex,uv).rgb),0.,1.),1.);return;}
 if(stitchAmount>.001){outColor=vec4(clamp(stitchOptic(uv,texture(frameTex,uv).rgb),0.,1.),1.);return;}
 vec2 p=.5+(uv-.5)*(1.-.065*beatPush);float seed=fxSeed;float energy=clamp(drive,0.,1.);float m=clamp(colorDrift,0.,1.);
 
 if(fx[13]>.001){vec2 q=p-.5;q.x*=aspect;float amt=fx[13];float a=.34+sin(t*.025+foldSeed)*.24;for(int j=0;j<5;j++){float w=smoothstep(float(j),float(j)+.75,foldDepth);vec2 r=abs(q)-vec2(.16+.035*sin(foldSeed*.31+float(j)),.12);r=mat2(cos(a),sin(a),-sin(a),cos(a))*r;q=mix(q,r*(1.+.055*float(j)),w);}float ang=atan(q.y,q.x),rad=length(q);float wedge=6.283185307/max(2.,foldSymmetry);float folded=abs(mod(ang+wedge*.5,wedge)-wedge*.5);q=mix(q,vec2(cos(folded),sin(folded))*rad,smoothstep(.18,.92,amt));q.x/=aspect;vec2 foldedUV=.5+q*1.4/max(1.,foldZoom);p=mix(p,foldedUV,smoothstep(0.,1.,amt));}
 if(fx[34]>.001){vec2 q=(p-.5)*vec2(aspect,1.);float a=atan(q.y,q.x)+t*.025;float w=6.2831853/8.;a=abs(mod(a+w*.5,w)-w*.5);p=mix(p,.5+vec2(cos(a),sin(a))*length(q)/vec2(aspect,1.),fx[34]);}
 if(fx[36]>.001){p+=fx[36]*.18*vec2(fbm(p*4.+seed+t*.035)-.5,fbm(p*4.+seed+vec2(17.,4.)-t*.03)-.5);}
 if(fx[40]>.001){vec2 q=p-.5;vec2 lens=.5+q*(1.+fx[40]*2.5*dot(q,q));if(all(greaterThanEqual(p,vec2(0.)))&&all(lessThanEqual(p,vec2(1.)))){float r=2.*max(abs(q.x),abs(q.y));p=.5+q*(1.+.46*fx[40]*(1.-r*r));}else p=lens;}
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
 if(fx[19]>.001){if(compressionPrintStudy>.5){float a=clamp(fx[19]/.86,0.,1.);vec2 pp=clamp(p,vec2(0.),vec2(1.)-pixel*.5)/pixel;vec2 bc=(floor(pp/8.)+.5)*8.*pixel;vec2 d=2.*pixel;vec3 mean=(texture(frameTex,clamp(bc+vec2(d.x,d.y),0.,1.)).rgb+texture(frameTex,clamp(bc+vec2(-d.x,d.y),0.,1.)).rgb+texture(frameTex,clamp(bc+vec2(d.x,-d.y),0.,1.)).rgb+texture(frameTex,clamp(bc-d,0.,1.)).rgb)*.25;vec3 Y=vec3(.299,.587,.114);float y=dot(col,Y),dc=dot(mean,Y),stepD=mix(.012,.115,a),stepA=mix(.012,.160,a);float yc=floor(dc/stepD+.5)*stepD+floor((y-dc)/stepA+.5)*stepA;vec3 chroma=mix(col-vec3(y),mean-vec3(dc),.90*a);vec3 coded=clamp(vec3(yc)+chroma,0.,1.);float keep=smoothstep(.005,.035,max(col.r,max(col.g,col.b)));col=mix(col,coded,pow(a,.82)*keep);}else{vec2 block=floor(p/pixel/(4.+floor(hash(seed+19.)*7.)));float h=hash21(block+seed);vec2 center=(block*(4.+floor(hash(seed+19.)*7.))+vec2(2.+6.*hash21(block+3.1),2.+6.*hash21(block+7.4)))*pixel;vec3 c=texture(frameTex,clamp(center+vec2((h-.5)*.025*fx[19],(hash21(block+9.2)-.5)*.012*fx[19]),0.,1.)).rgb;float l0=dot(col,vec3(.299,.587,.114));float lc=dot(c,vec3(.299,.587,.114));float steps=mix(40.,6.,fx[19]);float lo=floor(steps),hi=lo+1.;float yq=mix(floor(l0*lo+.5)/lo,floor(l0*hi+.5)/hi,fract(steps));vec3 quant=vec3(yq)+(c-lc)*1.3;col=mix(col,quant,fx[19]*mix(.35,1.,smoothstep(.18,.74,h)));}}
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
  else if(style<2.){if(paperFiberVariant>.5){float fibers=noise(sp*vec2(.07,.39)+floor(seed*2.));material=col*(.78+.34*paper+.10*(fibers-.5)+.08*fine);}else{material=col*(.67+.45*paper)+fine*.09;}}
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
