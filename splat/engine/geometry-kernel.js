/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Paired CPU/GLSL kernel. Positions are in canonical, centered scan coordinates.
// mat3 is column-major. The room path avoids per-splat allocation and trigonometry.
(function(){
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const identity=[1,0,0,0,1,0,0,0,1];
function warp(x,y,z,mat,field,region,shift,head,base,peel,out,peelStyle=0){
 if(Math.abs(field[0])>.0001){const twist=field[0]*cap(z,-1.5,1.5)*.84,c=Math.cos(twist),s=Math.sin(twist),xx=c*x-s*y,yy=s*x+c*y;x=xx;y=yy;}if(Math.abs(field[1])>.0001){const a=field[1],w=.5+.5*Math.sin(x*3.1+y*2.0),h=cap((z+1.65)/3,0,1);z-=a*(.38+.70*w)*h;x+=a*.26*Math.sin(y*2.4+z*1.3)*h;y+=a*.23*Math.sin(x*2.7-z*1.5)*h;}
 if(head&&!base&&shift[3]>.0001){const dx=x-region[0],dy=y-region[1],dz=z-region[2],a=dx/region[3],b=dy/(region[3]*1.5),c=dz/(region[3]*1.15),w=Math.exp(-1.65*(a*a+b*b+c*c))*shift[3];x+=dx*shift[0]*w;y+=(dy*shift[1]-.12*Math.sign(shift[0]))*w;z+=dz*shift[2]*w;}
 // Connected front-of-face sheet rolls around a moving, slightly oblique hinge.
 if(head&&!base&&peel>.0001){const d=peelDistance(x,y,z,peel),w=peelWeight(x,y,z,peel),r=.30,angle=cap(d/r,0,2.75),tail=Math.max(0,d-r*2.75),lift=r*(1-Math.cos(angle))+tail*Math.sin(2.75),arc=r*Math.sin(angle)+tail*Math.cos(2.75);y-=w*lift;z+=w*(d-arc);x+=w*peelFull(peel)*1.35;
 const flutter=Math.sin(7.8*x+4.2*z+peel*3.0)*.085*w;
 y-=flutter;z+=flutter*.55;
 if(peelStyle>.5){const band=Math.sin(12.5*z+2.2*x);x+=.38*w*band;y-=.22*w*(.5+.5*band);}}
 out[0]=mat[0]*x+mat[3]*y+mat[6]*z;out[1]=mat[1]*x+mat[4]*y+mat[7]*z;out[2]=mat[2]*x+mat[5]*y+mat[8]*z;return out;
}
function smooth01(x){x=cap(x,0,1);return x*x*(3-2*x);}
function peelFull(peel){return smooth01((peel-.85)/1.15);}
function peelHinge(peel){if(peel<=.85)return peel;const t=cap((peel-.85)/.30,0,1);return .85+.30*(t-.5*t*t);}
function peelDistance(x,y,z,peel){return z-(1.02-1.76*peelHinge(peel)-.83*peelFull(peel)+.13*x+.105*Math.sin(x*5.4)+.043*Math.sin(x*13.5+y*8.)+.018*Math.sin(x*31.0-y*17.0));}
function peelWeight(x,y,z,peel){if(peel<=.0001)return 0;const f=peelFull(peel),front=smooth01((.28+.14*f-y)/.55),side=1-smooth01((Math.abs(x)-.68-.30*f)/.27),d=smooth01(peelDistance(x,y,z,peel)/.21);return front*side*d;}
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
function celestialPoint(x,y,z,tx,ty,tz,seed,seed2,amount,mode,tilt,angle,wave,out){
 const w=celestialWeight(amount,mode,seed),r=Math.hypot(tx,ty,tz),a=Math.atan2(ty,tx+1e-6),q=cap(r/3.5,0,1);let X,Y,Z;
 if(mode===0){const halo=smooth01((seed2-.78)/.14),rad=.18+3.65*Math.pow(q,.85),arm=(seed<.5?0:Math.PI)+rad*1.18+(tz*.45+Math.sin(a*3)*.18)*(1+q);X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=tz*(.16+.14*q);X+=(tx*1.25-X)*halo;Y+=(ty*1.25-Y)*halo;Z+=(tz*1.25-Z)*halo;}
 else if(mode===1){
   const i=Math.min(skyEdges.length-1,Math.floor(seed2*skyEdges.length)),edge=skyEdges[i],a=skyNodes[edge[0]],b=skyNodes[edge[1]],u=seed<.23?0:seed2*skyEdges.length-i;
   if(seed<.67){X=2.1*(a[0]+(b[0]-a[0])*u)+tx*.013;Y=2.1*(a[1]+(b[1]-a[1])*u)+ty*.013;Z=2.1*(a[2]+(b[2]-a[2])*u)+tz*.013;}
   else{X=tx*2.2;Y=ty*2.2;Z=tz*2.2;}
   angle*=.22;tilt*=.28;
 }
 else if(mode===2){const layer=Math.floor(seed2*4),rad=.65+q*(2.0+.44*layer),arm=a+q*1.9+layer*.43;X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=(layer-1.5)*.68+tz*.22;}
 else{const rad=.4+q*3.1,arm=a*.22+rad*2.3+(seed<.5?0:Math.PI);X=rad*Math.cos(arm);Y=rad*Math.sin(arm);Z=tz*.62+.40*Math.sin(rad*2.8);}
 const waveRadius=mode===1?Math.hypot(X,Z):r;const pulse=1+(mode===1?.025:.14)*wave*Math.sin(waveRadius*3.5-wave*5);X*=pulse;Y*=pulse;Z*=pulse;const c=Math.cos(angle),s=Math.sin(angle),xx=c*X-s*Y,yy=s*X+c*Y,ct=Math.cos(tilt),st=Math.sin(tilt);out[0]=x+(xx-x)*w;out[1]=y+(ct*yy-st*Z-y)*w;out[2]=z+(st*yy+ct*Z-z)*w;return out;
}
const glsl=`
const vec3 skyNodes[13]=vec3[13](${skyNodes.map(p=>'vec3('+p.map(v=>v.toFixed(3)).join(',')+')').join(',')});
const ivec2 skyEdges[19]=ivec2[19](${skyEdges.map(e=>'ivec2('+e.join(',')+')').join(',')});
float celestialWeight(float amount,float mode,float seed){return mode==1.?smoothstep(0.,.88,amount)*smoothstep(.08,.18,seed):amount;}
vec3 celestialPoint(vec3 p,vec3 t,float seed,float seed2,float amount,float mode,float tilt,float angle,float wave){
 float w=celestialWeight(amount,mode,seed),r=length(t),a=atan(t.y,t.x+1e-6),q=clamp(r/3.5,0.,1.);vec3 v;
 if(mode==0.){float halo=smoothstep(.78,.92,seed2),rad=.18+3.65*pow(q,.85),arm=(seed<.5?0.:3.14159265)+rad*1.18+(t.z*.45+sin(a*3.)*.18)*(1.+q);v=mix(vec3(rad*cos(arm),rad*sin(arm),t.z*(.16+.14*q)),t*1.25,halo);}
 else if(mode==1.){float idx=seed2*19.;ivec2 edge=skyEdges[min(18,int(idx))];
 v=seed<.67?2.1*mix(skyNodes[edge.x],skyNodes[edge.y],seed<.23?0.:fract(idx))+t*.013:t*2.2;
 angle*=.22;tilt*=.28;}
 else if(mode==2.){float layer=floor(seed2*4.),rad=.65+q*(2.+.44*layer),arm=a+q*1.9+layer*.43;v=vec3(rad*cos(arm),rad*sin(arm),(layer-1.5)*.68+t.z*.22);}
 else{float rad=.4+q*3.1,arm=a*.22+rad*2.3+(seed<.5?0.:3.14159265);v=vec3(rad*cos(arm),rad*sin(arm),t.z*.62+.40*sin(rad*2.8));}
 float waveRadius=mode==1.?length(v.xz):r;v*=1.+(mode==1.?.025:.14)*wave*sin(waveRadius*3.5-wave*5.);float c=cos(angle),s=sin(angle),ct=cos(tilt),st=sin(tilt);v.xy=vec2(c*v.x-s*v.y,s*v.x+c*v.y);v.yz=vec2(ct*v.y-st*v.z,st*v.y+ct*v.z);return mix(p,v,w);
}

float peelFull(float peel){return smoothstep(.85,2.,peel);}
float peelHinge(float peel){if(peel<=.85)return peel;float t=clamp((peel-.85)/.30,0.,1.);return .85+.30*(t-.5*t*t);}
float peelDistance(vec3 p,float peel){return p.z-(1.02-1.76*peelHinge(peel)-.83*peelFull(peel)+.13*p.x+.105*sin(p.x*5.4)+.043*sin(p.x*13.5+p.y*8.)+.018*sin(p.x*31.-p.y*17.));}
float peelWeight(vec3 p,float peel){if(peel<=.0001)return 0.;float f=peelFull(peel);return smoothstep(-.28-.14*f,.27-.14*f,-p.y)*(1.-smoothstep(.68+.30*f,.95+.30*f,abs(p.x)))*smoothstep(0.,.21,peelDistance(p,peel));}
float arrivalBlend(vec3 p,float shape){float q=clamp(shape,0.,1.),wave=sin(3.14159265*q);return clamp(q+.08*sin(p.z*1.6+p.x*.65)*wave*wave,0.,1.);}
vec3 arrivalPoint(vec3 p,float shape,vec3 target){float u=arrivalBlend(p,shape),arc=pow(sin(3.14159265*u),2.),angle=arc*(.32+.12*sin(p.z*2.1+target.y));float c=cos(angle),s=sin(angle);
 target.xy=vec2(c*target.x-s*target.y,s*target.x+c*target.y);
 return mix(p,target,u)+arc*vec3(.16*sin(p.z*2.1+p.y),.16*sin(p.x*2.3-p.z),.22*cos(p.x*1.7+p.y));}
vec3 bendPoint(vec3 p,vec2 field,vec4 region,vec4 shift,bool head,bool base,float peel){
 if(abs(field.x)>.0001){float twist=field.x*clamp(p.z,-1.5,1.5)*.84;float c=cos(twist),s=sin(twist);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 if(abs(field.y)>.0001){float a=field.y,w=.5+.5*sin(p.x*3.1+p.y*2.),h=clamp((p.z+1.65)/3.,0.,1.);p.z-=a*(.38+.70*w)*h;p.x+=a*.26*sin(p.y*2.4+p.z*1.3)*h;p.y+=a*.23*sin(p.x*2.7-p.z*1.5)*h;}
 if(head&&!base&&shift.w>.0001){vec3 delta=p-region.xyz;vec3 d=delta/(region.w*vec3(1.,1.5,1.15));float w=exp(-1.65*dot(d,d));p+=(delta*shift.xyz+vec3(0.,-.12*sign(shift.x),0.))*w*shift.w;}
 if(head&&!base&&peel>.0001){float d=peelDistance(p,peel),w=peelWeight(p,peel),r=.30,angle=clamp(d/r,0.,2.75),tail=max(0.,d-r*2.75),lift=r*(1.-cos(angle))+tail*sin(2.75),arc=r*sin(angle)+tail*cos(2.75);p.y-=w*lift;p.z+=w*(d-arc);p.x+=w*peelFull(peel)*1.35;
 float flutter=sin(7.8*p.x+4.2*p.z+peel*3.)*.085*w;
 p.y-=flutter;p.z+=flutter*.55;
 if(peelStyle>.5){float band=sin(12.5*p.z+2.2*p.x);p.x+=.38*w*band;p.y-=.22*w*(.5+.5*band);}}
 return p;
}
`;
globalThis.SplatGeometry={identity,warp,peelWeight,arrivalBlend,arrivalPoint,celestialWeight,celestialPoint,glsl};
})();
