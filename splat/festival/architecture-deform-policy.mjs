// Source coordinates: original world Z up, center and normalize by longest source axis.
// Shears applied sequentially and positive radial scaling: continuous invertible coordinate warps.
// Geometry identity, triangle order, texture UV unchanged; only positions change.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DURATION=26;
export const sourceAssets=Object.freeze({
 berlin:Object.freeze({sha256:'a77befb97671f791a71dcea1f004f17cc6fd2795e9a1a440ba0bbe1ef04ebf09',bytes:7800620,meshes:[1,2],positions:72781,triangles:95646}),
 headlamp:Object.freeze({sha256:'8a86f095e87524b8110350511b7590960c5428b760fb057a2d7045f470df053f',bytes:4094576,meshes:[0],positions:13348,triangles:23593})
});
export function plan(t){if(!Number.isFinite(t)||t<0||t>DURATION)throw Error('invalid accepted time');
 const a=smooth((t-1.5)/6.5)*(1-smooth((t-20)/6));
 return {t,a,dither:smooth((t-1)/4)*(1-smooth((t-17)/5)),sort:smooth((t-5)/3)*(1-smooth((t-11)/3)),knit:smooth((t-10)/4)*(1-smooth((t-17)/2)),glyph:smooth((t-16)/3)*(1-smooth((t-21)/3))};
}
export function deformPoint(kind,p,t){const a=plan(t).a;if(a===0)return [...p];let [x,y,z]=p;
 if(kind==='berlin'){x=x+a*.19*Math.sin(8*y+6*z+t*.22);y=y*(1+a*.75)+a*(.28*Math.sin(8*x-t*.20)+.085*Math.sin(21*x+t*.31));z=z*(1+a*.55)+a*.18*Math.sin(9*x+5*y+t*.17);return [x,y,z];}
 if(kind==='headlamp'){const twist=a*(4.4*z+1.3*Math.sin(8*z-t*.24)),r=1+a*(.55+.48*Math.sin(9*z+t*.28)),c=Math.cos(twist),s=Math.sin(twist),xx=r*(x*c-y*s),yy=r*(x*s+y*c);x=xx+a*.15*Math.sin(7*z+t*.32);y=yy+a*.13*Math.sin(10*z-t*.27);z=z*(1+.22*a)+a*.09*Math.sin(6*x+5*y+t*.20);return [x,y,z];}
 throw Error('unknown source');
}
export function viewPose(t,kind){const u=Math.sin(Math.PI*t/DURATION),turn=(kind==='berlin'?.75:1.0)*Math.sin(Math.PI*2*t/DURATION),az=(kind==='berlin'?-1.05:-1.30)+turn,elev=(kind==='berlin'?.46:.28)+.15*u,camera=[2.1*Math.cos(az)*Math.cos(elev),2.1*Math.sin(az)*Math.cos(elev),2.1*Math.sin(elev)];return {camera,scale:(kind==='berlin'?1.80:1.88)*(1+.23*plan(t).a)};}
