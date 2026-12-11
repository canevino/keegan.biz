/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Paired CPU/GLSL kernel. Positions are in canonical, centered scan coordinates.
// mat3 is column-major. The room path avoids per-splat allocation and trigonometry.
(function(){
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const identity=[1,0,0,0,1,0,0,0,1];
// Soft canonical-scan masks; the eye and mouth masks do not follow a moving palette.
function oval(x,y,z,cx,cy,cz,rx,ry,rz){return 1-smooth01((Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz)-.30)/.85);}
function faceMasks(x,y,z){const ears=Math.max(oval(x,y,z,-.844,.29,-.12,.25,.31,.36),oval(x,y,z,.748,.30,-.10,.25,.31,.36));
 const crown=smooth01((z-.55)/.36),sides=smooth01((Math.abs(x)-.55)/.29)*smooth01((y+.50)/.42)*smooth01((z+.34)/.47),rear=smooth01((y-.07)/.48)*smooth01((z+.58)/.43);
 const hair=Math.max(crown,sides,rear)*(1-ears),jaw=oval(x,y,z,-.06,-.48,-.74,.77,.66,.49)*(1-ears),cheeks=Math.max(oval(x,y,z,-.50,-.59,-.29,.28,.27,.34),oval(x,y,z,.43,-.59,-.29,.28,.27,.34))*(1-ears);
 const eyes=Math.max(oval(x,y,z,-.376,-.590,.078,.095,.105,.075),oval(x,y,z,.220,-.612,.097,.095,.105,.075));const lips=oval(x,y,z,-.065,-.82,-.55,.26,.19,.125)*(1-eyes);return {hair,jaw,cheeks,eyes,lips,ears};}
function regionalPoint(x,y,z,regional,out){const m=faceMasks(x,y,z),j=regional[0]*m.jaw,h=regional[1]*m.hair,c=regional[2]*m.cheeks;out[0]=x+j*.25*x+h*.19*x+c*.16*x;out[1]=y+j*.09*(y+.40)+h*.22*(y+.10)-c*.18;out[2]=z-j*.30+h*.33*(.45+.55*smooth01((z+.35)/1.4))+c*.05;return out;}
function warp(x,y,z,mat,field,region,shift,head,base,peel,out,peelStyle=0,regional=[0,0,0]){
 if(head&&!base&&(Math.abs(regional[0])+Math.abs(regional[1])+Math.abs(regional[2])>.0001)){regionalPoint(x,y,z,regional,out);x=out[0];y=out[1];z=out[2];}
 if(Math.abs(field[0])>.0001){const twist=field[0]*cap(z,-1.5,1.5)*.84,c=Math.cos(twist),s=Math.sin(twist),xx=c*x-s*y,yy=s*x+c*y;x=xx;y=yy;}if(Math.abs(field[1])>.0001){const a=field[1],w=.5+.5*Math.sin(x*3.1+y*2.0),h=cap((z+1.65)/3,0,1);z-=a*(.38+.70*w)*h;x+=a*.26*Math.sin(y*2.4+z*1.3)*h;y+=a*.23*Math.sin(x*2.7-z*1.5)*h;}
 if(head&&!base&&shift[3]>.0001){const dx=x-region[0],dy=y-region[1],dz=z-region[2],a=dx/region[3],b=dy/(region[3]*1.5),c=dz/(region[3]*1.15),w=Math.exp(-1.65*(a*a+b*b+c*c))*shift[3];x+=dx*shift[0]*w;y+=(dy*shift[1]-.12*Math.sign(shift[0]))*w;z+=dz*shift[2]*w;}
 // Connected front-of-face sheet rolls around a moving, slightly oblique hinge.
 if(head&&!base&&peel>.0001){const bandId=Math.floor((z+.18*x+2)*4.2),d=peelDistance(x,y,z,peel),w=peelWeight(x,y,z,peel),r=.30,angle=cap(d/r,0,2.75),tail=Math.max(0,d-r*2.75),lift=r*(1-Math.cos(angle))+tail*Math.sin(2.75),arc=r*Math.sin(angle)+tail*Math.cos(2.75);y-=w*lift;z+=w*(d-arc);x+=w*peelFull(peel)*1.35;
 const flutter=Math.sin(7.8*x+4.2*z+peel*3.0)*.085*w;
 y-=flutter;z+=flutter*.55;
 if(peelStyle===1){const band=bandId,sg=Math.sin(band*2.17);x+=.42*w*sg;y-=.19*w*(1+.5*Math.cos(band*1.7));z+=.12*w*Math.sin(band*3.1);}else if(peelStyle===2){const release=peelFull(peel)*w;x+=.65*release;y-=.62*release;z+=release*(.34+.16*Math.sin(x*4.3+z*2.8));}}
 out[0]=mat[0]*x+mat[3]*y+mat[6]*z;out[1]=mat[1]*x+mat[4]*y+mat[7]*z;out[2]=mat[2]*x+mat[5]*y+mat[8]*z;return out;
}
function smooth01(x){x=cap(x,0,1);return x*x*(3-2*x);}
function peelFull(peel){return smooth01((peel-.85)/1.15);}
function peelHinge(peel){if(peel<=.85)return peel;const t=cap((peel-.85)/.30,0,1);return .85+.30*(t-.5*t*t);}
function peelDistance(x,y,z,peel){return z-(1.02-1.76*peelHinge(peel)-.83*peelFull(peel)+.13*x+.105*Math.sin(x*5.4)+.043*Math.sin(x*13.5+y*8.)+.018*Math.sin(x*31.0-y*17.0));}
function peelWeight(x,y,z,peel){if(peel<=.0001)return 0;const f=peelFull(peel),front=smooth01((.28+.14*f-y)/.55),side=1-smooth01((Math.abs(x)-.68-.30*f)/.27),d=smooth01(peelDistance(x,y,z,peel)/.34);return front*side*d*smooth01(peel/.12);}
// Derived layers reuse the captured surface; they are not reconstructed internal anatomy.
function innerReveal(x,y,z,peel){return peelWeight(x,y,z,peel)*smooth01((peel-.88)/.72)*smooth01((.57-Math.abs(x-.12*Math.sin(z*4)))/.42);}
function innerPoint(x,y,z,peel,style,core,seed,out){const w=peelWeight(x,y,z,peel),r=innerReveal(x,y,z,peel),d=core?(.10+.19*r):(.028+.054*w);out[0]=x*(1-(core?.085:.025)*w);out[1]=y+d;out[2]=z*(1-(core?.075:.018)*w);if(core&&style===4){out[0]+=.22*r*Math.sin(seed*19+z*3);out[1]-=.36*r;out[2]+=.26*r*Math.cos(seed*23+x*3);}return out;}
function arrivalBlend(x,y,z,shape){const q=cap(shape,0,1),delay=.08*Math.sin(z*1.6+x*.65)*Math.sin(Math.PI*q)**2,u=cap(q+delay,0,1);return u;}
function arrivalPoint(x,y,z,shape,tx,ty,tz,out){const u=arrivalBlend(x,y,z,shape),arc=Math.sin(Math.PI*u)**2,angle=arc*(.32+.12*Math.sin(z*2.1+ty)),c=Math.cos(angle),s=Math.sin(angle);
 out[0]=x+(c*tx-s*ty-x)*u+.16*arc*Math.sin(z*2.1+y);
 out[1]=y+(s*tx+c*ty-y)*u+.16*arc*Math.sin(x*2.3-z);
 out[2]=z+(tz-z)*u+.22*arc*Math.cos(x*1.7+y);return out;}
// Celestial positions are continuous in the envelope and wave. Modes change only at zero.
// A sparse landmark figure, sampled along shared edges in the same coordinate frame
// on CPU and GPU. Separate points form the joints, filaments and distant field.
const skyNodes=[[-.05,-.23,1.09],[-.69,-.32,.75],[-.82,-.49,.13],[-.62,-.40,-.59],[-.10,-.45,-1.01],[.55,-.39,-.62],[.78,-.44,.15],[.60,-.31,.76],[-.38,-.60,.17],[.23,-.62,.18],[-.06,-.88,-.18],[-.29,-.65,-.48],[.17,-.67,-.47]];
const skyEdges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[1,8],[8,10],[10,9],[9,7],[8,2],[9,6],[10,11],[11,12],[12,10],[11,4],[12,5]];
function celestialWeight(amount,mode,seed){return mode===1?smooth01(amount/.88)*smooth01((seed-.08)/.10):amount;}
function celestialPoint(x,y,z,tx,ty,tz,seed,seed2,amount,mode,tilt,angle,wave,out,tide=0){
 const w=celestialWeight(amount,mode,seed),r=Math.hypot(tx,ty,tz),a=Math.atan2(ty,tx+1e-6),q=cap(r/3.5,0,1);let X,Y,Z;
 if(mode===0){const halo=smooth01((seed2-.78)/.14),rad=.18+3.65*Math.pow(q,.85),arm=(seed<.5?0:Math.PI)+rad*1.18+(tz*.45+Math.sin(a*3)*.18)*(1+q);X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=tz*(.16+.14*q);X+=(tx*1.25-X)*halo;Y+=(ty*1.25-Y)*halo;Z+=(tz*1.25-Z)*halo;}
 else if(mode===1){const scatter=smooth01((seed-.18)/.55);const f=.55+1.45*scatter;X=x*(1-scatter)*1.3+tx*f*scatter;Y=y*(1-scatter)*1.3+ty*f*scatter;Z=z*(1-scatter)*1.3+tz*f*scatter;angle*=.25;tilt*=.35;}
 else if(mode===4){const n=Math.sin(tx*1.8+tz*2.7)+.46*Math.sin(ty*5.7-tz*4.1)+.16*Math.cos(tx*12.3+ty*9.4),m=Math.cos(ty*2.9-tx*1.8)+.35*Math.sin(tz*4.4+tx*5.2),veil=.6+.4*smooth01((seed2-.20)/.65);X=tx*(1.38+.25*tide)+.76*n*veil;Y=ty*(1.04+.34*tide)+.53*m;Z=tz*1.32+.48*n*m+.32*Math.sin(tx*3.4+ty*2.1);}
 else if(mode===5){const group=Math.min(2,Math.floor(seed2*3)),theta=group*2.399963+0.42,halo=smooth01((seed-.67)/.26),pull=(.18+.74*tide)*(1-halo),cx=2.15*Math.cos(theta),cy=1.54*Math.sin(theta),cz=.71*Math.sin(theta*2.0);const a2=.52*tide*(1+q),c2=Math.cos(a2),s2=Math.sin(a2);X=(tx*c2-ty*s2)*(1.48-.88*pull)+cx*pull;Y=(tx*s2+ty*c2)*(1.48-.88*pull)+cy*pull;Z=tz*(1.40-.85*pull)+cz*pull+.26*Math.sin(tx*4+ty*3)*pull;}
 else if(mode===2){const layer=Math.floor(seed2*4),rad=.65+q*(2.0+.44*layer),arm=a+q*1.9+layer*.43;X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=(layer-1.5)*.68+tz*.22;}
 else{const rad=.4+q*3.1,arm=a*.22+rad*2.3+(seed<.5?0:Math.PI);X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=tz*.62+.40*Math.sin(rad*2.8);}
 const waveRadius=mode===1?Math.hypot(X,Z):r;const pulse=1+(mode===1?.025:.14)*wave*Math.sin(waveRadius*3.5-wave*5);X*=pulse;Y*=pulse;Z*=pulse;const c=Math.cos(angle),s=Math.sin(angle),xx=c*X-s*Y,yy=s*X+c*Y,ct=Math.cos(tilt),st=Math.sin(tilt);out[0]=x+(xx-x)*w;out[1]=y+(ct*yy-st*Z-y)*w;out[2]=z+(st*yy+ct*Z-z)*w;return out;
}
// Accumulation order is encoded in the stable 11-bit instance ID. The pose
// never depends on the number of copies currently visible.
function pileVisibility(i,fill=1){return smooth01((fill-(i/2048)*.88)/.12);}
function pilePose(i,spread=0){const a=i*2.399963229728653+.20*Math.sin(i*.037),r=3.65*Math.sqrt((i%256+.5)/256),layer=Math.floor(i/256),h=layer*.38*(1-.69*r/3.65),dr=spread*(.45+.95*layer/7+.25*Math.sin(i*.73)),rho=r+dr;return [rho*Math.cos(a)+.12*Math.sin(i*1.7),rho*Math.sin(a)*(.89+.11*Math.cos(a*3)),-.91+h*(1-.83*spread)+.12*Math.cos(i*.81),.15+.038*Math.sin(i*2.1)];}
function pileSample(j,slot,n){return Math.min(n-1,Math.floor(((j*.6180339887498949+slot*.4142135623730951+.5)%1)*n));}
// Captured-room surface treatments. The same world-space transform is used by the worker and shader.
const sm=(lo,hi,v)=>smooth01((v-lo)/(hi-lo));
function architecturePoint(x,y,z,mode,a,old,phase,out){
 if(Math.abs(old)>.0001){const wall=sm(1.5,2.6,Math.abs(y))*.7+sm(1.1,2.6,Math.abs(x))*.3,floor=1-sm(.16,.78,z),clock=phase*.15;
 const dx=old*.13*Math.sin(z*2.2+y*1.4+clock)*(.35+.65*wall),dy=old*.12*Math.sin(x*2.4-z*1.8-clock)*(.4+.6*wall),dz=old*.10*Math.sin(x*2.2+y*1.6+clock)*(.45+.55*floor);x+=dx;y+=dy;z+=dz;}
 if(Math.abs(a)>.0001){
 const wall=1-sm(.13,.46,Math.abs(y+2.88)),floor=1-sm(.08,.36,Math.abs(z-.325)),table=(1-sm(.48,.70,Math.abs(x+.65)))*(1-sm(.40,.65,Math.abs(y+.55)))*(1-sm(.10,.25,Math.abs(z-.775))),rear=(1-sm(.64,.94,Math.abs(x+.65)))*(1-sm(.23,.48,Math.abs(y-.86)))*(1-sm(.35,.60,Math.abs(z-.89))),win=Math.max(1-sm(.40,.78,Math.abs(x+1.98)),1-sm(.40,.78,Math.abs(x-.40)))*wall*(1-sm(.47,.82,Math.abs(z-2.02)));
 if(mode===13){y+=a*wall*.58*Math.sin((x+.65)*2.1+z*.7);z+=a*wall*.19*Math.sin((x+.65)*2.1);}
 else if(mode===14){z+=a*floor*.43*Math.sin((x+.65)*2.4)*Math.cos((y+.55)*2.0);}
 else if(mode===15){x+=a*table*(x+.65)*.65;y+=a*table*(y+.55)*.40;z+=a*table*(.38+.18*Math.cos((x+.65)*4));}
 else if(mode===16){x+=a*rear*(x+.65)*.45;z+=a*rear*.46*Math.cos((x+.65)*2.5);y-=a*rear*.26;}
 else if(mode===17){x+=a*win*(.27*Math.sin((z-2.02)*3.2));y+=a*win*.29;z+=a*win*.33*Math.sin((x+.65)*2.2);}
 else if(mode===18){y+=a*wall*.38*Math.sin((x+.65)*7.5);x+=a*wall*.10*Math.sin((x+.65)*15.);}
 else if(mode===19){const upper=sm(2.18,2.56,z);z+=a*upper*(.25+.33*Math.cos((x+.65)*1.6));x+=a*upper*.14*Math.sin((y+.55)*2);}
 }
 out[0]=x;out[1]=y;out[2]=z;return out;
}
const glsl=`
vec3 architecturePoint(vec3 p,float mode,float a,float old,float phase){
 float x=p.x,y=p.y,z=p.z;
 if(abs(old)>.0001){float wall=smoothstep(1.5,2.6,abs(y))*.7+smoothstep(1.1,2.6,abs(x))*.3,floorW=1.-smoothstep(.16,.78,z),clock=phase*.15;
 vec3 d=old*vec3(.13*sin(z*2.2+y*1.4+clock)*(.35+.65*wall),.12*sin(x*2.4-z*1.8-clock)*(.4+.6*wall),.10*sin(x*2.2+y*1.6+clock)*(.45+.55*floorW));x+=d.x;y+=d.y;z+=d.z;}
 if(abs(a)>.0001){
 float wall=1.-smoothstep(.13,.46,abs(y+2.88)),floorW=1.-smoothstep(.08,.36,abs(z-.325)),table=(1.-smoothstep(.48,.70,abs(x+.65)))*(1.-smoothstep(.40,.65,abs(y+.55)))*(1.-smoothstep(.10,.25,abs(z-.775))),rear=(1.-smoothstep(.64,.94,abs(x+.65)))*(1.-smoothstep(.23,.48,abs(y-.86)))*(1.-smoothstep(.35,.60,abs(z-.89))),win=max(1.-smoothstep(.40,.78,abs(x+1.98)),1.-smoothstep(.40,.78,abs(x-.40)))*wall*(1.-smoothstep(.47,.82,abs(z-2.02)));
 if(mode==13.){y+=a*wall*.58*sin((x+.65)*2.1+z*.7);z+=a*wall*.19*sin((x+.65)*2.1);}
 else if(mode==14.){z+=a*floorW*.43*sin((x+.65)*2.4)*cos((y+.55)*2.);}
 else if(mode==15.){x+=a*table*(x+.65)*.65;y+=a*table*(y+.55)*.40;z+=a*table*(.38+.18*cos((x+.65)*4.));}
 else if(mode==16.){x+=a*rear*(x+.65)*.45;z+=a*rear*.46*cos((x+.65)*2.5);y-=a*rear*.26;}
 else if(mode==17.){x+=a*win*(.27*sin((z-2.02)*3.2));y+=a*win*.29;z+=a*win*.33*sin((x+.65)*2.2);}
 else if(mode==18.){y+=a*wall*.38*sin((x+.65)*7.5);x+=a*wall*.10*sin((x+.65)*15.);}
 else if(mode==19.){float upper=smoothstep(2.18,2.56,z);z+=a*upper*(.25+.33*cos((x+.65)*1.6));x+=a*upper*.14*sin((y+.55)*2.);}
 }
 return vec3(x,y,z);
}

float pileVisibility(float i,float fill){return smoothstep(0.,.12,fill-(i/2048.)*.88);}
vec4 pilePose(float i,float spread){float a=i*2.399963229728653+.20*sin(i*.037),r=3.65*sqrt((mod(i,256.)+.5)/256.),layer=floor(i/256.),h=layer*.38*(1.-.69*r/3.65),dr=spread*(.45+.95*layer/7.+.25*sin(i*.73)),rho=r+dr;return vec4(rho*cos(a)+.12*sin(i*1.7),rho*sin(a)*(.89+.11*cos(a*3.)),-.91+h*(1.-.83*spread)+.12*cos(i*.81),.15+.038*sin(i*2.1));}

const vec3 skyNodes[13]=vec3[13](${skyNodes.map(p=>'vec3('+p.map(v=>v.toFixed(3)).join(',')+')').join(',')});
const ivec2 skyEdges[19]=ivec2[19](${skyEdges.map(e=>'ivec2('+e.join(',')+')').join(',')});
float celestialWeight(float amount,float mode,float seed){return mode==1.?smoothstep(0.,.88,amount)*smoothstep(.08,.18,seed):amount;}
vec3 celestialPoint(vec3 p,vec3 t,float seed,float seed2,float amount,float mode,float tilt,float angle,float wave,float tide){
 float w=celestialWeight(amount,mode,seed),r=length(t),a=atan(t.y,t.x+1e-6),q=clamp(r/3.5,0.,1.);vec3 v;
 if(mode==0.){float halo=smoothstep(.78,.92,seed2),rad=.18+3.65*pow(q,.85),arm=(seed<.5?0.:3.14159265)+rad*1.18+(t.z*.45+sin(a*3.)*.18)*(1.+q);v=mix(vec3(rad*cos(arm),rad*sin(arm),t.z*(.16+.14*q)),t*1.25,halo);}
 else if(mode==1.){float scatter=smoothstep(.18,.73,seed),f=.55+1.45*scatter;v=p*(1.-scatter)*1.3+t*f*scatter;angle*=.25;tilt*=.35;}
 else if(mode==4.){float n=sin(t.x*1.8+t.z*2.7)+.46*sin(t.y*5.7-t.z*4.1)+.16*cos(t.x*12.3+t.y*9.4),m=cos(t.y*2.9-t.x*1.8)+.35*sin(t.z*4.4+t.x*5.2),veil=.6+.4*smoothstep(.20,.85,seed2);v=vec3(t.x*(1.38+.25*tide)+.76*n*veil,t.y*(1.04+.34*tide)+.53*m,t.z*1.32+.48*n*m+.32*sin(t.x*3.4+t.y*2.1));}
 else if(mode==5.){float g=min(2.,floor(seed2*3.)),theta=g*2.399963+.42,halo=smoothstep(.67,.93,seed),pull=(.18+.74*tide)*(1.-halo),cx=2.15*cos(theta),cy=1.54*sin(theta),cz=.71*sin(theta*2.);float a2=.52*tide*(1.+q),c2=cos(a2),s2=sin(a2);v=vec3((t.x*c2-t.y*s2)*(1.48-.88*pull)+cx*pull,(t.x*s2+t.y*c2)*(1.48-.88*pull)+cy*pull,t.z*(1.40-.85*pull)+cz*pull+.26*sin(t.x*4.+t.y*3.)*pull);}
 else if(mode==2.){float layer=floor(seed2*4.),rad=.65+q*(2.+.44*layer),arm=a+q*1.9+layer*.43;v=vec3(rad*cos(arm),rad*sin(arm),(layer-1.5)*.68+t.z*.22);}
 else{float rad=.4+q*3.1,arm=a*.22+rad*2.3+(seed<.5?0.:3.14159265);v=vec3(rad*cos(arm),rad*sin(arm),t.z*.62+.40*sin(rad*2.8));}
 float waveRadius=mode==1.?length(v.xz):r;v*=1.+(mode==1.?.025:.14)*wave*sin(waveRadius*3.5-wave*5.);float c=cos(angle),s=sin(angle),ct=cos(tilt),st=sin(tilt);v.xy=vec2(c*v.x-s*v.y,s*v.x+c*v.y);v.yz=vec2(ct*v.y-st*v.z,st*v.y+ct*v.z);return mix(p,v,w);
}

float peelFull(float peel){return smoothstep(.85,2.,peel);}
float peelHinge(float peel){if(peel<=.85)return peel;float t=clamp((peel-.85)/.30,0.,1.);return .85+.30*(t-.5*t*t);}
float peelDistance(vec3 p,float peel){return p.z-(1.02-1.76*peelHinge(peel)-.83*peelFull(peel)+.13*p.x+.105*sin(p.x*5.4)+.043*sin(p.x*13.5+p.y*8.)+.018*sin(p.x*31.-p.y*17.));}
float peelWeight(vec3 p,float peel){if(peel<=.0001)return 0.;float f=peelFull(peel);return smoothstep(-.28-.14*f,.27-.14*f,-p.y)*(1.-smoothstep(.68+.30*f,.95+.30*f,abs(p.x)))*smoothstep(0.,.34,peelDistance(p,peel))*smoothstep(0.,.12,peel);}
float arrivalBlend(vec3 p,float shape){float q=clamp(shape,0.,1.),wave=sin(3.14159265*q);return clamp(q+.08*sin(p.z*1.6+p.x*.65)*wave*wave,0.,1.);}
vec3 arrivalPoint(vec3 p,float shape,vec3 target){float u=arrivalBlend(p,shape),arc=pow(sin(3.14159265*u),2.),angle=arc*(.32+.12*sin(p.z*2.1+target.y));float c=cos(angle),s=sin(angle);
 target.xy=vec2(c*target.x-s*target.y,s*target.x+c*target.y);
 return mix(p,target,u)+arc*vec3(.16*sin(p.z*2.1+p.y),.16*sin(p.x*2.3-p.z),.22*cos(p.x*1.7+p.y));}
float innerReveal(vec3 p,float peel){return peelWeight(p,peel)*smoothstep(.88,1.60,peel)*smoothstep(0.,.42,.57-abs(p.x-.12*sin(p.z*4.)));}
vec3 innerPoint(vec3 p,float peel,float style,bool core,float seed){float w=peelWeight(p,peel),r=innerReveal(p,peel),d=core?(.10+.19*r):(.028+.054*w);vec3 v=vec3(p.x*(1.-(core?.085:.025)*w),p.y+d,p.z*(1.-(core?.075:.018)*w));if(core&&style==4.)v+=r*vec3(.22*sin(seed*19.+p.z*3.),-.36,.26*cos(seed*23.+p.x*3.));return v;}
float faceOval(vec3 p,vec3 center,vec3 radius){return 1.-smoothstep(.30,1.15,length((p-center)/radius));}
void faceMasks(vec3 p,out vec4 masks,out vec2 extra){float ears=max(faceOval(p,vec3(-.844,.29,-.12),vec3(.25,.31,.36)),faceOval(p,vec3(.748,.30,-.10),vec3(.25,.31,.36)));
 float crown=smoothstep(.55,.91,p.z),sides=smoothstep(.55,.84,abs(p.x))*smoothstep(-.50,-.08,p.y)*smoothstep(-.34,.13,p.z),rear=smoothstep(.07,.55,p.y)*smoothstep(-.58,-.15,p.z);
 float hair=max(crown,max(sides,rear))*(1.-ears),jaw=faceOval(p,vec3(-.06,-.48,-.74),vec3(.77,.66,.49))*(1.-ears),cheeks=max(faceOval(p,vec3(-.50,-.59,-.29),vec3(.28,.27,.34)),faceOval(p,vec3(.43,-.59,-.29),vec3(.28,.27,.34)))*(1.-ears);
 float eyes=max(faceOval(p,vec3(-.376,-.590,.078),vec3(.095,.105,.075)),faceOval(p,vec3(.220,-.612,.097),vec3(.095,.105,.075))),lips=faceOval(p,vec3(-.065,-.82,-.55),vec3(.26,.19,.125))*(1.-eyes);masks=vec4(hair,jaw,cheeks,eyes);extra=vec2(lips,ears);}
vec3 regionalPoint(vec3 p,vec3 regional){vec4 m;vec2 e;faceMasks(p,m,e);float j=regional.x*m.y,h=regional.y*m.x,c=regional.z*m.z;return p+vec3(j*.25*p.x+h*.19*p.x+c*.16*p.x,j*.09*(p.y+.40)+h*.22*(p.y+.10)-c*.18,-j*.30+h*.33*(.45+.55*smoothstep(-.35,1.05,p.z))+c*.05);}
vec3 bendPoint(vec3 p,vec2 field,vec4 region,vec4 shift,bool head,bool base,float peel){
 if(abs(field.x)>.0001){float twist=field.x*clamp(p.z,-1.5,1.5)*.84;float c=cos(twist),s=sin(twist);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 if(abs(field.y)>.0001){float a=field.y,w=.5+.5*sin(p.x*3.1+p.y*2.),h=clamp((p.z+1.65)/3.,0.,1.);p.z-=a*(.38+.70*w)*h;p.x+=a*.26*sin(p.y*2.4+p.z*1.3)*h;p.y+=a*.23*sin(p.x*2.7-p.z*1.5)*h;}
 if(head&&!base&&shift.w>.0001){vec3 delta=p-region.xyz;vec3 d=delta/(region.w*vec3(1.,1.5,1.15));float w=exp(-1.65*dot(d,d));p+=(delta*shift.xyz+vec3(0.,-.12*sign(shift.x),0.))*w*shift.w;}
 if(head&&!base&&peel>.0001){float bandId=floor((p.z+.18*p.x+2.)*4.2),d=peelDistance(p,peel),w=peelWeight(p,peel),r=.30,angle=clamp(d/r,0.,2.75),tail=max(0.,d-r*2.75),lift=r*(1.-cos(angle))+tail*sin(2.75),arc=r*sin(angle)+tail*cos(2.75);p.y-=w*lift;p.z+=w*(d-arc);p.x+=w*peelFull(peel)*1.35;
 float flutter=sin(7.8*p.x+4.2*p.z+peel*3.)*.085*w;
 p.y-=flutter;p.z+=flutter*.55;
 if(peelStyle==1.){float band=bandId,sg=sin(band*2.17);p.x+=.42*w*sg;p.y-=.19*w*(1.+.5*cos(band*1.7));p.z+=.12*w*sin(band*3.1);}else if(peelStyle==2.){float release=peelFull(peel)*w;p.x+=.65*release;p.y-=.62*release;p.z+=release*(.34+.16*sin(p.x*4.3+p.z*2.8));}}
 return p;
}
`;
globalThis.SplatGeometry={identity,warp,faceMasks,regionalPoint,peelWeight,innerReveal,innerPoint,arrivalBlend,arrivalPoint,celestialWeight,celestialPoint,pilePose,pileVisibility,pileSample,architecturePoint,glsl};
})();
