/* General Botanical counted charts: actual same-origin SVG geometry,
   sampled offscreen into finite yarn-role grids, never overlaid on Stitch. */
import {createBotanyEngine} from './botany-engine.js?v=shared1';
export const BOTANY_CHOICES={
 species:[['random','mixed plants'],['holly','holly'],['hazel','hazel'],['ivy','ivy'],['hawthorn','hawthorn'],['oak','oak'],['dogrose','dog rose'],['honeysuckle','honeysuckle'],['bramble','bramble'],['fern','fern'],['acanthus','acanthus'],['hybrid','ornamental hybrid']],
 leafForm:[['traced','traced leaves'],['traced-growth','traced growth'],['traced-clusters','clustered growth (study)'],['previous','previous']],
 pattern:[['random','surprise'],['single','upright'],['crescent','paired'],['diagonal','diagonal'],['radiating','radiating'],['meander','wandering'],['cluster','thicket']],
 geometry:[['random','surprise'],['ogee','ogee'],['gothic-pointed','pointed arch'],['gothic-quatrefoil','quatrefoil'],['gothic-radial','radial tracery'],['anglo-lozenge','lozenge'],['anglo-fret','stepped fret'],['celtic-triskele','triskele'],['celtic-double-spiral','double spiral'],['celtic-scroll','scrollwork'],['insular-vesica','vesica'],['roundel','roundel']],
 season:[['spring','spring'],['summer','summer'],['autumn','autumn'],['winter','winter']]
};
export const BOTANY_DEFAULT={species:'oak',leafForm:'traced',pattern:'single',geometry:'ogee',season:'summer',conform:22,ornament:60,foliage:75,finishLevel:52,bloom:65,curl:50,seed:20261104};
const range={conform:[0,100],ornament:[0,100],foliage:[10,100],finishLevel:[0,100],bloom:[0,100],curl:[0,100]};
export function verifiedSettings(input){const s={...BOTANY_DEFAULT};for(const [key,options] of Object.entries(BOTANY_CHOICES)){if(options.some(([v])=>v===input[key]))s[key]=input[key];}
 for(const [key,[lo,hi]] of Object.entries(range)){const n=Number(input[key]);if(Number.isFinite(n))s[key]=Math.round(Math.max(lo,Math.min(hi,n)));}
 if(Number.isFinite(+input.seed))s.seed=(+input.seed>>>0)||1;
 // Source ink is intentionally replaced by the active Stitch yarn palette.
 // The same Botany art settings and print warp still enter the engine.
 return {...s,palette:'future',detail:88,pigment:68,wear:0,spread:0,registration:0,printWarp:s.finishLevel*.0086,distortion:31,bleed:false,transparent:true,guideOverlay:false,drawnPaths:[]};
}
export function botanicalSVG(input){const engine=createBotanyEngine(),settings=verifiedSettings(input),svg=engine.render(settings);
 if(typeof svg!=='string'||svg.length>9000000||!svg.includes('id="botanical-plants"'))throw Error('Botanical geometry unavailable');
 return {svg,settings};
}
const roleColor=['','#f00','#00f','#0f0'];
function semanticSVG(svg){
 const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('Invalid botanical artwork');
 for(const el of root.querySelectorAll('#artwork-layers path,#artwork-layers circle,#artwork-layers ellipse,#artwork-layers polygon,#artwork-layers rect,#artwork-layers line,#artwork-layers polyline')){
   if(el.closest('defs'))continue;
   const role=el.closest('.life-final,#foreground-organs')?2:el.closest('.growth-leaf')?1:3;
   if(el.getAttribute('fill')==='url(#micro-grain)'){el.remove();continue;}
   if(el.hasAttribute('fill')&&el.getAttribute('fill')!=='none')el.setAttribute('fill',roleColor[role]);
   if(el.hasAttribute('stroke')&&el.getAttribute('stroke')!=='none')el.setAttribute('stroke',roleColor[role]);
 }
 return new XMLSerializer().serializeToString(root);
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function quantifyGrid(rgba,width,height,ss=4){
 if(rgba.length!==width*height*ss*ss*4)throw Error('Image data size mismatch');
 const data=new Uint8Array(width*height),counts=[0,0,0,0],W=width*ss;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const votes=[0,0,0,0];let total=0;
   for(let j=0;j<ss;j++)for(let i=0;i<ss;i++){
     const p=((y*ss+j)*W+x*ss+i)*4,a=rgba[p+3]/255;if(a<.06)continue;
     total+=a;
     // Semantic red=foliage, blue=reproductive organ, green=wood.
     votes[1]+=rgba[p]*a;votes[2]+=rgba[p+2]*a;votes[3]+=rgba[p+1]*a;
   }
   if(total>=ss*ss*.15){const best=Math.max(votes[1],votes[2],votes[3]);data[y*width+x]=best>0?votes.indexOf(best):0;}
 }
 // Discard isolated single counted flecks only when they have no neighboring
 // yarn at all. Multiple separate architectural plants remain independent.
 let discarded=0;const src=data.slice();
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;if(!src[i])continue;let near=false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;if(x+a>=0&&x+a<width&&y+b>=0&&y+b<height&&src[(y+b)*width+x+a])near=true;}if(!near){data[i]=0;discarded++;}}
 for(const v of data)counts[v]++;
 if(counts[1]+counts[2]+counts[3]<18)throw Error('Botanical chart is too sparse for this stitch scale');
 return {data,width,height,counts,discarded};
}
export async function createBotanicalStudy(input,{width=64,height=84}={}){
 const {svg,settings}=botanicalSVG(input),source=semanticSVG(svg);
 const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));let src,fit;
 try{
   const img=new Image();img.src=url;await img.decode();
   if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>4000||img.naturalHeight>4000)throw Error('Botanical dimensions invalid');
   const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
   src=canvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)));
   const ctx=src.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,src.width,src.height);
   const rgba=ctx.getImageData(0,0,src.width,src.height).data;let x0=src.width,y0=src.height,x1=-1,y1=-1;
   for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++)if(rgba[(y*src.width+x)*4+3]>32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
   if(x1<x0)throw Error('Empty botanical artwork');
   const sw=x1-x0+1,sh=y1-y0+1,ss=4,ratio=Math.min((width-6)/sw,(height-6)*.75/sh);
   fit=canvas(width*ss,height*ss);const g=fit.getContext('2d',{willReadFrequently:true});
   const w=sw*ratio*ss,h=sh*ratio*ss/.75;
   g.drawImage(src,x0,y0,sw,sh,(fit.width-w)/2,(fit.height-h)/2,w,h);
   const chart=quantifyGrid(g.getImageData(0,0,fit.width,fit.height).data,width,height,ss);
   const mod=(n,m)=>((n%m)+m)%m;
   const sample=(x,y,t=0)=>{const row=mod(Math.floor(y)+Math.floor(height/2),height),shift=Math.round(1.8*Math.sin(Math.PI*row/(height-1))*(1-row/(height-1))*Math.sin(t*2*Math.PI/18));return chart.data[row*width+mod(Math.floor(x)+Math.floor(width/2)-shift,width)];};
   return {...chart,seed:settings.seed,settings,sample};
 }finally{URL.revokeObjectURL(url);if(src)src.width=src.height=1;if(fit)fit.width=fit.height=1;}
}
export function makeBotanicalControls(update,randomize){
 const box=document.createElement('div');box.hidden=true;box.id='knit-botanical-controls';box.className='knit-controls';box.setAttribute('aria-label','Botanical settings');
 const state={...BOTANY_DEFAULT},fields=new Map();
 const add=(label,key,input)=>{const row=document.createElement('div');row.className='knit-field';const l=document.createElement('label');l.textContent=label;input.id='knit-botanical-'+key;l.htmlFor=input.id;input.setAttribute('aria-label',label);row.append(l,input);box.append(row);fields.set(key,input);};
 for(const [key,choices] of Object.entries(BOTANY_CHOICES)){
   const select=document.createElement('select');for(const [value,label] of choices)select.append(new Option(label,value));select.value=state[key];
   add(({species:'plant',leafForm:'oak / holly form',pattern:'growth',geometry:'shape',season:'season'})[key],key,select);
 }
 for(const [key,[min,max]] of Object.entries(range)){if(key==='finishLevel')continue;const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.value=state[key];add(({conform:'follow shape',ornament:'ornament',foliage:'foliage',finishLevel:'ink wear',bloom:'bloom',curl:'curl'})[key],key,input);}
 const seed=document.createElement('input');seed.type='number';seed.min='1';seed.max='4294967295';seed.value=state.seed;add('seed','seed',seed);
 for(const [key,node] of fields)node.onchange=()=>{state[key]=node.type==='range'||node.type==='number'?Number(node.value):node.value;update({...state});};
 const button=document.createElement('button');button.type='button';button.textContent='randomize botanical';button.onclick=()=>{randomize({...state});};box.append(button);
 const status=document.createElement('span');status.setAttribute('role','status');box.append(status);
 return {box,state,fields,status,set(next){Object.assign(state,next);for(const [key,node] of fields)node.value=String(state[key]);}};
}
