/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
export const vs=`#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in uint splatId;
uniform sampler2D opticalHistory; uniform float opticalStrength; uniform sampler2D posTex; uniform usampler2D attrTex; uniform usampler2D shTex; uniform int texWidth;
uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport;
uniform float phase,motion,dissolution,colorAmount,glowAmount,speedAmount,travelPulse,qualityScale,openingLight;
uniform vec4 bands,rhythm,lightMix,lightAudio; uniform float visualMode,ringMix,ribbonMix,coverage; uniform bool useSh,clean; uniform float cloudSpin,vanish,glitch,chapterLight; uniform vec3 tintA,tintB,tintC,bgColor; uniform float mirrorMix,isolate,roomDark,roomRecolor,rawMix,repairMix,figureMix,portalDir;uniform vec4 roomArt;uniform float arrivalRepairGate;
out vec2 coord; out vec4 color; flat out vec3 worldPos; flat out float groupId; flat out float copySide; flat out uint grainId;
vec3 bytes(uint x){return vec3(float(x&255u),float((x>>8u)&255u),float((x>>16u)&255u));}
vec3 view(vec3 x){return vec3(dot(x,rightV),dot(x,upV),dot(x,forwardV));}
vec3 rotateQ(vec3 v,vec3 q,float w){return v+2.0*cross(q,cross(q,v)+w*v);} vec2 jac(vec3 a,vec3 p){return focal*(a.xy-p.xy*a.z/p.z)/p.z;}
uint hash32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
float rnd(uint x){return float(hash32(x)&0x00ffffffu)/16777216.0;}
vec2 portalToWorld(vec2 p,bool kitchen){return kitchen?vec2(-2.80,0.)+vec2(p.y-1.05,-(p.x-.96)):vec2(.96,1.05)+vec2(-p.y,p.x+2.80);}
vec2 portalToLocal(vec2 p,bool kitchen){return portalToWorld(p,!kitchen);}
vec3 cloudTarget(uint id){float z=2.*rnd(id^0x19a2u)-1.;float a=6.283185307*rnd(id^0x94bdu);float u=rnd(id^0xafe2u);float r=2.85*pow(u,.55);float h=sqrt(max(0.,1.-z*z));r*=.77+.19*sin(a*3.+z*4.)+.12*sin(a*7.-z*5.);return vec3(cos(a)*h,sin(a)*h,z)*r;}
vec3 roomWarp(vec3 p,float a,float t){
 float wall=smoothstep(1.5,2.6,abs(p.y))*.7+smoothstep(1.1,2.6,abs(p.x))*.3;
 float floorWeight=1.-smoothstep(.16,.78,p.z);
 float gate1=1.-smoothstep(.55,1.05,length(p.xy-vec2(-2.80,0.)));
 float gate2=1.-smoothstep(.55,1.05,length(p.xy-vec2(.96,1.05)));
 float keep=1.-max(gate1,gate2);float clock=t*.15;
 return p+a*keep*vec3(.13*sin(p.z*2.2+p.y*1.4+clock)*(.35+.65*wall),.12*sin(p.x*2.4-p.z*1.8-clock)*(.4+.6*wall),.10*sin(p.x*2.2+p.y*1.6+clock)*(.45+.55*floorWeight));
}
void main(){
 uint id=splatId&0x0fffffffu;uint copyCode=splatId>>28u;copySide=float(copyCode);ivec2 uv=ivec2(int(id)%texWidth,int(id)/texWidth); vec4 pp=texelFetch(posTex,uv,0); uvec4 a=texelFetch(attrTex,uv,0);bool sourceAdditive=(a.w&256u)!=0u;a.w&=255u;
 vec3 p=pp.xyz; vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.0-.5)*(.2820948/.15),0.0,1.0); float alpha=float(a.x>>24u)/255.0;
 vec3 viewEye=eye;bool kitchen=(copyCode&1u)==1u;int portalDepth=int((copyCode+1u)/2u);for(int i=0;i<4;i++){if(i<portalDepth)viewEye.xy=portalToLocal(viewEye.xy,kitchen);}vec3 dir=normalize(p-viewEye); if(useSh&&dissolution<.35){uvec4 sh=texelFetch(shTex,uv,0); if(sh.w!=0u){vec3 x=(bytes(sh.x)-128.0)/128.0,y=(bytes(sh.y)-128.0)/128.0,z=(bytes(sh.z)-128.0)/128.0; rgb=clamp(rgb+.34*.4886025*(1.-smoothstep(.10,.35,dissolution))*(-dir.y*x+dir.z*y-dir.x*z),0.,1.);}}
 vec3 orig=pp.xyz; worldPos=orig;groupId=float(a.w);grainId=id; float structural=a.w==0u?1.0:0.0; float repair=(a.w>=2u&&a.w<=4u)?1.0:0.0;
 float seed=rnd(id),seed2=rnd(id^0x26c1u),seed3=rnd(id^0x71f2u);
 float lum=dot(rgb,vec3(.2126,.7152,.0722));float shape=a.w<2u?clamp(dissolution,0.,1.):0.; float localShape=smoothstep(seed*.48,seed*.48+.52,shape); float cloud=.5+.5*sin(phase*.23+orig.x*.78+orig.z*.4);
 float bassZone=exp(-.4*dot(orig-vec3(-.72,-1.05,.70),orig-vec3(-.72,-1.05,.70)));
 float midZone=exp(-.22*dot(orig-vec3(-.70,-2.05,1.20),orig-vec3(-.70,-2.05,1.20)));
 float highZone=clamp(exp(-.30*dot(orig-vec3(1.10,-1.30,1.64),orig-vec3(1.10,-1.30,1.64)))+exp(-.25*dot(orig-vec3(-2.20,-1.18,1.82),orig-vec3(-2.20,-1.18,1.82))),0.,1.);
 vec3 centerWorld=vec3(-.65,-.55,1.45); vec3 target=shape>.001?cloudTarget(id):vec3(0.);float rho=length(target.xy);vec2 radialXY=target.xy/max(rho,.0001);vec3 torus=vec3(radialXY*(1.65+.46*target.z),.48*(rho-1.3));target=mix(target,torus,ringMix);vec3 ribbon=vec3(radialXY*(.60+.95*abs(target.z)+.15*rho),target.z*1.22);ribbon.xy=mat2(cos(target.z*1.7),sin(target.z*1.7),-sin(target.z*1.7),cos(target.z*1.7))*ribbon.xy;target=mix(target,ribbon,ribbonMix);float cs=cos(cloudSpin),sn=sin(cloudSpin); target.xy=mat2(cs,sn,-sn,cs)*target.xy; target+=centerWorld;
 vec3 anchored=roomWarp(orig,roomArt.x*(1.-smoothstep(.02,.25,shape)),phase);p=mix(anchored,target,localShape);float driftGate=smoothstep(.025,.12,shape)*(1.-smoothstep(.23,.47,shape));float loose=smoothstep(.58,.86,seed2);vec3 drift=vec3(sin(phase*.64+orig.z*3.1+seed*9.),cos(phase*.49+orig.x*2.5+seed3*8.),sin(phase*.55+orig.y*2.3+seed2*6.));p+=drift*(.06+.19*loose)*driftGate; if(copyCode>0u)alpha*=mirrorMix;if(a.w==11u){alpha*=figureMix;p+=vec3(seed-.5,seed2-.5,seed3-.5)*(.36*(1.-figureMix));}
 float keepAway=1.; float field=motion*(.06+.24*bassZone+.12*midZone+.17*highZone)*smoothstep(.035,.24,shape);
 vec3 flow=vec3(sin(phase*.73+orig.y*2.1+orig.z*1.2),cos(phase*.62+orig.x*1.9-orig.z*.8),sin(phase*.48+orig.x*1.3+orig.y*.9));
 float beat=bands.w; float role=.5+.5*sin(phase*.046+orig.y*.72);float pulse=(rhythm.x*shape*.12+bands.x*(.44*shape))*bassZone*(.45+.55*role);
 vec3 radial=p-centerWorld; radial/=max(length(radial),.05);
 p+=(repair>.5?0.:1.)*keepAway*(field*(.006+.10*shape)*flow+radial*pulse*(.05+.15*shape));p+=localShape*vec3(.10*sin(target.z*2.+phase*.7),.10*cos(target.x*2.+phase*.6),.07*sin(target.y*2.+phase*.5));if(a.w<2u||a.w==10u){float curl=motion*((.18+.13*bands.x)*shape)*sin(phase*.32+orig.z*1.4+orig.y*.8);vec2 q=p.xy-centerWorld.xy;p.xy=centerWorld.xy+mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*q;}
 // Spatial tears move continuously; avoid discrete time steps or per-point jumps.
 float slice=floor((orig.z+orig.y*.19)*9.); float line=sin(slice*9.31+phase*.23); float tear=smoothstep(.68,.96,line)*glitch*clamp(.64+.36*rhythm.y,0.,1.)*localShape;
 p.x+=tear*(.5*sin(slice*2.17))*(.06+shape*.42+rhythm.y*.12); p.z+=tear*(seed2-.5)*(.025+.10*shape);

 // Fully separate captured points; inferred architectural backing fades out during abstraction.
 // Original ribbed lamp: x~1.08, y~-2.58, z~1.0..1.86. Backing belongs behind it, not on top.
 float lampRegion=smoothstep(.75,.92,orig.x)*(1.-smoothstep(.18,.38,abs(orig.y+2.58)))*smoothstep(.78,1.02,orig.z)*(1.-smoothstep(1.88,2.16,orig.z));
 if(repair>.5){alpha*=1.-lampRegion*(1.-smoothstep(1.16,1.245,orig.x));
 // Keep inferred backing out of the captured front-wall window openings.
 float windowX=max(1.-smoothstep(.39,.59,abs(orig.x+1.98)),1.-smoothstep(.39,.59,abs(orig.x-.40)));
 float windowZ=smoothstep(1.08,1.21,orig.z)*(1.-smoothstep(2.45,2.58,orig.z));
 float frontWall=1.-smoothstep(.24,.55,abs(orig.y+2.89));
 float sideWindow=(1.-smoothstep(.16,.36,abs(orig.x+2.83)))*smoothstep(-2.75,-2.58,orig.y)*(1.-smoothstep(-1.50,-1.30,orig.y))*windowZ;
 alpha*=1.-max(windowX*windowZ*frontWall,sideWindow);
 if(a.w==3u)alpha*=sourceAdditive?.94:.98;
 }
 float cloudAlpha=.28+.64*seed2; alpha=mix(alpha,cloudAlpha,smoothstep(.01,.52,localShape)); if(a.w==5u)alpha*=1.-smoothstep(.16,.72,dissolution); if(repair>.5)alpha*=min(repairMix,arrivalRepairGate)*(1.-smoothstep(.14,.33,dissolution));/* Captured group 0 detail participates in cloud morph; repair gate applies only to inferred groups. */ if(a.w>=5u&&a.w<=9u)alpha*=1.-smoothstep(.025,.18,dissolution); alpha*=(1.-min(vanish,.76))*(1.-.06*sin(3.14159265*localShape));if(a.w==0u&&(orig.x< -2.91||orig.x>1.55||orig.y< -2.93||orig.y>1.15||orig.z<.12||orig.z>3.08))alpha*=1.-isolate*.22;if(a.w==1u)alpha*=mix(1.,1.28,smoothstep(.03,.72,localShape));if(a.w<2u)alpha*=mix(1.,.88,copyCode>0u?0.:rawMix);
 vec3 cloudP=target-centerWorld;float radius=length(cloudP);float az=atan(cloudP.y,cloudP.x+1e-6);float spiral=.5+.5*cos(az*3.0+radius*2.1-cloudP.z*2.8+phase*.24);float knots=.5+.5*sin(cloudP.z*3.9+az*2.0-phase*.19);float structure=.06+.94*pow(spiral,1.65)*(.16+.84*pow(knots,.8));float density=mix(.60,1.,structure);float densityCut=mix(1.,density,smoothstep(.55,.99,localShape));alpha*=mix(.08,1.,smoothstep(seed3-.055,seed3+.055,densityCut));
 if(copyCode>0u){for(int i=0;i<4;i++){if(i<portalDepth)p.xy=portalToWorld(p.xy,kitchen);}worldPos=p;}vec3 base=p-eye;vec3 v=view(base);if(v.z<.035||v.z>32.||alpha<.002){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec2 projected=focal*v.xy/v.z;float safeReach=max(20.,2.*min(92.*qualityScale,viewport.y*.24));if(any(greaterThan(abs(projected),viewport*.5+vec2(safeReach)))){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 scale=exp(bytes(a.y)/16.-10.);scale=min(scale,vec3(1.2));if(clean&&a.w<2u&&copyCode==0u){float cleanMix=1.-smoothstep(.45,.78,rawMix);float closeFade=mix(1.,smoothstep(.035,.16,v.z),smoothstep(.25,.70,pp.w));closeFade*=mix(1.,smoothstep(.06,.30,v.z),smoothstep(.55,1.05,pp.w));closeFade=mix(closeFade,1.,smoothstep(.35,.80,localShape));alpha*=mix(1.,closeFade,cleanMix);}
 float grainSize=.0044+.0108*pow(seed2,2.)+.0012*rhythm.z*highZone+.0022*localShape+.0015*(1.-smoothstep(.0,.5,lum));float detach=max(smoothstep(.035,.20,localShape),driftGate*loose*.82);scale=mix(scale,vec3(grainSize*(1.+tear*.55),grainSize*.86,grainSize),detach);if(a.w==5u)scale=clamp(scale*.72,vec3(.004),vec3(.026));if(repair>.5)scale*=sourceAdditive?.95:1.12;if(a.w==0u&&copyCode==0u)scale*=mix(1.,.97,rawMix);if(a.w<2u||a.w==10u)scale*=mix(clamp(pow(1./max(coverage,.12),.28),1.,1.45),1.,detach);if(a.w<2u){alpha*=mix(1.,smoothstep(.20,.72,v.z),smoothstep(.04,.32,shape));alpha*=1.-.80*smoothstep(.11,.32,shape)*(1.-detach)*smoothstep(.045,.08,pp.w);}
 vec3 q=bytes(a.z)/127.5-1.; float w=sqrt(max(0.,1.-dot(q,q))); float qn=sqrt(dot(q,q)+w*w); q/=max(.001,qn); w/=max(.001,qn);
 vec3 aq=rotateQ(vec3(scale.x,0.,0.),q,w),bq=rotateQ(vec3(0.,scale.y,0.),q,w),cq=rotateQ(vec3(0.,0.,scale.z),q,w);if(copyCode>0u){float r=kitchen?-1.:1.;for(int i=0;i<4;i++){if(i<portalDepth){aq.xy=vec2(-aq.y,aq.x)*r;bq.xy=vec2(-bq.y,bq.x)*r;cq.xy=vec2(-cq.y,cq.x)*r;}}}vec2 A=jac(view(aq),v);vec2 B=jac(view(bq),v);vec2 C=jac(view(cq),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.27, yy=A.y*A.y+B.y*B.y+C.y*C.y+.27, xy=A.x*A.y+B.x*B.y+C.x*C.y;
 float mid=(xx+yy)*.5, rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)); float l1=max(.27,mid+rad), l2=max(.27,mid-rad); vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1.,0.):vec2(0.,1.)); vec2 ortho=vec2(-axis.y,axis.x);
 float maxRadius=min(mix(92.,66.,visualMode)*qualityScale,viewport.y*.24);maxRadius=mix(maxRadius,4.5+4.*tear,detach);maxRadius=mix(maxRadius,min(maxRadius,13.),smoothstep(.12,.35,shape));if(a.w==5u)maxRadius=min(maxRadius,22.);if(a.w>=6u&&a.w<=9u)maxRadius=min(65.*qualityScale,viewport.y*.18); if(clean&&localShape<.12&&rawMix<.65)maxRadius=mix(min(maxRadius,48.*qualityScale),maxRadius,smoothstep(.06,.45,v.z)); vec2 e1=axis*min(maxRadius,3.*sqrt(l1)); vec2 e2=ortho*min(maxRadius,3.*sqrt(l2)); vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.); vec2 center=projected;vec2 pixel=center+corner.x*e1+corner.y*e2; gl_Position=vec4(pixel*2./viewport,0.,1.); coord=corner*3.;
 bool side=abs(orig.x+2.83)<.19; bool repairRegion=(side&&((orig.z>2.48&&orig.y> -1.28&&orig.y<1.05)||(orig.y>.41&&orig.y<1.05&&orig.z>.47&&orig.z<2.49)||(orig.y>-.65&&orig.y<-.43&&orig.z>.47&&orig.z<2.49)||(orig.y>-1.53&&orig.y<-1.29&&orig.z>1.25&&orig.z<2.48))); if(clean&&rawMix<.5&&structural>0.5&&(repairRegion||(orig.z>2.86&&orig.z<2.98&&orig.x>-2.96&&orig.x<1.34&&orig.y>-2.85&&orig.y<.93))){float dark=1.0-smoothstep(.05,.18,lum); alpha*=1.-dark*.18;} 
 // Fixture and window sources match the atmospheric volume assets.
 vec3 lp=orig;
 float overhead=.52*exp(-1.35*dot(lp-vec3(-.68,-.74,2.40),lp-vec3(-.68,-.74,2.40)))+.16*exp(-1.0*dot(lp-vec3(-.68,-.74,1.24),lp-vec3(-.68,-.74,1.24)));
 float lamp=1.32*exp(-1.70*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));
 float ribbed=1.12*exp(-2.2*dot(lp-vec3(1.08,-2.58,1.66),lp-vec3(1.08,-2.58,1.66)));
 float windows=1.08*exp(-1.28*dot(lp-vec3(.78,-2.30,1.96),lp-vec3(.78,-2.30,1.96)))+1.10*exp(-1.28*dot(lp-vec3(-1.92,-2.26,1.88),lp-vec3(-1.92,-2.26,1.88)));
 float sideBeam=.62*exp(-1.55*dot(lp-vec3(-2.66,-1.60,1.96),lp-vec3(-2.66,-1.60,1.96)))+.46*exp(-1.30*dot(lp-vec3(1.09,-2.58,1.82),lp-vec3(1.09,-2.58,1.82)));
 float rear=.28*exp(-1.12*dot(lp-vec3(-.70,.84,2.24),lp-vec3(-.70,.84,2.24)));
 float crossfade=.5+.5*sin(phase*.037+lightAudio.w*.75);float k=(.35+.48*lightAudio.x)*overhead+(.28+.32*lightAudio.x)*lamp;
 float snare=(.19+.29*lightAudio.y)*(mix(windows,sideBeam,crossfade)+ribbed*.82);float hats=(.11+.15*lightAudio.z)*(mix(sideBeam,windows,crossfade)+rear);
 k*=.55+.65*lightMix.x;snare*=.55+.65*lightMix.y;hats*=.55+.65*lightMix.z;float night=roomDark;vec3 sourceLight=tintA*k+tintB*snare+tintC*hats;
 float ambient=mix(1.,.075,night);
 float wallMask=smoothstep(2.10,2.78,abs(orig.y))+smoothstep(1.95,2.78,abs(orig.x));wallMask=clamp(wallMask,0.,1.);float floorMask=1.-smoothstep(.16,.55,orig.z);
 float pigment=.5+.5*sin(orig.x*3.0+orig.z*2.8+phase*.10);
 float lampPool=clamp(lamp+ribbed,0.,1.);float windowPool=clamp(windows*.66,0.,1.);
 float stain=roomArt.y*(1.-localShape);
vec3 grade=pow(max(rgb,vec3(.0)),vec3(1.10));
 vec3 shadowTint=mix(vec3(1.),mix(tintB,tintA,.38),roomRecolor*.22);
 vec3 surfaceTint=mix(vec3(1.),mix(vec3(.62),tintA*1.28,.82),roomRecolor);
 vec3 illumination=mix(vec3(k+snare+hats),sourceLight,colorAmount);illumination+=night*(tintA*lampPool*(.28+.43*crossfade)+tintB*windowPool*(.14+.36*(1.-crossfade))+tintC*floorMask*.10);float practical=2.6*exp(-2.05*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));illumination=mix(vec3(practical+.035),illumination*1.45,openingLight);surfaceTint=mix(surfaceTint,mix(tintB,tintC,pigment)*1.55,stain*(.12+.48*wallMask+.25*floorMask));vec3 toned=grade*surfaceTint*ambient*shadowTint+grade*illumination*(.22+.74*night)*(.40+.60*night)+illumination*.018*glowAmount;toned=max(toned,grade*(.025+.012*(1.-night)));
 toned+=stain*.06*lampPool*tintA;

 toned=mix(rgb,toned,max(1.-openingLight,max(max(roomDark,roomRecolor),max(chapterLight*colorAmount,max(.28*lightAudio.w,.58*glowAmount)))));
 
 float iridescence=.5+.5*sin(seed*6.28+phase*.36+orig.z*.9);vec3 nebula=mix(mix(tintA,tintB,.5+.5*sin(az*2.+radius*1.8+cloudP.z*2.2+phase*.22)),tintC,pow(knots,7.)*.65);nebula=mix(vec3(dot(nebula,vec3(.2126,.7152,.0722)))*vec3(.86,.92,1.),nebula,.32+.55*structure);toned=mix(toned,rgb,rawMix*.18*(1.-night));rgb=mix(toned,nebula*(.14+1.18*structure+.12*lum+.26*beat),localShape*sqrt(colorAmount));
 rgb=mix(rgb,rgb.brg,tear*.52*colorAmount);rgb+=lightAudio.z*.023*highZone*tintC*(.3+.7*seed);
 
 if(a.w>=6u&&a.w<=9u){
   float lamp=a.w==6u?(.32+.06*sin(phase*.19)+.14*lightAudio.x):a.w==7u?(.23+.05*sin(phase*.17+2.)+.10*lightAudio.y):a.w==8u?(.18+.04*sin(phase*.28+1.)+.07*lightAudio.z):.16+.08*lightAudio.y;
   rgb=a.w==6u?tintA:a.w==7u?tintB:a.w==8u?tintC:mix(tintB,tintC,.65);
   if(a.w==7u)alpha*=1.-lampRegion*(1.-smoothstep(1.15,1.30,orig.x));
   alpha*=mix(.08,1.,openingLight)*lamp*(.44+.56*night)*pow(glowAmount,1.15)*2.2*(1.-smoothstep(.05,.60,dissolution))*(1.-rawMix);
 }
 // Restrict the optical image to captured splats inside each frame.
 if(opticalStrength>.002 && a.w==0u && localShape<.1){
   // Front-wall elevations use the captured window openings and their depth.
   vec2 pane=vec2((orig.x-(orig.x<-.8?-1.98:.40))/.37,(orig.z-1.83)/.62);
   float windowMask=(1.-smoothstep(.91,1.,max(abs(pane.x),abs(pane.y))))*(1.-smoothstep(.10,.19,abs(orig.y+2.89)));
   if(windowMask>.01){
     vec2 facet=abs(fract(pane*.8+.5)*2.-1.);
     vec3 glassLight=textureLod(opticalHistory,.12+.76*facet,0.).rgb;
     rgb=mix(rgb,glassLight*tintC+.12*rgb,windowMask*opticalStrength*.58);
   }

 }
 rgb=clamp(rgb,0.,1.); color=vec4(rgb,alpha);
}`;
export const fs=`#version 300 es
precision highp float;precision highp int;in vec2 coord;in vec4 color;flat in vec3 worldPos;flat in float groupId,copySide;flat in highp uint grainId;out vec4 outColor;uniform vec3 eye,rightV,upV,forwardV;uniform vec2 focal,viewport;uniform float mirrorMix,portalDir,rawMix,phase;uniform vec4 portalCoverage;
vec2 toLocal(vec2 p,bool k){return k?vec2(.96,1.05)+vec2(-p.y,p.x+2.80):vec2(-2.80,0.)+vec2(p.y-1.05,-(p.x-.96));}
vec2 localDir(vec2 d,bool k){return k?vec2(-d.y,d.x):vec2(d.y,-d.x);}
float gate(vec3 o,vec3 d,bool k,out float t){float v=k?d.x:d.y;float plane=k?-2.80:1.05;t=(plane-(k?o.x:o.y))/(abs(v)<.00001?.00001:v);if((k?-v:v)<=.0001||t<=0.)return 0.;vec3 hit=o+d*t;float lateral=k?hit.y:hit.x-.96;float halfWidth=k?.43:.40;return (1.-smoothstep(halfWidth-.018,halfWidth+.045,abs(lateral)))*smoothstep(.30,.38,hit.z)*(1.-smoothstep(2.62,2.68,hit.z));}
vec3 ray(){vec2 p=(gl_FragCoord.xy-viewport*.5)/focal;return forwardV+rightV*p.x+upV*p.y;}
float aperture(int side){float t;return gate(eye,ray(),side==0,t);}
// Suppress only inferred backing seen through the actual front and side window planes.
float backingWindow(vec3 p,vec3 o,vec3 d){float mask=0.;if(abs(d.y)>.0001&&abs(p.y+2.89)<.60){float t=(-2.89-o.y)/d.y;vec3 h=o+d*t;if(t>0.){float wx=max(1.-smoothstep(.34,.49,abs(h.x+1.98)),1.-smoothstep(.34,.49,abs(h.x-.40)));float wz=smoothstep(1.10,1.24,h.z)*(1.-smoothstep(2.40,2.56,h.z));mask=max(mask,wx*wz);}}if(abs(d.x)>.0001&&abs(p.x+2.83)<.48){float t=(-2.83-o.x)/d.x;vec3 h=o+d*t;if(t>0.){float wy=smoothstep(-2.75,-2.58,h.y)*(1.-smoothstep(-1.50,-1.30,h.y));float wz=smoothstep(1.10,1.24,h.z)*(1.-smoothstep(2.40,2.56,h.z));mask=max(mask,wy*wz);}}return mask;}
float chainMask(int code){bool k=mod(float(code),2.)>.5;int depth=(code+1)/2;vec3 o=eye,d=ray(),p=worldPos;for(int j=0;j<4;j++){if(j<depth)p.xy=toLocal(p.xy,k);}float a=1.,last=0.;for(int i=0;i<4;i++){if(i<depth){float t;float m=gate(o,d,k,t);if(i>0 && t<last+.001)return 0.;a*=m;last=t;o.xy=toLocal(o.xy,k);d.xy=localDir(d.xy,k);}}if(depth==1){float t;float next=gate(o,d,k,t);if(t>last+.001&&(k?p.x< -2.825:p.y>1.075))a*=1.-next*(k?portalCoverage.z:portalCoverage.w);}return a;}
uint hashNoise(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
void main(){float r=dot(coord,coord);if(r>9.)discard;float a=min(.995,color.a*exp(-.50*r));if(copySide>0.){a*=chainMask(int(copySide))*step(.001,mirrorMix);}else if(groupId<9.5){float cut=0.;if(worldPos.x< -2.825)cut=max(cut,aperture(0)*portalCoverage.x);if(worldPos.y>1.075)cut=max(cut,aperture(1)*portalCoverage.y);a*=1.-cut*mirrorMix;}if(groupId>=2.&&groupId<=4.){vec3 p=worldPos,o=eye,d=ray();int code=int(copySide),depth=(code+1)/2;bool k=mod(float(code),2.)>.5;for(int j=0;j<2;j++){if(j<depth){p.xy=toLocal(p.xy,k);o.xy=toLocal(o.xy,k);d.xy=localDir(d.xy,k);}}a*=1.-backingWindow(p,o,d);}if(a<.003)discard;uvec2 pixel=uvec2(gl_FragCoord.xy);float g=float(hashNoise(pixel.x*73856093u^pixel.y*19349663u^grainId*83492791u^uint(floor(phase*1.5)))&0x00ffffffu)/16777216.;float region=.5+.5*sin(worldPos.x*2.7+worldPos.y*1.9+worldPos.z*3.1);float grain=mix(.035+.09*region,.54+.34*region,rawMix);a=mix(a,a>g?1.:0.,grain);if(a<.003)discard;outColor=vec4(color.rgb*a,a);}`;
export const postVS=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const mirrorFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform vec3 eye,rightV,upV,forwardV,tintA;uniform vec2 focal,viewport;uniform float mirrorMix,roomDark,portalDir;
void main(){vec2 p=(gl_FragCoord.xy-viewport*.5)/focal;vec3 d=forwardV+rightV*p.x+upV*p.y;bool k=portalDir<0.;float den=k?d.x:d.y;float plane=k?-2.80:1.05;if((k?-den:den)<=.0001)discard;float t=(plane-(k?eye.x:eye.y))/den;if(t<=0.)discard;vec3 h=eye+d*t;float frame=(1.-smoothstep(.36,.48,abs(k?h.y:h.x-.96)))*smoothstep(.28,.42,h.z)*(1.-smoothstep(2.58,2.76,h.z));float glow=.35+.65*pow(frame,.55);float a=frame*mirrorMix*glow;vec3 tint=mix(vec3(.010,.011,.015),tintA*.18+.02,.55);outColor=vec4(tint*a,a);}`;
export const postFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D frameTex,historyTex;uniform vec2 pixel;uniform float t,echo,glow,vanish,kick,snare,hats,enabled,historyReady,aspect,colorDrift,drive,grainAmount;uniform float fx[43];uniform float fxSeed,foldSeed,foldZoom,foldDepth,foldSymmetry;uniform vec3 eye,rightV,upV,forwardV,tintA,tintB,tintC;uniform vec2 focal,viewport;uniform float fogLevel,fogRoom;uniform vec4 beatBands;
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
 vec2 p=uv;float seed=fxSeed;float energy=clamp(drive,0.,1.);float m=clamp(colorDrift,0.,1.);
 
 if(fx[13]>.001){vec2 q=p-.5;q.x*=aspect;float amt=fx[13];float a=.34+sin(t*.025+foldSeed)*.24;for(int j=0;j<5;j++){float w=smoothstep(float(j),float(j)+.75,foldDepth);vec2 r=abs(q)-vec2(.16+.035*sin(foldSeed*.31+float(j)),.12);r=mat2(cos(a),sin(a),-sin(a),cos(a))*r;q=mix(q,r*(1.+.055*float(j)),w);}float ang=atan(q.y,q.x),rad=length(q);float wedge=6.283185307/max(2.,foldSymmetry);float folded=abs(mod(ang+wedge*.5,wedge)-wedge*.5);q=mix(q,vec2(cos(folded),sin(folded))*rad,smoothstep(.18,.92,amt));q.x/=aspect;p=mix(p,.5+q*1.4/foldZoom,smoothstep(0.,1.,amt));}
 if(fx[34]>.001){vec2 q=(p-.5)*vec2(aspect,1.);float a=atan(q.y,q.x)+t*.025;float w=6.2831853/8.;a=abs(mod(a+w*.5,w)-w*.5);p=mix(p,.5+vec2(cos(a),sin(a))*length(q)/vec2(aspect,1.),fx[34]);}
 if(fx[36]>.001){p+=fx[36]*.18*vec2(fbm(p*4.+seed+t*.035)-.5,fbm(p*4.+seed+vec2(17.,4.)-t*.03)-.5);}
 if(fx[40]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[40]*2.5*dot(q,q));}
 if(fx[37]>.001){vec2 q=p*mix(1.,5.,fx[37]);p=mix(p,1.-abs(mod(q,2.)-1.),fx[37]);}
 if(fx[14]>.001){vec2 q=p*vec2(5.,5./aspect)+vec2(seed*.17,t*.035);float f=fbm(q),g=fbm(q+vec2(3.8,6.2));p+=fx[14]*vec2(f-.48,g-.48)*.32;}
 if(fx[16]>.001){vec2 cell=floor(p*vec2(12.,8.));float j=hash21(cell+seed);p+=fx[16]*step(.55,j)*vec2(j-.5,hash(j*17.)-.5)*.075;}
 if(fx[5]>.001){vec2 q=foldCoords(p,fx[5],seed);float variant=hash(floor(seed*3.1));if(variant>.33)q=vec2(q.y,q.x);if(variant>.66){vec2 r=(q-.5)*mat2(.7071,.7071,-.7071,.7071);r=foldCoords(r+.5,fx[5]*.8,seed+7.);q=.5+vec2(r.x*.7071-r.y*.7071,r.x*.7071+r.y*.7071);}p=mix(p,q,fx[5]*.82);}
 if(fx[9]>.001){float wave=sin(p.y*12.+t*.28)+.36*sin(p.y*31.-t*.44);p.x+=fx[9]*wave*(.055+.037*kick);p.y+=fx[9]*(.022+.014*kick)*sin(p.x*14.+t*.21);}
 if(fx[10]>.001){float band=floor(p.y*(3.+floor(hash(seed+10.)*6.)));float mask=max(.22+.16*mod(band,2.),smoothstep(.52,.88,noise(vec2(band*1.1,seed*5.1))));vec2 q=vec2(fract(p.x*(1.+1.4*fx[10])+band*.11),p.y);p=mix(p,q,fx[10]*.58*mask);}
 if(fx[24]>.001){float r=floor(p.y*(18.+floor(hash(seed+24.)*93.)));p.x+=fx[24]*(hash(r+seed*9.)-.5)*.18*step(.45,hash(r+seed));p.y=mix(p.y,(floor(p.y*80.)+.5)/80.,fx[24]*.35);} if(fx[32]>.001){p.x+=fx[32]*(.014*sin(p.y*110.+t*.35)+.035*noise(vec2(floor(p.y*28.),seed)));}
 if(fx[12]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[12]*.22*sin(length(q)*21.-t*.38));}

 // Irregular mesh-like breakup, with a coherent offset per Voronoi fragment.
 if(fx[22]>.001){vec2 g=p*vec2(11.,8.),base=floor(g),f=fract(g),best=vec2(0.);float md=10.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 k=vec2(float(x),float(y));vec2 cell=base+k;vec2 site=vec2(hash21(cell+seed),hash21(cell+seed+27.));vec2 d=k+site-f;float n=dot(d,d);if(n<md){md=n;best=cell;}}}float a=hash21(best+seed);p+=fx[22]*smoothstep(.28,.75,a)*vec2(a-.5,hash21(best+19.)-.5)*.17;}
 // Misalignment: offset selected panels in both axes, independent of chromatic effects.
 if(fx[23]>.001){vec2 block=floor((p+vec2(.03*noise(p*5.+seed),0.))*vec2(5.,9.));float h=hash21(block+seed);p+=fx[23]*step(.54,h)*vec2(h-.5,hash21(block+12.)-.5)*.085;}
 // Shader glitch: continuously evolving coordinate shearing and quantized phase.
 if(fx[21]>.001){vec2 q=p-.5;float angle=fx[21]*.42*sin(q.y*17.+t*.6+seed);q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;p=mix(p,.5+q+vec2(sin(q.y*40.+t)*.022,cos(q.x*22.-t)*.018),fx[21]);}
 p=1.-abs(mod(p,2.)-1.);vec3 col=texture(frameTex,p).rgb;
 float reg=clamp(fx[6]+m*.25,0.,1.);if(reg>.001){vec2 o=reg*vec2(.012+.010*sin(t*.11)+.012*snare,.006*cos(t*.17));vec3 c=vec3(texture(frameTex,1.-abs(mod(p+o,2.)-1.)).r,col.g,texture(frameTex,1.-abs(mod(p-o,2.)-1.)).b);col=mix(col,c,smoothstep(0.,.30,reg));}

 // RGB splitting is separate from the print-like misregistration treatment.
 if(fx[20]>.001){vec2 d=normalize(vec2(cos(seed+t*.12),sin(seed+t*.12)));vec2 o=d*fx[20]*(.009+.018*snare+.012*energy);vec3 rgb=vec3(texture(frameTex,clamp(p+o,0.,1.)).r,texture(frameTex,clamp(p-o*.35,0.,1.)).g,texture(frameTex,clamp(p-o*1.5,0.,1.)).b);col=mix(col,rgb,fx[20]);}
 // Threshold-constrained local pixel sorting: rank a bounded 1D run by luminance.
 
 // JPEG-like block chroma displacement, banding and local quantization.
 if(fx[19]>.001){vec2 block=floor(p/pixel/(4.+floor(hash(seed+19.)*7.)));float h=hash21(block+seed);vec2 center=(block*(4.+floor(hash(seed+19.)*7.))+vec2(2.+6.*hash21(block+3.1),2.+6.*hash21(block+7.4)))*pixel;vec3 c=texture(frameTex,clamp(center+vec2((h-.5)*.025*fx[19],(hash21(block+9.2)-.5)*.012*fx[19]),0.,1.)).rgb;float l0=dot(col,vec3(.299,.587,.114));float lc=dot(c,vec3(.299,.587,.114));float steps=mix(40.,6.,fx[19]);vec3 quant=vec3(floor(l0*steps+.5)/steps)+(c-lc)*1.3;col=mix(col,quant,fx[19]*mix(.35,1.,smoothstep(.18,.74,h)));}
 float l=dot(col,vec3(.2126,.7152,.0722));col=mix(col,vec3(l),fx[0]);col=mix(col,col.brg,fx[1]);col=mix(col,vec3(col.r*.62+col.g*.38,col.g*.44+col.b*.56,col.b*.58+col.r*.42),fx[2]);col=mix(col,1.-col,fx[3]);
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
  col=mix(col,material,amt*region);
 }
 if(grainAmount>.001){float fine=hash21(floor(gl_FragCoord.xy)+vec2(floor(t*5.),31.))-.5;float mask=fbm(uv*vec2(8.,5.)+vec2(t*.024,0.));float level=dot(col,vec3(.2126,.7152,.0722));col+=fine*grainAmount*(.012+.075*mask+.024*hats)*sqrt(max(0.,level*(1.-level)));}
 col+=atmosphere();outColor=vec4(clamp(max(col*(1.-min(vanish,.76)),vec3(0.)),0.,1.),1.);
}`;
export const copyFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D image;void main(){outColor=texture(image,uv);}`;
