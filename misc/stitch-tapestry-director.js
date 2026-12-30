import { merit, schedule } from './stitch-score.js?v=watch21-botany1';
/* Pure counted-tapestry composition planner. No DOM, media, audio or shared UI changes.
   Splat-style composition leases; Fuji-style remembered motif phrases and planned returns. */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const norm=c=>String(c).replace(/^#/,'').toLowerCase();
const rgb=c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
const lum=c=>{let [r,g,b]=rgb(c);return .299*r+.587*g+.114*b};
const distance=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
const mix=(a,b,t)=>rgb(a).map((v,i)=>Math.round(lerp(v,rgb(b)[i],t)).toString(16).padStart(2,'0')).join('');
const roleMix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));
const rng=seed=>()=>{seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
function weighted(list,score,random){const w=list.map(score),sum=w.reduce((a,b)=>a+b,0);if(!sum)throw Error('No eligible tapestry composition');let t=random()*sum;return list.find((x,i)=>(t-=w[i])<0)||list.at(-1)}
const spec={
 garden:{field:['linen sprigs','barley','leaf links','leaf wreaths','berry boughs'],trim:['fair isle grove','bud arcade','leaf links'],next:['garden','loom','ornament'],weight:3.2,plants:['ivy','oak','holly','hawthorn']},
 loom:{field:['herringbone','birdseye','basketweave','barleycorn','midge & flea','letter k'],trim:['chain band','fair isle yoke','cricket stripe'],next:['loom','garden','interlace'],weight:2.1,plants:['oak','ivy']},
 interlace:{field:['openwork diamonds','loop net','gansey ladders','asanoha'],trim:['plait','trefoil knot','chain band'],next:['interlace','loom','ornament'],weight:1.7,plants:['ivy','holly']},
 ornament:{field:['rosette','block flowers','petal discs','lantern diamonds','sunburst tiles'],trim:['bud arcade','fair isle grove','palmette row'],next:['ornament','garden','interlace'],weight:2.2,plants:['ivy','hawthorn','holly','oak']}
};
const HORSE_ASPECT=139/192,MIN_HORSE_COLUMNS=22,EDGE=.075;
const modes=['field','frame','band','panel'];
// Physical minimum-side units: layouts don't stretch or squeeze when the
// canvas aspect changes. All repeated horses have exactly one common gauge.
const layoutDefinitions=[
 {kind:'single',rows:1,cols:1,size:.36,gap:.0,weight:3.7,frame:'heraldic'},
 {kind:'procession',rows:1,cols:3,size:.218,gap:.065,weight:1.6,frame:'whole-grid'},
 {kind:'grid',rows:2,cols:2,size:.25,gap:.105,weight:2.5,frame:'panel'},
 {kind:'grid',rows:2,cols:3,size:.28,gap:.075,weight:1.3,frame:'whole-grid'},
 {kind:'grid',rows:3,cols:2,size:.30,gap:.080,weight:1.3,frame:'panel'}
];
function viewportUnits(v){
 if(!v||![v.width,v.height,v.pitch].every(n=>Number.isFinite(n)&&n>0))return null;
 const side=Math.min(v.width,v.height);return {x:v.width/side,y:v.height/side,cells:side/v.pitch};
}
function envelope(d,size=d.size){return {w:d.cols*size+(d.cols-1)*d.gap,h:d.rows*size*HORSE_ASPECT+(d.rows-1)*d.gap}}
function panelRailsFit(d,u){return !!u&&d.gap>=Math.max(.08*d.size+3.6/u.cells,.16*d.size*HORSE_ASPECT+4.2/u.cells);}
function fits(d,u,size=d.size){if(!u)return d.kind==='single';let e=envelope(d,size);
 return size*u.cells+1e-7>=MIN_HORSE_COLUMNS&&e.w<=u.x-2*Math.max(EDGE,10/u.cells)&&e.h<=u.y-2*Math.max(EDGE,10/u.cells)}
// Admit a repeated group only if a compact shared medallion can fit it.
function fitsSharedFrame(d,u){if(!u)return false;const e=envelope(d),q=1/u.cells;
  return 1.15*(e.w/2+4*q)+2*q<=u.x/2-10*q&&1.15*(e.h/2+4*q)+2*q<=u.y/2-10*q;}
export function eligibleTapestryLayouts(viewport){const u=viewportUnits(viewport);return layoutDefinitions.filter(d=>d.kind==='single'||(fits(d,u)&&fitsSharedFrame(d,u)&&(d.cols!==3||d.rows!==2||u.x/u.y>=1.24)&&(d.rows!==3||u.y/u.x>=1.24))).map(d=>({...d,frame:d.frame==='panel'&&!panelRailsFit(d,u)?'whole-grid':d.frame}));}
function horseCoordinates(d,viewport,mode,variation){
 const u=viewportUnits(viewport)||{x:1,y:1,cells:100};
 let size=d.size;
 // Never downsize a repeated group into illegibility after a viewport change.
 // Host may keep the admitted viewport or invoke this fitting adapter on resize.
 if(viewport&&!fits(d,u,size))return null;
 const q=1/u.cells,limitX=Math.max(0,u.x/2-12.02*q-1.15*(size/2+4*q)),limitY=Math.max(0,u.y/2-12.02*q-1.15*(size*HORSE_ASPECT/2+4*q));
  const xOffset=d.kind==='single'?clamp(d.offsetX||0,-limitX,limitX):0,yOffset=d.kind==='single'?clamp(d.offsetY||0,-limitY,limitY):0;
 const horses=[],ornaments=[];
 if(d.arrangement==='cardinal'){
   for(const [x,y] of [[-d.cardinalX,0],[d.cardinalX,0],[0,-d.cardinalY],[0,d.cardinalY]])horses.push({x:x/u.x,y:y/u.y,size});
 }else for(let row=0;row<d.rows;row++)for(let col=0;col<d.cols;col++){
   const x=xOffset+(col-(d.cols-1)/2)*(size+d.gap)+(d.arrangement?.includes('staggered')?(row%2?1:-1)*(size+d.gap)*.17:0),y=yOffset+(row-(d.rows-1)/2)*(size*HORSE_ASPECT+d.gap);
   const item={x:x/u.x,y:y/u.y,size,mirror:(row+col)%2};
   if(d.arrangement?.includes('alternate')&&(row+col)%2)ornaments.push(item);else horses.push(item);
 }
 if(viewport&&d.kind!=='single'){
  const all=[...horses,...ornaments],rw=1.15*(size/2+4*q)+2*q,rh=1.15*(size*HORSE_ASPECT/2+4*q)+2*q;
  if(all.some((a,i)=>Math.abs(a.x*u.x)+rw>u.x/2-10*q||Math.abs(a.y*u.y)+rh>u.y/2-10*q||all.slice(0,i).some(b=>Math.abs((a.x-b.x)*u.x)<2*rw+4*q&&Math.abs((a.y-b.y)*u.y)<2*rh+4*q)))return null;
 }
 const eb=envelope(d,size);
 return {horses,ornaments,layout:{kind:d.kind,rows:d.rows,cols:d.cols,arrangement:d.arrangement||'regular',frame:d.frame==='panel'&&!panelRailsFit(d,u)?'whole-grid':d.frame,gap:d.gap,size,box:{left:(xOffset-eb.w/2)/u.x,right:(xOffset+eb.w/2)/u.x,top:(yOffset-eb.h/2)/u.y,bottom:(yOffset+eb.h/2)/u.y},panelPadding:.027}};
}
// Responsive renderer uses the same plan but reprojects its exact grid. On an
// insufficient gauge, return null; host should retain admitted grid or replan
// at a scene boundary instead of painting a clipped or unreadable repeat.
export function projectTapestryLayout(cue,viewport){return horseCoordinates(cue.horseDefinition,viewport,cue.mode,cue.variation);}
// A matched animal never disappears just because a new tapestry lease begins.
// The conservative compact boxes are checked over the complete linear path.
function clearTrajectories(pairs,viewport){
 const u=viewportUnits(viewport)||{x:1,y:1,cells:100},q=1/u.cells;
 const axis=(a,b,k)=>((a[k]-b[k])*(k==='x'?u.x:u.y));
 const span=(a,b,k)=>1.15*((a.size+b.size)*(k==='x'?1:HORSE_ASPECT)/2+8*q)+8*q;
 for(let i=0;i<pairs.length;i++)for(let j=0;j<i;j++){
   const [a,b]=pairs[i],[c,d]=pairs[j],times=[0,1];
   const tests=['x','y'].map(k=>{const x0=axis(a,c,k),x1=axis(b,d,k),w0=span(a,c,k),w1=span(b,d,k);
     for(const sign of [-1,1]){const v0=sign*x0-w0,v1=sign*x1-w1;if(Math.abs(v1-v0)>1e-10){const t=-v0/(v1-v0);if(t>0&&t<1)times.push(t);}}
     return t=>Math.abs(lerp(x0,x1,t))>=lerp(w0,w1,t)-1e-8;
   });
   times.sort((a,b)=>a-b);const probes=[...times,...times.slice(1).map((t,i)=>(t+times[i])/2)];
   if(probes.some(t=>!tests.some(f=>f(t))))return false;
 }
 return true;
}
const horseDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)+.13*Math.abs(a.size-b.size)+(a.mirror!==b.mirror?.035:0);
const pairedHorse=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),size:lerp(a.size,b.size,t),mirror:t<.5?a.mirror:b.mirror,presence:1});
const emerging=(a,p)=>({...a,size:a.size*(.42+.58*ease(p)),presence:p});
export function projectTapestryTransition(cue,next,p,viewport){
 const a=cue.horseVisible?projectTapestryLayout(cue,viewport):null,b=next.horseVisible?projectTapestryLayout(next,viewport):null;
 const left=a?.horses||[],right=b?.horses||[],lo=a?.ornaments||[],ro=b?.ornaments||[];
 if(!left.length&&!right.length)return {horses:[],ornaments:[],horseLayout:a?.layout||b?.layout||cue.horseLayout,presence:0};
 if(!left.length||!right.length){
   const incoming=!left.length,side=incoming?b:a,other=incoming?cue:next;
   // A single focal animal must not shrink below the legible admitted
   // stitch width during a quiet repeat-to-horse handoff. Borrow the
   // existing source silhouette early, or let it release late. Botanical
   // roots and central symbols retain their exclusive, shorter window.
   const quiet=side.horses.length===1&&!side.ornaments.length&&!cue.botany&&!next.botany&&!other.symbol;
   const t=quiet?(incoming?ease((p-.06)/.79):1-ease((p-.12)/.82)):(incoming?ease((p-.50)/.50):1-ease(p/.50));
   const activeHorse=h=>quiet?{...h,size:Math.min(h.size,Math.max(MIN_HORSE_COLUMNS/(viewportUnits(viewport)?.cells||100),h.size*(.72+.28*ease(t)))),presence:t}:emerging(h,t);
   return {horses:t>0?side.horses.map(activeHorse):[],ornaments:t>0?side.ornaments.map(h=>emerging(h,t)):[],horseLayout:side.layout,presence:t};
 }
 const pairs=[],unused=right.slice();
 for(const h of left){if(!unused.length)break;let nearest=unused.reduce((best,g)=>horseDistance(h,g)<horseDistance(h,best)?g:best,unused[0]);pairs.push([h,nearest]);unused.splice(unused.indexOf(nearest),1);}
 if(left.length===right.length&&!lo.length&&!ro.length&&clearTrajectories(pairs,viewport)){
   return {horses:pairs.map(([h,g])=>pairedHorse(h,g,p)),ornaments:[],horseLayout:p<.5?a.layout:b.layout,presence:1};
 }
 // For a split or merge: retain the closest anchor continuously. Other
 // animals leave at their own roots before the anchor moves, then grow in
 // the destination cells. No forced blank midpoint or crossing paths.
 let first=left[0],last=right[0];
 for(const h of left)for(const g of right)if(horseDistance(h,g)<horseDistance(first,last)){first=h;last=g;}
 const travel=ease((p-.30)/.40),old=1-ease(p/.28),add=ease((p-.72)/.28),
       anchor=pairedHorse(first,last,travel),older=left.filter(h=>h!==first),newer=right.filter(h=>h!==last);
 const horses=[anchor,...(old>0?older.map(h=>emerging(h,old)):[]),...(add>0?newer.map(h=>emerging(h,add)):[])];
 const ornaments=[...(old>0?lo.map(h=>emerging(h,old)):[]),...(add>0?ro.map(h=>emerging(h,add)):[])];
 return {horses,ornaments,horseLayout:p<.5?a.layout:b.layout,presence:1};
}
const shapeNext={field:['field','frame','band'],frame:['frame','field','panel'],band:['band','field','panel'],panel:['panel','frame','band']};
function roleOK(r,polarity){const d=k=>polarity*(lum(r[k])-lum(r.ground));return d('ink')>=108&&d('border')>=44&&d('field')>=18&&d('field')<=83&&d('ink')-d('field')>=56;}
function paletteRoles(colors,polarity){const cs=[...new Set(colors.map(norm))];if(cs.some(c=>! /^(?:[0-9a-f]{6})$/.test(c))||cs.length<3||cs.length>4)return null;
 const order=cs.sort((a,b)=>polarity*(lum(a)-lum(b))),ground=order[0],ink=order.at(-1);
 const fields=order.slice(1,-1);
 for(const field of fields){const border=fields.filter(c=>c!==field).reverse().find(c=>polarity*(lum(c)-lum(ground))>=44)||ink;const r={ground,ink,field,border};if(roleOK(r,polarity))return r}
 return null}
const roleKey=r=>Object.values(r).join(',');
export const contrastRatio=(a,b)=>{const L=c=>rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);let x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const horsePaletteOK=r=>contrastRatio(r.ink,r.ground)>=3&&['border','field'].some(k=>contrastRatio(r[k],r.ground)>=3&&distance(r[k],r.ink)>=35);
const roleDistance=(a,b)=>distance(a.ground,b.ground)+distance(a.ink,b.ink)*.65+distance(a.field,b.field)*.45+distance(a.border,b.border)*.25;
const density=f=>{let n=0;for(let y=-24;y<24;y++)for(let x=-24;x<24;x++)n+=f(x,y,0)?1:0;return n/(48*48)};
const graphDist=(graph,a,b)=>{let q=[a],seen=new Set(q),depth=0;while(q.length){if(q.includes(b))return depth;q=[...new Set(q.flatMap(k=>graph[k]||[]))].filter(k=>!seen.has(k));q.forEach(k=>seen.add(k));depth++}return Infinity};
const colorPathOK=(a,b,polarity)=>[0,.25,.5,.75,1].every(t=>{const r=roleMix(a,b,t);return roleOK(r,polarity)&&contrastRatio(r.ink,r.ground)>=3;});
const eligible=(s,st)=>s.field.length>=2&&s.trim.length>0;
// All real still charts participate once per long Watch cycle; dynamic media,
// hand-drawn charts and the separate Botanical mode are not repeat textures.
export function tapestryCatalogue(designs,categories={}){
  const names=new Set(Object.values(categories).flat());names.add('letter k');
  const result=[];
  for(const name of names){
    const f=designs[name];if(typeof f!=='function')continue;
    let n=0,valid=true;
    for(let y=-24;y<24;y++)for(let x=-24;x<24;x++){const v=f(x,y,0);if(!Number.isInteger(v)||v<0||v>3)valid=false;n+=Number(!!v);}
    if(valid&&n>0&&n<2304)result.push({name,density:n/2304,category:Object.keys(categories).find(k=>categories[k].includes(name))||'letters & symbols'});
  }return result;
}
// The sequence is built in small, related textile phrases. A contrast
// scene is a deliberate change of subject, not an unrelated random overlay.
const families={loom:['checks & plaids','woven textures','stripes & bars'],garden:['flowers','leaves & vines','birds'],heritage:['knots & interlace','borders & bands','letters & symbols','stars & crosses'],geometry:['diamonds & lattices','steps & zigzags','tiles & patchwork'],abstract:['abstract']};
const familyFor=c=>Object.keys(families).find(k=>families[k].includes(c))||'heritage';
const related={loom:['geometry','heritage','garden'],garden:['heritage','loom','geometry'],heritage:['geometry','garden','loom'],geometry:['loom','heritage','abstract'],abstract:['geometry','loom','heritage']};
const frameSets={loom:['woven','compact','lozenge','octagon'],garden:['roundel','oval','arch','quatrefoil','ogee','paisley'],heritage:['woven','arch','roundel','quatrefoil','lozenge'],geometry:['lozenge','octagon','compact','woven'],abstract:['compact','roundel','woven']};
const borderSets={loom:['woven','meander','cartouches'],garden:['vine','carnation','pearls','scallops'],heritage:['woven','stars','hearts','meander'],geometry:['cartouches','stars','pearls','woven'],abstract:['woven','pearls']};
const layoutWeights={hero:5,miniature:5,patterned:4,grid:3,free:3};
const frameFamilies=['roundel','octagon','lozenge','oval','arch','quatrefoil','woven','paisley','ogee','compact'];
const borderFamilies=['pearls','hearts','stars','cartouches','vine','scallops','woven','carnation','meander'];
const tilePeriod=f=>{const axis=k=>{for(let n=2;n<=36;n++){let ok=true;for(let y=-12;y<12&&ok;y++)for(let x=-12;x<12;x++)if(f(x,y,0)!==f(x+(k==='x'?n:0),y+(k==='y'?n:0),0)){ok=false;break;}if(ok)return n;}return 0;};return {x:axis('x'),y:axis('y')};};
const trimFamilies=['chain band','fair isle yoke','cricket stripe','bud arcade','plait','trefoil knot','palmette row','fair isle grove'];
export function makeTapestryDirector({seed=1,initialYarns=[],initialPattern='',palettes=[],designs={},categories={},viewport=null}){
  const random=rng(seed>>>0),u=viewportUnits(viewport)||{x:1,y:1,cells:100};
  const catalogue=tapestryCatalogue(designs,categories);
  if(!catalogue.length)throw Error('Missing tapestry catalogue');
  const pick=(a,w=()=>1)=>weighted(a,w,random);
  const motionCache=new Map();
  // Measure how a one-loop displacement affects the actual counted repeat.
  // Prefer a slow, small change at motif edges. Avoid dense checker flicker.
  function motionFor(name,preferred,period,requested){
    if(!motionCache.has(name)){
      const f=designs[name],n=24,choices=[];
      for(const axis of ['x','y'])for(const amplitude of [.35,.46,.57,.68,.78,.88,1]){
        let peaks=[];
        for(const sign of [-1,1]){
          const dx=axis==='x'?sign:0,dy=axis==='y'?sign:0;let changed=0;
          const nn=(x,y)=>Number(!!f(x-1,y,0))+Number(!!f(x+1,y,0))+Number(!!f(x,y-1,0))+Number(!!f(x,y+1,0));
          for(let y=-n/2;y<n/2;y++)for(let x=-n/2;x<n/2;x++){
            const a=f(x,y,0),b=f(x+dx,y+dy,0);if(a===b)continue;
            const threshold=!a?.82-nn(x+dx,y+dy)*.145:!b?.21+nn(x,y)*.145:.5;
            if(amplitude>=threshold)changed++;
          }
          peaks.push(changed/(n*n));
        }
        choices.push({axis,amplitude,peak:Math.max(...peaks)});
      }
      motionCache.set(name,choices);
    }
    const choices=motionCache.get(name),gentle=choices.filter(c=>c.peak>=.015&&c.peak<=.22);
    const active=choices.filter(c=>c.peak>0);
    const best=[...(gentle.length?gentle:active.length?active:choices)].sort((a,b)=>{
      const score=c=>Math.abs(c.peak-.12)+(c.peak>.22?2*c.peak:0)+(c.axis===preferred?0:.012)+Math.abs(c.amplitude-requested)*.003;
      return score(a)-score(b);
    })[0];
    return {...best,period};
  }
  const colors=[...initialYarns].map(norm).filter(c=>/^[0-9a-f]{6}$/.test(c));
  const polarity=colors.length&&lum(colors[0])>142?-1:1;
  const safe=[...new Map(palettes.map(p=>paletteRoles(p,polarity)).filter(Boolean).filter(r=>contrastRatio(r.ink,r.ground)>=3).map(r=>[roleKey(r),r])).values()];
  if(safe.length<2)throw Error('Missing contrasting tapestry yarns');
  const entry=paletteRoles(colors,polarity);let roles=(entry&&contrastRatio(entry.ink,entry.ground)>=3?entry:null)||safe.map(r=>({r,d:colors.length?distance(r.ground,colors[0]):0})).sort((a,b)=>a.d-b.d)[0].r;
  const entryRoles=roles,trim=trimFamilies.filter(n=>typeof designs[n]==='function');
  if(!trim.length)throw Error('Missing woven trim');
  // Compact frame admission uses physical pitch and preserves >=22 columns
  // for individual animals; narrow devices substitute a readable single.
  const q=1/u.cells,maxSolo=Math.min(2*((u.x/2-12.02*q)/1.15-4*q),2*((u.y/2-12.02*q)/1.15-4*q)/HORSE_ASPECT);
  // A narrow coarse lattice can admit a real animal inside the outer
  // rails even when there is no room for an additional inner medallion.
  // Do not degrade every planned horse simply because a spare frame fails.
  const soloMinimum=MIN_HORSE_COLUMNS*q;
  const unframedSoloMax=Math.min(u.x-2*Math.max(EDGE,10*q),(u.y-2*Math.max(EDGE,10*q))/HORSE_ASPECT);
  const bareSolo=maxSolo+1e-8<soloMinimum&&unframedSoloMax+1e-8>=soloMinimum;
  const soloLimit=bareSolo?unframedSoloMax:maxSolo;
  const solo=(size,layout)=>{const span=layout==='miniature'?.15:.035,offsetX=pick([0,0,-span,span]),offsetY=pick([0,0,-span*.66,span*.66]);return {kind:'single',rows:1,cols:1,size:Math.max(.12,Math.min(soloLimit,Math.max(size,soloMinimum))),gap:0,weight:1,frame:'heraldic',offsetX,offsetY};};
  const grids=[{kind:'grid',rows:2,cols:2,size:.19,gap:.29,weight:2,frame:'panel'},{kind:'grid',rows:2,cols:2,size:.21,gap:.21,weight:3,frame:'panel'},{kind:'grid',rows:2,cols:3,size:.21,gap:.21,weight:1,frame:'panel'},{kind:'grid',rows:3,cols:2,size:.21,gap:.21,weight:1,frame:'panel'}]
    .filter(d=>fits(d,u)&&fitsSharedFrame(d,u)&&d.size+d.gap>=1.15*(d.size+8*q)+8*q&&(d.cols!==3||u.x/u.y>=1.24)&&(d.rows!==3||u.y/u.x>=1.24));
  function gridDefinition(field){
  const d={...pick(grids,d=>d.weight*(d.gap>.25&&['flowers','diamonds & lattices'].includes(field?.category)?3:1))},e=envelope(d),q=1/u.cells;
  const arrangements=['regular','alternate'];
  if(e.w+(d.size+d.gap)*.34+2*(10*q+4*q)<u.x)arrangements.push('staggered','alternate-staggered');
  if(d.rows===2&&d.cols===2){
    const rw=1.15*(d.size/2+4*q)+2*q,rh=1.15*(d.size*HORSE_ASPECT/2+4*q)+2*q;
    const wide=u.x>=u.y,dx=wide?2*rw+4.02*q:Math.max(.24,rw+4.02*q),dy=wide?Math.max(.23,rh+4.02*q):2*rh+4.02*q;
    if(dx+rw<=u.x/2-10*q&&dy+rh<=u.y/2-10*q&&2*dx>=2*rw+4*q&&2*dy>=2*rh+4*q){arrangements.push('cardinal');d.cardinalX=dx;d.cardinalY=dy;}
  }
  const valid=arrangements.filter(arrangement=>horseCoordinates({...d,arrangement},viewport,'field',0));d.arrangement=valid.length?pick(valid):'regular';return d;
}
  const definition=(layout,field)=>layout==='grid'&&grids.length?gridDefinition(field):solo(layout==='hero'?.46+.08*random():layout==='patterned'?.40+.09*random():layout==='miniature'?.17+.07*random():.33,layout);
  const cues=[],remaining=catalogue.slice(),recentFrames=[];let total=0,bag=[],previous=null,priorLayout='',phraseFamily='loom',phraseBeat=0,phraseNumber=0;
  function takeLayout(field){
    if(!bag.length)bag=Object.entries(layoutWeights).flatMap(([k,n])=>Array(n).fill(k));
    let pool=bag.filter(k=>k!==priorLayout&&(k!=='grid'||grids.length)&&(k!=='patterned'||field.density<=.44&&familyFor(field.category)!=='abstract')&&(familyFor(field.category)!=='abstract'||k==='free'||k==='hero'||k==='miniature')&&(field.density<=.69||k==='free'||k==='miniature'||k==='hero'));
    if(!pool.length){bag=[];return takeLayout(field)}
    const pref=[['hero','free'],['patterned','grid','miniature'],['miniature','free'],['hero','grid']][phraseBeat%4];
    const layout=pick(pool,k=>(pref.includes(k)?2.5:1)*(k==='grid'&&['flowers','diamonds & lattices'].includes(field.category)?2:1));bag.splice(bag.indexOf(layout),1);return layout;
  }
  const horseFills=catalogue.filter(f=>['checks & plaids','woven textures','diamonds & lattices'].includes(f.category)&&f.density>=.12);
  function add(field,layout,plant=false){
    if(layout==='patterned'&&!horsePaletteOK(roles)){let contrast=safe.filter(r=>horsePaletteOK(r)&&colorPathOK(roles,r,polarity)&&colorPathOK(r,entryRoles,polarity));if(contrast.length)roles=pick(contrast);else layout=priorLayout==='hero'?'miniature':'hero';}
    const opening=cues.length===0,length=0,variation=0,horseDefinition=definition(layout,field),mode='field';
    let horseVisible=layout!=='free',degraded=false;
    const central=plant?pick(['horse','symbol','plant motif'],v=>v==='horse'?3:2):layout==='free'&&!opening?pick(['none','symbol'],v=>v==='none'?3:2):'none';
    if(plant&&central==='horse'){horseVisible=true;Object.assign(horseDefinition,solo(.26,'hero'),{offsetX:0,offsetY:0});}
    const fam=familyFor(field.category),framed=!opening&&random()>(fam==='abstract'?.62:.18),outerFrame=framed&&random()<.67,innerFrameChosen=framed&&(!outerFrame||random()<(field.density>.52?.22:.48))&&(!plant||central!=='horse');
    const needsMiniatureMedallion=!plant&&layout==='miniature'&&horseVisible&&field.density>=.30&&contrastRatio(roles.ink,roles.field)<4.5;
    let innerFrame=needsMiniatureMedallion||innerFrameChosen&&(horseVisible||central!=='none')&&(layout!=='miniature'||(!outerFrame&&field.density<.46));
    const glyphName=central==='plant motif'?'Ivy':pick(['Alphabet','numbers','Claddagh']);
    const symbol=central==='symbol'||central==='plant motif'?{name:glyphName,index:Math.floor(random()*(glyphName==='numbers'?10:26)),motion:pick(['still','still','still','grow','rotate']),phase:random()*Math.PI*2}:null;
    const period=['steps & zigzags','tiles & patchwork','checks & plaids'].includes(field.category)?tilePeriod(designs[field.name]):null;
    let treatments=['full','full','full'];if(!plant&&layout==='miniature'&&field.density<.48&&fam==='garden')treatments.push('corners','nested');if(!plant&&layout==='hero'&&field.density<.36&&fam==='geometry')treatments.push('corners');if(!plant&&period?.x&&period?.y&&fam==='loom'&&layout==='free')treatments.push('diagonal');
    const fieldTreatment=pick(treatments);if(fieldTreatment==='orbit'||fieldTreatment==='nested'){horseDefinition.offsetX=0;horseDefinition.offsetY=0;}
    const emptyPosition=()=>({horses:[],ornaments:[],layout:{kind:'none',rows:0,cols:0,arrangement:'regular',frame:'none',underneath:false}});
    let position=horseVisible?horseCoordinates(horseDefinition,viewport,mode,variation):emptyPosition();
    // A coarse or exceptionally narrow viewport must still play its real
    // textile chart. No invented horse or silently aborted Watch.
    if(!position){layout='free';horseVisible=false;degraded=true;position=emptyPosition();if(central==='none')innerFrame=false;}
    if(bareSolo&&horseVisible&&horseDefinition.kind==='single')innerFrame=false;
    const arrangement=horseDefinition.arrangement||'regular';
    const possible=frameSets[fam]||frameFamilies,unrecent=possible.filter(f=>!recentFrames.includes(f));
    const weightedShape=pick(unrecent.length?unrecent:possible,f=>fieldTreatment==='nested'&&['woven','octagon'].includes(f)?8:arrangement.includes('staggered')&&['lozenge','ogee'].includes(f)?3:arrangement.includes('alternate')&&['woven','lozenge'].includes(f)?2.3:field.category==='flowers'&&layout==='grid'&&f==='roundel'?3:layout==='hero'&&['compact','woven','arch'].includes(f)?4:1);
    const shape=needsMiniatureMedallion?'compact':weightedShape;
    recentFrames.push(shape);if(recentFrames.length>3)recentFrames.shift();
    const {horses,ornaments,layout:horseLayout}=position;
    const ornamentChart=pick(fam==='garden'?['rosette','block flowers','petal discs','pomegranates','berry boughs']:fam==='heritage'?['baltic star','trefoil knot','fair isle grove']:['baltic star','trefoil knot','fair isle grove']);
    const centralFlower=arrangement==='cardinal'?pick(['lotus','rosette','petal discs'],f=>f==='lotus'?3:1):null;
    const plantCount=random()<.57?1:2,routeStyle=plantCount===1?pick(['perimeter','asymmetric','tree']):pick(['perimeter','perimeter','weave']);
    const botany=plant?{species:pick(['ivy','oak','holly','hawthorn','honeysuckle','dogrose']),season:pick(['spring','summer','autumn']),leafForm:'traced',pattern:'single',geometry:'roundel',conform:92,ornament:34,foliage:66,finishLevel:0,bloom:38,curl:24,seed:Math.floor(random()*4294967295)||1,placement:'trained-perimeter',plantCount,routeStyle,pathVariant:Math.floor(random()*4)}:null;
    if(botany&&central==='plant motif'){
      // A separate rooted plant uses the untrained Botany engine path, with
      // independent species/seed. The counted Ivy chart is only its fallback.
      botany.interior={species:pick(['ivy','oak','holly','hawthorn','fern','honeysuckle']),season:botany.season,leafForm:'traced',pattern:'single',geometry:pick(['ogee','gothic-pointed','roundel']),conform:pick([54,67,80]),ornament:23,foliage:62,finishLevel:0,bloom:36,curl:18,seed:Math.floor(random()*4294967295)||1};
    }
    const borderStyle=layout==='hero'&&shape==='roundel'?pick(['hearts','pearls']):shape==='paisley'?pick(['vine','meander','scallops']):botany?.routeStyle==='tree'?pick(['vine','carnation','meander']):pick(borderSets[fam]||borderFamilies,f=>arrangement.includes('alternate')&&['stars','cartouches','scallops'].includes(f)?3:field.category==='flowers'&&f==='vine'?2:1);
    const outerShape=borderStyle==='scallops'?'scalloped':borderStyle==='stars'||borderStyle==='cartouches'?pick(['chamfer','rectangular']):borderStyle==='pearls'||borderStyle==='hearts'?pick(['rounded','chamfer']):pick(['rectangular','rounded','chamfer']);
    const fieldMotion=motionFor(field.name,pick(['x','y'],a=>fam==='loom'&&a==='x'?3:fam==='garden'&&a==='y'?2:1),18000+16000*random(),.92+.08*random());
    cues.push({chapter:field.category,story:{family:phraseFamily,beat:phraseBeat,phrase:phraseNumber},fieldDensity:field.density,fieldMotion,layout,mode,outerFrame:plant||outerFrame,innerFrame,symbol,field:field.name,secondary:field.name,border:pick(trim),roles:{...roles},phase:{x:0,y:0,scale:1},botany,horseVisible,degraded,frameShape:shape,borderStyle,outerShape,fieldTreatment,period,ornamentChart,centralFlower,horsePattern:layout==='patterned'&&horseFills.length?pick(horseFills).name:null,horseGroup:horseDefinition.kind,horseDefinition:{...horseDefinition},variation,horseLayout:{...horseLayout,underneath:false},horses,ornaments,overlay:0,start:total,length});
    total+=length;priorLayout=layout;
  }
  const first=remaining.splice(Math.max(0,remaining.findIndex(f=>f.name===initialPattern)),1)[0];
  phraseFamily=familyFor(first.category);add(first,'free');previous=first;
  while(remaining.length){
    phraseBeat=(phraseBeat+1)%4;
    if(phraseBeat===0){phraseNumber++;const avail=[...new Set(remaining.map(f=>familyFor(f.category)))];phraseFamily=pick(avail,f=>f===phraseFamily?1:related[phraseFamily]?.includes(f)?3:1.4);}
    let themed=remaining.filter(f=>familyFor(f.category)===phraseFamily);
    if(!themed.length){phraseFamily=familyFor(pick(remaining).category);themed=remaining.filter(f=>familyFor(f.category)===phraseFamily);}
    const pool=themed;
    // Contrast is checked across the whole interpolation; use distinct real
    // Wada palettes, and cycle through every repeat rather than a tiny shortlist.
    if(phraseBeat===0||random()<.70){const options=safe.filter(r=>colorPathOK(roles,r,polarity)&&colorPathOK(r,entryRoles,polarity)&&roleDistance(roles,r)>=(phraseBeat===0?74:38)).map(r=>({r,d:roleDistance(r,roles)})).sort((a,b)=>a.d-b.d).slice(0,32);if(options.length)roles=pick(options,o=>Math.exp(-Math.abs(o.d-(phraseBeat===0?180:75))/140)*(contrastRatio(o.r.ink,o.r.ground)>=4.5?1.7:1)).r;}
    // Dedicated botanical leases do not consume a texture or layer plants
    // over horse, rail or woven field. A complete chart follows each one.
    if(cues.length>3&&priorLayout!=='free'&&phraseFamily==='garden'&&phraseBeat===2&&random()<.55)add(previous,'free',true);
    const prior=cues.at(-1),trials=[];
    const saved={roles,priorLayout,bag:[...bag],recent:[...recentFrames]};
    for(let trial=0;trial<6;trial++){
      roles=saved.roles;priorLayout=saved.priorLayout;bag=[...saved.bag];
      recentFrames.splice(0,recentFrames.length,...saved.recent);
      const field=pick(pool),layout=takeLayout(field);
      add(field,remaining.length===1&&layout==='free'?(priorLayout==='hero'?'miniature':'hero'):layout);
      const c=cues.pop();
      const score=merit(c,prior,field,remaining,contrastRatio);
      trials.push({c,score,field,bag:[...bag],recent:[...recentFrames]});
    }
    const chosen=pick(trials.sort((a,b)=>b.score-a.score).slice(0,4),t=>t.score);
    cues.push(chosen.c);roles=chosen.c.roles;priorLayout=chosen.c.layout;
    bag=chosen.bag;recentFrames.splice(0,recentFrames.length,...chosen.recent);
    remaining.splice(remaining.indexOf(chosen.field),1);previous=chosen.field;
  }
  total=schedule(cues,random);
  return {cues,total,viewport,polarity,catalogue:cataLog(catalogue),at(ms){const t=((ms%total)+total)%total,index=cues.findIndex(c=>t<c.start+c.length),cue=cues[index],next=cues[(index+1)%cues.length],age=t-cue.start;
    const progress=clamp((age-cue.hold)/cue.change);
    const p=ease(progress),clock=t;
    // Let the entire compatible yarn palette evolve as one family while
    // motifs develop. Begin at the end of a hold, not in a late color wipe.
    const paletteProgress=ease((age-.78*cue.hold)/(cue.change+.22*cue.hold));
    const roles=roleMix(cue.roles,next.roles,paletteProgress);
    return {cue,next,age,p,index,clock,roles,phase:cue.phase};
  }};
}
const cataLog=entries=>entries.map(f=>f.name);
export function validateTapestry(d){
 const failures=[],{cues,polarity,viewport}=d,u=viewportUnits(viewport)||{x:1,y:1,cells:100};
 for(let i=0;i<cues.length;i++){const a=cues[i],b=cues[(i+1)%cues.length],h=a.horseLayout,def=a.horseDefinition;
  if(a.layout===b.layout&&!a.degraded&&!b.degraded)failures.push([i,'layout repeat']);
  if(!colorPathOK(a.roles,b.roles,polarity))failures.push([i,'contrast']);
  if(a.horses.length+(a.ornaments?.length||0)!==h.rows*h.cols)failures.push([i,'topology']);
  if(a.horseVisible&&[...a.horses,...(a.ornaments||[])].some(q=>Math.abs(q.x)+q.size/(2*u.x)>.5-EDGE/u.x||Math.abs(q.y)+q.size*HORSE_ASPECT/(2*u.y)>.5-EDGE/u.y))failures.push([i,'horse bounds']);
  if(a.horseVisible&&def.kind!=='single'&&!fits(def,u))failures.push([i,'readability']);
  if(a.botany&&a.horseVisible&&(a.horses.length!==1||a.horses[0].x!==0||a.horses[0].y!==0))failures.push([i,'botanical center placement']);
 }return failures;
}
