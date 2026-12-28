// Counted chart geometry, independent of DOM and renderer.
export const SIDE = 24;
const mod = (n,m) => ((n % m) + m) % m;
const clamp = (n,size) => Math.max(0, Math.min(size - 1, n));
export function point(clientX, clientY, rect, width=SIDE,height=width) {
  if (!rect.width || !rect.height) return null;
  return [clamp(Math.floor((clientX-rect.left)/rect.width*width),width),
          clamp(Math.floor((clientY-rect.top)/rect.height*height),height)];
}
export function stroke(from,to,paint,width=SIDE,height=width) {
  let [x,y]=from;
  const [endX,endY]=to, dx=Math.abs(endX-x), dy=-Math.abs(endY-y);
  const sx=x<endX?1:-1, sy=y<endY?1:-1;
  let err=dx+dy;
  for (;;) {
    if(x>=0&&x<width&&y>=0&&y<height) paint(x,y);
    if(x===endX&&y===endY) break;
    const e=2*err;
    if(e>=dy){err+=dy;x+=sx}
    if(e<=dx){err+=dx;y+=sy}
  }
}
export function bounds(chart,width=SIDE,height=width) {
  let minX=width,minY=height,maxX=-1,maxY=-1;
  chart.forEach((v,i)=>{
    if (!v) return;
    const x=i%width,y=Math.floor(i/width);
    minX=Math.min(x,minX); minY=Math.min(y,minY);
    maxX=Math.max(x,maxX); maxY=Math.max(y,maxY);
  });
  if(maxX<0)return null;
  return {x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1};
}
export function seedPattern(sample,width=SIDE,height=width) {
  return Uint8Array.from({length:width*height},(_,i)=>sample(i%width-Math.floor(width/2),Math.floor(i/width)-Math.floor(height/2)));
}
export function cellAt(chart,x,y,width=SIDE,height=width) {
  return chart[mod(y+Math.floor(height/2),height)*width+mod(x+Math.floor(width/2),width)];
}
// Find a genuine repeated tile only when EVERY sampled cell agrees.
// Otherwise use the entire centered stage chart, including its edge cells.
export function editableTile(data,width,height) {
  function period(axis){
    const extent=axis===0?width:height;
    for(let p=1;p<=Math.floor(extent/2);p++){
      let valid=true;
      for(let y=0;y<height&&valid;y++)for(let x=0;x<width;x++){
        if((axis===0?x:y)<p)continue;
        if(data[y*width+x]!==data[(y-(axis===1?p:0))*width+x-(axis===0?p:0)]){valid=false;break;}
      }
      if(valid)return Math.min(extent,p*Math.ceil(12/p));
    }
    return extent;
  }
  const w=period(0),h=period(1);
  const sample=(x,y)=>data[(y+Math.floor(height/2))*width+x+Math.floor(width/2)];
  const tile=seedPattern(sample,w,h);
  for(let y=-Math.floor(height/2);y<Math.ceil(height/2);y++)for(let x=-Math.floor(width/2);x<Math.ceil(width/2);x++)if(cellAt(tile,x,y,w,h)!==sample(x,y))return {data:data.slice(),width,height};
  return {data:tile,width:w,height:h};
}
// A counted capital K, alternating palette accents on its ground. Period 24×24.
export function letterK(x,y) {
  const rows=['10001','10010','10100','11000','10100','10010','10001'];
  const col=mod(x+6,12)-3,row=mod(y+6,12)-2;
  if(row<0||row>=rows.length||col<0||col>=5||rows[row][col]!=='1')return 0;
  return mod(Math.floor((x+6)/12)+Math.floor((y+6)/12),2) ? 1 : 2;
}
export function sampler(chart,mode,width,height,pitch,time,yarns,chartWidth=SIDE,chartHeight=chartWidth) {
  const b=mode==='single'?bounds(chart,chartWidth,chartHeight):null;
  const scale=b?Math.min(width/pitch*.76/b.w,height/(pitch*.75)*.76/b.h):1;
  const map=[0,2,3,1];
  const slots=yarns===2?[0,1]:yarns===3?[0,2,1]:map;
  // Base chart is always still; the renderer interpolates neighboring positions.
  return (x,y)=>{
    const u=x,v=y;
    let c,r;
    if(mode==='repeat') {
      c=mod(u+Math.floor(chartWidth/2),chartWidth);r=mod(v+Math.floor(chartHeight/2),chartHeight);
    } else {
      if(!b)return 0;
      c=Math.floor(u/scale+b.w/2);
      r=Math.floor(v/scale+b.h/2);
      if(c<0||r<0||c>=b.w||r>=b.h)return 0;
      c+=b.x;r+=b.y;
    }
    const index=chart[r*chartWidth+c];
    return slots[Math.min(index,slots.length-1)];
  };
}

// Historical motif phases are slowed and eased into a periodic 28-second cycle.
export function motionPhase(time){return .75*(1-Math.cos(2*Math.PI*time/28));}
// Sample the two adjacent counted positions along one local axis. Only
// a changed yarn index is interpolated; the yarn tile and alpha shape stay fixed.
export function smoothPair(sample,x,y,dx,dy){
  const fx=x+dx,fy=y+dy;
  if(Math.abs(dx)>=Math.abs(dy)){
    const lo=Math.floor(fx),a=sample(lo,y),b=sample(lo+1,y);
    return [a,b,fx-lo];
  }
  const lo=Math.floor(fy),a=sample(x,lo),b=sample(x,lo+1);
  return [a,b,fy-lo];
}
export function motifOffset(x,y,time,{width=24,height=24,varies=true,weave=false,centered=false,wave=null}={}){
  const t=2*Math.PI*time/24;
  // The historical moving tide/contour alternate formula changes the whole
  // still field. Keep its original traveling wave direction and phase but
  // use sub-stitch movement of the still contours instead of that hard swap.
  if(wave==='tide')return [0,.7*Math.sin(t)*Math.cos(x*.19+.5*t)];
  if(wave==='contour')return [.7*Math.sin(t)*Math.cos(y*.14-.5*t),0];
  if(weave)return varies?[.6*Math.sin(t),0]:[0,.6*Math.sin(t)];
  // Each repeated motif grows/shrinks by a sub-cell along the dominant
  // local radius, avoiding a broadband screen-space shade.
  const u=centered?x:mod(x+width*.5,width)-width*.5;
  const v=centered?y:mod(y+height*.5,height)-height*.5;
  const a=Math.max(-1,Math.min(1,u/Math.max(1,width*.5)));
  const b=Math.max(-1,Math.min(1,v/Math.max(1,height*.5)));
  const pulse=.8*Math.sin(t);
  return Math.abs(a)>=Math.abs(b)?[a*pulse,0]:[0,b*pulse];
}
