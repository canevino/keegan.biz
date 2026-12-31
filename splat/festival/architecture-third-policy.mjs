// Host-clock-only twenty-six second actual source passage.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DURATION=26;
export function plan(t,kind){const a=smooth((t-2)/6)*(1-smooth((t-19)/7));
 if(kind==='interior')return {a,dither:smooth((t-2)/4)*(1-smooth((t-22)/3)),sort:smooth((t-6)/3)*(1-smooth((t-12)/4)),knit:smooth((t-11)/4)*(1-smooth((t-18)/3)),glyph:smooth((t-16)/3)*(1-smooth((t-23)/3))};
 return {a,dither:smooth((t-4)/3)*(1-smooth((t-21)/4)),sort:smooth((t-9)/3)*(1-smooth((t-18)/4)),knit:smooth((t-15)/3)*(1-smooth((t-22)/3)),glyph:smooth((t-2)/3)*(1-smooth((t-9)/4))};
}
export function viewPose(t,kind){const u=Math.sin(Math.PI*t/DURATION),a=plan(t,kind).a;
 if(kind==='interior'){
  // Translate towards actual scan opening, then back. Orthogonal camera target shift yields parallax.
  const distance=1.28-.40*a,az=-1.57+.32*Math.sin(Math.PI*2*t/DURATION),elev=.09+.06*u;
  return {camera:[distance*Math.cos(az),distance*Math.sin(az),distance*Math.sin(elev)],scale:2.42*(1+.43*a),distance,perspective:true};
 }
 const az=-.20+.40*Math.sin(Math.PI*2*t/DURATION),elev=.12+.16*u;
 return {camera:[Math.cos(az)*Math.cos(elev),Math.sin(az)*Math.cos(elev),Math.sin(elev)],scale:2.75*(1+.25*a),distance:1.4,perspective:true};
}
