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
 loom:{field:['herringbone','birdseye','basketweave','barleycorn','midge & flea'],trim:['chain band','fair isle yoke','cricket stripe'],next:['loom','garden','interlace'],weight:2.1,plants:['oak','ivy']},
 interlace:{field:['openwork diamonds','loop net','gansey ladders','asanoha'],trim:['plait','trefoil knot','chain band'],next:['interlace','loom','ornament'],weight:1.7,plants:['ivy','holly']},
 ornament:{field:['rosette','block flowers','petal discs','lantern diamonds','sunburst tiles'],trim:['bud arcade','fair isle grove','palmette row'],next:['ornament','garden','interlace'],weight:2.2,plants:['ivy','hawthorn','holly','oak']}
};
const modes=['field','frame','band','panel'];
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
export function makeTapestryDirector({seed=1,initialYarns=[],initialPattern='',palettes=[],designs={}}){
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
 const group=random()<.79?'single':'repeat';
 const openingMode=group==='repeat'?'band':'field';
 const horseLayout=(mode,variation)=>group==='single'?[{x:mode==='panel'?.08:0,y:variation*.032,size:mode==='frame'?.44:.49}]:[-1,0,1].map(i=>({x:i*.27,y:0,size:.218}));
 const frameSettings=(family,mode,i)=>{let f=registry[family];const species=pick(f.plants,s=>s==='ivy'?2.3:1),season=species==='holly'?'winter':species==='oak'?'autumn':'summer';
 return {species,season,leafForm:'traced',pattern:mode==='frame'?'crescent':'single',geometry:mode==='frame'?'gothic-pointed':mode==='panel'?'insular-vesica':'ogee',conform:78+Math.floor(random()*18),ornament:56,foliage:69,finishLevel:0,bloom:48,curl:28,seed:Math.floor(random()*4294967295)||1,placement:mode==='frame'?'side-arches':'corner-pair'}};
 const cues=[];let total=0;
 function add(family,mode,field,secondary,border,roles,botany,variation){
 const length=24000+2000*Math.floor(random()*6);
 cues.push({chapter:family,mode,field,secondary,border,roles:{...roles},phase:{x:variation*.4,y:variation*.3,scale:.96+variation*.035},botany,horseGroup:group,horses:horseLayout(mode,variation),overlay:mode==='band'?.18:mode==='panel'?.2:0,start:total,length});
 total+=length}
 let f=registry[firstFamily],field=f.field.includes(initialPattern)?initialPattern:pick(f.field);
 add(firstFamily,openingMode,field,pick(f.field.filter(n=>n!==field)),pick(f.trim),entryRoles,frameSettings(firstFamily,openingMode,0),0);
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
   const candidates=shapeNext[prior.mode].filter(m=>(group==='single'||m!=='panel')&&(!nearEnd||graphDist(shapeNext,m,openingMode)<=24-i));
   const mode=pick(candidates,m=>m===prior.mode?.7:m==='frame'?2:1.3);
   const palette=boundary?pick([...safe.filter(r=>colorPathOK(prior.roles,r,polarity)&&(!nearEnd||colorPathOK(r,entryRoles,polarity))).map(r=>({r,d:roleDistance(r,prior.roles)+ (nearEnd?roleDistance(r,entryRoles)*.55:0)})).sort((a,b)=>a.d-b.d).slice(0,16),{r:prior.roles,d:0}],x=>x.d<15?.2:Math.exp(-x.d/210)).r:prior.roles;
   const options=f.field.filter(n=>n!==prior.field);
   field=pick(options.length?options:f.field,n=>1.2-Math.abs(densities.get(n)-densities.get(prior.field)));
   const secondary=prior.chapter===family&&f.field.includes(prior.field)?prior.field:pick(f.field.filter(n=>n!==field));
   const border=boundary?pick(f.trim,n=>n===prior.border?1.5:1):prior.border;
   const plant=boundary?frameSettings(family,mode,i):prior.botany;
   add(family,mode,field,secondary,border,palette,plant,Math.round((random()-.5)*2*100)/100);
 }
 // No topology changes or isolated horses. All color roles, movement and
 // composition changes settle and prepare their destination during each lease.
 return {cues,total,group,polarity,plannedFamilies,at(ms){const t=((ms%total)+total)%total,index=cues.findIndex(c=>t<c.start+c.length),cue=cues[index],next=cues[(index+1)%cues.length],age=t-cue.start;
 const p=ease((age/cue.length-.18)/.76);
 const horses=cue.horses.map((h,j)=>Object.fromEntries(['x','y','size'].map(k=>[k,lerp(h[k],next.horses[j][k],p)])));
 return {cue,next,age,p,index,horses,roles:roleMix(cue.roles,next.roles,p),overlay:lerp(cue.overlay,next.overlay,p),phase:Object.fromEntries(['x','y','scale'].map(k=>[k,lerp(cue.phase[k],next.phase[k],p)])),botanical:{from:cue.botany,to:next.botany,p},horseGroup:group};
 }};
}
export function validateTapestry(d){const failures=[];const {cues,polarity,group}=d;for(let i=0;i<cues.length;i++){const a=cues[i],b=cues[(i+1)%cues.length];if(!spec[a.chapter]?.next.includes(b.chapter))failures.push([i,'family']);if(!shapeNext[a.mode]?.includes(b.mode))failures.push([i,'layout']);if(!colorPathOK(a.roles,b.roles,polarity))failures.push([i,'contrast']);if(a.field===a.secondary)failures.push([i,'motif']);if(a.horses.length!==(group==='single'?1:3)||a.horses.some(h=>Math.abs(h.x)+h.size/2>.42||Math.abs(h.y)+h.size/2>.42))failures.push([i,'horse bounds']);if(group==='repeat'&&(a.horses[1].x!==0||a.horses[0].x!==-a.horses[2].x||a.horses.some(h=>h.size!==a.horses[0].size||h.y!==0)))failures.push([i,'repeat alignment']);if(a.botany.conform<78)failures.push([i,'botanical conformity'])}return failures}
