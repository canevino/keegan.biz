// Stitch Watch: the same user's 404 media, decoded into counted yarn roles.
// No external audio or artwork, no changes to ordinary Stitch controls.
export const WATCH_IMAGE='/assets/home/horse.webp';
export const WATCH_SOUND='/assets/home/crickets.mp3';
export const WATCH_DURATION=3200;
const SAMPLE_W=192,SAMPLE_H=139, IMAGE_BYTES=522552;
// Audited against all 15 original frames. The pencil numerals occupy
// x294..412,y359..480; meaningful horse strokes start around y493.
const CROP={x:250,y:465,w:900,h:650};
export const HORSE_MASK={x0:270,y0:485,x1:1125,y1:1095,numberX0:275,numberY0:340,numberX1:425,numberY1:492};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const tag=(b,i)=>String.fromCharCode(...b.subarray(i,i+4));
const u24=(b,i)=>b[i]+b[i+1]*256+b[i+2]*65536;
const u32=(b,i)=>u24(b,i)+b[i+3]*16777216;
const put24=(b,i,n)=>{b[i]=n;b[i+1]=n>>>8;b[i+2]=n>>>16;};
const ascii=(b,i,t)=>{for(let j=0;j<t.length;j++)b[i+j]=t.charCodeAt(j);};
function assert(condition,message){if(!condition)throw new Error(message);}
// Animated <img> canvas drawing may freeze on the poster. Demux the actual
// bounded WebP frames, reconstruct standalone fragments, and composite every
// ANMF rectangle with its declared blend/disposal before sampling ink.
export function parseWatchWebp(bytes){
  const b=new Uint8Array(bytes);
  assert(b.length===IMAGE_BYTES&&tag(b,0)==='RIFF'&&tag(b,8)==='WEBP'&&u32(b,4)+8===b.length,'unexpected 404 artwork');
  const frames=[];let width=0,height=0,background=null,loop=-1;
  for(let i=12;i+8<=b.length;){
    const type=tag(b,i),n=u32(b,i+4),end=i+8+n;
    assert(end+(n&1)<=b.length,'invalid WebP chunk');
    const d=i+8;
    if(type==='VP8X'){assert(n===10&&(b[d]&2),'expected animation');width=u24(b,d+4)+1;height=u24(b,d+7)+1;}
    if(type==='ANIM'){assert(n===6,'invalid background');background=[b[d+2],b[d+1],b[d],b[d+3]];loop=b[d+4]+256*b[d+5];}
    if(type==='ANMF'){
      assert(n>=24&&width&&height&&frames.length<64,'frame budget');
      const x=u24(b,d)*2,y=u24(b,d+3)*2,w=u24(b,d+6)+1,h=u24(b,d+9)+1,ms=u24(b,d+12),flags=b[d+15];
      assert(x+w<=width&&y+h<=height&&w>0&&h>0&&ms>0&&ms<=1000&&!(flags&~3),'invalid frame rectangle');
      let alpha=false,image=false;
      for(let j=d+16;j<end;){
        assert(j+8<=end,'truncated frame chunk');
        const t=tag(b,j),len=u32(b,j+4);
        assert(j+8+len+(len&1)<=end,'truncated fragment');
        if(t==='ALPH'){assert(!alpha&&!image,'invalid alpha order');alpha=true;}
        else if(t==='VP8 '||t==='VP8L'){assert(!image,'multiple frame images');image=true;}
        else throw new Error('unsupported frame chunk');
        j+=8+len+(len&1);
      }
      assert(image,'missing frame image');
      frames.push({x,y,w,h,ms,blend:!(flags&2),dispose:!!(flags&1),alpha,payload:b.slice(d+16,end)});
    }
    i=end+(n&1);
  }
  assert(width===1360&&height===1360&&loop===0&&background&&frames.length===15&&frames.every(f=>f.ms===80),'404 artwork changed');
  return {width,height,background,frames,total:frames.reduce((sum,f)=>sum+f.ms,0)};
}
export function fragmentWebp(f){
  // Extended header is required when the separate ALPH chunk is present.
  const extra=f.alpha?18:0,b=new Uint8Array(12+extra+f.payload.length);
  ascii(b,0,'RIFF');new DataView(b.buffer).setUint32(4,b.length-8,true);ascii(b,8,'WEBP');
  if(extra){ascii(b,12,'VP8X');new DataView(b.buffer).setUint32(16,10,true);b[20]=16;put24(b,24,f.w-1);put24(b,27,f.h-1);}
  b.set(f.payload,12+extra);
  return b;
}
function canvasOf(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
async function decodeFragment(blob){
  if(typeof createImageBitmap==='function')try{return await createImageBitmap(blob);}catch{}
  const url=URL.createObjectURL(blob);
  try{return await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('WebP decode unavailable'));img.src=url;});}
  finally{URL.revokeObjectURL(url);}
}
export function insideHorse(x,y){
  const h=HORSE_MASK;
  return x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1&&!(x>=h.numberX0&&x<=h.numberX1&&y>=h.numberY0&&y<=h.numberY1);
}
export function inkMask(data,w=SAMPLE_W,h=SAMPLE_H){
  const base=new Uint8Array(w*h),clean=new Uint8Array(w*h),out=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4,r=data[k],g=data[k+1],b=data[k+2],a=data[k+3]/255;
    const sx=CROP.x+(x+.5)*CROP.w/w,sy=CROP.y+(y+.5)*CROP.h/h;
    if(!insideHorse(sx,sy))continue;
    const red=r-(g+b)/2,dark=255-(r+g+b)/3;
    base[i]=clamp(Math.round(a*Math.max(0,(red-9)*4.8,(dark-105)*1.1)),0,255);
  }
  // Drop isolated faint specks, not tiny dense pencil marks or thin lines.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,v=base[i];
    if(v>=90){clean[i]=v;continue;}
    if(v<=20)continue;
    let neighbors=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      if(!dx&&!dy)continue;
      if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&base[(y+dy)*w+x+dx]>40)neighbors++;
    }
    if(neighbors>=2)clean[i]=v;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!insideHorse(CROP.x+(x+.5)*CROP.w/w,CROP.y+(y+.5)*CROP.h/h))continue;
    let v=clean[y*w+x];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)v=Math.max(v,clean[(y+dy)*w+x+dx]*.48);
    }
    out[y*w+x]=v;
  }
  return out;
}
export async function loadWatchFrames(signal){
  const response=await fetch(WATCH_IMAGE,{signal,credentials:'same-origin',redirect:'error'});
  assert(response.ok,'404 image unavailable');
  const declared=response.headers.get('content-length');
  if(declared!==null)assert(+declared===IMAGE_BYTES,'unexpected image size');
  const data=new Uint8Array(IMAGE_BYTES);let length=0;
  if(response.body?.getReader){
    const reader=response.body.getReader();
    try{for(;;){const {done,value}=await reader.read();if(done)break;assert(length+value.length<=IMAGE_BYTES,'image size limit');data.set(value,length);length+=value.length;}}
    catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
    assert(length===IMAGE_BYTES,'incomplete 404 artwork');
  }else{const bytes=new Uint8Array(await response.arrayBuffer());assert(bytes.length===IMAGE_BYTES,'unexpected image size');data.set(bytes);}
  const model=parseWatchWebp(data);
  const c=canvasOf(model.width,model.height),g=c.getContext('2d');
  const sample=canvasOf(SAMPLE_W,SAMPLE_H),p=sample.getContext('2d',{willReadFrequently:true});
  const fill=(x,y,w,h)=>{
    g.clearRect(x,y,w,h);g.fillStyle='rgba('+model.background.slice(0,3).join(',')+','+model.background[3]/255+')';g.fillRect(x,y,w,h);
  };
  fill(0,0,c.width,c.height);
  const result=[];
  try{
    for(const f of model.frames){
      if(signal?.aborted)throw new Error('Watch cancelled');
      const img=await decodeFragment(new Blob([fragmentWebp(f)],{type:'image/webp'}));
      try{
        if(signal?.aborted)throw new Error('Watch cancelled');
        assert((img.width||img.naturalWidth)===f.w&&(img.height||img.naturalHeight)===f.h,'frame decode size');
        if(!f.blend)g.clearRect(f.x,f.y,f.w,f.h);
        g.drawImage(img,f.x,f.y);
        // Centered crop leaves the running horse and pencil marks intact;
        // the original animation still loops with its original 80ms frames.
        p.clearRect(0,0,SAMPLE_W,SAMPLE_H);
        p.drawImage(c,CROP.x,CROP.y,CROP.w,CROP.h,0,0,SAMPLE_W,SAMPLE_H);
        result.push({mask:inkMask(p.getImageData(0,0,SAMPLE_W,SAMPLE_H).data),ms:f.ms});
      } finally{img.close?.();}
      if(f.dispose)fill(f.x,f.y,f.w,f.h);
    }
    assert(result.some(f=>f.mask.some(v=>v>110)),'empty horse chart');
    return {frames:result,width:SAMPLE_W,height:SAMPLE_H,total:model.total};
  } finally{c.width=c.height=sample.width=sample.height=1;}
}
export function frameAt(media,ms){
  let t=((ms%media.total)+media.total)%media.total;
  for(const f of media.frames){if(t<f.ms)return f;t-=f.ms;}
  return media.frames[0];
}
const luminance=c=>.299*parseInt(c.slice(0,2),16)+.587*parseInt(c.slice(2,4),16)+.114*parseInt(c.slice(4),16);
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function seedWatch(pattern,colors){let h=2166136261;for(const c of pattern+'|'+colors.join(',')){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function sampleMask(media,frame,u,v,radius){
  if(u<0||v<0||u>=1||v>=1)return 0;
  const w=media.width,h=media.height,x=clamp(Math.floor(u*w),0,w-1),y=clamp(Math.floor(v*h),0,h-1);
  const at=(a,b)=>frame.mask[clamp(b,0,h-1)*w+clamp(a,0,w-1)];
  const r=clamp(radius,0,2);
  return Math.max(at(x,y),at(x+r,y),at(x-r,y),at(x,y+r),at(x,y-r));
}
// A complete, inset woven frame in physical yarn spacing. Equal pitch
// offsets on portrait and landscape keep the rails off the cut canvas edge.
// At the corners use a mirrored diamond rather than a clipped repeat.
export function watchFrame(grid,s,pitch){
  const ex=grid.width/(2*pitch)-Math.abs(s.x),ey=grid.height/(2*pitch)-Math.abs(s.y*.75);
  const edge=Math.min(ex,ey),margin=3,inner=10;
  if(edge<margin)return {role:'ground',inner};
  if(edge>=inner)return {role:null,inner};
  const horizontal=ey<=ex,depth=Math.floor(edge-margin);
  if(depth===0||depth===inner-margin-1)return {role:'border',inner};
  if(ex<inner&&ey<inner){
    return {role:Math.abs(ex-ey)<1.35||Math.abs(ex+ey-(margin+inner))<1.20?'border':'ground',inner};
  }
  const along=horizontal?s.x:s.y*.75;
  return {role:'motif',inner,along:Math.round(along),depth};
}
// The field is one continuous real chart. Trim is confined to the woven rail.
function designFor(cue,designs){return designs[cue.field];}
const stitchRole=v=>v===0?'ground':v===1?'ink':v===2?'border':'field';
// Morph repeated motifs at their own edges and cores instead of wiping
// entire portions of the swatch. Shared foreground cells never disappear;
// new shapes grow from their dense cores, old outlines recede inward.
export function motifRole(a,b,x,y,p){
  const old=stitchRole(a(x,y,0)),next=a===b?old:stitchRole(b(x,y,0));
  if(p<=0||old===next)return old;if(p>=1)return next;
  const neighbors=f=>Number(!!f(x-1,y,0))+Number(!!f(x+1,y,0))+Number(!!f(x,y-1,0))+Number(!!f(x,y+1,0));
  const threshold=old==='ground'?.82-neighbors(b)*.145:next==='ground'?.21+neighbors(a)*.145:.5;
  return p>=threshold?next:old;
}
export function watchHorseLayout(shot,grid){
  // The aspect-aware director owns every location and group topology.
  return shot.horses;
}
export const botanicalKey=d=>d?JSON.stringify(d):'';
function botanicalPlantRole(chart,descriptor,grid,px,py,growth,pitch,solo=false){
  if(!chart||!descriptor||growth<=0)return 0;
  const min=Math.min(grid.width,grid.height),inset=11*pitch,w=min*(solo?.19:.17),h=min*(descriptor.placement==='side-arches'?(solo?.64:.53):(solo?.35:.31));
  const absX=Math.abs(px),cx=Math.max(0,grid.width/2-inset-w/2);
  const cy=descriptor.placement==='side-arches'?0:Math.max(0,grid.height/2-inset-h/2);
  // Symmetric side or corner ornaments root against the inner rail.
  const u=.5+(absX-cx)/w;
  const localY=descriptor.placement==='side-arches'?.5+py/h:.5+(py-cy)/h;
  if(u<0||u>=1||localY<0||localY>=1)return 0;
  const x=Math.min(chart.width-1,Math.floor((px<0?u:1-u)*chart.width));
  const y=Math.floor(localY*chart.height);
  // Grow upward from the counted plant's actual root. No separate image
  // opacity, random sprouts, or overlay; every visible part is a yarn role.
  if(1-localY>growth)return 0;
  const role=chart.data[y*chart.width+x]||0;
  if(role)return role;
  // One supported-yarn margin around a plant keeps leaves legible over
  // repeats. Never suppress an entire rectangular area or invent stems.
  const rx=Math.max(1,Math.round(chart.width*pitch/w)),ry=Math.max(1,Math.round(chart.height*pitch*.75/h));
  for(const [dx,dy] of [[-rx,0],[rx,0],[0,-ry],[0,ry]]){
    const xx=x+dx,yy=y+dy;
    if(xx>=0&&xx<chart.width&&yy>=0&&yy<chart.height&&1-(yy+.5)/chart.height<=growth&&chart.data[yy*chart.width+xx])return -1;
  }
  return 0;
}
function botanicalRole(shot,grid,px,py,pitch){
  const plan=shot.botanical,cache=shot.botanicalCharts;if(!plan||!cache)return 0;
  const entry=shot.plantFrames||(shot.plantFrames={a:botanicalKey(plan.from),b:botanicalKey(plan.to),from:cache.get(botanicalKey(plan.from)),to:cache.get(botanicalKey(plan.to))}),p=plan.p;
  const solo=shot.horseLayout?.kind==='single';
  if(entry.a===entry.b)return botanicalPlantRole(entry.from,plan.from,grid,px,py,1,pitch,solo);
  const old=botanicalPlantRole(entry.from,plan.from,grid,px,py,1-ease(p),pitch,solo);
  const next=botanicalPlantRole(entry.to,plan.to,grid,px,py,ease(p),pitch,solo);
  return next>0?next:old>0?old:next||old;
}
function localInkGuard(media,frame,u,v,dx,dy){
  // Test one and two real yarn pitches around a stroke. Use the original
  // mask and a narrow cross/diagonal neighborhood, not a rectangular matte.
  if(u<-dx||u>1+dx||v<-dy||v>1+dy)return 0;
  let value=0;
  for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-.72,-.72],[-.72,.72],[.72,-.72],[.72,.72]]){
    value=Math.max(value,sampleMask(media,frame,u+a*dx,v+b*dy,1));
  }
  return value;
}
// Medallion geometry is fitted in actual physical yarn spacing. The padded
// horse box is wholly inside the quiet field; only a thin counted rail is drawn.
export function medallionDistance(f,px,py,pitch){
  let x=Math.abs(px-f.cx),y=Math.abs(py-f.cy);
  if(f.shape==='roundel')return (Math.hypot(x/f.rx,y/f.ry)-1)*Math.min(f.rx,f.ry);
  if(f.shape==='lozenge'){
    const step=2*pitch;x=Math.round(x/step)*step;y=Math.round(y/step)*step;
    return (x/f.rx+y/f.ry-1)/Math.hypot(1/f.rx,1/f.ry);
  }
  const cut=f.shape==='compact'?1.86:1.50;
  return Math.max(x-f.rx,y-f.ry,(x/f.rx+y/f.ry-cut)/Math.hypot(1/f.rx,1/f.ry));
}
export function fitWatchMedallions(horses,grid,media,pitch,shape){
  if(!horses?.length)return [];
  const min=Math.min(grid.width,grid.height),ratio=media.height/media.width,clear=4*pitch;
  const boxes=horses.map(h=>{const hw=h.size*min/2,hh=hw*ratio,cx=h.x*grid.width,cy=h.y*grid.height;
    return {left:cx-hw-clear,right:cx+hw+clear,top:cy-hh-clear,bottom:cy+hh+clear};});
  const envelope=bs=>({left:Math.min(...bs.map(b=>b.left)),right:Math.max(...bs.map(b=>b.right)),top:Math.min(...bs.map(b=>b.top)),bottom:Math.max(...bs.map(b=>b.bottom))});
  const make=(b,type)=>{
    const cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,hw=(b.right-b.left)/2,hh=(b.bottom-b.top)/2;
    const factor=type==='roundel'?1.50:type==='lozenge'?2.12:type==='compact'?1.15:1.39;
    return {shape:type,cx,cy,rx:factor*hw+pitch,ry:factor*hh+pitch};
  };
  const reach=f=>f.shape==='lozenge'?2*pitch:pitch;
  const inside=(f,b)=>[b.left,b.right].every(x=>[b.top,b.bottom].every(y=>medallionDistance(f,x,y,pitch)<=-.65*pitch));
  const fits=f=>Math.abs(f.cx)+f.rx+reach(f)<=grid.width/2-10*pitch&&Math.abs(f.cy)+f.ry+reach(f)<=grid.height/2-10*pitch;
  const separate=(a,b)=>Math.abs(a.cx-b.cx)>=a.rx+b.rx+reach(a)+reach(b)+4*pitch||Math.abs(a.cy-b.cy)>=a.ry+b.ry+reach(a)+reach(b)+4*pitch;
  // Keep repeated panels identical or reserve one shared medallion. No partial,
  // squeezed or overlapping frame and no empty box around a hidden horse.
  for(const type of [shape,'octagon','compact'].filter((v,i,a)=>a.indexOf(v)===i)){
    const individual=boxes.map(b=>make(b,type));
    if(individual.every((f,i)=>fits(f)&&inside(f,boxes[i])&&individual.slice(0,i).every(g=>separate(f,g))))return individual;
    const shared=make(envelope(boxes),type);
    if(fits(shared)&&boxes.every(b=>inside(shared,b)))return [shared];
  }
  return [];
}
function watchMedallion(shot,grid,media,pitch,px,py){
  if(!shot.medallions){
    const a=fitWatchMedallions(shot.horses,grid,media,pitch,shot.cue.frameShape||'roundel'),
      b=fitWatchMedallions(shot.horses,grid,media,pitch,shot.next.frameShape||'octagon');
    shot.medallions={a,b};
  }
  const {a,b}=shot.medallions;
  const sample=fs=>fs.length?Math.min(...fs.map(f=>medallionDistance(f,px,py,pitch))):null;
  const da=sample(a),db=sample(b),d=da===null?db:db===null?da:da+(db-da)*shot.p;
  return d===null?null:d;
}
// Counted contour: a one-stitch inside boundary, including the stair corners
// of the lozenge. Never rely on a thin subpixel stroke skipping chart cells.
export function watchRail(shot,grid,media,pitch,x,y,d){
  if(d===null||d>0||d< -2.2*pitch)return false;
  return d>=-.55*pitch||[[pitch,0],[-pitch,0],[0,.75*pitch],[0,-.75*pitch]].some(([dx,dy])=>watchMedallion(shot,grid,media,pitch,x+dx,y+dy)>0);
}
export function watchYarn(shot,media,frame,grid,s,pitch,designs){
  const r=shot.roles,min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
  const mx=s.x,my=s.y;
  const frameRole=watchFrame(grid,s,pitch);
  if(frameRole.role==='ground'||frameRole.role==='border')return r[frameRole.role];
  if(frameRole.role==='motif'){
    const value=motifRole(designs[shot.cue.border],designs[shot.next.border],frameRole.along,frameRole.depth,shot.p);
    return value==='ground'?r.ground:r.border;
  }
  const a=designFor(shot.cue,designs),b=designFor(shot.next,designs);
  const role=motifRole(a,b,mx,my,shot.p);
  const visibleRole=role==='field'&&Math.abs(luminance(r.field)-luminance(r.ground))<44?'border':role;
  const presence=shot.horsePresence??1,medallion=presence>0?watchMedallion(shot,grid,media,pitch,px,py):null;
  let quiet=false,plantClear=medallion===null||medallion>3*pitch;
  for(const horse of watchHorseLayout(shot,grid)){
    const width=horse.size*min,height=width*media.height/media.width;
    // The planner's arrangement remains symmetric in a counted field;
    // the horse's whole body stays inside the inset frame.
    const cx=horse.x*grid.width,cy=horse.y*grid.height;
    const u=.5+(px-cx)/width,v=.5+(py-cy)/height;
    const horsePresence=shot.horsePresence??1;
    // A complete pattern can occupy the field without an invisible horse matte.
    // In/out grows from a coherent oval; preserve the true horse silhouette.
    const clearance=Math.abs(u-.5)<.68&&Math.abs(v-.5)<.78;
    if(horsePresence>0&&clearance)plantClear=false;
    if(horsePresence<=0)continue;
    const reveal=Math.min(.96,.18+.65*Math.hypot((u-.5)*1.25,(v-.5)*1.15));
    if(horsePresence<1&&horsePresence<reveal)continue;
    const ink=sampleMask(media,frame,u,v,Math.floor(media.width*pitch/width*.30));
    if(ink>=46)return r.ink;
    // If fitting is impossible, a close counted silhouette halo is safer than a clipped frame.
    const near=ink>14||localInkGuard(media,frame,u,v,1.35*pitch/width,1.05*pitch/height)>44;
    const closeToInk=(shot.closeRoles||(shot.closeRoles=Object.fromEntries(Object.keys(r).map(k=>[k,Math.abs(luminance(r[k])-luminance(r.ink))<82]))))[visibleRole];
    if(near&&closeToInk)quiet=true;
  }
  // Lay the quiet ground before the horse emerges; a continuous narrow rail
  // follows once present. Horse ink above this branch remains the strongest yarn.
  if(presence>.72&&watchRail(shot,grid,media,pitch,px,py,medallion))return r.border;
  if(medallion!==null&&medallion<=0){
    const onset=.10+.62*(1-clamp(-medallion/(min*.20),0,1));
    if(presence>=onset)return r.ground;
  }
  if(quiet)return r.ground;
  const plant=plantClear?botanicalRole(shot,grid,px,py,pitch):0;
  // Reserve the strongest yarn for the horse; Botanical foliage/wood/fruit
  // reuse the same weighted palette, never independent plant colors.
  if(plant===-1)return r.ground;
  if(plant)return plant===1?r.border:plant===2?r.ink:(Math.abs(luminance(r.field)-luminance(r.ground))>=44?r.field:r.border);
  return r[visibleRole];
}
