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
 return size*u.cells>=MIN_HORSE_COLUMNS&&e.w<=u.x-2*Math.max(EDGE,10/u.cells)&&e.h<=u.y-2*Math.max(EDGE,10/u.cells)}
// Admit a repeated group only if a compact shared medallion can fit it.
function fitsSharedFrame(d,u){if(!u)return false;const e=envelope(d),q=1/u.cells;
  return 1.15*(e.w/2+4*q)+2*q<=u.x/2-10*q&&1.15*(e.h/2+4*q)+2*q<=u.y/2-10*q;}
export function eligibleTapestryLayouts(viewport){const u=viewportUnits(viewport);return layoutDefinitions.filter(d=>d.kind==='single'||(fits(d,u)&&fitsSharedFrame(d,u)&&(d.cols!==3||d.rows!==2||u.x/u.y>=1.24)&&(d.rows!==3||u.y/u.x>=1.24))).map(d=>({...d,frame:d.frame==='panel'&&!panelRailsFit(d,u)?'whole-grid':d.frame}));}
function horseCoordinates(d,viewport,mode,variation){
 const u=viewportUnits(viewport)||{x:1,y:1,cells:100};
 let size=d.kind==='single'?(mode==='frame'?.34:.38):d.size;
 // Never downsize a repeated group into illegibility after a viewport change.
 // Host may keep the admitted viewport or invoke this fitting adapter on resize.
 if(d.kind!=='single'&&!fits(d,u,size))return null;
 let xOffset=d.kind==='single'&&mode==='panel'&&u.x*u.cells>=86?.055:0,yOffset=d.kind==='single'&&u.y*u.cells>=86?variation*.022:0;
 const horses=[];
 for(let row=0;row<d.rows;row++)for(let col=0;col<d.cols;col++)
 horses.push({x:(xOffset+(col-(d.cols-1)/2)*(size+d.gap))/u.x,y:(yOffset+(row-(d.rows-1)/2)*(size*HORSE_ASPECT+d.gap))/u.y,size});
 const eb=envelope(d,size);
 return {horses,layout:{kind:d.kind,rows:d.rows,cols:d.cols,frame:d.frame==='panel'&&!panelRailsFit(d,u)?'whole-grid':d.frame,gap:d.gap,size,box:{left:(xOffset-eb.w/2)/u.x,right:(xOffset+eb.w/2)/u.x,top:(yOffset-eb.h/2)/u.y,bottom:(yOffset+eb.h/2)/u.y},panelPadding:.027}};
}
// Responsive renderer uses the same plan but reprojects its exact grid. On an
// insufficient gauge, return null; host should retain admitted grid or replan
// at a scene boundary instead of painting a clipped or unreadable repeat.
export function projectTapestryLayout(cue,viewport){return horseCoordinates(cue.horseDefinition,viewport,cue.mode,cue.variation);}
const shapeNext={field:['field','frame','band'],frame:['frame','field','panel'],band:['band','field','panel'],panel:['panel','frame','band']};
function roleOK(r,polarity){const d=k=>polarity*(lum(r[k])-lum(r.ground));return d('ink')>=108&&d('border')>=44&&d('field')>=18&&d('field')<=83&&d('ink')-d('field')>=56;}
function paletteRoles(colors,polarity){const cs=[...new Set(colors.map(norm))];if(cs.some(c=>! /^(?:[0-9a-f]{6})$/.test(c))||cs.length<3||cs.length>4)return null;
 const order=cs.sort((a,b)=>polarity*(lum(a)-lum(b))),ground=order[0],ink=order.at(-1);
 const fields=order.slice(1,-1);
 for(const field of fields){const border=fields.filter(c=>c!==field).reverse().find(c=>polarity*(lum(c)-lum(ground))>=44)||ink;const r={ground,ink,field,border};if(roleOK(r,polarity))return r}
 return null}
const roleKey=r=>Object.values(r).join(',');
const roleDistance=(a,b)=>distance(a.ground,b.ground)+distance(a.ink,b.ink)*.65+distance(a.field,b.field)*.45+distance(a.border,b.border)*.25;
const density=f=>{let n=0;for(let y=-24;y<24;y++)for(let x=-24;x<24;x++)n+=f(x,y,0)?1:0;return n/(48*48)};
const graphDist=(graph,a,b)=>{let q=[a],seen=new Set(q),depth=0;while(q.length){if(q.includes(b))return depth;q=[...new Set(q.flatMap(k=>graph[k]||[]))].filter(k=>!seen.has(k));q.forEach(k=>seen.add(k));depth++}return Infinity};
const colorPathOK=(a,b,polarity)=>[0,.25,.5,.75,1].every(t=>roleOK(roleMix(a,b,t),polarity));
const eligible=(s,st)=>s.field.length>=2&&s.trim.length>0;
export function makeTapestryDirector({seed=1,initialYarns=[],initialPattern='',palettes=[],designs={},viewport=null}){
 const random=rng(seed>>>0);const densities=new Map();
 const patterns=Object.values(spec).flatMap(f=>[...f.field,...f.trim]);
 for(const name of new Set(patterns))if(typeof designs[name]==='function')densities.set(name,density(designs[name]));
 const registry=Object.fromEntries(Object.entries(spec).map(([name,f])=>[name,{...f,field:f.field.filter(n=>densities.has(n)&&densities.get(n)>=.06&&densities.get(n)<=.72),trim:f.trim.filter(n=>densities.has(n)&&densities.get(n)>=.035&&densities.get(n)<=.76)}]).filter(([k,f])=>eligible(f)));
 const names=Object.keys(registry);if(names.length<3)throw Error('Missing tapestry motif families');
 const graph=Object.fromEntries(names.map(k=>[k,registry[k].next.filter(n=>registry[n])]));
 const colors=[...initialYarns].map(norm).filter(c=>/^[0-9a-f]{6}$/.test(c));
 const polarity=colors.length&&lum(colors[0])>142?-1:1;
 const safe=[...new Map(palettes.map(p=>paletteRoles(p,polarity)).filter(Boolean).map(r=>[roleKey(r),r])).values()];
 if(safe.length<2)throw Error('Missing contrasting tapestry yarns');
 const initialColor=paletteRoles(colors,polarity);
 const entryRoles=initialColor||safe.map(r=>({r,d:colors.length?distance(r.ground,colors[0]):0})).sort((a,b)=>a.d-b.d)[0].r;
 const pick=(a,w=()=>1)=>weighted(a,w,random);
 const firstFamily=names.find(k=>registry[k].field.includes(initialPattern))||pick(names,k=>registry[k].weight);
 const available=eligibleTapestryLayouts(viewport);
 const horseDefinition=pick(available,d=>d.weight),group=horseDefinition.kind;
 const openingMode=group==='single'?'field':group==='procession'?'band':'frame';
 const frameSettings=(family,mode,i)=>{let f=registry[family];const species=pick(f.plants,s=>s==='ivy'?2.3:1),season=species==='holly'?'winter':species==='oak'?'autumn':'summer';
 return {species,season,leafForm:'traced',pattern:mode==='frame'?'crescent':'single',geometry:mode==='frame'?'gothic-pointed':mode==='panel'?'insular-vesica':'ogee',conform:78+Math.floor(random()*18),ornament:56,foliage:69,finishLevel:0,bloom:48,curl:28,seed:Math.floor(random()*4294967295)||1,placement:mode==='frame'?'side-arches':'corner-pair'}};
 const cues=[];let total=0;
 function add(family,mode,field,secondary,border,roles,botany,variation){
 const length=6000+1000*Math.floor(random()*3);
 const {horses,layout}=horseCoordinates(horseDefinition,viewport,mode,variation);
 // Pattern beneath a horse is eligible only at high separation; renderer must
 // restrict the horse envelope to field/ground roles, never competing border ink.
 const horseVisible=cues.length%3!==0;
  const frameShape=['roundel','octagon','lozenge'][Math.floor(cues.length/3)%3];
  const underneath=horseVisible&&polarity*(lum(roles.ink)-lum(roles.field))>=72&&(mode==='band'||mode==='panel');
 cues.push({chapter:family,mode,field,secondary,border,roles:{...roles},phase:{x:0,y:0,scale:1},botany,horseVisible,frameShape,horseGroup:group,horseDefinition:{...horseDefinition},variation,horseLayout:{...layout,underneath},horses,overlay:underneath?.38:0,start:total,length});
 total+=length}
 let f=registry[firstFamily],field=f.field.includes(initialPattern)?initialPattern:pick(f.field);
 add(firstFamily,openingMode,field,pick(f.field.filter(n=>n!==field)),pick(f.trim),entryRoles,null,0);
 // 8 three-cue phrases. Keep border, palette and plant within a phrase; select
 // the next whole phrase with two future phrase steps and a cyclic return check.
 // Within each phrase vary fields/layout in order rather than frame randomness.
 const plannedFamilies=[firstFamily];
 for(let phrase=1;phrase<8;phrase++){
   const prev=plannedFamilies.at(-1),remaining=8-phrase;
   const possible=graph[prev].filter(k=>graphDist(graph,k,firstFamily)<=remaining);
   const score=k=>{let onward=graph[k].filter(j=>graphDist(graph,j,firstFamily)<=remaining-1);let forward=onward.flatMap(j=>graph[j].filter(z=>graphDist(graph,z,firstFamily)<=Math.max(0,remaining-2))).length;
     return registry[k].weight*(k===prev?.45:1)*(k===plannedFamilies.at(-2)?.55:1)*(1+.12*onward.length+.045*forward)};
   plannedFamilies.push(pick(possible,score));
 }
 for(let i=1;i<24;i++){
   const prior=cues.at(-1),family=plannedFamilies[Math.floor(i/3)],f=registry[family],boundary=i%3===0;
   const nearEnd=i>=21;
   const candidates=shapeNext[prior.mode].filter(m=>(group==='single'||m==='frame'||m==='band'||m==='field'||m==='panel')&&(!nearEnd||graphDist(shapeNext,m,openingMode)<=24-i));
   const mode=pick(candidates,m=>m===prior.mode?.7:m==='frame'?2:1.3);
   const changing=safe.filter(r=>colorPathOK(prior.roles,r,polarity)&&(!nearEnd||colorPathOK(r,entryRoles,polarity))&&roleDistance(r,prior.roles)>=65).map(r=>({r,d:roleDistance(r,prior.roles)+(nearEnd?roleDistance(r,entryRoles)*.55:0)})).sort((a,b)=>a.d-b.d).slice(0,24);
    const palette=(i%2===0||i===1)&&changing.length?pick(changing,x=>Math.exp(-x.d/260)).r:prior.roles;
   const options=f.field.filter(n=>n!==prior.field);
   field=pick(options.length?options:f.field,n=>1.2-Math.abs(densities.get(n)-densities.get(prior.field)));
   const secondary=prior.chapter===family&&f.field.includes(prior.field)?prior.field:pick(f.field.filter(n=>n!==field));
   const border=boundary?pick(f.trim,n=>n===prior.border?1.5:1):prior.border;
   const plant=i%6===3?frameSettings(family,mode,i):null;
   add(family,mode,field,secondary,border,palette,plant,Math.round((random()-.5)*2*100)/100);
 }
 // No topology changes or isolated horses. All color roles, movement and
 // composition changes settle and prepare their destination during each lease.
 return {cues,total,group,viewport,polarity,plannedFamilies,at(ms){const t=((ms%total)+total)%total,index=cues.findIndex(c=>t<c.start+c.length),cue=cues[index],next=cues[(index+1)%cues.length],age=t-cue.start;
 const p=ease((age/cue.length-.62)/.38);
 const horses=cue.horses.map((h,j)=>Object.fromEntries(['x','y','size'].map(k=>[k,lerp(h[k],next.horses[j][k],p)])));
  const coming=!cue.horseVisible&&next.horseVisible,leaving=cue.horseVisible&&!next.horseVisible;
  const horsePresence=coming?clamp((p-.30)/.70):leaving?1-clamp(p/.70):Number(cue.horseVisible);
  const plantProgress=coming?clamp(p/.30):leaving?clamp((p-.70)/.30):p;
 return {cue,next,age,p,index,horses,horsePresence,roles:roleMix(cue.roles,next.roles,p),overlay:lerp(cue.overlay,next.overlay,p),phase:Object.fromEntries(['x','y','scale'].map(k=>[k,lerp(cue.phase[k],next.phase[k],p)])),botanical:{from:cue.botany,to:next.botany,p:plantProgress},horseGroup:group,horseLayout:{...cue.horseLayout,box:Object.fromEntries(['left','right','top','bottom'].map(k=>[k,lerp(cue.horseLayout.box[k],next.horseLayout.box[k],p)])),underneath:cue.horseLayout.underneath&&next.horseLayout.underneath}};
 }};
}
export function validateTapestry(d){const failures=[];const {cues,polarity,group,viewport}=d;const u=viewportUnits(viewport)||{x:1,y:1,cells:100};
for(let i=0;i<cues.length;i++){const a=cues[i],b=cues[(i+1)%cues.length],h=a.horseLayout,def=a.horseDefinition;
 if(!spec[a.chapter]?.next.includes(b.chapter))failures.push([i,'family']);
 if(!shapeNext[a.mode]?.includes(b.mode))failures.push([i,'layout']);
 if(!colorPathOK(a.roles,b.roles,polarity))failures.push([i,'contrast']);
 if(a.field===a.secondary)failures.push([i,'motif']);
 if(a.horses.length!==h.rows*h.cols||a.horses.length!==b.horses.length||group!==h.kind)failures.push([i,'topology']);
 if(a.horses.some(q=>Math.abs(q.x)+q.size/(2*u.x)>.5-EDGE/u.x||Math.abs(q.y)+q.size*HORSE_ASPECT/(2*u.y)>.5-EDGE/u.y))failures.push([i,'horse bounds']);
 if(group!=='single'){
 if(h.frame==='panel'&&!panelRailsFit(def,u))failures.push([i,'panel rail spacing']);
 if(!fits(def,u)||a.horses.some(q=>q.size!==a.horses[0].size))failures.push([i,'readability']);
 for(let j=0;j<a.horses.length;j++)for(let k=j+1;k<a.horses.length;k++){
 const p=a.horses[j],q=a.horses[k],dx=Math.abs(p.x-q.x)*u.x,dy=Math.abs(p.y-q.y)*u.y;
 if(dx<p.size+def.gap-.0001&&dy<p.size*HORSE_ASPECT+def.gap-.0001)failures.push([i,'spacing']);
 }}
 if(h.underneath&&polarity*(lum(a.roles.ink)-lum(a.roles.field))<72)failures.push([i,'underlay contrast']);
 if(a.botany&&a.botany.conform<78)failures.push([i,'botanical conformity'])
}return failures}
