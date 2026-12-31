// True survey geometry and museum textile. Caller owns all clock and presentation.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DURATION=26;
export function plan(t,kind){const a=smooth((t-2)/5)*(1-smooth((t-20)/6));
 if(kind==='tower')return {a,dither:smooth((t-1)/4)*(1-smooth((t-22)/4)),sort:smooth((t-5)/4)*(1-smooth((t-13)/4)),knit:smooth((t-16)/3)*(1-smooth((t-23)/3)),glyph:smooth((t-8)/4)*(1-smooth((t-19)/4))};
 return {a,dither:smooth((t-3)/4)*(1-smooth((t-24)/2)),sort:smooth((t-14)/3)*(1-smooth((t-22)/3)),knit:smooth((t-5)/4)*(1-smooth((t-17)/4)),glyph:smooth((t-18)/2)*(1-smooth((t-24)/2))};
}
export function viewPose(t,kind){const u=Math.sin(Math.PI*t/DURATION),a=plan(t,kind).a;
 if(kind==='tower'){
  const az=-1.5+.36*Math.sin(Math.PI*2*t/DURATION)+.45*u,elev=.38+.50*u,distance=1.85-.40*a;
  return {camera:[Math.cos(az)*Math.cos(elev),Math.sin(az)*Math.cos(elev),Math.sin(elev)],scale:2.55*(1+.27*a),distance};
 }
 const az=-1.55+.66*Math.sin(Math.PI*2*t/DURATION),elev=.07+.09*u;
 return {camera:[Math.cos(az)*Math.cos(elev),Math.sin(az)*Math.cos(elev),Math.sin(elev)],scale:2.25*(1+.20*a),distance:1.55};
}
