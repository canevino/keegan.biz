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
// One narrow band of rows shifts at a time; the still frame is exact.
export function calmShift(time,row) {
  const t=2*Math.PI*time/24;
  return Math.sin(t/2)**2>.025 && Math.sin(t+row*.18)>.985 ? 1 : 0;
}
export function seedPattern(sample,side=SIDE) {
  return Uint8Array.from({length:side*side},(_,i)=>sample(i%side-Math.floor(side/2),Math.floor(i/side)-Math.floor(side/2)));
}
export function cellAt(chart,x,y,side=SIDE) {
  return chart[mod(y+Math.floor(side/2),side)*side+mod(x+Math.floor(side/2),side)];
}
// A counted capital K, alternately green and red on yellow. Period 24×12.
export function letterK(x,y) {
  const rows=['10001','10010','10100','11000','10100','10010','10001'];
  const col=mod(x+6,12)-3,row=mod(y+6,12)-2;
  if(row<0||row>=rows.length||col<0||col>=5||rows[row][col]!=='1')return 0;
  return mod(Math.floor((x+6)/12)+Math.floor((y+6)/12),2) ? 1 : 2;
}
export function sampler(chart,mode,width,height,pitch,time,yarns) {
  const b=mode==='single'?bounds(chart):null;
  const scale=b?Math.min(width/pitch*.76/b.w,height/(pitch*.75)*.76/b.h):1;
  const map=[0,2,3,1];
  const slots=yarns===2?[0,1]:yarns===3?[0,2,1]:map;
  const variesAcross=chart.some((v,i)=>i%SIDE>0&&v!==chart[i-1]);
  return (x,y)=>{
    const u=x+(variesAcross?calmShift(time,y):0);
    const v=y+(variesAcross?0:calmShift(time,x));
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
