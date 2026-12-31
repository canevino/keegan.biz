import '../engine/geometry-kernel.js?v=r5-35a195a294ac';
// CPU projection for the two NYE scans. Same world coordinates and crop as the GL camera.
export function project(data,room,selectRanges=null){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 let pixels,zbuf,im;
 return (w,h,eye,F,fov=60,light=-1,spread=room?4.6:3.2,crop=null,motion=null)=>{
  const W=crop?.size??w,H=crop?.size??h;
  if(!im||c.width!==W||c.height!==H){
   c.width=W;c.height=H;im=ctx.createImageData(W,H);pixels=new Uint32Array(im.data.buffer);zbuf=new Float32Array(W*H)
  }
  pixels.fill(0);zbuf.fill(Infinity);
  const l=Math.hypot(F[0],F[1]),rx=F[1]/l,ry=-F[0]/l,ux=ry*F[2],uy=-rx*F[2];
  const focus=h*.5/Math.tan(fov*Math.PI/360),cx=w*.5-(crop?.x||0),cy=h*.5-(crop?.y||0);
  const ranges=!crop&&selectRanges?selectRanges(w,h,eye,F,[rx,ry,0],[ux,uy,l],2*focus/h):[{first:0,count:data.length/8}];
  const p=[0,0,0];
  for(const range of ranges)for(let i=8*range.first,end=i+8*range.count;i<end;i+=8){
   if(motion)globalThis.SplatGeometry.architecturePoint(data[i],data[i+1],data[i+2],13,motion[0],motion[1],motion[2],p);
   const x=(motion?p[0]:data[i])-eye[0],y=(motion?p[1]:data[i+1])-eye[1],z=(motion?p[2]:data[i+2])-eye[2],depth=x*F[0]+y*F[1]+z*F[2];
   if(depth<.01||data[i+7]<.07)continue;
   const f=focus/depth,a=Math.round(cx+f*(x*rx+y*ry)),b=Math.round(cy-f*(ux*x+uy*y+l*z));
   if(a< -7||a>W+7||b< -7||b>H+7)continue;
   const r=Math.max(room?2:1,Math.min(7,Math.round(data[i+3]*spread*f*.5)));
   const color=0xff000000|(data[i+4]*255|0)|(data[i+5]*255<<8)|(data[i+6]*255<<16);
   for(let j=Math.max(0,b-r);j<=Math.min(H-1,b+r);j++){
    const d=Math.floor(Math.sqrt(r*r-(b-j)*(b-j))),last=j*W+Math.min(W-1,a+d);
    for(let k=j*W+Math.max(0,a-d);k<=last;k++)if(depth<zbuf[k]){zbuf[k]=depth;pixels[k]=color}
   }
  }
  ctx.putImageData(im,0,0);return c
 }
}
