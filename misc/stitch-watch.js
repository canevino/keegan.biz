// Stitch Watch: the same user's 404 media, decoded into counted yarn roles.
// No external audio or artwork, no changes to ordinary Stitch controls.
export const WATCH_IMAGE='/assets/home/horse.webp';
export const WATCH_SOUND='/assets/home/crickets.mp3';
export const WATCH_DURATION=1800;
const SAMPLE=144, IMAGE_BYTES=522552;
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
function inkMask(data,n){
  const base=new Uint8Array(n*n),out=new Uint8Array(n*n);
  for(let i=0;i<base.length;i++){
    const k=i*4,r=data[k],g=data[k+1],b=data[k+2],a=data[k+3]/255;
    // Red pencil marks, not the pale paper's texture. A small one-cell
    // dilation retains the thin legs/mane after sampling to stitch density.
    const red=r-(g+b)/2,dark=255-(r+g+b)/3;
    base[i]=clamp(Math.round(a*Math.max(0,(red-7)*4.4,(dark-85)*1.8)),0,255);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let v=base[y*n+x];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(x+dx>=0&&x+dx<n&&y+dy>=0&&y+dy<n)v=Math.max(v,base[(y+dy)*n+x+dx]*.7);
    }
    out[y*n+x]=v;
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
  const sample=canvasOf(SAMPLE,SAMPLE),p=sample.getContext('2d',{willReadFrequently:true});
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
        p.clearRect(0,0,SAMPLE,SAMPLE);
        p.drawImage(c,c.width*.13,c.height*.13,c.width*.74,c.height*.74,0,0,SAMPLE,SAMPLE);
        result.push({mask:inkMask(p.getImageData(0,0,SAMPLE,SAMPLE).data,SAMPLE),ms:f.ms});
      } finally{img.close?.();}
      if(f.dispose)fill(f.x,f.y,f.w,f.h);
    }
    assert(result.some(f=>f.mask.some(v=>v>110)),'empty horse chart');
    return {frames:result,size:SAMPLE,total:model.total};
  } finally{c.width=c.height=sample.width=sample.height=1;}
}
export function frameAt(media,ms){
  let t=((ms%media.total)+media.total)%media.total;
  for(const f of media.frames){if(t<f.ms)return f;t-=f.ms;}
  return media.frames[0];
}
const luminance=c=>.299*parseInt(c.slice(0,2),16)+.587*parseInt(c.slice(2,4),16)+.114*parseInt(c.slice(4),16);
const normalize=c=>String(c).replace(/^#/,'').toLowerCase();
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function seedWatch(pattern,colors){let h=2166136261;for(const c of pattern+'|'+colors.join(',')){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
const FIELDS=['basketweave','herringbone','birdseye','honeycomb','linen sprigs','fair isle','argyle','openwork diamonds','contour','echoes','ribbons'];
const BORDERS=['plait','trefoil knot','stair border','fair isle grove','baltic star','chain band','leaf links','carpathian hooks','corner fans'];
const MODES=['medallion','banded','quartered','frame','medallion','banded'];
function yarnRoles(colors){
  const ground=colors[0], contrast=c=>Math.abs(luminance(c)-luminance(ground)), accents=colors.slice(1).sort((a,b)=>contrast(b)-contrast(a));
  return {ground,ink:accents[0]||ground,field:accents.at(-1)||ground,border:accents[1]||accents[0]||ground};
}
export function makeWatchDirector({seed,initialYarns,initialPattern,palettes,designs}){
  const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],valid=n=>typeof designs[n]==='function';
  const field=FIELDS.filter(valid),border=BORDERS.filter(valid);
  assert(field.length>=2&&border.length>=2,'missing motif bank');
  const safe=palettes.map(a=>a.map(normalize)).filter(a=>a.length>=3&&a.length<=4&&a.every(c=>/^[0-9a-f]{6}$/.test(c))&&Math.max(...a.map(luminance))-Math.min(...a.map(luminance))>=90);
  assert(safe.length,'missing palette bank');
  const cues=[];let total=0;
  const choose=(list,previous)=>pick(list.filter(x=>x!==previous));
  for(let i=0;i<36;i++){
    const prev=cues.at(-1),different=prev?safe.filter(a=>a.slice().sort().join()!==prev.colors.slice().sort().join()):safe;
    const c=i?pick(different.length?different:safe):initialYarns.map(normalize);
    const colors=i?[...c].sort((a,b)=>i%3===0?luminance(b)-luminance(a):luminance(a)-luminance(b)):c;
    const mode=i?choose(MODES,prev.mode):'medallion';
    const pattern=i?choose(field,prev.field):valid(initialPattern)&&!['Alphabet','currency','numbers'].includes(initialPattern)?initialPattern:pick(field);
    const trim=prev?choose(border,prev.border):pick(border);
    const length=14000+2000*Math.floor(random()*5);
    cues.push({mode,field:pattern,border:trim,colors,roles:yarnRoles(colors),start:total,length});total+=length;
  }
  return {cues,total,at(ms){
    const t=((ms%total)+total)%total;
    const index=cues.findIndex(c=>t<c.start+c.length),cue=cues[index],age=t-cue.start;
    return {cue,previous:cues[(index+cues.length-1)%cues.length],age,progress:clamp(age/3200,0,1),index};
  }};
}
function sampleMask(media,frame,u,v,radius){
  if(u<0||v<0||u>=1||v>=1)return 0;
  const n=media.size,x=clamp(Math.floor(u*n),0,n-1),y=clamp(Math.floor(v*n),0,n-1),at=(a,b)=>frame.mask[clamp(b,0,n-1)*n+clamp(a,0,n-1)];
  // Conservative cross sampling preserves thin pencil strokes at smaller
  // viewport grids without blurring or overlaying the original artwork.
  const r=clamp(radius,0,3);
  return Math.max(at(x,y),at(x+r,y),at(x-r,y),at(x,y+r),at(x,y-r));
}
export function watchYarn(cue,media,frame,grid,s,pitch,designs,age){
  const r=cue.roles,min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
  const x=px/min,y=py/min,ax=Math.abs(x),ay=Math.abs(y);
  const growth=1+.045*Math.sin(age/3000);
  const mx=Math.round(s.x*growth),my=Math.round(s.y*growth);
  const motif=designs[cue.field](mx,my,0),trim=designs[cue.border](s.x,s.y,0);
  // A centered, clear woven medallion for the actual outlined horse. The
  // surrounding field is intentionally quieter than the border.
  let u=.5+x/1.08,v=.5+y/1.08,central=ax<.44&&ay<.42;
  let edging=false;
  if(cue.mode==='banded'){
    central=ay<.34&&ax<.47;edging=ay>=.34&&ay<.43;
    u=.5+x/1.03;v=.5+y/1.03;
  }else if(cue.mode==='quartered'){
    const landscape=grid.width>grid.height*1.35,portrait=grid.height>grid.width*1.35;
    const double=landscape||portrait;
    const qx=landscape?x-Math.sign(x||1)*.43:x,qy=portrait?y-Math.sign(y||1)*.43:y;
    const scale=double?.88:1.04;u=.5+qx/scale;v=.5+qy/scale;
    central=Math.abs(qx)<scale*.43&&Math.abs(qy)<scale*.4;
    edging=!central&&(Math.abs(qx)<scale*.49&&Math.abs(qy)<scale*.45);
  }else if(cue.mode==='frame'){
    central=ax<.43&&ay<.39;edging=!central&&ax<.51&&ay<.47;
  }else{
    central=(ax/.49)**4+(ay/.46)**4<1;
    edging=!central&&(ax/.56)**4+(ay/.53)**4<1;
  }
  if(central){
    const ink=sampleMask(media,frame,u,v,Math.floor(media.size*pitch/min*.48));
    if(ink>=44)return r.ink;
    // Preserve the original negative space; no literal image overlay.
    return r.ground;
  }
  if(edging)return trim?r.border:r.ground;
  // Secondary repeat and distinct outer selvage; both use the same yarns.
  if(ax>grid.width/min/2-.055||ay>grid.height/min/2-.055)return trim?r.ink:r.ground;
  return motif===0?r.ground:motif===1?r.field:motif===2?r.border:r.field;
}
