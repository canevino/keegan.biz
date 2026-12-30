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
uniform vec3 discs[18];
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
 if(family==0){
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
  for(int j=0;j<3;j++){
   float h=float(j),scale=1.5+h*.67+shape*.18;
   vec2 q=vec2((x+.19*h)*scale,y+.2*h);
   float id=floor(q.x),u=fract(q.x),roof=hash(vec2(id+h*42.,seed))*1.25-.17-.25*h;
   float v=roof-y-abs(u-.63)*.22;
   if(v>0.&&u<.966){
    vec2 grid=vec2(u*9.,v*14.);
    float zone=mod(id+2.*h,4.);
    float impulse=zone<1.?bass:zone<2.?mid:zone<3.?high:hit;
    float light=smoothstep(.62,.77,hash(floor(grid)+id*7.)+.21*sin(t*(zone+.5)+id+floor(grid.y)*.42)+impulse*.42);
    vec2 w=abs(fract(grid)-.5);
    float window=1.-smoothstep(.24,.34,max(w.x,w.y));
    c=(vec3(.07,.078,.135)+mix(vec3(1.,.31,.05),A,zone*.23)*light*(window+.11))*(u<.63?1.:.48);
   }
  }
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

