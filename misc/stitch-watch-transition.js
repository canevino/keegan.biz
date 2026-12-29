// Geometry transition between two frozen counted charts. No pixel inference,
// frame-wide opacity or per-cell noise; exact yarn tiles retain their relief.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function easeWatch(t){t=clamp(t,0,1);return t*t*(3-2*t);}
export function captureLoopChart(grid,pitch){
  if(!grid||!(pitch>0)||!grid.cells?.length)return null;
  const tiles=grid.cells.map(cell=>cell.shown);
  if(tiles.some(t=>!t))return null;
  return {width:grid.width,height:grid.height,pitch,across:grid.across,down:grid.down,tiles};
}
export function loopAt(chart,u,v){
  if(!chart)return null;
  const halfX=(chart.across-1)/2,halfY=(chart.down-1)/2;
  const x=clamp(Math.round(u*chart.width/chart.pitch),-halfX,halfX);
  const y=clamp(Math.round(v*chart.height/(chart.pitch*.75)),-halfY,halfY);
  // layout enumerates top-down rows from positive y to negative y.
  return chart.tiles[(halfY-y)*chart.across+x+halfX];
}
export function morphPitch(from,to,progress){
  // Discrete allocation budget, smooth, monotone gauge progression.
  const p=Math.round(easeWatch(progress)*30)/30;
  return from+(to-from)*p;
}
export function loopBlend(u,v,progress){
  // Nested coherent contours make the incoming chart grow into the old.
  // The same normalized coordinates remain meaningful as gauge changes.
  if(progress<=0)return 0;if(progress>=1)return 1;
  const wave=.5+.20*Math.cos(8*u+2.8*v)+.16*Math.sin(7*v-3*u)+.10*Math.cos(16*(u*u+v*v));
  const onset=.08+.54*clamp(wave,0,1);
  return easeWatch((progress-onset)/.38);
}

// One concrete counted yarn at a time. Interrupted charts capture the real tile, not a nested blend.
export function loopTile(a,b,weight){return !b||weight<.5&&a?a:b;}
