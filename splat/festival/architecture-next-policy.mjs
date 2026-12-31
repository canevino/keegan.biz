// Twenty-six second reversible study: each transform moves existing source samples only.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const DURATION=26;
export function plan(t){const a=smooth((t-2)/6)*(1-smooth((t-20)/6));
 return {a,dither:smooth((t-2)/4)*(1-smooth((t-22)/3)),sort:smooth((t-5)/3)*(1-smooth((t-11)/4)),knit:smooth((t-10)/4)*(1-smooth((t-18)/3)),glyph:smooth((t-16)/3)*(1-smooth((t-23)/3))};
}
export function viewPose(t,kind){
 // An actual full, unwrapped orbit of the scanned facade. The side is narrow by source design.
 if(kind==='church'){const u=t/DURATION,az=-1.57+Math.PI*2*(t===DURATION?0:u),elev=.05+.10*Math.pow(Math.sin(Math.PI*u),2);return {camera:[2.1*Math.cos(az)*Math.cos(elev),2.1*Math.sin(az)*Math.cos(elev),2.1*Math.sin(elev)],scale:2.15*(1+.11*plan(t).a)};}
const u=Math.sin(Math.PI*t/DURATION),az=(kind==='church'?-1.57:-1.57)+.45*Math.sin(Math.PI*2*t/DURATION),elev=(kind==='church'?.05:.15)+.09*u;
 return {camera:[2.1*Math.cos(az)*Math.cos(elev),2.1*Math.sin(az)*Math.cos(elev),2.1*Math.sin(elev)],scale:(kind==='church'?2.15:1.95)*(1+(kind==='church'?.28:.62)*plan(t).a)};
}
