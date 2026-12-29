// Stitch Watch: the same user's 404 media, decoded into counted yarn roles.
// No external audio or artwork, no changes to ordinary Stitch controls.
export const WATCH_IMAGE='/assets/home/horse.webp';
export const WATCH_SOUND='/assets/home/crickets.mp3';
export const WATCH_DURATION=2800;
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
const normalize=c=>String(c).replace(/^#/,'').toLowerCase();
const rgb=c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
function rgbDistance(a,b){let x=rgb(a),y=rgb(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);}
function mixColor(a,b,t){return rgb(a).map((n,i)=>Math.round(lerp(n,rgb(b)[i],t)).toString(16).padStart(2,'0')).join('');}
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function seedWatch(pattern,colors){let h=2166136261;for(const c of pattern+'|'+colors.join(',')){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
const CHAPTERS=[
 {name:'pasture',fields:['linen sprigs','leaf links','barley','herringbone'],trim:['fair isle grove','leaf wreaths','plait']},
 {name:'loom',fields:['basketweave','birdseye','herringbone','argyle'],trim:['chain band','stair border','fair isle yoke']},
 {name:'interlace',fields:['openwork diamonds','loop net','gansey ladders','asanoha'],trim:['trefoil knot','baltic star','plaited chevron']},
 {name:'contour',fields:['contour','echoes','ribbons','tide'],trim:['corner fans','carpathian hooks','stair border']},
];
const STOPS=[
 {mode:'field',overlay:0,horses:[{x:0,y:0,size:.56},{x:.23,y:-.18,size:0}]},
 {mode:'band',overlay:1,horses:[{x:-.17,y:.06,size:.43},{x:.24,y:-.12,size:0}]},
 {mode:'panel',overlay:1,horses:[{x:.16,y:-.12,size:.42},{x:-.19,y:.17,size:.34}]},
 {mode:'field',overlay:0,horses:[{x:.17,y:.14,size:.50},{x:-.2,y:-.16,size:0}]},
 {mode:'frame',overlay:0,horses:[{x:0,y:0,size:.55},{x:.20,y:.15,size:0}]},
 {mode:'band',overlay:1,horses:[{x:-.18,y:-.12,size:.40},{x:.19,y:.14,size:.36}]},
];
function yarnRoles(colors){
  const ground=colors[0],contrast=c=>Math.abs(luminance(c)-luminance(ground));
  const accents=colors.slice(1).sort((a,b)=>contrast(b)-contrast(a));
  return {ground,ink:accents[0]||ground,field:accents.at(-1)||ground,border:accents[1]||accents[0]||ground};
}
function orderedRoles(colors,darkGround){
  const sorted=[...colors].sort((a,b)=>luminance(a)-luminance(b));
  if(!darkGround)sorted.reverse();
  return yarnRoles(sorted);
}
function mixRoles(a,b,t){return Object.fromEntries(Object.keys(a).map(k=>[k,mixColor(a[k],b[k],t)]));}
export function makeWatchDirector({seed,initialYarns,initialPattern,palettes,designs}){
  const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],valid=n=>typeof designs[n]==='function';
  const chapters=CHAPTERS.map(c=>({...c,fields:c.fields.filter(valid),trim:c.trim.filter(valid)})).filter(c=>c.fields.length>=2&&c.trim.length>=2);
  assert(chapters.length>=2,'missing motif families');
  const initial=initialYarns.map(normalize),start=yarnRoles(initial);
  const darkGround=luminance(start.ground)<=luminance(start.ink);
  const safe=palettes.map(a=>a.map(normalize)).filter(a=>a.length>=3&&a.length<=4&&a.every(c=>/^[0-9a-f]{6}$/.test(c))&&Math.max(...a.map(luminance))-Math.min(...a.map(luminance))>=105).map(a=>orderedRoles(a,darkGround));
  assert(safe.length,'missing palette bank');
  const choose=(a,previous)=>pick(a.filter(x=>x!==previous));
  const cues=[];let total=0,chapter=chapters[Math.floor(random()*chapters.length)],roles=start;
  for(let i=0;i<24;i++){
    const prev=cues.at(-1);
    if(i&&i%3===0)chapter=choose(chapters,chapter);
    // The palette follows one dark/light hierarchy. Select related but
    // nonidentical combinations, rather than jumping to unrelated colors.
    if(i&&i%2===0){
      const ranked=safe.map(r=>({r,d:rgbDistance(r.ground,roles.ground)+rgbDistance(r.ink,roles.ink)*.7+rgbDistance(r.border,roles.border)*.4})).filter(x=>x.d>34).sort((a,b)=>a.d-b.d);
      roles=pick(ranked.slice(0,Math.min(16,ranked.length)))?.r||roles;
    }
    const stop=STOPS[i%STOPS.length];
    const field=i?choose(chapter.fields,prev.field):valid(initialPattern)&&!['Alphabet','currency','numbers'].includes(initialPattern)?initialPattern:pick(chapter.fields);
    const secondary=choose(chapter.fields,field),border=prev&&i%3!==0?prev.border:pick(chapter.trim);
    const length=24000+2000*Math.floor(random()*6);
    const mirror=i%2?-1:1;
    cues.push({chapter:chapter.name,mode:stop.mode,overlay:stop.overlay,horses:stop.horses.map(h=>({...h,x:h.x*mirror})),field,secondary,border,roles:{...roles},phase:{x:(random()-.5)*5,y:(random()-.5)*4,scale:.88+.24*random()},start:total,length});
    total+=length;
  }
  return {cues,total,at(ms){
    const t=((ms%total)+total)%total,index=cues.findIndex(c=>t<c.start+c.length);
    const cue=cues[index],next=cues[(index+1)%cues.length],age=t-cue.start;
    // The pose, repeat size and location are continuous through the entire
    // scene; motifs and colors evolve together instead of a hard wipe.
    const p=ease(age/cue.length);
    const q=Math.round(p*36)/36;
    const horses=cue.horses.map((h,i)=>({x:lerp(h.x,next.horses[i].x,p),y:lerp(h.y,next.horses[i].y,p),size:lerp(h.size,next.horses[i].size,p)}));
    return {cue,next,age,p,roles:mixRoles(cue.roles,next.roles,q),horses,overlay:lerp(cue.overlay,next.overlay,p),phase:{x:lerp(cue.phase.x,next.phase.x,p),y:lerp(cue.phase.y,next.phase.y,p),scale:lerp(cue.phase.scale,next.phase.scale,p)},index};
  }};
}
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
function designRole(cue,grid,px,py,mx,my,designs,phase){
  const nx=px/grid.width,ny=py/grid.height;
  // Motifs share a vocabulary within each chapter and interact through
  // changing band/panel boundaries, not an unrelated fullscreen wipe.
  const split=(cue.mode==='band'?Math.abs(ny+.035*Math.sin(phase.x))>.20:
    cue.mode==='panel'?Math.abs(nx-.035*Math.sin(phase.y))>.23:
    cue.mode==='frame'?Math.max(Math.abs(nx),Math.abs(ny))>.36:
    Math.abs(nx)+Math.abs(ny)>.53);
  const pattern=split?cue.secondary:cue.field;
  const v=designs[pattern](mx,my,0);
  return v===0?'ground':v===1?'field':v===2?'border':'field';
}
export function horseAppearance(horse){
  // Enter at a legible gauge, gradually introducing the full outline.
  // A zero-sized secondary pose can no longer produce a lone yarn seed.
  const weight=Math.round(ease((horse.size-.055)/.19)*3)/3;
  return {size:Math.max(.30,horse.size),weight};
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
function revealedColor(shot,base,target,weight){
  if(weight===1||base===target)return target;
  const key=base+'/'+target+'/'+weight;
  const cache=shot.reveals||(shot.reveals=new Map());
  if(!cache.has(key))cache.set(key,mixColor(base,target,weight));
  return cache.get(key);
}
export function watchYarn(shot,media,frame,grid,s,pitch,designs){
  const r=shot.roles,min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
  const mx=Math.round(s.x*shot.phase.scale+shot.phase.x),my=Math.round(s.y*shot.phase.scale+shot.phase.y);
  const frameRole=watchFrame(grid,s,pitch);
  if(frameRole.role==='ground'||frameRole.role==='border')return r[frameRole.role];
  // Coherent contour islands rather than per-stitch random switching.
  const nx=px/grid.width,ny=py/grid.height;
  const island=clamp(.50+.23*Math.sin(7*nx+4*ny+shot.phase.x*.18)+.17*Math.cos(5*ny-4*nx+shot.phase.y*.22)+.09*Math.sin(11*(nx*nx+ny*ny)),.04,.96);
  const selected=shot.p>island?shot.next:shot.cue;
  if(frameRole.role==='motif')return designs[selected.border](frameRole.along,frameRole.depth,0)?r.border:r.ground;
  const role=designRole(selected,grid,px,py,mx,my,designs,shot.phase),base=r[role];
  let inkWeight=0,groundWeight=0;
  for(const horse of shot.horses){
    const appearance=horseAppearance(horse);
    if(!appearance.weight)continue;
    const width=appearance.size*min,height=width*media.height/media.width;
    // Keep meaningful ink within the inside rail even on portrait layouts.
    const xLimit=Math.max(0,grid.width/2-width/2-(frameRole.inner+1)*pitch);
    const yLimit=Math.max(0,grid.height/2-height/2-(frameRole.inner+1)*pitch);
    const cx=clamp(horse.x*grid.width,-xLimit,xLimit),cy=clamp(horse.y*grid.height,-yLimit,yLimit);
    const u=.5+(px-cx)/width,v=.5+(py-cy)/height;
    const ink=sampleMask(media,frame,u,v,Math.floor(media.width*pitch/width*.30));
    if(ink>=46){inkWeight=Math.max(inkWeight,appearance.weight);continue;}
    const extent=1-.88*shot.overlay;
    const inside=((u-.5)/(.58*extent))**4+((v-.5)/(.62*extent))**4;
    const near=ink>14||localInkGuard(media,frame,u,v,1.35*pitch/width,1.05*pitch/height)>44;
    // Preserve the surrounding repeat but reserve contrasting ground
    // next to pencil strokes, especially in overlapping gold bands.
    const closeToInk=(shot.closeRoles||(shot.closeRoles=Object.fromEntries(Object.keys(r).map(k=>[k,Math.abs(luminance(r[k])-luminance(r.ink))<82]))))[role];
    if((shot.overlay<.96&&inside<1)||(near&&closeToInk))
      groundWeight=Math.max(groundWeight,appearance.weight);
  }
  if(inkWeight)return revealedColor(shot,base,r.ink,inkWeight);
  if(groundWeight)return revealedColor(shot,base,r.ground,groundWeight);
  return base;
}
