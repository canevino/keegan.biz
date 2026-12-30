// Stitch Watch: the same user's 404 media, decoded into counted yarn roles.
// No external audio or artwork, no changes to ordinary Stitch controls.
export const WATCH_IMAGE='/assets/home/horse.webp';
export const WATCH_SOUND='/assets/home/crickets.mp3';
export const WATCH_DURATION=4800;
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
    const bounds={left:1,right:0,top:1,bottom:0};for(const f of result)for(let y=0;y<SAMPLE_H;y++)for(let x=0;x<SAMPLE_W;x++)if(f.mask[y*SAMPLE_W+x]>=46){bounds.left=Math.min(bounds.left,x/SAMPLE_W);bounds.right=Math.max(bounds.right,(x+1)/SAMPLE_W);bounds.top=Math.min(bounds.top,y/SAMPLE_H);bounds.bottom=Math.max(bounds.bottom,(y+1)/SAMPLE_H);}
    return {frames:result,width:SAMPLE_W,height:SAMPLE_H,total:model.total,inkBounds:bounds};
  } finally{c.width=c.height=sample.width=sample.height=1;}
}
export function frameAt(media,ms){
  let t=((ms%media.total)+media.total)%media.total;
  for(const f of media.frames){if(t<f.ms)return f;t-=f.ms;}
  return media.frames[0];
}
const luminance=c=>.299*parseInt(c.slice(0,2),16)+.587*parseInt(c.slice(2,4),16)+.114*parseInt(c.slice(4),16);
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function seedWatch(pattern,colors,entropy=0){let h=2166136261^(entropy>>>0);for(const c of pattern+'|'+colors.join(',')){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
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
// Narrow original counted motifs fitted into the border's seven yarn rows.
export function watchBorderMotif(style,along,depth,design){
  const d=depth-3,x=((along%12)+12)%12-6,y=d;
  if(style==='pearls')return Math.abs(Math.hypot(x*.9,y)-2.3)<=.75;
  if(style==='hearts'){const h=['0110110','1111111','1111111','0111110','0011100','0001000'];return !!Number(h[depth]?.[x+3]);}
  if(style==='stars')return Math.abs(x)+Math.abs(y)<=3&&(x===0||y===0||Math.abs(x)===Math.abs(y));
  if(style==='cartouches')return Math.abs(x)+Math.abs(y)===4||x===0&&Math.abs(y)<=2||y===0&&Math.abs(x)<=2;
  if(style==='carnation'){const flower=['00100','11111','01110','00100','01110'];return !!Number(flower[depth-1]?.[x+2]);}
  if(style==='meander'){const stem=Math.round(1.5*Math.sin(along*Math.PI/7));return y===stem||(Math.abs(x)<=2&&Math.abs(y-stem)<=2&&y-stem===Math.sign(x||1)*Math.abs(x));}
  if(style==='vine')return y===0||Math.abs(y-Math.sign(x)*Math.min(2,Math.abs(x)))<=.5&&Math.abs(x)<=3;
  if(style==='scallops')return Math.abs(y-(2-2*Math.abs(Math.sin(Math.PI*along/8))))<=.7;
  return !!design(along,depth,0);
}
export function watchFrame(grid,s,pitch,outline='rectangular',nextOutline=outline,progress=0,motion=null,admission=1){
  const ex=grid.width/(2*pitch)-Math.abs(s.x),ey=grid.height/(2*pitch)-Math.abs(s.y*.75);
  const margin=3,inner=10;
  const distance=shape=>{let edge=Math.min(ex,ey);
    if(ex<inner&&ey<inner){if(shape==='rounded')edge=Math.min(edge,inner-Math.hypot(inner-ex,inner-ey));else if(shape==='chamfer')edge=Math.min(edge,(ex+ey-5)/Math.SQRT2);}
    if(shape==='scalloped'&&edge>=margin&&edge<margin+3)edge-=1.35*Math.abs(Math.sin((ey<=ex?s.x:s.y*.75)*Math.PI/9));return edge;};
  const a=distance(outline),b=distance(nextOutline);
  // A rail follows a real contour. Entering/leaving rails travel from the
  // cloth edge; a live wave shifts the existing knitted rows, not opacity.
  const along=ey<=ex?s.x:s.y*.75,edge=a+(b-a)*progress+10*(1-admission)+(motion===null?0:.32*Math.sin(motion+along*.055));
  if(edge<margin)return {role:'ground',inner};
  if(edge>=inner)return {role:null,inner};
  const horizontal=ey<=ex,depth=Math.floor(edge-margin);
  if(depth===0||depth===inner-margin-1)return {role:'border',inner};
  if(ex<inner&&ey<inner&&outline==='rectangular'&&nextOutline==='rectangular'){
    return {role:Math.abs(ex-ey)<1.35||Math.abs(ex+ey-(margin+inner))<1.20?'border':'ground',inner};
  }
  return {role:'motif',inner,along:Math.round(along),depth,horizontal};
}
// The field is one continuous real chart. Trim is confined to the woven rail.
const blankChart=()=>0;
function designFor(cue,designs,ready){return cue.botany&&ready?blankChart:designs[cue.field];}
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
// Keep the original chart yarns distinct. In a dense horse scene the field
// is a lower-contrast weave; the strongest ink belongs to the focal subject.
export function fieldYarnRole(cue,role,roles){
 if(role==='ground')return role;
 if(cue.horseVisible&&role==='ink'&&(cue.fieldDensity??.36)>=.24)return 'field';
 return role;
}
// Move an existing counted repeat by at most one stitch, not the grid or
// the frame. A local motif edge morph avoids a screen-wide one-cell jump.
// An actual repeated chart shifts through adjacent counted columns/rows.
// The moving edge travels along the textile; a local phase prevents every
// repeat switching its old and new stitch on the same screen-wide tick.
function fieldSampler(cue,designs,age,ready){
 const f=designFor(cue,designs,ready)||blankChart,m=cue.fieldMotion;
 if(!m||ready&&cue.botany)return f;
 const phase=2*Math.PI*Math.max(0,age)/Math.max(10000,m.period*.70);
 const offset=Math.sin(phase)*(1.1+.75*m.amplitude);
 const n=Math.floor(offset),fraction=offset-n,axis=m.axis;
 const a=(x,y)=>f(x+(axis==='x'?n:0),y+(axis==='y'?n:0),0);
 const b=(x,y)=>f(x+(axis==='x'?n+1:0),y+(axis==='y'?n+1:0),0);
 const keys=['ground','ink','border','field'];
 return (x,y)=>keys.indexOf(motifRole(a,b,x,y,clamp(fraction+.16*Math.sin(phase+x*.08+y*.10)*Math.sin(Math.PI*fraction),0,1)));
}
export function watchFieldRole(cue,designs,x,y,age,roles,ready=false){
 return fieldYarnRole(cue,stitchRole(fieldSampler(cue,designs,age,ready)(x,y)),roles);
}
function travellingProgress(p,x,y){
 return clamp(p+.18*Math.sin(Math.PI*p)*(.66*Math.sin(.065*x+.08*y)+.34*Math.sin(.13*x-.11*y)),0,1);
}
export function watchHorseLayout(shot,grid){
  // The aspect-aware director owns every location and group topology.
  return shot.horses;
}
export const botanicalKey=d=>d?JSON.stringify(d):'';
export function botanicalInteriorClear(chart,cue,grid,pitch){
  if(!chart?.data||!cue?.botany)return false;
  if(!cue.symbol&&!cue.horseVisible)return true;
  const side=Math.min(grid.width,grid.height),w=grid.width-24*pitch,h=grid.height-24*pitch;
  if(w<=0||h<=0)return false;
  const horse=cue.horseVisible?cue.horseDefinition.size:0;
  const hw=horse?horse*side*.68+4*pitch:side*.23+4*pitch;
  const hh=horse?horse*side*(139/192)*.78+4*pitch:side*.23+4*pitch;
  for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(chart.data[y*chart.width+x]&&Math.abs(((x+.5)/chart.width-.5)*w)<=hw+w/chart.width/2&&Math.abs(((y+.5)/chart.height-.5)*h)<=hh+h/chart.height/2)return false;
  return true;
}
// The upright chart is separately generated and fitted in a central
// rectangle. Reserve the complete projected rectangle and one stitch of
// clearance against EVERY occupied perimeter cell; no cut stems, no crop.
export function botanicalInteriorReady(chart,cue,grid,pitch){
  if(!cue?.botany?.interior||cue.horseVisible||!chart?.interior?.data)return false;
  const i=chart.interior,side=Math.min(grid.width,grid.height),w=grid.width-24*pitch,h=grid.height-24*pitch;
  if(side/pitch<65||w<=0||h<=0||i.data.length!==i.width*i.height||!i.data.some(v=>v>0))return false;
  const hw=side*.145+pitch,hh=side*.18+pitch;
  for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(chart.data[y*chart.width+x]&&Math.abs(((x+.5)/chart.width-.5)*w)<=hw+w/chart.width/2&&Math.abs(((y+.5)/chart.height-.5)*h)<=hh+h/chart.height/2)return false;
  return botanicalInteriorClear(chart,cue,grid,pitch);
}
export function botanicalInteriorRole(chart,grid,px,py,pitch,growth){
  const side=Math.min(grid.width,grid.height),u=.5+px/(side*.29),v=.5+py/(side*.36);
  if(!chart||growth<=0||u<0||u>=1||v<0||v>=1||1-v>growth)return 0;
  return chart.data[Math.floor(v*chart.height)*chart.width+Math.floor(u*chart.width)]||0;
}
function botanicalPlantRole(chart,descriptor,grid,px,py,growth,pitch){
  if(!chart||!descriptor||growth<=0)return 0;
  const margin=12*pitch,w=grid.width-2*margin,h=grid.height-2*margin,u=.5+px/w,v=.5+py/h;
  if(u<0||u>=1||v<0||v>=1)return 0;
  // Entire trained chart, one or two connected roots, never cropped to side
  // rectangles or copied as independent plants. Outer woven rails are separate.

  const x=Math.floor(u*chart.width),y=Math.floor(v*chart.height);
  // Preserve thin stems over the area of a displayed stitch. Only use
  // occupied source cells. A centre-only sample can cut a branch in two.
  const dx=chart.width*pitch/w,dy=chart.height*.75*pitch/h;
  const xs=Math.max(0,Math.ceil(u*chart.width-dx/2-.5));
  const ys=Math.max(0,Math.ceil(v*chart.height-dy/2-.5));
  const xe=Math.min(chart.width,u*chart.width+dx/2-.5);
  const ye=Math.min(chart.height,v*chart.height+dy/2-.5);
  let mark=chart.data[y*chart.width+x]||0;
  for(let row=ys;row<ye;row++)for(let col=xs;col<xe;col++){
    const ink=chart.data[row*chart.width+col];
    if(ink>=3)return ink;
    if(ink&&!mark)mark=ink;
  }
  return mark;
}
function botanicalRole(shot,grid,px,py,pitch){
  const plan=shot.botanical,cache=shot.botanicalCharts;if(!plan||!cache)return 0;
  const active=shot.cue.botany&&plan.p<1?plan.from:plan.to;
  const ready=active===plan.from?shot.botanicalReadyFrom:shot.botanicalReadyTo;
  if(!ready)return 0;
  if(shot.botanicalActiveClear===undefined){
    const chart=cache.get(botanicalKey(active)),w=grid.width-24*pitch,h=grid.height-24*pitch,side=Math.min(grid.width,grid.height);
    shot.botanicalActiveClear=!!chart&&!shot.horses.some(animal=>{
      const hw=animal.size*side*.68+4*pitch,hh=animal.size*side*(139/192)*.78+4*pitch,cx=animal.x*grid.width,cy=animal.y*grid.height;
      for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(chart.data[y*chart.width+x]&&Math.abs(((x+.5)/chart.width-.5)*w-cx)<hw+w/chart.width/2&&Math.abs(((y+.5)/chart.height-.5)*h-cy)<hh+h/chart.height/2)return true;
      return false;
    });
  }
  if(!shot.botanicalActiveClear)return 0;
  const growth=active===plan.from?1-plan.p:plan.p;
  return botanicalPlantRole(cache.get(botanicalKey(active)),active,grid,px,py,growth,pitch);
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
  if(f.shape==='paisley'){
    const yn=(py-f.cy)/f.ry,shift=.16*f.rx*Math.sin(Math.PI*clamp(yn,-1,1)),taper=1-.24*clamp(-yn,0,1);
    return (Math.hypot((px-f.cx-shift)/(f.rx*taper),yn)-1)*Math.min(f.rx,f.ry);
  }
  if(f.shape==='ogee'){const yn=y/f.ry,side=f.rx*Math.max(0,1-yn)**.55*(1+.18*Math.sin(Math.PI*Math.min(1,yn)));return Math.max(y-f.ry,x-side);}
  if(f.shape==='roundel'||f.shape==='oval')return (Math.hypot(x/f.rx,y/f.ry)-1)*Math.min(f.rx,f.ry);
  if(f.shape==='arch'){return Math.max(y-f.ry,x-f.rx,((x/f.rx+Math.max(0,(-py+f.cy)/f.ry)) -1.50)/Math.hypot(1/f.rx,1/f.ry));}
  if(f.shape==='quatrefoil'){return (Math.hypot(x/f.rx,y/f.ry)-1+.09*Math.cos(4*Math.atan2(y/f.ry,x/f.rx)))*Math.min(f.rx,f.ry);}
  if(f.shape==='lozenge'){
    const step=2*pitch;x=Math.round(x/step)*step;y=Math.round(y/step)*step;
    return (x/f.rx+y/f.ry-1)/Math.hypot(1/f.rx,1/f.ry);
  }
  const cut=f.shape==='compact'?1.86:f.shape==='woven'?2.0:1.50;
  return Math.max(x-f.rx,y-f.ry,(x/f.rx+y/f.ry-cut)/Math.hypot(1/f.rx,1/f.ry));
}
export function fitWatchMedallions(horses,grid,media,pitch,shape){
  if(!horses?.length)return [];
  const min=Math.min(grid.width,grid.height),ratio=media.height/media.width,tight=media.countTight&&media.inkBounds,clear=(tight?2.5:4)*pitch;
  const boxes=horses.map(h=>{const hw=h.size*min/2,hh=hw*ratio,cx=h.x*grid.width,cy=h.y*grid.height;
    if(tight){const b=media.inkBounds,lo=h.mirror?1-b.right:b.left,hi=h.mirror?1-b.left:b.right;return {left:cx+(lo-.5)*2*hw-clear,right:cx+(hi-.5)*2*hw+clear,top:cy+(b.top-.5)*2*hh-clear,bottom:cy+(b.bottom-.5)*2*hh+clear};}
    return {left:cx-hw-clear,right:cx+hw+clear,top:cy-hh-clear,bottom:cy+hh+clear};});
  const envelope=bs=>({left:Math.min(...bs.map(b=>b.left)),right:Math.max(...bs.map(b=>b.right)),top:Math.min(...bs.map(b=>b.top)),bottom:Math.max(...bs.map(b=>b.bottom))});
  const make=(b,type)=>{
    const cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,hw=(b.right-b.left)/2,hh=(b.bottom-b.top)/2;
    const factor=type==='roundel'||type==='oval'?1.50:type==='quatrefoil'?1.61:type==='paisley'?1.82:type==='ogee'?1.72:type==='lozenge'?2.12:type==='compact'||type==='woven'?1.15:1.39;
    return {shape:type,cx,cy,rx:factor*hw+pitch,ry:(type==='oval'?factor*1.17:factor)*hh+pitch};
  };
  const reach=f=>f.shape==='lozenge'?2*pitch:f.shape==='paisley'?pitch+.20*f.rx:pitch;
  const inside=(f,b)=>[b.left,b.right].every(x=>[b.top,b.bottom].every(y=>medallionDistance(f,x,y,pitch)<=-.65*pitch));
  const fits=f=>Math.abs(f.cx)+f.rx+reach(f)<=grid.width/2-10*pitch&&Math.abs(f.cy)+f.ry+reach(f)<=grid.height/2-10*pitch;
  const separate=(a,b)=>Math.abs(a.cx-b.cx)>=a.rx+b.rx+reach(a)+reach(b)+4*pitch||Math.abs(a.cy-b.cy)>=a.ry+b.ry+reach(a)+reach(b)+4*pitch;
  // Keep repeated panels identical or reserve one shared medallion. No partial,
  // squeezed or overlapping frame and no empty box around a hidden horse.
  for(const type of [shape,'octagon','compact'].filter((v,i,a)=>a.indexOf(v)===i)){
    const individual=boxes.map(b=>make(b,type));
    if(individual.every((f,i)=>fits(f)&&inside(f,boxes[i])&&individual.slice(0,i).every(g=>separate(f,g))))return individual;
  }
  for(const type of [shape,'octagon','compact'].filter((v,i,a)=>a.indexOf(v)===i)){
    const shared=make(envelope(boxes),type);
    if(fits(shared)&&boxes.every(b=>inside(shared,b)))return [shared];
  }
  return [];
}
function watchMedallion(shot,grid,media,pitch,px,py){
  if(!shot.medallions){
    const active=[...shot.horses,...(shot.ornaments||[])],shape=(shot.layoutCue||shot.cue).frameShape||'roundel';
    const matched=shot.cue.horseVisible&&shot.next.horseVisible,from=matched?shot.cue.frameShape:shape,to=matched?shot.next.frameShape:shape;
    const fittingMedia=shot.structural?{...media,countTight:true}:media;
    const fit=type=>fitWatchMedallions(active,grid,fittingMedia,pitch,type).map(f=>{
      const nearest=active.reduce((best,h)=>Math.hypot(h.x*grid.width-f.cx,h.y*grid.height-f.cy)<Math.hypot(best.x*grid.width-f.cx,best.y*grid.height-f.cy)?h:best,active[0]);
      const presence=nearest?.presence??shot.horsePresence??1;return {...f,presence};
    });
    const a=fit(from),b=from===to?a:fit(to);
    shot.medallions={a,b};
  }
  const {a,b}=shot.medallions;
  const sample=fs=>fs.length?Math.min(...fs.map(f=>medallionDistance(f,px,py,pitch)+(1-f.presence)*Math.min(f.rx,f.ry)*.65)):null;
  const da=sample(a),db=sample(b),d=da===null?db:db===null?da:da+(db-da)*shot.p;
  if(d===null)return null;
  // Keep the contour on the admitted live horse, with a half-stitch
  // breathing shape; expand only, so the existing clearance survives.
  const breath=shot.structural?.19*pitch*(1+Math.sin((shot.flowTime??shot.age)/1450+Math.atan2(py,px)*2)):0;
  return d-breath;
}
// Counted contour: a one-stitch inside boundary, including the stair corners
// of the lozenge. Never rely on a thin subpixel stroke skipping chart cells.
export function watchRail(shot,grid,media,pitch,x,y,d,offset=0){
  if(shot.structural)return d!==null&&d>=-1.10*pitch&&d<=.20*pitch;
  if(d===null||d>0||d< -2.2*pitch)return false;
  return d>=-.55*pitch||[[pitch,0],[-pitch,0],[0,.75*pitch],[0,-.75*pitch]].some(([dx,dy])=>watchMedallion(shot,grid,media,pitch,x+dx,y+dy)+offset>0);
}
const contrastYarn=(a,b)=>{const L=c=>[0,2,4].map(i=>{let v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);let x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
export function centralSymbolRole(symbol,designs,px,py,side,time,weight){
  if(!symbol||weight<=0||!designs[symbol.name])return 0;
  const phase=time/1500+symbol.phase,grow=symbol.motion==='grow'?.88+.12*Math.sin(phase):1,angle=symbol.motion==='rotate'?.32*Math.sin(phase*.7):0;
  const radius=side*.16*grow*(.3+.7*ease(weight)),x=(Math.cos(angle)*px+Math.sin(angle)*py)/radius,y=(-Math.sin(angle)*px+Math.cos(angle)*py)/radius;
  if(Math.abs(x)>1||Math.abs(y)>1)return 0;
  const f=designs[symbol.name];
  if(symbol.name==='Alphabet'||symbol.name==='numbers'){const i=Math.floor((x+1)*2.5),j=Math.floor((y+1)*4.5);return i<5&&j<9?f((symbol.index%(symbol.name==='Alphabet'?26:10))*7+1+i,1+j,0):0;}
  if(symbol.name==='Claddagh')return f(Math.round(x*23),Math.round(y*15),0);
  return f(Math.round(x*9+8),Math.round(y*8-1),0);
}
// Horse ink is a separate moving counted layer, not a frozen endpoint in
// the field morph. Test the original mask at every current projected pose.
function watchHorseAlternate(shot){const r=shot.roles;if(!shot.cue.horsePattern&&!shot.next.horsePattern)return null;return shot.horseAlt===undefined?(shot.horseAlt=['border','field'].find(k=>contrastYarn(r[k],r.ground)>=3&&Math.hypot(...[0,2,4].map(i=>parseInt(r[k].slice(i,i+2),16)-parseInt(r.ink.slice(i,i+2),16)))>=35)||null):shot.horseAlt;}
export function watchHorseInk(shot,media,frame,grid,s,pitch,designs){
  const r=shot.roles,min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
  for(const horse of shot.horses||[]){
    const width=horse.size*min,height=width*media.height/media.width;
    if(!(width>0))continue;
    const u=.5+(px-horse.x*grid.width)/width,v=.5+(py-horse.y*grid.height)/height;
    const presence=horse.presence??shot.horsePresence??1;
    const reveal=Math.min(.96,.18+.65*Math.hypot((u-.5)*1.25,(v-.5)*1.15));
    if(presence<=0||presence<1&&presence<reveal)continue;
    const ink=sampleMask(media,frame,horse.mirror?1-u:u,v,Math.floor(media.width*pitch/width*.30));
    if(ink<46)continue;
    if(ink>=82){
      const a=designs[shot.cue.horsePattern]||blankChart,b=designs[shot.next.horsePattern]||blankChart;
      const chart=motifRole(a,b,s.x,s.y,shot.p)!=='ground';
      if(chart){
        const alt=watchHorseAlternate(shot);
        if(alt)return alt;
      }
    }
    return 'ink';
  }
  return null;
}
// Compose the live mask over the actual underlying chart, including the
// previous/next endpoint. This makes the silhouette readable while moving.
// Only real source ink and a one-stitch local negative-space guard can win.
export function watchHorseComposite(shot,media,frame,grid,s,pitch,designs,baseRole,baseColor=null){
 if(!shot.horses?.length)return null;
 const r=shot.roles,role=watchHorseInk(shot,media,frame,grid,s,pitch,designs);
 if(role)return role;
 const color=baseColor||r[baseRole]||r.ground,alt=watchHorseAlternate(shot);
 const cache=shot.contrastGuard??(shot.contrastGuard=new Map());
 if(!cache.has(color))cache.set(color,contrastYarn(color,r.ink)>=3&&(!alt||contrastYarn(color,r[alt])>=3));
 if(cache.get(color))return null;
 const min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
 for(const horse of shot.horses||[]){
  const presence=horse.presence??shot.horsePresence??1,width=horse.size*min,height=width*media.height/media.width;
  if(presence<=.18||!(width>0))continue;
  const u=.5+(px-horse.x*grid.width)/width,v=.5+(py-horse.y*grid.height)/height;
  // Same reveal as the source silhouette; no ghost of the future horse.
  if(presence<1&&presence<Math.min(.96,.18+.65*Math.hypot((u-.5)*1.25,(v-.5)*1.15)))continue;
  const hu=horse.mirror?1-u:u;
  if(sampleMask(media,frame,hu,v,1)>14||localInkGuard(media,frame,hu,v,1.35*pitch/width,1.05*pitch/height)>44)return 'ground';
 }
 return null;
}
export function watchYarn(shot,media,frame,grid,s,pitch,designs){
  const r=shot.roles,min=Math.min(grid.width,grid.height),px=s.x*pitch,py=s.y*.75*pitch;
  const mx=s.x,my=s.y;
  shot.part=2;
  const aFrame=shot.cue.outerFrame!==false,bFrame=shot.next.outerFrame!==false,frameWeight=(aFrame?1:0)*(1-shot.p)+(bFrame?1:0)*shot.p;
  const structural=shot.structural===true,t=shot.flowTime??shot.age;
  const shapeA=aFrame?shot.cue.outerShape:shot.next.outerShape,shapeB=bFrame?shot.next.outerShape:shot.cue.outerShape;
  const frameRole=frameWeight>.01?watchFrame(grid,s,pitch,structural?shapeA:shot.cue.outerShape,structural?shapeB:shot.next.outerShape,shot.p,structural?t/1700:null,structural?frameWeight:1):{role:null};
  if(!structural){
    if(frameWeight<1&&frameRole.role&&frameRole.role!=='ground'&&frameWeight<.15+.75*Math.min(1,Math.max(0,(frameRole.depth??0)/7)))frameRole.role=null;
    if(frameWeight<.98&&frameRole.role==='ground')frameRole.role=null;
  }
  if(frameRole.role==='ground'||frameRole.role==='border')return r[frameRole.role];
  if(frameRole.role==='motif'){
    const busy=c=>structural&&(c.fieldDensity??0)>=.40;
    const style=c=>c.borderStyle==='carnation'&&!frameRole.horizontal?'woven':c.borderStyle;
    // Busy fields use the two continuous counted rails and a quiet gutter.
    // The ornamental middle rows belong to calmer fields and return
    // motif-by-motif as the next palette and chart settle.
    const a=(x,y)=>busy(shot.cue)?0:Number(watchBorderMotif(style(shot.cue),x,y,designs[shot.cue.border])),b=(x,y)=>busy(shot.next)?0:Number(watchBorderMotif(style(shot.next),x,y,designs[shot.next.border]));
    const active=shot.p<.5?shot.cue:shot.next,accent=active.borderStyle==='carnation'&&frameRole.horizontal&&py>0?r.ink:r.border;
    if(!structural)return motifRole(a,b,frameRole.along,frameRole.depth,shot.p)==='ground'?r.ground:accent;
    // The motif itself slides along the surviving rail. Style changes are
    // locally phased along the perimeter rather than a complete repaint.
    const flow=.90*Math.sin(t/1700+frameRole.along*.055),step=Math.floor(flow),fraction=flow-step;
    const from=(x,y)=>Number(motifRole((i,j)=>a(i+step,j),(i,j)=>a(i+step+1,j),x,y,fraction)!=='ground');
    const to=(x,y)=>Number(motifRole((i,j)=>b(i+step,j),(i,j)=>b(i+step+1,j),x,y,fraction)!=='ground');
    return motifRole(from,to,frameRole.along,frameRole.depth,travellingProgress(shot.p,frameRole.along,frameRole.depth))==='ground'?r.ground:accent;
  }
  shot.part=3;
  let a=designFor(shot.cue,designs,shot.botanicalReadyFrom),b=designFor(shot.next,designs,shot.botanicalReadyTo);
  if(structural){
    if(!shot.fieldSamplers){
      const keys=['ground','ink','border','field'];
      const f=fieldSampler(shot.cue,designs,shot.age,shot.botanicalReadyFrom);
      // Start the incoming chart at its next age zero. Preserve field yarn
      // weights individually, so switching layout can't recolor the whole cloth.
      const g=shot.cue===shot.next?f:fieldSampler(shot.next,designs,0,shot.botanicalReadyTo);
      const mapped=(sampler,cue)=>{
        const cache=new Map();
        return (x,y)=>{const key=x+65536*y;
          if(!cache.has(key))cache.set(key,keys.indexOf(fieldYarnRole(cue,stitchRole(sampler(x,y)),r)));
          return cache.get(key);
        };
      };
      const fA=shot.entrySource?(x,y)=>keys.indexOf(shot.entrySource(x,y)):mapped(f,shot.cue),fB=shot.cue===shot.next?fA:mapped(g,shot.next);
      shot.fieldSamplers=[fA,fB];
    }
    [a,b]=shot.fieldSamplers;
  }
  const fieldProgress=shot.entrySource?clamp((shot.p-.16)/.84,0,1):shot.p;
  const role=motifRole(a,b,mx,my,structural?travellingProgress(fieldProgress,mx,my):shot.p);
  const readable=shot.readableRoles||(shot.readableRoles=Object.fromEntries(Object.keys(r).map(k=>[k,k==='ground'||contrastYarn(r[k],r.ground)>=3?k:'ink'])));
  const active=shot.p<.5?shot.cue:shot.next;
  let visibleRole=structural?role:fieldYarnRole(active,role,r);
  if(active.fieldTreatment==='diagonal'&&active.period?.x&&active.period?.y&&role!=='ground'){
    const band=((Math.floor(mx/active.period.x)+Math.floor(my/active.period.y))%4+4)%4;
    if(band>=2&&readable.border==='border')visibleRole=visibleRole==='ink'?'border':active.horseVisible?'field':'ink';
  }
  const presence=shot.horsePresence??1,innerWeight=(shot.cue.innerFrame!==false?1:0)*(1-shot.p)+(shot.next.innerFrame!==false?1:0)*shot.p,medallion=presence>0&&innerWeight>.01?watchMedallion(shot,grid,media,pitch,px,py):null;
  let quiet=false,plantClear=medallion===null||medallion>3*pitch;
  for(const horse of watchHorseLayout(shot,grid)){
    const width=horse.size*min,height=width*media.height/media.width;
    // The planner's arrangement remains symmetric in a counted field;
    // the horse's whole body stays inside the inset frame.
    const cx=horse.x*grid.width,cy=horse.y*grid.height;
    const u=.5+(px-cx)/width,v=.5+(py-cy)/height;
    const horsePresence=horse.presence??shot.horsePresence??1;
    // A complete pattern can occupy the field without an invisible horse matte.
    // In/out grows from a coherent oval; preserve the true horse silhouette.
    const clearance=Math.abs(u-.5)<.68&&Math.abs(v-.5)<.78;
    if(horsePresence>0&&clearance)plantClear=false;
    if(horsePresence<=0)continue;
    // Keep the dense field away from legs and negative spaces in the small pose.
    if(active.layout==='miniature'&&!structural&&Math.hypot((u-.5)/.69,(v-.5)/.76)<1)quiet=true;
    // An unframed miniature uses the live one-stitch contrast guard in
    // watchHorseComposite, not an oversized solid matte that merges with
    // nearby repeated motifs and creates an amorphous blotch.
    const reveal=Math.min(.96,.18+.65*Math.hypot((u-.5)*1.25,(v-.5)*1.15));
    if(horsePresence<1&&horsePresence<reveal)continue;
    if(shot.skipHorseInk){
      // Keep the counted repeat in the immediate authentic silhouette
      // neighborhood; its existing foreground is a quieter fifth yarn,
      // not erased into a geometric matte. Distant field cells stay exact.
      continue;
    }
    const ink=sampleMask(media,frame,horse.mirror?1-u:u,v,Math.floor(media.width*pitch/width*.30));
    if(ink>=46&&!shot.skipHorseInk){
      const role=watchHorseInk(shot,media,frame,grid,s,pitch,designs);
      if(role)return r[role];
    }
    // If fitting is impossible, a close counted silhouette halo is safer than a clipped frame.
    const near=ink>14||localInkGuard(media,frame,horse.mirror?1-u:u,v,1.35*pitch/width,1.05*pitch/height)>44;
    const closeToInk=(shot.closeRoles||(shot.closeRoles=Object.fromEntries(Object.keys(r).map(k=>[k,Math.abs(luminance(r[k])-luminance(r.ink))<82]))))[visibleRole];
    if(!shot.skipHorseInk&&near&&closeToInk)quiet=true;
  }
  // Lay the quiet ground before the horse emerges; a continuous narrow rail
  // follows once present. Horse ink above this branch remains the strongest yarn.
  // Alternating counted ornament compartments, or a central floral
  // cartouche in a cardinal group. Neither ornament can enter a horse box.
  if(presence>.72){
    const plan=shot.layoutCue||shot.cue,ornament=designs[plan.ornamentChart];
    if(ornament){
      for(const item of shot.ornaments||[]){
        if((item.presence??1)<.35)continue;
        const x=Math.abs(px-item.x*grid.width),y=Math.abs(py-item.y*grid.height),hw=item.size*min*.43,hh=item.size*min*.43*media.height/media.width;
        if(x<=hw&&y<=hh&&ornament(Math.round((px-item.x*grid.width)/pitch),Math.round((py-item.y*grid.height)/(.75*pitch)),0))return r.ink;
      }
      if(plan.horseLayout?.arrangement==='cardinal'&&shot.medallions?.a?.length===4){
        const space=Math.min(...shot.medallions.a.map(f=>Math.hypot(Math.max(0,Math.abs(f.cx)-f.rx-(f.shape==='paisley'?.2*f.rx:0)),Math.max(0,Math.abs(f.cy)-f.ry))))-4*pitch;
        const dist=Math.hypot(px,py),radius=Math.min(space,7*pitch);
        if(radius>=3*pitch&&dist<=radius){const x=px/radius,y=py/radius,L=plan.centralFlower==='lotus'?((x*x+(y+.24)**2*2.7<.46)||((Math.abs(x)-.46)**2*5+(y+.03)**2*2.8<.55)||(Math.abs(y-.50)<.13&&Math.abs(x)<.63)||(Math.abs(x)<.13&&y>.45&&y<.85)):designs[plan.centralFlower]?.(mx,my,0);if(dist>=radius-pitch||L)return r[readable.border];return r.ground;}
      }
    }
  }
  // Bounded optional outer ornaments: actual chart motifs in clear, evenly
  // spaced satellites/corners, or a second nested rail with a real gutter.
  if(presence>.72&&shot.horses.length===1&&!shot.ornaments?.length){
    const c=shot.layoutCue||shot.cue,chart=designs[c.ornamentChart],shape=c.fieldTreatment;
    if(chart&&['orbit','corners','nested'].includes(shape)){
      if(!shot.fieldDecoration){
        const fs=shot.medallions?.a||[],f=fs[0];let satellites=[],outer=null;
        if(f&&shape==='orbit'){
          const rad=4.5*pitch,R=Math.min(grid.width,grid.height)/2-14*pitch-rad;
          satellites=Array.from({length:8},(_,i)=>({x:R*Math.cos(i*Math.PI/4),y:R*Math.sin(i*Math.PI/4),rad}));
          if(satellites.some(o=>Math.abs(o.x)+o.rad>grid.width/2-11*pitch||Math.abs(o.y)+o.rad>grid.height/2-11*pitch||medallionDistance(f,o.x,o.y,pitch)<o.rad+4*pitch)||satellites.some((a,i)=>satellites.slice(0,i).some(b=>Math.hypot(a.x-b.x,a.y-b.y)<a.rad+b.rad+3*pitch)))satellites=[];
        }
        if(f&&shape==='corners'){
          const rad=7*pitch,x=grid.width/2-11*pitch,y=grid.height/2-11*pitch;
          satellites=[{x,y,rad},{x:-x,y,rad},{x,y:-y,rad},{x:-x,y:-y,rad}];
          if(satellites.some(o=>medallionDistance(f,o.x,o.y,pitch)<o.rad+4*pitch))satellites=[];
        }
        if(f&&shape==='nested'){
          const h=shot.horses[0],expanded={...h,size:h.size+.10};
          for(const type of ['quatrefoil','lozenge']){
            const q=fitWatchMedallions([expanded],grid,media,pitch,type)[0];
            if(q?.shape===type&&[-1,1].every(x=>[-1,1].every(y=>medallionDistance(q,f.cx+x*f.rx,f.cy+y*f.ry,pitch)<=-3*pitch))){outer=q;break;}
          }
        }
        shot.fieldDecoration={satellites,outer};
      }
      const {satellites,outer}=shot.fieldDecoration,decoration=shot.p<.5?1-ease(shot.p*2):ease((shot.p-.5)*2);
      for(const o of satellites){const dist=Math.hypot(px-o.x,py-o.y),rad=o.rad*decoration;if(rad>=pitch&&dist<=rad){const hit=chart(Math.round((px-o.x)/pitch),Math.round((py-o.y)/(.75*pitch)),0);return dist>=rad-pitch||hit?r[readable.border]:r.ground;}}
      if(decoration>.65&&outer&&medallion!==null&&medallion>3*pitch){const dist=medallionDistance(outer,px,py,pitch);if(Math.abs(dist)<=.7*pitch)return r[readable.border];}
    }
  }
  if(structural){
    // A new frame begins around an already readable horse, then travels
    // outward from its actual fitted centre. Never clear an empty future box.
    const w=presence*innerWeight;
    if(medallion!==null&&w>.30){
      const frames=[...(shot.medallions?.a||[]),...(shot.medallions?.b||[])];
      const radius=Math.max(pitch,...frames.map(f=>Math.min(f.rx,f.ry)));
      // From an unframed cue, the actual counted contour grows from its
      // centre. At admission the offset exceeds its inradius, so no sudden
      // giant outline or empty rectangle can appear in a single frame.
      const growth=ease((w-.30)/.70),offset=(1-growth)*(radius+pitch),edge=medallion+offset;
      if(watchRail(shot,grid,media,pitch,px,py,edge,offset))return r[readable.border];
      if(edge<=0)return r.ground;
    }
  }else{
    if(presence>.72&&innerWeight>.52&&watchRail(shot,grid,media,pitch,px,py,medallion))return r[readable.border];
    if(medallion!==null&&medallion<=0){
      const onset=.10+.62*(1-clamp(-medallion/(min*.20),0,1));
      if(presence*innerWeight>=onset)return r.ground;
    }
  }
  if(quiet)return r.ground;
  const plant=plantClear?botanicalRole(shot,grid,px,py,pitch):0;
  // A symbol occupies a reserved neutral center; choose actual chart cells, not a new image.
  const sc=shot.p<.5?shot.cue:shot.next,sw=shot.p<.5?1-ease(shot.p*2):ease((shot.p-.5)*2);
  if(shot.interiorReady===undefined){
    const chart=shot.botanicalCharts?.get(botanicalKey(sc.botany)),ready=sc===shot.cue?shot.botanicalReadyFrom:shot.botanicalReadyTo;
    // Also require the current projected horses to have left before growing
    // the central rooted study, including all transition poses.
    shot.interiorReady=!!ready&&shot.botanicalActiveClear!==false&&!shot.horses.length&&botanicalInteriorReady(chart,sc,grid,pitch);
    shot.interiorChart=shot.interiorReady?chart.interior:null;
  }
  if(shot.interiorReady&&plantClear&&!plant){
    const mark=botanicalInteriorRole(shot.interiorChart,grid,px,py,pitch,sw);
    if(mark)shot.part=5;
    if(mark)return r[mark===1?'border':mark===2?'ink':'field'];
  }
  if(!shot.interiorReady&&!plant&&plantClear&&sc.symbol&&sw>0&&Math.hypot(px,py)<min*.34){
    const mark=centralSymbolRole(sc.symbol,designs,px,py,min,shot.age,sw);
    if(mark)return r[mark===1?'ink':mark===2?'border':'field'];
    if(sc.innerFrame&&!sc.botany&&sw>.15){
      const scale=(.16+.095*ease(sw))*min;
      const f={shape:sc.frameShape,cx:0,cy:0,rx:scale,ry:scale};
      const dist=medallionDistance(f,px,py,pitch);
      if(dist<=0&&dist>=-pitch*1.15)return r[readable.border];
      if(dist<0)return r.ground;
    }
    if(Math.hypot(px,py)<min*.18*sw)return r.ground;
  }
  // Reserve the strongest yarn for the horse; Botanical foliage/wood/fruit
  // reuse the same weighted palette, never independent plant colors.
  shot.part=plant?4:1;
  shot.stem=plant>=3;
  if(plant===-1)return r.ground;
  if(plant===4)return r.ink;
  if(plant===5)return r.border!==r.ink?r.border:r.field;
  if(plant)return plant===1?r.border:plant===2?r.ink:(Math.abs(luminance(r.field)-luminance(r.ground))>=44?r.field:r.border);
  return r[visibleRole];
}
