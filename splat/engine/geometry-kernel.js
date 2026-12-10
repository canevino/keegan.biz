/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Paired CPU/GLSL kernel. Positions are in canonical, centered scan coordinates.
// mat3 is column-major. The room path avoids per-splat allocation and trigonometry.
(function(){
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const identity=[1,0,0,0,1,0,0,0,1];
function warp(x,y,z,mat,field,region,shift,head,base,peel,out){
 if(Math.abs(field[0])>.0001){const twist=field[0]*cap(z,-1.5,1.5)*.84,c=Math.cos(twist),s=Math.sin(twist),xx=c*x-s*y,yy=s*x+c*y;x=xx;y=yy;}if(Math.abs(field[1])>.0001){const a=field[1],w=.5+.5*Math.sin(x*3.1+y*2.0),h=cap((z+1.65)/3,0,1);z-=a*(.38+.70*w)*h;x+=a*.26*Math.sin(y*2.4+z*1.3)*h;y+=a*.23*Math.sin(x*2.7-z*1.5)*h;}
 if(head&&!base&&shift[3]>.0001){const dx=x-region[0],dy=y-region[1],dz=z-region[2],a=dx/region[3],b=dy/(region[3]*1.5),c=dz/(region[3]*1.15),w=Math.max(0,1-a*a-b*b-c*c)**2*shift[3];x+=(dx*shift[0]+.08*shift[2])*w;y+=(dy*shift[1]-.23)*w;z+=(dz*shift[2]+.04)*w;}
 // Connected front-of-face sheet rolls around a moving, slightly oblique hinge.
 if(head&&!base&&peel>.0001){const d=peelDistance(x,y,z,peel),w=peelWeight(x,y,z,peel),r=.30,angle=cap(d/r,0,2.75),tail=Math.max(0,d-r*2.75),lift=r*(1-Math.cos(angle))+tail*Math.sin(2.75),arc=r*Math.sin(angle)+tail*Math.cos(2.75);y-=w*lift;z+=w*(d-arc);}
 out[0]=mat[0]*x+mat[3]*y+mat[6]*z;out[1]=mat[1]*x+mat[4]*y+mat[7]*z;out[2]=mat[2]*x+mat[5]*y+mat[8]*z;return out;
}
function peelDistance(x,y,z,peel){return z-(1.02-1.76*peel+.18*x+.055*Math.sin(x*3));}
function peelWeight(x,y,z,peel){if(peel<=.0001)return 0;const front=cap((.28-y)/.55,0,1),side=1-cap((Math.abs(x)-.68)/.27,0,1),d=cap(peelDistance(x,y,z,peel)/.13,0,1);return front*front*(3-2*front)*side*side*(3-2*side)*d*d*(3-2*d);}
function arrivalBlend(x,y,z,shape){const q=cap(shape,0,1),delay=.13*Math.sin(z*2.1+x*.8)*Math.sin(Math.PI*q),u=cap(q+delay,0,1);return u*u*(3-2*u);}
function arrivalPoint(x,y,z,shape,tx,ty,tz,out){const u=arrivalBlend(x,y,z,shape),arc=.22*Math.sin(Math.PI*u);out[0]=x+(tx-x)*u+arc*Math.sin(z*2.1+y);out[1]=y+(ty-y)*u+arc*Math.sin(x*2.3-z);out[2]=z+(tz-z)*u+arc*Math.cos(x*1.7+y);return out;}
const glsl=`
float peelDistance(vec3 p,float peel){return p.z-(1.02-1.76*peel+.18*p.x+.055*sin(p.x*3.));}
float peelWeight(vec3 p,float peel){if(peel<=.0001)return 0.;return smoothstep(-.28,.27,-p.y)*(1.-smoothstep(.68,.95,abs(p.x)))*smoothstep(0.,.13,peelDistance(p,peel));}
float arrivalBlend(vec3 p,float shape){float q=clamp(shape,0.,1.),u=clamp(q+.13*sin(p.z*2.1+p.x*.8)*sin(3.14159265*q),0.,1.);return u*u*(3.-2.*u);}
vec3 arrivalPoint(vec3 p,float shape,vec3 target){float u=arrivalBlend(p,shape),arc=.22*sin(3.14159265*u);return mix(p,target,u)+arc*vec3(sin(p.z*2.1+p.y),sin(p.x*2.3-p.z),cos(p.x*1.7+p.y));}
vec3 bendPoint(vec3 p,vec2 field,vec4 region,vec4 shift,bool head,bool base,float peel){
 if(abs(field.x)>.0001){float twist=field.x*clamp(p.z,-1.5,1.5)*.84;float c=cos(twist),s=sin(twist);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 if(abs(field.y)>.0001){float a=field.y,w=.5+.5*sin(p.x*3.1+p.y*2.),h=clamp((p.z+1.65)/3.,0.,1.);p.z-=a*(.38+.70*w)*h;p.x+=a*.26*sin(p.y*2.4+p.z*1.3)*h;p.y+=a*.23*sin(p.x*2.7-p.z*1.5)*h;}
 if(head&&!base&&shift.w>.0001){vec3 delta=p-region.xyz;vec3 d=delta/(region.w*vec3(1.,1.5,1.15));float w=max(0.,1.-dot(d,d));p+=(delta*shift.xyz+vec3(.08*shift.z,-.23,.04))*w*w*shift.w;}
 if(head&&!base&&peel>.0001){float d=peelDistance(p,peel),w=peelWeight(p,peel),r=.30,angle=clamp(d/r,0.,2.75),tail=max(0.,d-r*2.75),lift=r*(1.-cos(angle))+tail*sin(2.75),arc=r*sin(angle)+tail*cos(2.75);p.y-=w*lift;p.z+=w*(d-arc);}
 return p;
}
`;
globalThis.SplatGeometry={identity,warp,peelWeight,arrivalBlend,arrivalPoint,glsl};
})();
