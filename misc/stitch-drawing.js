// Counted chart geometry, independent of DOM and renderer.
export const SIDE = 24;
const mod = (n,m) => ((n % m) + m) % m;
const clamp = n => Math.max(0, Math.min(SIDE - 1, n));
export function point(clientX, clientY, rect) {
  if (!rect.width || !rect.height) return null;
  return [clamp(Math.floor((clientX-rect.left)/rect.width*SIDE)),
          clamp(Math.floor((clientY-rect.top)/rect.height*SIDE))];
}
export function stroke(from,to,paint) {
  let [x,y]=from;
  const [endX,endY]=to, dx=Math.abs(endX-x), dy=-Math.abs(endY-y);
  const sx=x<endX?1:-1, sy=y<endY?1:-1;
  let err=dx+dy;
  for (;;) {
    if(x>=0&&x<SIDE&&y>=0&&y<SIDE) paint(x,y);
    if(x===endX&&y===endY) break;
    const e=2*err;
    if(e>=dy){err+=dy;x+=sx}
    if(e<=dx){err+=dx;y+=sy}
  }
}
export function bounds(chart) {
  let minX=SIDE,minY=SIDE,maxX=-1,maxY=-1;
  chart.forEach((v,i)=>{
    if (!v) return;
    const x=i%SIDE,y=Math.floor(i/SIDE);
    minX=Math.min(x,minX); minY=Math.min(y,minY);
    maxX=Math.max(x,maxX); maxY=Math.max(y,maxY);
  });
  if(maxX<0)return null;
  return {x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
}
export function sampler(chart,mode,width,height,pitch,time,yarns) {
  const b=mode==='single'?bounds(chart):null;
  const scale=b?Math.min(width/pitch*.76/b.w,height/(pitch*.75)*.76/b.h):1;
  const map=[0,2,3,1];
  const slots=yarns===2?[0,1]:yarns===3?[0,2,1]:map;
  const pulse=Math.sin(time*Math.PI/4);
  return (x,y)=>{
    const u=x+Math.round(2.2*pulse*Math.sin(y*.21));
    const v=y+Math.round(1.7*pulse*Math.sin(x*.19));
    let c,r;
    if(mode==='repeat') {
      c=mod(u+SIDE/2,SIDE);r=mod(v+SIDE/2,SIDE);
    } else {
      if(!b)return 0;
      c=Math.floor(u/scale+b.w/2);
      r=Math.floor(v/scale+b.h/2);
      if(c<0||r<0||c>=b.w||r>=b.h)return 0;
      c+=b.x;r+=b.y;
    }
    const index=chart[r*SIDE+c];
    return slots[Math.min(index,slots.length-1)];
  };
}
