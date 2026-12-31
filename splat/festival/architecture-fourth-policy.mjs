// Sampled masonry and woodland studies, driven by caller time; no independent clock.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DURATION=26;
export function plan(t,kind){const a=smooth((t-2)/5)*(1-smooth((t-20)/6));
 if(kind==='wall')return {a,dither:smooth((t-1)/4)*(1-smooth((t-23)/3)),sort:smooth((t-4)/4)*(1-smooth((t-13)/4)),knit:smooth((t-16)/3)*(1-smooth((t-22)/3)),glyph:smooth((t-8)/3)*(1-smooth((t-17)/3))};
 return {a,dither:smooth((t-3)/4)*(1-smooth((t-23)/3)),sort:smooth((t-8)/3)*(1-smooth((t-18)/4)),knit:smooth((t-5)/4)*(1-smooth((t-14)/4)),glyph:smooth((t-15)/4)*(1-smooth((t-22)/4))};
}
export function viewPose(t,kind){const u=Math.sin(Math.PI*t/DURATION),a=plan(t,kind).a;
 if(kind==='wall'){
  const az=-1.57+.70*Math.sin(Math.PI*2*t/DURATION),elev=.05+.12*u;
  return {camera:[Math.cos(az)*Math.cos(elev),Math.sin(az)*Math.cos(elev),Math.sin(elev)],scale:1.50*(1+.25*a),distance:1.4};
 }
 const az=-1.15+.70*Math.sin(Math.PI*2*t/DURATION),elev=.58+.40*u;
 return {camera:[Math.cos(az)*Math.cos(elev),Math.sin(az)*Math.cos(elev),Math.sin(elev)],scale:2.15*(1+.29*a),distance:1.6};
}
