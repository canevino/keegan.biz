// Actual V39 independently rendered fixed key views; no invented camera interpolation.
// Portrait and laptop aspect are separately rendered. Caller uses exact returned transform for Ball.
export async function loadChairArc(base=new URL('.',import.meta.url)){
 const manifest=await fetch(new URL('receipt.json',base),{cache:'no-cache',credentials:'same-origin'});
 if(!manifest.ok)throw Error('Missing room receipt');
 const rows=await manifest.json();
 const families=[[640,400,9],[320,640,9]];
 const bitmaps={};
 try{
  for(const [w,h,count] of families){
   const group=rows.filter(r=>r.w===w&&r.h===h).sort((a,b)=>a.seconds-b.seconds);
   if(group.length!==count||group.some((r,i)=>r.seconds!==i*60/(count-1)||r.GL0!==true||r.strongCentersWithin8cm!==0))throw Error('Incomplete room arc');
   for(const r of group){
    const f=await fetch(new URL(r.file,base),{cache:'no-cache',credentials:'same-origin'});
    if(!f.ok)throw Error('Missing room key');
    const bytes=await f.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==r.sha256)throw Error('Room key identity mismatch');
    const b=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    if(b.width!==w||b.height!==h){b.close();throw Error('Room key dimension mismatch');}
    bitmaps[r.file]=b;
   }
  }
  let disposed=false;
  return {get(w,h,elapsed){if(disposed||!(w>0&&h>0)||!Number.isFinite(elapsed))return null;
    const [sw,sh,count]=families[w>=h?0:1],idx=Math.round(Math.max(0,Math.min(1,elapsed/60))*(count-1));
    const receipt=rows.filter(r=>r.w===sw&&r.h===sh).sort((a,b)=>a.seconds-b.seconds)[idx],image=bitmaps[receipt.file];
    const scale=Math.max(w/sw,h/sh),x=(w-sw*scale)/2,y=(h-sh*scale)/2;
    return {image,receipt,scale,x,y,width:sw*scale,height:sh*scale};},
   draw(g,w,h,elapsed){const f=this.get(w,h,elapsed);if(!f)return null;g.drawImage(f.image,f.x,f.y,f.width,f.height);return f;},
   dispose(){if(!disposed){disposed=true;for(const b of Object.values(bitmaps))b.close();}}};
 }catch(e){for(const b of Object.values(bitmaps))b.close();throw e;}
}
