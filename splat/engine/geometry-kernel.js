/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Paired CPU/GLSL kernel. Positions are in canonical, centered scan coordinates.
// mat3 is column-major. The room path avoids per-splat allocation and trigonometry.
(function(){
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const identity=[1,0,0,0,1,0,0,0,1];
function warp(x,y,z,mat,field,region,shift,head,base,peel,out){
 if(field[0]){const twist=field[0]*cap(z,-1.5,1.5)*.30,xx=x+twist*y,yy=y-twist*x;x=xx;y=yy;}if(field[1])z-=field[1]*.48*cap((z+1.45)/3,0,1)*(.5+.5*cap(Math.abs(x)/2,0,1));
 if(head&&!base&&shift[3]>.0001){const a=(x-region[0])/region[3],b=(y-region[1])/(region[3]*1.3),c=(z-region[2])/(region[3]*.85),w=Math.max(0,1-a*a-b*b-c*c)**2*shift[3];x+=shift[0]*w;y+=shift[1]*w;z+=shift[2]*w;}
 // A rolling mask separates outer skin from a retained copy of the underlying scan.
 if(head&&peel>.0001){const p=peelWeight(x,y,z,peel);if(base){x*=.988;y*=.988;z*=.988;}else{x+=p*(.45+.27*x);y-=p*(.65+.19*z);z+=p*.53;}}
 out[0]=mat[0]*x+mat[3]*y+mat[6]*z;out[1]=mat[1]*x+mat[4]*y+mat[7]*z;out[2]=mat[2]*x+mat[5]*y+mat[8]*z;return out;
}
function peelWeight(x,y,z,peel){if(peel<=.0001)return 0;const a=cap((peel*1.65-(.5+.32*z+.16*x))/.34,0,1);return a*a*(3-2*a)*cap((.04-y)/.55,0,1);}
const glsl=`
float peelWeight(vec3 p,float peel){if(peel<=.0001)return 0.;float a=clamp((peel*1.65-(.5+.32*p.z+.16*p.x))/.34,0.,1.);return a*a*(3.-2.*a)*clamp((.04-p.y)/.55,0.,1.);}
vec3 bendPoint(vec3 p,vec2 field,vec4 region,vec4 shift,bool head,bool base,float peel){
 float twist=field.x*clamp(p.z,-1.5,1.5)*.30; p.xy=vec2(p.x+twist*p.y,p.y-twist*p.x);
 p.z-=field.y*.48*clamp((p.z+1.45)/3.,0.,1.)*(.5+.5*clamp(abs(p.x)/2.,0.,1.));
 if(head&&!base&&shift.w>.0001){vec3 d=(p-region.xyz)/(region.w*vec3(1.,1.3,.85));float w=max(0.,1.-dot(d,d));p+=shift.xyz*w*w*shift.w;}
 if(head&&peel>.0001){float a=peelWeight(p,peel);if(base)p*=.988;else p+=a*vec3(.45+.27*p.x,-.65-.19*p.z,.53);}
 return p;
}
`;
globalThis.SplatGeometry={identity,warp,peelWeight,glsl};
})();
