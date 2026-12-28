// Local scarf motifs. Never attach source SVG markup or source images to the page.
const SVG_NS='http://www.w3.org/2000/svg', MAX_PNG=8*1024*1024, MAX_SVG=256*1024;
const numberRE=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const numericTokens=/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi;
const bad=()=>{throw Error('unsupported or unsafe SVG; use a plain SVG or PNG')};
function safeNumber(v,limit=1e6){
 if(!numberRE.test(v)||!Number.isFinite(+v)||Math.abs(+v)>limit)bad();
 return +v
}
function numbers(v){
 const a=v.trim().split(/[\s,]+/);
 if(!a.length||a.length>4096)bad();
 return a.map(x=>safeNumber(x))
}
function dimensions(w,h){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w>4096||h>4096||w*h>16777216)throw Error('image dimensions must be 1–4096 pixels');
 const scale=Math.min(1,512/Math.max(w,h));
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
export function pngDimensions(buf){
 if(buf.byteLength<45||buf.byteLength>MAX_PNG)throw Error('PNG is empty or too large (8 MB max)');
 const v=new DataView(buf),sig=[137,80,78,71,13,10,26,10];
 if(sig.some((x,i)=>v.getUint8(i)!==x)||v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)throw Error('invalid PNG');
 const w=v.getUint32(16),h=v.getUint32(20);dimensions(w,h);
 let p=8,ended=false,seenData=false,seenHeader=false;
 while(p+12<=buf.byteLength){
  const len=v.getUint32(p),tag=v.getUint32(p+4),end=p+12+len;
  if(end>buf.byteLength||tag===0x6163544c||tag===0x6663544c||tag===0x66644154)throw Error('invalid or animated PNG');
  if(tag===0x49484452){if(seenHeader||p!==8||len!==13)throw Error('invalid PNG');seenHeader=true}
  if(tag===0x49444154)seenData=true;
  p=end;
  if(tag===0x49454e44){ended=len===0&&p===buf.byteLength;break}
 }
 if(!ended||!seenData)throw Error('incomplete PNG');
 return [w,h]
}
const common=new Set('fill stroke fill-rule clip-rule fill-opacity stroke-opacity opacity stroke-width stroke-linecap stroke-linejoin stroke-miterlimit transform'.split(' '));
const geometry={g:[],path:['d'],rect:['x','y','width','height','rx','ry'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],line:['x1','x2','y1','y2'],polygon:['points'],polyline:['points']};
const paint=/^(?:none|currentColor|transparent|black|white|red|green|blue|yellow|orange|purple|gray|grey|brown|pink|navy|teal|maroon|olive|lime|aqua|fuchsia|silver|cyan|magenta|#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8})$/i;
function safeAttr(k,v){
 if(v.length>32768||/[<>&"']/g.test(v))bad();
 if(k==='fill'||k==='stroke'){if(!paint.test(v))bad();return v}
 if(k==='opacity'||k.endsWith('-opacity')){const n=safeNumber(v,1);if(n<0)bad();return v}
 if(k==='fill-rule'||k==='clip-rule'){if(!/^(nonzero|evenodd)$/.test(v))bad();return v}
 if(k==='stroke-linecap'){if(!/^(butt|round|square)$/.test(v))bad();return v}
 if(k==='stroke-linejoin'){if(!/^(miter|round|bevel)$/.test(v))bad();return v}
 if(k==='d'){
  if(!/^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9.,+\s-]*$/.test(v))bad();
  const a=v.match(numericTokens)||[];if(!a.length||a.length>4096)bad();a.forEach(x=>safeNumber(x));return v
 }
 if(k==='points'){const a=numbers(v);if(a.length<4||a.length%2)bad();return v}
 if(k==='transform'){
  const a=v.match(/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([+\-0-9.eE,\s]+\)/g)||[];
  if(!a.length||a.length>8||v.replace(/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([+\-0-9.eE,\s]+\)/g,'').trim())bad();
  for(const t of a){const name=t.slice(0,t.indexOf('(')).trim(),n=numbers(t.slice(t.indexOf('(')+1,-1));
   if(!({matrix:[6],translate:[1,2],scale:[1,2],rotate:[1,3],skewX:[1],skewY:[1]}[name]).includes(n.length))bad();
   if(n.some(x=>Math.abs(x)>4096))bad()
  }return a.join(' ')
 }
 const n=safeNumber(v);
 if((['width','height','r','rx','ry','stroke-width','stroke-miterlimit'].includes(k))&&n<0)bad();
 return v
}
// Parse inert XML only after eliminating entities, DTDs, PIs and control characters.
// Reconstruct the allowlisted geometry, never serialize the input DOM.
export function sanitizeSvg(source,parser=new DOMParser()){
 if(typeof source!=='string'||source.length>MAX_SVG)bad();
 const s=source.replace(/^\uFEFF/,'').replace(/^\s*<\?xml\s+version=["']1\.[01]["'](?:\s+encoding=["']UTF-8["'])?(?:\s+standalone=["'](?:yes|no)["'])?\s*\?>/i,'').trim();
 if(!s||/[&]|<!|<\?|[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s))bad();
 const doc=parser.parseFromString(s,'image/svg+xml'),root=doc.documentElement;
 if(doc.getElementsByTagName('parsererror').length||!root||root.localName!=='svg'||root.namespaceURI!==SVG_NS||root.prefix)bad();
 if([...doc.childNodes].some(x=>x!==root&&(x.nodeType!==3||x.textContent.trim())))bad();
 const vb=root.getAttribute('viewBox');
 const px=v=>safeNumber((v||'').replace(/px$/,''));
 const view=vb?numbers(vb):[0,0,px(root.getAttribute('width')),px(root.getAttribute('height'))];
 if(view.length!==4)bad();
 const [x,y,w,h]=view,[width,height]=dimensions(w,h);
 let nodes=0,shapes=0;
 function attributes(el,allowed){
  let out='';
  if(el.attributes.length>24)bad();
  for(const a of el.attributes){
   if(el===root&&a.name==='xmlns'&&a.value===SVG_NS)continue;
   if(a.namespaceURI||a.prefix)bad();
   if(el===root&&['width','height','viewBox'].includes(a.name)){
    if(a.name!=='viewBox')dimensions(px(a.value),1);
    continue
   }
   if(a.name==='id'&&/^[A-Za-z_][A-Za-z0-9_.:-]{0,80}$/.test(a.value))continue;
   if(!allowed.has(a.name)&&!common.has(a.name))bad();
   out+=' '+a.name+'="'+safeAttr(a.name,a.value)+'"'
  }return out
 }
 function child(node,depth){
  if(node.nodeType===3&&!node.textContent.trim())return '';
  if(node.nodeType!==1||node.namespaceURI!==SVG_NS||node.prefix||!Object.hasOwn(geometry,node.localName)||depth>16||++nodes>512)bad();
  const name=node.localName;if(name!=='g')shapes++;
  const attrs=attributes(node,new Set(geometry[name]));
  const children=[...node.childNodes].map(n=>child(n,depth+1)).join('');
  if(name!=='g'&&children)bad();
  return '<'+name+attrs+'>'+children+'</'+name+'>'
 }
 const attrs=attributes(root,new Set());
 const content=[...root.childNodes].map(n=>child(n,1)).join('');
 if(!shapes)bad();
 return {width,height,svg:'<svg xmlns="'+SVG_NS+'" width="'+width+'" height="'+height+'" viewBox="'+[x,y,w,h].join(' ')+'"'+attrs+'>'+content+'</svg>'}
}
export async function loadMotif(file){
 if(!file||!file.size||file.size>MAX_PNG)throw Error('choose a PNG (8 MB max) or SVG (256 KB max)');
 const buffer=await file.arrayBuffer();
 let blob,sourceWidth,sourceHeight;
 const sig=new Uint8Array(buffer);
 if(sig[0]===137&&sig[1]===80){
  [sourceWidth,sourceHeight]=pngDimensions(buffer);blob=new Blob([buffer],{type:'image/png'})
 }else{
  if(buffer.byteLength>MAX_SVG)throw Error('SVG is too large (256 KB max)');
  const clean=sanitizeSvg(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
  sourceWidth=clean.width;sourceHeight=clean.height;blob=new Blob([clean.svg],{type:'image/svg+xml'})
 }
 const url=URL.createObjectURL(blob),image=new Image();
 let timer;
 try{
  await new Promise((resolve,reject)=>{
   image.onload=resolve;image.onerror=()=>reject(Error('image could not be decoded'));
   timer=setTimeout(()=>reject(Error('image decode timed out')),8000);image.src=url
  });
  if(image.naturalWidth!==sourceWidth||image.naturalHeight!==sourceHeight)throw Error('unexpected image dimensions');
  const [w,h]=dimensions(sourceWidth,sourceHeight);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);
  const raw=ctx.getImageData(0,0,w,h).data;
  let min=255,max=0;const tone=new Uint8Array(w*h),alpha=new Uint8Array(w*h);
  for(let i=0;i<tone.length;i++){
   const p=4*i,t=Math.round(.299*raw[p]+.587*raw[p+1]+.114*raw[p+2]);
   tone[i]=t;alpha[i]=raw[p+3];
   if(alpha[i]>=128){min=Math.min(min,t);max=Math.max(max,t)}
  }
  if(max<min)throw Error('image has no visible artwork');
  return {w,h,tone,alpha,min,max}
 }finally{clearTimeout(timer);image.onload=image.onerror=null;image.removeAttribute('src');URL.revokeObjectURL(url)}
}
// One chart cell per stitch. Preserve aspect and transparent background; use
// the active yarns rather than introducing new colors or image overlays.
export function motifCell(m,x,y,left,top,width,height,n,mirror=false){
 if(!m||width<=0||height<=0)return -1;
 const scale=Math.min(width/m.w,height/m.h),w=m.w*scale,h=m.h*scale;
 let u=(x+.5-left-(width-w)/2)/scale,v=(y+.5-top-(height-h)/2)/scale;
 if(u<0||u>=m.w||v<0||v>=m.h)return -1;
 u=Math.floor(u);if(mirror)u=m.w-1-u;
 const i=Math.floor(v)*m.w+u;if(m.alpha[i]<128)return -1;
 if(m.max-m.min<18)return 1;
 const q=Math.round((m.tone[i]-m.min)/(m.max-m.min)*(n-1));
 // Dark motif: text yarn. Lightest background: base yarn.
 return q===0?1:q===n-1?0:q+1
}
