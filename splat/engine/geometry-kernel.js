/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Paired CPU/GLSL kernel. Positions are in canonical, centered scan coordinates.
// mat3 is column-major. The room path avoids per-splat allocation and trigonometry.
(function(){
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const identity=[1,0,0,0,1,0,0,0,1];
function warp(x,y,z,mat,field,region,shift,head,base,peel,out){
 if(Math.abs(field[0])>.0001){const twist=field[0]*cap(z,-1.5,1.5)*.84,c=Math.cos(twist),s=Math.sin(twist),xx=c*x-s*y,yy=s*x+c*y;x=xx;y=yy;}if(Math.abs(field[1])>.0001){const a=field[1],w=.5+.5*Math.sin(x*3.1+y*2.0),h=cap((z+1.65)/3,0,1);z-=a*(.38+.70*w)*h;x+=a*.26*Math.sin(y*2.4+z*1.3)*h;y+=a*.23*Math.sin(x*2.7-z*1.5)*h;}
 if(head&&!base&&shift[3]>.0001){const dx=x-region[0],dy=y-region[1],dz=z-region[2],a=dx/region[3],b=dy/(region[3]*1.5),c=dz/(region[3]*1.15),w=Math.max(0,1-a*a-b*b-c*c)**2*shift[3];x+=(dx*shift[0]+.08*shift[2])*w;y+=(dy*shift[1]-.23)*w;z+=(dz*shift[2]+.04)*w;}
 // A rolling mask separates outer skin from a retained copy of the underlying scan.
 if(head&&peel>.0001){const p=peelWeight(x,y,z,peel);if(!base){const f=p*(1-.75*p),dx=f*.34*Math.sin(y*19+z*13),dy=-f*(.30+.20*Math.sin(x*17+z*9)),dz=f*.36*Math.cos(x*13-y*11);x+=dx;y+=dy;z+=dz;}}
 out[0]=mat[0]*x+mat[3]*y+mat[6]*z;out[1]=mat[1]*x+mat[4]*y+mat[7]*z;out[2]=mat[2]*x+mat[5]*y+mat[8]*z;return out;
}
function peelWeight(x,y,z,peel){if(peel<=.0001)return 0;const a=cap((peel*2.0-(.75+.38*z+.20*x+.13*Math.sin(x*11+z*7)))/.32,0,1);return a*a*(3-2*a);}
const glsl=`
float peelWeight(vec3 p,float peel){if(peel<=.0001)return 0.;float a=clamp((peel*2.-(.75+.38*p.z+.20*p.x+.13*sin(p.x*11.+p.z*7.)))/.32,0.,1.);return a*a*(3.-2.*a);}
vec3 bendPoint(vec3 p,vec2 field,vec4 region,vec4 shift,bool head,bool base,float peel){
 if(abs(field.x)>.0001){float twist=field.x*clamp(p.z,-1.5,1.5)*.84;float c=cos(twist),s=sin(twist);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 if(abs(field.y)>.0001){float a=field.y,w=.5+.5*sin(p.x*3.1+p.y*2.),h=clamp((p.z+1.65)/3.,0.,1.);p.z-=a*(.38+.70*w)*h;p.x+=a*.26*sin(p.y*2.4+p.z*1.3)*h;p.y+=a*.23*sin(p.x*2.7-p.z*1.5)*h;}
 if(head&&!base&&shift.w>.0001){vec3 delta=p-region.xyz;vec3 d=delta/(region.w*vec3(1.,1.5,1.15));float w=max(0.,1.-dot(d,d));p+=(delta*shift.xyz+vec3(.08*shift.z,-.23,.04))*w*w*shift.w;}
 if(head&&peel>.0001){float a=peelWeight(p,peel);if(!base){float f=a*(1.-.75*a);p+=f*vec3(.34*sin(p.y*19.+p.z*13.),-(.30+.20*sin(p.x*17.+p.z*9.)),.36*cos(p.x*13.-p.y*11.));}}
 return p;
}
`;
globalThis.SplatGeometry={identity,warp,peelWeight,glsl};
})();
