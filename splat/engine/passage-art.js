/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Private abstract passage study. SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Fullscreen vertex shader from engine/shaders.js at be046a885.
export const postVS=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const common=`#version 300 es
precision highp float;
in vec2 uv; out vec4 outColor;
uniform sampler2D previous;
uniform vec2 res;
uniform vec4 clockData,features,design,look;
#define time clockData.x
#define phase clockData.y
#define seed clockData.z
#define dt clockData.w
#define shape design.x
#define palette design.y
#define layoutID design.z
#define motion design.w
#define camera look.x
#define textureID look.y
#define bass features.x
#define mid features.y
#define high features.z
#define hit features.w
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float line(float d,float w){return 1.-smoothstep(w,w+2./res.y,abs(d));}
vec3 hue(float k){return .54+.46*cos(k+vec3(0,2,4));}
`;
export const surface=common+`
uniform int family;
uniform float nightMotionStudy;
uniform vec3 discs[18];
// Night Department: bounded local analytic architecture. These are four
// distinct spatial topologies, not recolors of the prior skyline. No scan or
// shared renderer inputs. Explicitly no beat flashes; fixed pale anchor.
struct NightHit{float t;vec3 p;vec3 n;float mat;float zone;};
void nightBox(vec3 ro,vec3 rd,vec3 center,vec3 extent,float mat,float zone,inout NightHit nh){
 vec3 inv=1./(sign(rd+vec3(1e-7))*max(abs(rd),vec3(1e-5)));
 vec3 a=(center-extent-ro)*inv,b=(center+extent-ro)*inv;
 vec3 lo=min(a,b),hi=max(a,b);
 float front=max(lo.x,max(lo.y,lo.z)),back=min(hi.x,min(hi.y,hi.z));
 float k=front>.015?front:back;
 if(back<max(front,.015)||k>=nh.t)return;
 vec3 w=ro+rd*k,z=(w-center)/extent,h=abs(z);
 vec3 normal=h.x>=h.y&&h.x>=h.z?vec3(sign(z.x),0,0):h.y>=h.z?vec3(0,sign(z.y),0):vec3(0,0,sign(z.z));
 nh=NightHit(k,w,normal,mat,zone);
}
float nightStrip(float u,float center,float width){return 1.-smoothstep(width,width+.016,abs(u-center));}
vec3 nightDepartment(){
 int L=int(layoutID);
 vec2 q=(uv-.5)*2.;q.x*=res.x/res.y;
 vec3 ro,aim;
 float drift=sin(time*.10),offset=(shape-1.5)*.14;
 if(L==0){ro=vec3(.16*drift+offset,1.73,3.-.7*sin(time*.09));aim=vec3(0,1.95,-12);}
 else if(L==1){ro=vec3(.95*drift+offset,1.9,4.8);aim=vec3(.15,3.0,-9);}
 else if(L==2){ro=vec3(.20*drift,1.0,.10*cos(time*.07));aim=vec3(.3,10.9,-.65);}
 else{ro=vec3(-4.2+.65*drift+offset,2.08,4.4);aim=vec3(1.1,2.25,-10);}
 // Choreography is only enabled for the private Night print edition.
 // Two overlapping smooth movement segments, deliberate lead-in and hold;
 // positions are continuous (including first and last phase derivative).
 if(nightMotionStudy>.5){
  float approach=smoothstep(.08,.48,phase),slide=smoothstep(.32,.80,phase),settle=smoothstep(.78,.98,phase);
  if(L==0){ro=vec3(-.42+1.14*slide-.23*settle,1.72+.18*approach,3.1-2.45*approach);aim=vec3(.12+.23*slide,2.02,-12.);}
  else if(L==1){ro=vec3(-.95+2.05*slide-.25*settle,1.85+.13*approach,5.1-1.52*approach);aim=vec3(.2+1.5*slide,3.0,-9.);}
  else if(L==2){ro=vec3(-.50+.82*slide,1.1+1.03*approach,.18+.34*slide);aim=vec3(.3,10.9,-.65);}
  else{ro=vec3(-4.45+1.52*slide-.28*settle,2.08,4.65-1.47*approach);aim=vec3(1.1+.5*slide,2.25,-10.);}
 }
 vec3 f=normalize(aim-ro),right=normalize(cross(f,abs(f.y)>.9?vec3(0,0,-1):vec3(0,1,0))),up=cross(right,f);
 vec3 rd=normalize(f+q.x*.66*right+q.y*.66*up);
 NightHit H=NightHit(80.,vec3(0),vec3(0),0.,0.);
 if(L==0){
  nightBox(ro,rd,vec3(0,2.65,-8),vec3(2.65,2.65,13),0.,0.,H);
  // Five stable sets of structural jambs, not moving windows.
  for(int i=0;i<5;i++){
   float j=float(i);float z=1.-j*4.1;
   nightBox(ro,rd,vec3(-2.40,2.65,z),vec3(.25,2.65,.16),1.,1.,H);
   nightBox(ro,rd,vec3(2.40,2.65,z),vec3(.25,2.65,.16),1.,2.,H);
   nightBox(ro,rd,vec3(0,4.95,z),vec3(2.4,.18,.16),1.,3.,H);
  }
  nightBox(ro,rd,vec3(0,1.95,-20.94),vec3(.56,1.92,.035),2.,3.,H);
 }else if(L==1){
  nightBox(ro,rd,vec3(0,3.65,-7),vec3(8.6,3.65,13),0.,0.,H);
  for(int i=0;i<5;i++){
   float j=float(i),x=-6.8+j*3.4;
   nightBox(ro,rd,vec3(x,3.65,-4.3),vec3(.34,3.65,.39),1.,mod(j,4.),H);
   nightBox(ro,rd,vec3(x,4.5,-19.94),vec3(.82,1.54,.042),3.,mod(j,4.),H);
  }
  nightBox(ro,rd,vec3(5.0,1.6,-19.92),vec3(.54,1.58,.035),2.,3.,H);
 }else if(L==2){
  nightBox(ro,rd,vec3(0,6.25,0),vec3(4.4,6.25,4.4),0.,0.,H);
  // Nested ledges and rectangular openings; viewed upward from shaft floor.
  for(int i=0;i<4;i++){
   float j=float(i),h=3.1+j*2.3,w=3.45-j*.31,p=.54+j*.18;
   nightBox(ro,rd,vec3(0,h,-w),vec3(w,.16,p),1.,0.,H);
   nightBox(ro,rd,vec3(0,h,w),vec3(w,.16,p),1.,1.,H);
   nightBox(ro,rd,vec3(-w,h,0),vec3(p,.16,w),1.,2.,H);
   nightBox(ro,rd,vec3(w,h,0),vec3(p,.16,w),1.,3.,H);
  }
  nightBox(ro,rd,vec3(.30,12.43,-.65),vec3(.68,.04,1.52),2.,3.,H);
 }else{
  nightBox(ro,rd,vec3(0,3.2,-7),vec3(8,3.2,13),0.,0.,H);
  // A partially concealing, oblique wall with a permanently lit seam.
  nightBox(ro,rd,vec3(-3.0,2.8,-1),vec3(2.4,2.8,.25),1.,1.,H);
  nightBox(ro,rd,vec3(-.55,2.8,-.72),vec3(.049,2.56,.025),2.,3.,H);
  nightBox(ro,rd,vec3(3.5,2.95,-8.5),vec3(.27,2.95,6.0),1.,2.,H);
  for(int i=0;i<3;i++)nightBox(ro,rd,vec3(3.20,1.+float(i)*1.75,-8.8),vec3(.04,.075,5.25),3.,float(i),H);
 }
 if(H.t>=79.)return vec3(.014,.018,.024);
 vec3 w=H.p,n=H.n;
 float floorFace=step(.5,abs(n.y))*step(n.y,.0); // room floor outward normal -Y
 float ceilFace=step(.5,n.y);
 float side=step(.5,abs(n.x));
 float facing=abs(dot(n,rd));
 vec3 base=vec3(.060,.077,.091)*(0.66+.34*facing);
 base+=side*vec3(.014,.014,.011)+floorFace*vec3(.032,.030,.022)+ceilFace*vec3(.009,.013,.016);
 float depth=exp(-.032*H.t);
 // Restrained fixed material variation; zones change on slow smooth envelopes.
 vec3 cool=mix(vec3(.16,.27,.32),vec3(.12,.23,.31),palette/5.);
 vec3 warm=mix(vec3(.36,.27,.12),vec3(.34,.32,.22),palette/5.);
 float migration=.35+.35*sin(time*.09+H.zone*1.3+shape*.3);
 if(nightMotionStudy>.5){
  // Lighting pools migrate through fixed world positions. Slow broad envelope
  // with longer held aperture; no beat-triggered white luminance change.
  float lead=smoothstep(.04,.52,phase),returnLight=smoothstep(.61,.94,phase);
  migration=.15+.68*lead-.29*returnLight+.10*sin(H.zone*1.3+shape*.3);
 }
 float band=exp(-pow((side*w.z*.23+(1.-side)*w.x*.24)-migration,2.)*.74);
 float zoneBass=clamp(bass,0.,1.)*.035,zoneMid=clamp(mid,0.,1.)*.024,zoneHigh=clamp(high,0.,1.)*.012;
 base+=cool*(.18+zoneMid)*band+warm*(.21+zoneBass)*floorFace;
 // Slow, surface-bound pools give walls a readable material and depth.
 float uplight=exp(-pow((w.y-.9-migration*.4)/1.25,2.));
 float grazingBand=exp(-pow((w.y-2.6-migration*.65)/.55,2.));
 if(L!=2&&H.mat<2.)base+=cool*(.10+zoneMid)*uplight*(1.-floorFace)+warm*.13*grazingBand*side;
 if(L==3&&H.mat==1.)base+=warm*.38*exp(-abs(w.x+.58)*.88)*step(-1.5,w.z)*exp(-pow((w.y-2.6)/2.2,2.));
 float seams=1.-smoothstep(.006,.022,abs(fract((side>.5?w.z:w.x)*.50)-.5));
 base*=1.-seams*.13;
 if(H.mat==1.)base+=mix(cool,warm,mod(H.zone,2.))*(.22+zoneHigh)*(.35+.65*band);
 if(H.mat==2.)base=vec3(.63,.60,.48)*(.89+.04*band); // persistent anchor
 if(H.mat==3.)base=mix(cool,warm,mod(H.zone,2.))*(.87+.18*migration+zoneMid);
 if(L==0&&side>.5&&H.mat==0.){
  float marks=nightStrip(fract((w.z+1.)/4.1),.07,.013);
  float yband=step(.46,w.y)*step(w.y,4.35);
  base+=mix(cool,warm,step(0.,w.x))*(.40+zoneHigh)*marks*yband;
 }
 if(L!=2&&floorFace>.5){
  float reflected=exp(-pow(w.x/(L==0?.6:2.0),2.))*exp(-.035*abs(w.z+8.));
  base+=mix(cool,warm,.35)*reflected*(.42+zoneBass);
 }
 float surfaceNoise=hash(floor(w.xy*63.+w.z*19.)+seed);
 base*=.94+.12*surfaceNoise;
 return min(base*(.74+.26*depth),vec3(.76));
}

// Private Matter Atlas: actual continuous warped slab with a fold and tapered extension.
// Coordinates are persistent in object space, not a screen-noise shape.
uniform float matterAtlasStudy;
uniform float matterTreatment;
float atlasPulse(float a,float b,float c,float d,float k){return smoothstep(a,b,k)*(1.-smoothstep(c,d,k));}
float atlasWidth(float x){return .64+.25*sin(2.3*x+.3)-.27*smoothstep(.22,1.25,x);}
float atlasMid(vec2 p){
 float x=p.x,y=p.y;
 float spine=.12+.21*sin(2.1*x+.3);
 float mainFold=.32*exp(-pow((y-spine)/.20,2.));
 float valley=-.16*exp(-pow((y-spine+.30)/.17,2.));
 return .29*sin(2.2*x+1.5*y)+.18*cos(4.0*y-.7*x)+mainFold+valley+.08*sin(5.9*x+4.4*y);
}
float atlasMap(vec3 p){
 float x=p.x,y=p.y-.18*x+.12*x*x;
 float w=atlasWidth(x);
 float edge=pow(pow(abs(x)/1.37,3.)+pow(abs(y)/w,3.),.333333)-1.;
 float z=atlasMid(vec2(x,y));
 float thickness=.095+.12*exp(-pow((x+.44)/.75,2.))+.035*sin(2.1*y+1.);
 float rim=.07;
 vec2 s=vec2(edge*.69,abs(p.z-z)-thickness);
 return length(max(s,0.))+min(max(s.x,s.y),0.)-rim;
}
vec3 atlasNormal(vec3 p){
 vec2 e=vec2(.002,0);return normalize(vec3(atlasMap(p+e.xyy)-atlasMap(p-e.xyy),atlasMap(p+e.yxy)-atlasMap(p-e.yxy),atlasMap(p+e.yyx)-atlasMap(p-e.yyx)));
}
float atlasShadow(vec3 p,vec3 light){
 float sh=1.,d=.025;
 for(int i=0;i<14;i++){float h=atlasMap(p+light*d);sh=min(sh,9.*h/d);d+=max(.025,h*.6);if(h<.001||d>2.)break;}
 return clamp(sh,0.,1.);
}
float atlasBayer(vec2 p){ivec2 q=ivec2(mod(floor(p),4.));int a=((q.x^q.y)&1)*2+(q.y&1);int b=(((q.x>>1)^(q.y>>1))&1)*2+((q.y>>1)&1);return(float(4*a+b)+.5)/16.;}
float atlasLineSeg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float atlasGlyph(int i,ivec2 p){
 if(p.x<0||p.x>4||p.y<0||p.y>6)return 0.;
 int rows[42]=int[42](0,0,0,0,0,4,0,0,0,4,0,0,4,0,0,0,0,31,0,0,0,0,4,4,31,4,4,0,0,17,10,4,10,17,0,10,31,10,10,31,10,0);
 return float((rows[clamp(i,0,5)*7+p.y]>>(4-p.x))&1);
}
vec3 atlasSurfacePoint(vec2 uvw){return vec3(uvw.x,uvw.y+.18*uvw.x-.12*uvw.x*uvw.x,atlasMid(uvw)+.18);}
float atlasTone(vec2 coord,vec3 light){
 vec2 e=vec2(.006,0);
 float dx=(atlasMid(coord+e.xy)-atlasMid(coord-e.xy))/.012;
 float dy=(atlasMid(coord+e.yx)-atlasMid(coord-e.yx))/.012;
 vec3 n=normalize(vec3(-dx,-dy,1.));
 return .16+.84*max(0.,dot(n,light));
}
vec3 atlasSculpture(){
 float k=34.*phase;
 vec2 q=(uv-.5)*2.*res/res.y;
 // Deliberate right-weighted editorial plate, stable dark background.
 const vec3 carbon=vec3(.033,.043,.059),linen=vec3(.86,.82,.69),cobalt=vec3(.035,.15,.34),oxide=vec3(.70,.21,.075),lichen=vec3(.67,.77,.31);
 float yaw=(-18.+24.*smoothstep(3.,12.,k)-10.*smoothstep(26.,33.,k))* .0174533;
 float pitch=(27.-17.*smoothstep(5.,12.,k)+12.*smoothstep(26.,33.,k))*.0174533;
 vec3 eye=normalize(vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)));
 vec3 right=normalize(cross(vec3(0,1,0),eye)),up=cross(eye,right);
 q.x-=.27;q.y-=.075;
 q=turn(-.26)*q;
 float zoom=1.+.12*smoothstep(14.,22.,k)-.12*smoothstep(27.,34.,k);
 vec3 ro=eye*4.+(q.x*1.31*right+q.y*1.31*up)/zoom;
 float distance=0.;
 vec3 p;
 bool found=false;
 for(int i=0;i<110;i++){p=ro-eye*distance;float d=atlasMap(p);if(d<.0017){found=true;break;}distance+=max(.002,d*.42);if(distance>7.)break;}
 if(!found)return carbon;
 vec3 n=atlasNormal(p);
 vec3 light=normalize(vec3(-.65+.40*smoothstep(0.,6.,k),.68,.75));
 float ndl=max(0.,dot(n,light)),shadow=atlasShadow(p+n*.006,light);
 float rawTone=.12+.88*ndl*(.25+.75*shadow);
 float spec=pow(max(0.,dot(n,normalize(light+eye))),32.)*.18;
 vec2 coord=vec2(p.x,p.y-.18*p.x+.12*p.x*p.x);
 float seam=.5+.5*sin(41.*coord.x+26.*coord.y+5.*sin(coord.y*7.));
 vec3 mineral=mix(vec3(.085,.105,.124),vec3(.72,.68,.58),rawTone)+spec;
 mineral*=.94+.06*seam;
 float reveal=.22+.78*smoothstep(0.,4.5,k)*(1.-smoothstep(31.,34.,k));
 mineral=mix(carbon,mineral,reveal);
 if(matterTreatment<=.001)return mineral;
 // Two ordered pigment separations keyed to source tone, fixed object-space raster.
 float pigment=atlasPulse(5.,10.,19.,23.,k);
 float thread=atlasPulse(19.,23.,26.,30.,k);
 float glyph=atlasPulse(26.,27.,28.,30.,k);
 float shift=atlasPulse(14.,16.,18.,20.,k);
 vec2 screen=coord*vec2(118.,118.);
 float tone=clamp(rawTone,0.,1.);
 // Bounded material rank transfer of actual canonical tone samples within
 // one eight-cell run. No screen-space pixel sorting claim.
 if(shift>.001){
  vec2 axis=normalize(vec2(1.,.52));float d=dot(screen,axis),rank=mod(floor(d),8.);
  float front=mix(-1.6,1.6,smoothstep(14.,20.,k));
  float gate=exp(-pow((coord.x-front)/.21,2.))*smoothstep(.20,.34,tone)*(1.-smoothstep(.69,.82,tone));
  float values[8];
  for(int i=0;i<8;i++) values[i]=atlasTone(coord+(float(i)-rank)*axis/118.,light);
  for(int i=0;i<7;i++)for(int j=0;j<7-i;j++)if(values[j]>values[j+1]){float v=values[j];values[j]=values[j+1];values[j+1]=v;}
  tone=mix(tone,values[int(rank)],shift*gate);
 }
 float ink=1.-tone;
 vec3 printCol=mix(linen,cobalt,step(atlasBayer(screen),ink));
 printCol=mix(printCol,carbon,step(atlasBayer(screen*2.+vec2(1,3)),smoothstep(.55,.98,ink)));
 // Counted threads are geometry sampled at the canonical cell centre.
 vec2 cell=coord*vec2(43.,43.),cellCenter=(floor(cell)+.5)/43.;
 float cellTone=atlasTone(cellCenter,light);
 vec2 f=fract(cell)-.5;
 float d1=atlasLineSeg(f,vec2(-.36,-.36),vec2(.36,.36));
 float d2=atlasLineSeg(f,vec2(-.36,.36),vec2(.36,-.36));
 float w=mix(.06,.12,cellTone),aa=max(.007,fwidth(d1));
 float mark=1.-smoothstep(w-aa,w+aa,min(d1,d2));
 vec3 threadInk=mix(cobalt,linen,smoothstep(.42,.85,cellTone));
 threadInk=mix(threadInk,oxide,(1.-smoothstep(.28,.48,cellTone))*.85);
 vec3 textile=mix(carbon,threadInk,mark);
 // Spatial transfer: incoming thread travels along persistent x coordinate;
 // material boundary is deliberately soft and narrow.
 float front=mix(-1.52,1.52,smoothstep(19.,23.,k));
 float localThread=thread*(1.-smoothstep(front-.09,front+.09,coord.x));
 if(k>23.)localThread=thread;
 vec3 outc=mix(mineral,printCol,pigment);
 outc=mix(outc,textile,localThread);
 // Glyph residue confined to a narrow curved strip of the original surface.
 vec2 gp=coord*vec2(96.,96.),gc=floor(gp/8.);
 float gt=atlasTone((gc+.5)*8./96.,light);
 float gm=atlasGlyph(int(clamp(floor((1.-gt)*5.99),0.,5.)),ivec2(mod(floor(gp),8.)-vec2(1,0)));
 float strip=1.-smoothstep(.10,.19,abs(coord.x-.65+.22*coord.y));
 outc=mix(outc,mix(carbon,lichen,gm),glyph*strip);
 return mix(mineral,outc,clamp(matterTreatment,0.,1.));
}

void main(){
 vec2 p=(uv-.5)*2.*res/res.y;
 p*=min(1.,res.x/res.y)*.25+.75;
 float t=time*(motion==0.?.68:motion==1.?1.:-.87);
 if(camera==1.)p*=1.+.13*sin(t*.22);
 if(camera==2.)p.x+=.23*sin(t*.27);
 if(camera==3.)p=turn(.11*sin(t*.24))*p;
 p.x+=(layoutID-1.5)*.113;
 if(layoutID==3.)p.x=-p.x;
 float x=p.x,y=p.y,r=length(p),a=atan(y,x+.00001),n=hash(floor(gl_FragCoord.xy)+seed);
 vec3 ink=vec3(.014,.016,.025),c=ink;
 vec3 A=hue(palette*1.03+.2),B=hue(palette*1.03+2.5);
 float grain=.018+.014*textureID;
 if(family==0&&matterAtlasStudy>.5){
  outColor=vec4(atlasSculpture(),1.);return;
 }else if(family==0){
  vec2 q=turn(.27*sin(t*.37)+shape*.38)*p;
  q.y-=.24*sin(q.x*3.+t*.43);
  float d=length(q*vec2(.59,1.))-.5-.069*sin(a*(shape+2.)+t*.3);
  float z=sqrt(max(0.,.078-d*d));
  float l=.5+.42*sin(15.*z+q.x*2.-3.*q.y+.4*t)+.34*cos(q.y*9.+z*5.);
  vec2 g=p*(13.+textureID*3.),f=fract(g)-.5;
  float k=hash(floor(g));
  float glyph=k<.4?line(length(f)-.26,.035):k<.7?line(min(abs(f.x),abs(f.y)),.04):line(f.x+f.y,.051);
  vec3 silver=vec3(.08,.09,.13)+l*l*vec3(.86,.91,1.);
  c=mix(vec3(step(.935,n))*A,silver,smoothstep(.1,.31,phase));
  c=mix(c,vec3(.035,.15,.91)*(.45+l)+vec3(.7,1.,.22)*glyph,smoothstep(.42,.63,phase));
  c=mix(c,A*step(.48,k)+B*k*.6,smoothstep(.79,.98,phase));
  c=mix(ink,c,smoothstep(.0,.055,z));
 }else if(family==1){
  c=nightDepartment();
 }else if(family==2){
  vec2 q=turn(.21*(shape-1.5))*p;
  float spine=q.y-.46*sin(q.x*2.7+t*.34)-.08*cos(q.x*6.);
  float fiber=noise(vec2(q.x*3.+t*.2,spine*65.));
  float width=.07+.35*noise(vec2(q.x*1.8,t*.26))+.11*bass;
  float stroke=1.-smoothstep(.0,width,abs(spine+.14*(fiber-.5))+.13*(n-.5));
  c=vec3(.89,.855,.78)-.13*n;
  c*=1.-sat(stroke*(.4+fiber*1.3)+step(.973,n)*exp(-2.*abs(spine))*.8);
  c=mix(c,vec3(.91,.11,.035),line(q.y-.36*sin(2.64*q.x+t*.43+.7),.007));
 }else if(family==3){
  vec2 q=turn((shape-1.5)*.38)*p;
  float s=abs(q.x),width=.018+s*(.27+.16*cos(t*.52)+bass*.08);
  float v=(q.y-.42*sin(q.x*(1.5+shape*.6)+t*.48)*min(1.,s*2.))/width;
  c+=hue(3.8*v+palette+sign(q.x)*.41)*(1.-smoothstep(.92,1.04,abs(v)))*(.74+.26*sin(v*120.));
 }else if(family==4){
  vec2 g=p*(5.+shape*2.);float id=floor(g.x),k=hash(vec2(id,seed));
  float v=y+.25*sin(t*k+id),f=fract(g.x);
  float mask=step(.05,f)*step(abs(v),.35+k*.52);
  vec3 bar=mix(A,B,k)*(.19+.4*step(.75,fract(v*(19.+k*14.)+t*k)));
  c+=mask*mix(bar,vec3(.98,.93,.84)*(.62+.38*k),step(length(p-vec2(.62*sin(t*.32),0)),.63));
 }else if(family==5){
  float offset=.62+.4*sin(.64*t);
  vec2 q=turn(shape*.74)*p;
  float field=0.;
  for(int j=0;j<4;j++){
   if(float(j)>shape+1.)break;
   vec2 v=q-offset*vec2(cos(6.283*float(j)/(shape+2.)),sin(6.283*float(j)/(shape+2.)));
   field+=(.27+.04*bass)/(dot(v,v)+.032);
  }
  float marble=sin(11.*log(field)+3.*q.y+4.*noise(q*3.+t*.1));
  c+=smoothstep(.97,1.,field)*(A*exp(-1.1*abs(field-1.))+B*pow(.5+.5*marble,5.)+.08);
 }else if(family==6){
  float depth=log(r+.04)*3.+.45*t;
  vec2 g=vec2(depth,a*(5.+shape*2.)+sin(depth)*.46);
  vec2 f=fract(g)-.5;float k=hash(floor(g));
  float glyph=line(max(abs(f.x)*.87,abs(f.y)+.45*abs(f.x))-.31,.029);
  glyph+=k>.5?line(f.x-f.y,.023):line(length(f)-.14,.018);
  c+=mix(A,B,k)*glyph*smoothstep(.12,.45,r)*(.45+.55*k);
 }else if(family==7){
  float mode=3.+shape;
  float d=r-.55-(.24+.07*bass)*cos(mode*a+.23*t)*sin(t*.37);
  float sand=abs(d+.08*(n-.5));
  c+=mix(vec3(.95,.61,.23),A,.29)*(.18+n)*(exp(-37.*sand)+.7*exp(-80.*abs(r-.867+.034*n))+.62*exp(-65.*abs(d+.19)));
 }else if(family==8){
  for(int j=7;j>=0;j--){
   float h=float(j);
   float d=y+.88-h*.24+.21*sin(x*(1.+shape*.55)+h+t*.17)+.19*noise(vec2(x*4.,h))+.045*n;
   if(d<0.)c=mix(A,B,.5+.5*cos(h*2.1))*(.28+.62*noise(p*9.+h))+.18*n+vec3(line(d,.019))*.6;
  }
 }else if(family==9){
  vec2 q=turn(.4*(shape-1.5))*p;
  float u=.82*sin(t*.5),v=.28*cos(3.*u);
  vec2 flow=turn(-.4*(shape-1.5))*vec2(.15*cos(t*.5),.035*sin(x*7.));
  if(layoutID==3.)flow.x=-flow.x;
  vec3 old=texture(previous,uv-flow*dt).rgb;
  c=max(c,old*exp(-dt*1.4)*vec3(1.-dt*.65,1.,1.));
  c+=line(length((q-vec2(u,v))*vec2(1.95,1.))-.43,.05)*mix(A,vec3(1.,.4,.43),.55);
  c+=step(abs(q.x-u),.025)*step(abs(q.y-v),.39)*B*.44;
 }else if(family==10){
  for(int j=0;j<12;j++){
   float k=float(j),u=hash(vec2(k,seed))*2.65-1.325;
   vec2 b=vec2(u+.11*sin(t*.55+k),.7*hash(vec2(k,shape))+.21*cos(k));
   vec2 base=vec2(u*.25,-1.),w=b-base;
   float dist=length(p-base-w*sat(dot(p-base,w)/dot(w,w)));
   float d=length(p-b);
   float lamp=.5+.5*sin(t*(.42+k*.06)+k*4.);
   c+=A*line(dist,.003)*.52+B*(line(d-.099,.006)+.31*exp(-12.*d)+lamp*exp(-29.*d)*(3.+mid));
  }
 }else if(family==11){
  for(int j=0;j<9;j++){
   float z=float(j)+1.-fract(t*.21);
   vec2 q=p*(z*.42+.17);q.x+=.46*sin(.44*t+z*.24);
   float d=length(vec2(q.x,max(q.y,0.)))-.86;
   float dots=step(.64,fract((q.y<0.?q.y:atan(q.y,q.x+1e-5))*17.));
   c+=mix(A,vec3(.94,.45,.24),.5)*dots*line(d+.06*(n-.5),.027)*smoothstep(0.,.85,z)*(1.-smoothstep(6.,9.,z));
  }
 }else if(family==12){
  c+=A*.44*line(max(abs(x)/1.21,abs(y)/.87)-1.,.006);
  for(int j=0;j<18;j++){
   vec3 b=discs[j];float d=distance(b.xy,p)/b.z;
   if(d<1.)c=mix(A,B,fract(float(j)*.38))*(mod(float(j),3.)==0.?line(d-.76,.115):1.-d*.37);
  }
 }else if(family==13){
  float k=36.+shape*9.;
  float v=sin(k*x+.32*y*y);
  float w=sin(k*(x*cos(.12+t*.009)+y*sin(.12+t*.009))+.8*sin(y*4.+t*.17));
  c+=A*(v*.5+.5)*.42+B*(w*.5+.5)*.33+vec3(.38)*v*w;
 }else if(family==14){
  vec2 q=vec2(x,y+.32*sin(x*2.+t*.39));
  vec2 grid=q*vec2(11.+shape,7.);
  vec2 f=fract(grid)-.5;
  float d=f.y-1.2*abs(f.x)+.27;
  float stitch=line(d,.19)+line(d+.097,.025)*.62;
  c+=step(abs(q.y),.58)*mix(A,B,step(.5,noise(floor(grid)*.22+t*.11)))*stitch*(.65+.18*n);
 }else if(family==15){
  float s=ceil(r*9.);
  float v=a+(mod(s,2.)-.5)*t*.6;
  c+=step(r,.897)*line(fract(r*9.)-.5,.08)*mix(A,B,s/9.)*step(.22,fract(v*.63662+shape*s*.07));
  c+=line(length(p-.72*vec2(cos(t*.38),sin(t*.38))),.046);
 }else{
  vec2 q=turn(shape*.31)*p;
  float v=q.y+.54*noise(q*2.+seed+.085*t)+.17*sin(q.x*4.);
  c+=mix(A,B,sat(v+.3))*line(fract(v*12.)-.5,.045);
  c+=A*exp(-15.*abs(v-.18));
 }
 if(family!=9)c+=grain*(n-.5);
 outColor=vec4(c,1.);
}`;
export const composite=common+`
uniform sampler2D current;
uniform vec2 blend;
void main(){
 float u=blend.x;
 if(blend.y==1.)u=smoothstep(uv.x*.72,uv.x*.72+.28,u);
 if(blend.y==2.)u=smoothstep(length(uv-.5),length(uv-.5)+.28,u);
 vec3 a=texture(previous,uv).rgb,b=texture(current,uv).rgb;
 outColor=vec4(sqrt(mix(a*a,b*b,u)),1.);
}`;


// Night Department, separate editorial print pass. Bayer and 5x7 glyph data
// adapted from Splat engine/shaders.js; sorting uses bounded local color ranks,
// never generated bands. All samples come from this study's current raw target.
export const nightPrint=common+`
uniform sampler2D current;
uniform float amount;
float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float bayer(vec2 p){ivec2 q=ivec2(mod(floor(p),4.));int a=((q.x^q.y)&1)*2+(q.y&1);int b=(((q.x>>1)^(q.y>>1))&1)*2+((q.y>>1)&1);return (float(4*a+b)+.5)/16.;}
float glyphMask(int i,ivec2 p){
 if(p.x<0||p.x>4||p.y<0||p.y>6)return 0.;
 int rows[56]=int[56](0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,4,0,0,4,0,0,4,4,31,4,4,0,0,17,10,4,10,17,0,10,31,10,10,31,10,0,14,17,23,21,23,16,14,31,31,31,31,31,31,31);
 return float((rows[clamp(i,0,7)*7+p.y]>>(4-p.x))&1);
}
vec3 sourceAt(vec2 p){return texelFetch(current,ivec2(clamp(floor(p),vec2(0),res-1.)),0).rgb;}
void main(){
 vec2 p=gl_FragCoord.xy;vec3 raw=sourceAt(p);
 if(amount<=.0001){outColor=vec4(raw,1);return;}
 float l=luminance(raw),unit=max(1.,floor(res.y/280.));
 float intro=smoothstep(0.,.16,phase);
 // Continuous composition envelopes: print arrival, line diffusion, glyph
 // editorial detail, then clear halftone. No beat flash or phase jump.
 float sweep=smoothstep(.07,.32,phase)*(1.-smoothstep(.51,.78,phase));
 float glyphCue=smoothstep(.34,.54,phase)*(1.-smoothstep(.74,.91,phase));
 float sortCue=smoothstep(.16,.32,phase)*(1.-smoothstep(.52,.74,phase));
 float coordinate=mix(p.y,p.x,step(.5,mod(layoutID,2.)));
 vec2 axis=mod(layoutID,2.)<.5?vec2(0,unit):vec2(unit,0);
 float rank=mod(floor(coordinate/unit),8.);
 vec2 begin=p-rank*axis;
 vec3 order[8];float lowest=1.,highest=0.;
 for(int i=0;i<8;i++){order[i]=sourceAt(begin+float(i)*axis);float v=luminance(order[i]);lowest=min(lowest,v);highest=max(highest,v);}
 for(int i=0;i<7;i++)for(int j=0;j<7-i;j++)if(luminance(order[j])>luminance(order[j+1])){vec3 v=order[j];order[j]=order[j+1];order[j+1]=v;}
 // Mask rank sorting to actual contrast runs, not aperture or empty dark.
 float contrast=smoothstep(.014,.073,highest-lowest);
 float pass=contrast*smoothstep(.025,.055,l)*(1.-smoothstep(.25,.43,l));
 float runWeight=pass*sortCue*(.22+.61*sweep);
 vec3 sorted=mix(raw,order[int(rank)],runWeight);
 float tone=clamp((luminance(sorted)-.015)*5.5,0.,1.);
 vec3 black=vec3(.021,.028,.046),blue=vec3(.045,.21,.35),ochre=vec3(.80,.38,.10),paper=vec3(.93,.86,.65);
 float warm=smoothstep(-.023,.016,sorted.r-sorted.b);
 vec3 midInk=mix(blue,ochre,warm);
 vec2 dotp=floor(p/unit);
 float b=bayer(dotp);
 float stepTone=floor(tone*3.+b)/3.;
 vec3 printCol=mix(black,midInk,smoothstep(0.,.62,stepTone));
 printCol=mix(printCol,paper,smoothstep(.59,1.,stepTone));
 // Asymmetric line-screen extends from the actual light pools; reserve the
 // brightest apertures in unbroken paper, rather than overprinting them.
 float bright=smoothstep(.24,.43,l);
 float glyphPitch=8.*unit;
 vec2 cell=floor(p/glyphPitch),glyphPos=mod(floor(p/unit),8.)-vec2(1,0);
 vec3 cellColor=sourceAt((cell+.5)*glyphPitch);
 float ct=clamp((luminance(cellColor)-.018)*5.8,0.,1.);
 float glyph=glyphMask(int(floor(ct*6.99)),ivec2(glyphPos));
 float side=mod(layoutID,2.)<.5?uv.x:uv.y;
 float glyphFront=.38+.22*smoothstep(.40,.71,phase);
 float field=smoothstep(glyphFront-.19,glyphFront+.05,side)*(1.-smoothstep(.83,.98,side));
 float glyphWeight=field*glyphCue*smoothstep(.025,.06,l)*(1.-bright);
 vec3 glyphCol=mix(black,mix(midInk,paper,.40),glyph);
 printCol=mix(printCol,glyphCol,.8*glyphWeight);
 printCol=mix(printCol,paper,bright);
 float grain=hash(floor(p)+seed)-.5;
 printCol+=grain*.026*(1.-bright);
 outColor=vec4(mix(raw,clamp(printCol,0.,1.),amount*intro),1.);
}`;
