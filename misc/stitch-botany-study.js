/* General Botanical counted charts: actual same-origin SVG geometry,
   sampled offscreen into finite yarn-role grids, never overlaid on Stitch. */
import {createBotanyEngine} from './botany-engine.js?v=watch21-botany1';
export const BOTANY_CHOICES={
 species:[['random','mixed plants'],['holly','holly'],['hazel','hazel'],['ivy','ivy'],['hawthorn','hawthorn'],['oak','oak'],['dogrose','dog rose'],['honeysuckle','honeysuckle'],['bramble','bramble'],['fern','fern'],['acanthus','acanthus'],['hybrid','ornamental hybrid']],
 leafForm:[['traced','traced leaves'],['traced-growth','traced growth'],['traced-clusters','clustered growth (study)'],['previous','previous']],
 pattern:[['random','surprise'],['single','upright'],['crescent','paired'],['diagonal','diagonal'],['radiating','radiating'],['meander','wandering'],['cluster','thicket']],
 geometry:[['random','surprise'],['ogee','ogee'],['gothic-pointed','pointed arch'],['gothic-quatrefoil','quatrefoil'],['gothic-radial','radial tracery'],['anglo-lozenge','lozenge'],['anglo-fret','stepped fret'],['celtic-triskele','triskele'],['celtic-double-spiral','double spiral'],['celtic-scroll','scrollwork'],['insular-vesica','vesica'],['roundel','roundel']],
 season:[['spring','spring'],['summer','summer'],['autumn','autumn'],['winter','winter']]
};
export const BOTANY_DEFAULT={species:'oak',leafForm:'traced',pattern:'crescent',geometry:'ogee',season:'summer',conform:78,ornament:60,foliage:85,finishLevel:52,bloom:65,curl:50,seed:20261104};
const range={conform:[0,100],ornament:[0,100],foliage:[10,100],finishLevel:[0,100],bloom:[0,100],curl:[0,100]};
export function verifiedSettings(input){const s={...BOTANY_DEFAULT};for(const [key,options] of Object.entries(BOTANY_CHOICES)){if(options.some(([v])=>v===input[key]))s[key]=input[key];}
 for(const [key,[lo,hi]] of Object.entries(range)){const n=Number(input[key]);if(Number.isFinite(n))s[key]=Math.round(Math.max(lo,Math.min(hi,n)));}
 if(Number.isFinite(+input.seed))s.seed=(+input.seed>>>0)||1;
 // Source ink is intentionally replaced by the active Stitch yarn palette.
 // The same Botany art settings and print warp still enter the engine.
 let pathSets=input.placement==='trained-perimeter'?(input.plantCount===2?[
   [{x:360,y:866},{x:175,y:866},{x:123,y:770},{x:123,y:247},{x:178,y:134},{x:370,y:134}],
   [{x:490,y:866},{x:675,y:866},{x:727,y:770},{x:727,y:247},{x:672,y:134},{x:480,y:134}]
 ]:[
   [{x:382,y:875},{x:182,y:875},{x:116,y:777},{x:116,y:238},{x:182,y:126},{x:668,y:126},{x:734,y:238},{x:734,y:777},{x:668,y:875},{x:468,y:875}]
 ]):[];
 if(input.placement==='trained-perimeter'&&input.routeStyle==='asymmetric'&&input.plantCount===1)pathSets=[[{x:474,y:890},{x:234,y:875},{x:125,y:762},{x:106,y:379},{x:175,y:172},{x:375,y:117},{x:625,y:153},{x:735,y:315},{x:714,y:625}]];
 if(input.placement==='trained-perimeter'&&input.routeStyle==='tree'&&input.plantCount===1)pathSets=[[{x:390,y:872},{x:425,y:738},{x:390,y:590},{x:435,y:436},{x:405,y:263},{x:465,y:143}]];
 const isWeave=input.placement==='trained-perimeter'&&input.routeStyle==='weave'&&(input.weaveStem===0||input.weaveStem===1);
 if(isWeave){const phase=input.weaveStem*Math.PI;pathSets=[Array.from({length:65},(_,i)=>{const a=Math.PI*.56+Math.PI*1.88*i/64,o=48*Math.sin(3*a+phase);return {x:425+(297+o)*Math.cos(a),y:500+(365+o)*Math.sin(a)};})];s.foliage=36;s.bloom=20;s.ornament=20;}
 const turn=input.routeStyle==='tree'||input.routeStyle==='asymmetric'?0:Number(input.pathVariant)||0;
 const rotated=pathSets.map(path=>path.map(p=>{let x=(p.x-425)/850,y=(p.y-500)/1000;for(let i=0;i<turn%4;i++)[x,y]=[-y,x];return {x:425+x*850,y:500+y*1000};}));
 return {...s,palette:'future',detail:88,pigment:68,wear:0,spread:0,registration:0,printWarp:s.finishLevel*.0086,distortion:31,bleed:false,transparent:true,guideOverlay:false,drawnPaths:rotated};
}
export function botanicalSVG(input){const engine=createBotanyEngine(),settings=verifiedSettings(input),svg=engine.render(settings);
 if(typeof svg!=='string'||svg.length>9000000||!svg.includes('id="botanical-plants"'))throw Error('Botanical geometry unavailable');
 return {svg,settings};
}
const roleColor=['','#f00','#00f','#0f0'];
export function botanicalStroke(width,sourceCell,role){
 // One thin counted yarn is the lower limit for actual open source stems.
 // Closed leaf and fruit silhouettes retain their exact outline geometry.
 const min=sourceCell*(role===3?.48:.21);
 return Math.max(width,min);
}
function semanticSVG(svg,sourceCell=0){
 const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('Invalid botanical artwork');
 for(const el of root.querySelectorAll('#artwork-layers path,#artwork-layers circle,#artwork-layers ellipse,#artwork-layers polygon,#artwork-layers rect,#artwork-layers line,#artwork-layers polyline')){
   if(el.closest('defs'))continue;
   const role=el.closest('.life-final,#foreground-organs')?2:el.closest('.growth-leaf')?1:3;
   if(el.getAttribute('fill')==='url(#micro-grain)'){el.remove();continue;}
   if(el.hasAttribute('fill')&&el.getAttribute('fill')!=='none')el.setAttribute('fill',roleColor[role]);
   if(el.hasAttribute('stroke')&&el.getAttribute('stroke')!=='none'){
     el.setAttribute('stroke',roleColor[role]);
     // Preserve the actual existing open paths, not drawn-in connectors.
     // A tiny stem must survive sampling even when it crosses a cell corner.
     const width=Number(el.getAttribute('stroke-width'));
     if(sourceCell>0&&el.getAttribute('fill')==='none'&&Number.isFinite(width)&&width>0){
       el.setAttribute('stroke-width',String(botanicalStroke(width,sourceCell,role)));
       el.setAttribute('stroke-linecap','round');el.setAttribute('stroke-linejoin','round');
     }
   }
 }
 return new XMLSerializer().serializeToString(root);
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function quantifyGrid(rgba,width,height,ss=4){
 if(rgba.length!==width*height*ss*ss*4)throw Error('Image data size mismatch');
 const data=new Uint8Array(width*height),counts=[0,0,0,0],W=width*ss;
 const support=new Uint8Array(width*height),woodSupport=new Float32Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const votes=[0,0,0,0];let total=0;
   for(let j=0;j<ss;j++)for(let i=0;i<ss;i++){
     const p=((y*ss+j)*W+x*ss+i)*4,a=rgba[p+3]/255;if(a<.06)continue;
     total+=a;
     // Semantic red=foliage, blue=reproductive organ, green=wood.
     votes[1]+=rgba[p]*a;votes[2]+=rgba[p+2]*a;votes[3]+=rgba[p+1]*a;
   }
   const i=y*width+x,best=Math.max(votes[1],votes[2],votes[3]),role=best>0?votes.indexOf(best):0;
   const fraction=total/(ss*ss);woodSupport[i]=votes[3]/(255*ss*ss);
   // Low coverage is retained only for real woody ink, not faint decorative
   // texture or isolated foliage. All selected cells retain source support.
   if(fraction>=.15||(role===3&&woodSupport[i]>=.07))data[i]=role;
   if(fraction>=.022&&role===3&&woodSupport[i]>=.022)support[i]=3;
 }
 // Discard isolated single counted flecks only when they have no neighboring
 // yarn at all. Multiple separate architectural plants remain independent.
 // Recover a one-cell gap only where the original stem raster actually has
 // woody ink AND there are two neighboring yarns on opposite sides. A
 // second pass is intentionally forbidden: do not fabricate long bridges.
 const initial=data.slice();let recovered=0;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   const i=y*width+x;if(initial[i]||!support[i])continue;
   for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]])if(initial[(y+dy)*width+x+dx]&&initial[(y-dy)*width+x-dx]){data[i]=3;recovered++;break;}
 }
 let discarded=0;const src=data.slice();
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;if(!src[i])continue;let near=false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;if(x+a>=0&&x+a<width&&y+b>=0&&y+b<height&&src[(y+b)*width+x+a])near=true;}if(!near){data[i]=0;discarded++;}}
 for(const v of data)counts[v]++;
 if(counts[1]+counts[2]+counts[3]<18)throw Error('Botanical chart is too sparse for this stitch scale');
 return {data,width,height,counts,discarded,recovered};
}
export async function createBotanicalStudy(input,{width=112,height=96,fieldWidth=90,fieldHeight=76}={}){
 const {svg,settings}=botanicalSVG(input);
 let src,fit;const ss=4;
 const render=async(source)=>{
   const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
   try{
     const img=new Image();img.src=url;await img.decode();
     if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>4000||img.naturalHeight>4000)throw Error('Botanical dimensions invalid');
     const scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
     const c=canvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)));
     c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,c.width,c.height);
     return {c,scale};
   }finally{URL.revokeObjectURL(url);}
 };
 const bounds=c=>{
   const rgba=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
   let x0=c.width,y0=c.height,x1=-1,y1=-1;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
   if(x1<x0)throw Error('Empty botanical artwork');
   return {x0,y0,sw:x1-x0+1,sh:y1-y0+1};
 };
 try{
   const original=await render(semanticSVG(svg));src=original.c;
   const whole=input.routeStyle==='weave'&&(input.weaveStem===0||input.weaveStem===1);
   const crop=c=>whole?{x0:0,y0:0,sw:c.width,sh:c.height}:bounds(c);
   const a=crop(src),fw=Math.min(width-6,fieldWidth),fh=Math.min(height-6,fieldHeight);
   const ratio=Math.min(fw/a.sw,fh*.75/a.sh),sourceCell=1/(ratio*original.scale);
   src.width=src.height=1;
   // Resample the same source, with only true open strokes strengthened
   // to a fraction of the actual counted stitch width.
   const reinforced=await render(semanticSVG(svg,sourceCell));src=reinforced.c;
   const {x0,y0,sw,sh}=crop(src),fitRatio=Math.min(fw/sw,fh*.75/sh);
   fit=canvas(width*ss,height*ss);const g=fit.getContext('2d',{willReadFrequently:true});
   const w=sw*fitRatio*ss,h=sh*fitRatio*ss/.75;
   g.drawImage(src,x0,y0,sw,sh,(fit.width-w)/2,(fit.height-h)/2,w,h);
   const chart=quantifyGrid(g.getImageData(0,0,fit.width,fit.height).data,width,height,ss);
   const mod=(n,m)=>((n%m)+m)%m;
   const sample=(x,y,t=0)=>{const row=mod(Math.floor(y)+Math.floor(height/2),height),shift=Math.round(1.8*Math.sin(Math.PI*row/(height-1))*(1-row/(height-1))*Math.sin(t*2*Math.PI/18));return chart.data[row*width+mod(Math.floor(x)+Math.floor(width/2)-shift,width)];};
   return {...chart,seed:settings.seed,settings,sample};
 }finally{if(src)src.width=src.height=1;if(fit)fit.width=fit.height=1;}
}
export function randomBotanicalSettings(settings,seed,rng=Math.random){
 const choose=a=>a[Math.floor(rng()*a.length)],high=rng()<.8;
 const species=choose(BOTANY_CHOICES.species.map(x=>x[0]).filter(v=>v!==settings.species));
 const geometry=choose(BOTANY_CHOICES.geometry.filter(([v])=>!high||v!=='random'))[0];
 const growth=high?choose(['crescent','radiating','meander','cluster']):choose(BOTANY_CHOICES.pattern)[0];
 const conform=high?65+Math.floor(rng()*36):Math.floor(rng()*65);
 return {...settings,species,geometry,pattern:growth,season:choose(BOTANY_CHOICES.season)[0],conform,seed};
}
export function makeBotanicalControls(update,randomize){
 const box=document.createElement('div');box.hidden=true;box.id='knit-botanical-controls';box.className='knit-botanical-mode';box.setAttribute('aria-label','Botanical settings');
 const state={...BOTANY_DEFAULT},fields=new Map();
 const advanced=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div');
 summary.textContent='plant settings';grid.className='knit-controls';advanced.append(summary,grid);
 const add=(label,key,input)=>{const row=document.createElement('div');row.className='knit-field';const l=document.createElement('label');l.textContent=label;input.id='knit-botanical-'+key;l.htmlFor=input.id;input.setAttribute('aria-label',label);row.append(l,input);grid.append(row);fields.set(key,input);};
 for(const [key,choices] of Object.entries(BOTANY_CHOICES)){
   const select=document.createElement('select');for(const [value,label] of choices)select.append(new Option(label,value));select.value=state[key];
   add(({species:'plant',leafForm:'oak / holly form',pattern:'growth',geometry:'shape',season:'season'})[key],key,select);
 }
 for(const [key,[min,max]] of Object.entries(range)){if(key==='finishLevel')continue;const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.value=state[key];add(({conform:'follow shape',ornament:'ornament',foliage:'foliage',finishLevel:'ink wear',bloom:'bloom',curl:'curl'})[key],key,input);}
 const seed=document.createElement('input');seed.type='number';seed.min='1';seed.max='4294967295';seed.value=state.seed;add('seed','seed',seed);
 for(const [key,node] of fields)node.onchange=()=>{state[key]=node.type==='range'||node.type==='number'?Number(node.value):node.value;update({...state});};
 const button=document.createElement('button');button.type='button';button.textContent='randomize botanical';button.onclick=()=>{randomize({...state});};const action=document.createElement('div');action.className='knit-field';action.append(button);box.append(action);
 const status=document.createElement('span');status.setAttribute('role','status');box.append(status,advanced);
 return {box,state,fields,status,set(next){Object.assign(state,next);for(const [key,node] of fields)node.value=String(state[key]);}};
}

/* Two real trained stem rasters, registered to exactly the same full chart.
   Only wood-on-wood intersections can weave; any leaf/fruit collision or
   merged long crossing fails closed to the separate-root composition. */
export function mergeTrainedWeave(a,b){
 if(!a||!b||a.width!==b.width||a.height!==b.height)return null;
 const {width,height}=a,cross=new Set(),data=new Uint8Array(width*height);
 for(let i=0;i<data.length;i++){const x=a.data[i],y=b.data[i];
   if(x&&y){if(x!==3||y!==3)return null;cross.add(i);}
   data[i]=x===3?4:y===3?5:x||y;
 }
 const groups=[];
 while(cross.size){const first=cross.values().next().value,stack=[first],group=[];cross.delete(first);
   while(stack.length){const i=stack.pop(),x=i%width,y=Math.floor(i/width);group.push(i);
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy,j=ny*width+nx;if(nx>=0&&nx<width&&ny>=0&&ny<height&&cross.delete(j))stack.push(j);}}
   if(group.length>18)return null;
   const x=group.reduce((n,i)=>n+i%width,0)/group.length-width/2,y=group.reduce((n,i)=>n+Math.floor(i/width),0)/group.length-height/2;
   groups.push({group,angle:Math.atan2(y,x)});
 }
 if(groups.length<2||groups.length>10)return null;
 groups.sort((a,b)=>a.angle-b.angle).forEach((g,i)=>g.group.forEach(j=>data[j]=i%2?4:5));
 return {width,height,data,crossings:groups.length};
}
