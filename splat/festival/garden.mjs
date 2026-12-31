import {motifRole} from '../../misc/stitch-watch.js';
export const fitViewport=(w,h)=>{const k=Math.min(1,850/Math.max(w,h));return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))]};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function rootedPlant(seed,species,width,height,{createBotanyEngine,parseBotanicalGeometry,chartFromGeometry}){
 const E=createBotanyEngine(),svg=E.render({geometry:'ogee',conform:18,ornament:0,pattern:'single',species,season:species==='oak'?'summer':'winter',palette:'future',seed,leafForm:'traced-clusters',foliage:78,finishLevel:0,bloom:65,curl:50,detail:15,pigment:0,wear:0,registration:0});
 const geo=parseBotanicalGeometry(svg,E.diagnostics),g=chartFromGeometry(geo,width,height);
 const all=[...geo.arcs.flatMap(a=>a.points),...geo.leaves.flatMap(a=>a.outline),...geo.organs.flatMap(o=>o.shapes.flatMap(a=>a.outline))];
 const [x0,y0,x1,y1]=all.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[Infinity,Infinity,-Infinity,-Infinity]);
 const s=Math.min((width-6)/(x1-x0),(height-6)*.75/(y1-y0)),p=geo.arcs[0].points[0];
 const root=Math.floor((p[1]-(y0+y1)/2)*s/.75+height/2)*width+Math.floor((p[0]-(x0+x1)/2)*s+width/2);
 const d=new Float64Array(g.data.length).fill(Infinity),parent=new Int32Array(g.data.length).fill(-1),done=new Uint8Array(g.data.length);d[root]=0;
 for(let it=0;it<d.length;it++){let k=-1,m=Infinity;for(let j=0;j<d.length;j++)if(!done[j]&&d[j]<m){m=d[j];k=j}if(k<0)break;done[k]=1;const x=k%width,y=Math.floor(k/width);for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(u<0||u>=width||v<0||v>=height)continue;const n=v*width+u;if(!g.data[n])continue;const a=m+(g.data[n]===3?1:2.8);if(a<d[n]){d[n]=a;parent[n]=k}}}
 const count=g.data.reduce((n,v)=>n+!!v,0);if(!g.data[root]||count!==done.reduce((a,b)=>a+b,0))throw Error('Botanical source chart disconnected');
 const maximum=Math.max(...d.filter(Number.isFinite));for(let i=0;i<d.length;i++)if(done[i]&&i!==root&&!(d[parent[i]]<d[i]))throw Error('Invalid source growth parent');
 return {...g,seed,species,root,arrival:d,parent,maximum,count};
}
function* gardenBuild(old,W,H,factory,deps,{seed=41}={}){
 const {makeJerseyAtlas,jerseyGrid,createPatterns,frameAt,centralSymbolRole}=deps,P=6,side=Math.min(W,H),sourcePalette=old.richPalette;let palette=sourcePalette;
 const make=()=>{const c=factory();c.width=W;c.height=H;return c},ground=make(),decor=make(),out=make(),scan=make(),mask=make(),ink=make(),plantLayer=make(),previousFrame=make(),incomingFrame=make(),mixed=make();
 const gg=ground.getContext('2d'),dg=decor.getContext('2d'),og=out.getContext('2d'),sg=scan.getContext('2d'),mg=mask.getContext('2d'),ig=ink.getContext('2d',{willReadFrequently:true}),plg=plantLayer.getContext('2d',{willReadFrequently:true}),pg=previousFrame.getContext('2d'),ng=incomingFrame.getContext('2d'),xg=mixed.getContext('2d');
 let atlas=makeJerseyAtlas(P,palette,factory);yield;const grid=jerseyGrid(W,H,P),{nx,ny,cols,rows,placement}=grid,designs=createPatterns(()=>false);
 const fields=['split checks','tartan','braid rows','diagonal blooms','herringbone','asanoha','barleycorn','rosette','gansey ladders','birdseye','sawtooth quilt','fair isle'];if(fields.some(n=>!designs[n]))throw Error('Missing canonical stitch pattern');
 const drawYarn=(c,A,r,v,x,y)=>c.drawImage(A.canvas,1+v*A.stride,1+r*A.stride,A.tileWidth,A.tileWidth,x,y,A.tileWidth,A.tileWidth);const tile=(c,r,v,x,y)=>drawYarn(c,atlas,r,v,x,y);
 gg.fillStyle='#'+palette[4];gg.fillRect(0,0,W,H);for(let k=placement.length-4;k>=0;k-=4){tile(gg,4,placement[k+2],placement[k],placement[k+1]);if(k%4096===0)yield;}
 const hs=Math.round(side*1.10),hx=Math.round((W-hs)/2),hy=Math.round((H-hs)/2);mg.imageSmoothingEnabled=false;mg.drawImage(old.source,hx,hy,hs,hs);
 const coverage=mg.getImageData(0,0,W,H).data,opaque=mg.createImageData(W,H);
 for(let i=3;i<coverage.length;i+=4)if(coverage[i])opaque.data[i]=255;
 mg.putImageData(opaque,0,0);yield;
 let portraitTick=-1;
 const wide=W>=1.3*H,inset=36,charts=[],reserveX=side*.34,reserveY=side*.36;
 let cw=wide?Math.min(32,Math.floor((W/2-reserveX-inset-12)/P)):Math.min(40,Math.floor((W-24)/P));
 let ch=wide?Math.min(76,Math.floor((H-24)/(P*.75))):Math.min(36,Math.floor((H/2-reserveY-inset-12)/(P*.75)));
 if(cw>=24&&ch>=32){
  for(let i=0;i<2;i++){
   const g=rootedPlant(i?72019:38911,i?'holly':'oak',cw,ch,deps),w=cw*P,h=ch*P*.75;
   const x=wide?(i?W-inset-w:inset):Math.round((W-w)/2),y=wide?Math.round((H-h)/2):(i?H-inset-h:inset);
   charts.push({g,x,y});yield;
  }
 }
 const central=rootedPlant(38911,'oak',Math.max(24,Math.min(52,Math.floor(side*.80/P))),Math.max(32,Math.min(70,Math.floor(side*.80/(P*.75)))),deps);
 yield;const paintPlant=(c,g,x,y,growth)=>{let n=0;const cut=clamp(growth)*g.maximum;
  if(growth<=0)return n;
  for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){const k=j*g.width+i,r=g.data[k];if(!r||g.arrival[k]>cut)continue;tile(c,[0,5,3,2][r],(i*19+j*7)%6,Math.round(x+i*P),Math.round(y+j*P*.75));n++}
  return n};
 // Borderless textile chapters: stand-alone pattern fields, quiet focal motifs,
 // or a single asymmetric textile panel with a separate focal ownership zone.
 const usable=name=>{const f=designs[name];let n=0;for(let y=-8;y<8;y++)for(let x=-8;x<8;x++){const v=f(x,y,0);if(!Number.isInteger(v)||v<0||v>3)return false;if(v)n++;}return n>=12&&n<=244};
 const repeatFields=[];let checked=0;for(const name of Object.keys(designs)){if(usable(name))repeatFields.push(name);if(++checked%12===0)yield;}
 if(!repeatFields.length)throw Error('No usable canonical textile fields');
 const random=(s,c,k)=>{let x=(Math.imul(s|0,0x9e3779b1)^Math.imul(c|0,0x85ebca6b)^Math.imul(k|0,0xc2b2ae35))>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
 const permutations=bag=>{const rows=[];function visit(left,chosen){if(!left.length){rows.push(chosen);return}for(const k of new Set(left))if(k!==chosen.at(-1)){const next=left.slice();next.splice(next.indexOf(k),1);visit(next,[...chosen,k])}}visit(bag,[]);return rows};
 function rawCycle(s,c){const r=k=>random(s,c,k),focus=['head','horse','symbol'],first=focus.splice(Math.floor(r(1)*focus.length),1)[0],second=focus[Math.floor(r(2)*focus.length)],bag=['pattern','plant',first,second,r(3)<.72?'pattern':focus.find(x=>x!==second)],choices=permutations(bag);return {choices,chosen:choices[Math.floor(r(4)*choices.length)]}}
 function cyclePlan(s,c){const q=rawCycle(s,c),prior=rawCycle(s,c-1).chosen.at(-1),valid=q.choices.filter(a=>a[0]!==prior&&a.at(-1)===q.chosen.at(-1)),order=valid.length?valid[Math.floor(random(s,c,5)*valid.length)]:q.chosen,durations=order.map((_,i)=>8+random(s,c,10+i)*9),total=durations.reduce((a,b)=>a+b,0);let start=0;return order.map((kind,i)=>{const length=64*durations[i]/total,entry=Math.min(2.4,length*.24),item={kind,start,length,entry,id:c*order.length+i,pattern:repeatFields[Math.floor(random(s,c,30+i)*repeatFields.length)],key:random(s,c,50+i),variant:random(s,c,70+i),pair:random(s,c,90+i)<.37,panel:random(s,c,110+i)<.46,layout:random(s,c,120+i),side:random(s,c,130+i)<.5?-1:1};start+=length;return item})}
 // Six coherent yarn families; each role is a stable material color, not a frame filter.
 const colourFamilies=Object.freeze([
 ['emerald',['041c19','2f6e55','a6dfcf','ffbb79','0b3a2e','f7ec92']],
 ['cobalt',['0a1630','375ba0','8bc8ff','ffc86f','142c63','fff1b8']],
 ['cardinal',['38101e','ad3b4b','f9b5a2','a7dfc1','702031','ffeb9f']],
 ['violet',['170f29','63488f','bcb7f4','ffb478','2b194f','f8ed75']],
 ['midnight',['101424','31566d','81c7ea','f3bd63','172b42','daf5c5']],
 ['citron',['1a2b25','597a5e','a61733','2457a2','f6efb1','0e583b']]
 ]);
 const rawColourOrder=(s,c)=>colourFamilies.map((_,i)=>i).sort((a,b)=>random(s,c,160+a)-random(s,c,160+b)||a-b);
 function colourOrder(s,c){const a=rawColourOrder(s,c),prior=rawColourOrder(s,c-1)[4];if(a[0]===prior)[a[0],a[1]]=[a[1],a[0]];return a}
 const yarnAtlases=new Map();function yarns(i){if(!yarnAtlases.has(i))yarnAtlases.set(i,makeJerseyAtlas(P,colourFamilies[i][1],factory));return yarnAtlases.get(i)}
 const grounds=new Map();
 async function warmPalettes(pause,metrics){
  for(let now=0;now<colourFamilies.length;now++){
   let start=performance.now();const A=yarns(now);metrics.slices.push(performance.now()-start);await pause();
   if(!grounds.has(now)){const plate=make(),g=plate.getContext('2d');g.fillStyle='#'+colourFamilies[now][1][4];g.fillRect(0,0,W,H);start=performance.now();
    for(let k=placement.length-4;k>=0;k-=4){drawYarn(g,A,4,placement[k+2],placement[k],placement[k+1]);if(k%4096===0){metrics.slices.push(performance.now()-start);await pause();start=performance.now();}}
    metrics.slices.push(performance.now()-start);grounds.set(now,plate);await pause();
   }
  }
 }
 function selectYarns(s,cycle,item){const i=((item.id%5)+5)%5,order=colourOrder(s,cycle),now=order[i],previous=i?order[i-1]:colourOrder(s,cycle-1)[4];
  palette=colourFamilies[now][1];atlas=yarns(now);
  let plate=grounds.get(now);
  if(!plate){plate=make();const g=plate.getContext('2d');g.fillStyle='#'+palette[4];g.fillRect(0,0,W,H);for(let k=placement.length-4;k>=0;k-=4)drawYarn(g,atlas,4,placement[k+2],placement[k],placement[k+1]);grounds.set(now,plate)}
  return {plate,paletteId:colourFamilies[now][0],previousPaletteId:colourFamilies[previous][0]};
 }
 // The moving counted ownership boundary uses Watch's same local field phase.
 const travel=(p,x,y)=>clamp(p+.18*Math.sin(Math.PI*p)*(.66*Math.sin(.065*x+.08*y)+.34*Math.sin(.13*x-.11*y)));
 function occupied(context=ig){const d=context.getImageData(0,0,W,H).data,v=new Uint8Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=Math.round(W/2+(i-cols)*P),y=Math.round(H/2+(j-rows)*P*.75);let m=0;
   for(const [dx,dy] of [[0,0],[-2,0],[2,0],[0,-1],[0,1]]){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H)m=Math.max(m,d[(Y*W+X)*4+3])}
   v[j*nx+i]=m>=32?1:0;
  }return v;
 }
 const plantCache=new Map([['oak',central]]),symbols=['Claddagh','stars','hearts','Alphabet','spades','numbers','celtic cross','eternity knot'];
 function plantChart(kind){if(plantCache.has(kind))return plantCache.get(kind);let g;try{g=rootedPlant(kind==='holly'?72019:38911,kind,central.width,central.height,deps)}catch{g=central}plantCache.set(kind,g);return g}
 const bands=make(),bc=bands.getContext('2d');let cache='',bandCount=0,planKey='',plan=null;
 function paintChapter(t,score,s,cycle,item,elapsed,gate=1){const media=deps.media,pulse=clamp(score.pressure||0),phase=clamp(elapsed/item.length),head=item.kind==='head',horse=item.kind==='horse'&&!!media?.frames?.length,symbol=item.kind==='symbol'||item.kind==='horse'&&!horse,patternOnly=item.kind==='pattern',plant=item.kind==='plant',pair=plant&&item.pair&&charts.length===2,panel=!patternOnly&&!head&&!pair&&item.panel&&Math.max(W,H)>=Math.min(W,H)*1.4,landscape=W>=H,offsetX=panel&&landscape?-item.side*W*.12:0,offsetY=panel&&!landscape?-item.side*H*.12:0;
  const symbolName=symbols[Math.floor(item.key*symbols.length)],hw=head?gate:0;
  const colour=selectYarns(s,cycle,item);ig.clearRect(0,0,W,H);plg.clearRect(0,0,W,H);
  let fieldCells=0,horseCells=0,symbolCells=0,plantCells=0,visibleHeadCells=0,patternedHorseCells=0,accentCells=0;
  const axis=landscape?W:H,stretched=axis>=side*1.4;
  // Three main compositions drawn in one yarn plate: a monumental motif,
  // genuine patterned animal, or an asymmetric pair of separated authored
  // motifs. No rectangular repeated frame and no detached overlay.
  const pairMotif=(horse||symbol)&&stretched&&!panel&&item.layout<.55;
  const patternedHorse=horse&&(!pairMotif||item.layout<.27)&&item.key<.83;
  const layout=patternOnly?'full field':plant?(pair?'rooted pair':panel?'rooted / textile counterpoint':'large rooted'):(horse||symbol)?pairMotif?'motif counterpoint':panel?'motif / textile counterpoint':patternedHorse?'patterned horse':'monumental motif':'source portrait';
  const offsetA=pairMotif?item.side*axis*.19:0,ox=offsetX+(landscape?offsetA:0),oy=offsetY+(!landscape?offsetA:0),ax=landscape?-offsetA:0,ay=!landscape?-offsetA:0;
  const secondaryName=symbols[(Math.floor(item.key*symbols.length)+2+Math.floor(item.variant*4))%symbols.length];
  const secondary={name:secondaryName,motion:'grow',phase:item.key*3.14,index:Math.floor(item.variant*26)};
  const inPanel=(px,py)=>item.side*(landscape?px:py)>=axis*.235+side*.013*Math.sin((landscape?py:px)*.035+phase*Math.PI*2);
  const f=designs[item.pattern];
  if(patternOnly||panel){const shift=1.65*Math.sin(phase*Math.PI*2+item.key*6.283),integer=Math.floor(shift),frac=shift-integer,roles=panel?[4,2,3,2]:item.variant<.33?[4,5,2,3]:item.variant<.66?[4,2,5,3]:[4,3,2,5],id=[s,item.id,Math.round(gate*32),Math.round(shift*12),Math.floor(phase*10)].join(':');
   if(cache!==id){bc.clearRect(0,0,W,H);bandCount=0;for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=(j*nx+i)*4,x=i-cols,y=j-rows;if(panel&&!inPanel(x*P,y*P*.75))continue;const a=(u,v)=>f(u+integer,v,phase*2),b=(u,v)=>f(u+integer+1,v,phase*2),n=['ground','ink','border','field'].indexOf(motifRole(a,b,x,y,travel(frac,x,y))),role=roles[n]??4;if(role!==4){tile(bc,role,placement[k+2],placement[k],placement[k+1]);bandCount++}}cache=id}
   ig.drawImage(bands,0,0);fieldCells=bandCount;
  }
  if(plant){if(pair){for(const {g,x,y} of charts)plantCells+=paintPlant(plg,g,x,y,gate)}else{const kind=item.variant<.5?'oak':'holly',g=plantChart(kind);const x=(W-g.width*P)/2+offsetX,y=(H-g.height*P*.75)/2+offsetY;plantCells+=paintPlant(plg,g,x,y,gate)}}
  if(plant)ig.drawImage(plantLayer,0,0);
  else if(horse||symbol){const animal=horse?frameAt(media,elapsed*1000):null,breath=.96+.04*Math.sin(phase*Math.PI*2+item.key*6.283),horseW=side*(pairMotif?.66:panel?.72:.88+.10*item.variant)*breath,horseH=horseW*(media?media.height/media.width:1),motif={name:symbolName,motion:item.variant<.5?'grow':'rotate',phase:item.key*6.283,index:Math.floor(item.variant*26)},symbolSide=side*(pairMotif?1.84:2.40),accentSide=side*1.58,rx=Math.ceil((side*.57+Math.max(Math.abs(ox),Math.abs(ax)))/P),ry=Math.ceil((side*.57+Math.max(Math.abs(oy),Math.abs(ay)))/(P*.75));
   for(let j=Math.min(ny-1,rows+ry);j>=Math.max(0,rows-ry);j--)for(let i=Math.min(nx-1,cols+rx);i>=Math.max(0,cols-rx);i--){const k=(j*nx+i)*4,x=i-cols,y=j-rows,px=x*P-ox,py=y*P*.75-oy;let role=4;if(panel&&inPanel(x*P,y*P*.75))continue;
    if(animal&&gate>0){const U=.5+px/horseW,V=.5+py/horseH;if(U>=0&&U<1&&V>=0&&V<1&&animal.mask[Math.floor(V*media.height)*media.width+Math.floor(U*media.width)]>=46&&(gate>=1||gate>=Math.min(.96,.18+.65*Math.hypot((U-.5)*1.25,(V-.5)*1.15)))){role=5;horseCells++;if(patternedHorse){const n=f(x+Math.floor(1.6*Math.sin(phase*Math.PI*2)),y,phase*2);if(n){role=[5,2,3,2][n]||5;patternedHorseCells++;}}}}
    if(symbol){const n=centralSymbolRole(motif,designs,px,py,symbolSide,elapsed*1000,gate);if(n){role=[4,5,3,2][n]??5;symbolCells++}}
    // Opposite motif belongs to its own region; the source silhouette keeps
    // priority, and no secondary mark is allowed to cover a primary one.
    if(pairMotif&&role===4&&item.side*(landscape?x*P:y*P*.75)<-side*.025){const n=centralSymbolRole(secondary,designs,x*P-ax,y*P*.75-ay,accentSide,elapsed*1000,gate);if(n){role=[4,3,2,5][n]??3;accentCells++;}}
    if(role!==4)tile(ig,role,placement[k+2],placement[k],placement[k+1]);
   }
  }else if(head&&hw>0){if(portraitTick!==Math.floor(t*8)){portraitTick=Math.floor(t*8);sg.clearRect(0,0,W,H);const q=old.render(t,'portrait');sg.imageSmoothingEnabled=false;sg.drawImage(q.scan,hx,hy,hs,hs)}}
  if(head&&hw>0){ig.save();if(hw<.999){ig.beginPath();for(let y=0;y<H;y+=P*.75)for(let x=0;x<W;x+=P){const u=(x-W/2)/(hs*.52),v=(y-H/2)/(hs*.52);if(Math.min(.98,.12+.70*Math.hypot(u,v))>hw)continue;ig.rect(x,y,P+.5,P*.75+.5);visibleHeadCells++}ig.clip()}else visibleHeadCells=nx*ny;ig.drawImage(scan,0,0);ig.restore()}
  dg.clearRect(0,0,W,H);dg.drawImage(colour.plate,0,0);dg.drawImage(ink,0,0);og.clearRect(0,0,W,H);og.drawImage(decor,0,0);
  return {canvas:out,decor,scan,coverage,head,horse,symbol,headWeight:hw,fieldCells,horseCells,symbolCells,plantCells,palette,cycle,horseCycle:horse,field:patternOnly||panel?item.pattern:null,symbolName,secondaryName,layout,patternedHorseCells,accentCells,kind:item.kind,patternOnly,panel,segment:item.id,planSeed:s,borderCells:0,visibleHeadCells,gate,paletteId:colour.paletteId,previousPaletteId:colour.previousPaletteId,paletteProgress:1,bridgeMask:score.bridgeMotif?{data:occupied(),nx,ny,rows,cols,W,H,P}:null};

 }

 function render(t,score={}){const cycle=Math.floor(t/64),z=((t%64)+64)%64,s=Number.isSafeInteger(score.gardenSeed)?score.gardenSeed:seed,key=s+':'+cycle;if(planKey!==key){plan=cyclePlan(s,cycle);planKey=key}
  const item=plan.find(p=>z<p.start+p.length)||plan.at(-1),elapsed=z-item.start,p=ease(elapsed/item.entry);
  if(p>=1)return {...paintChapter(t,score,s,cycle,item,elapsed,1),transition:1,previousKind:null};
  const index=plan.indexOf(item),oldCycle=index===0?cycle-1:cycle,old=index===0?cyclePlan(s,oldCycle).at(-1):plan[index-1];
  // Outgoing artwork remains fully woven across the actual boundary, instead
  // of unweaving to blank cloth before the next chapter. Keep live source poses.
  const former=paintChapter(t,score,s,oldCycle,old,old.length+elapsed,1);
  pg.clearRect(0,0,W,H);pg.drawImage(former.canvas,0,0);const from=occupied();
  // Plants begin at the source root; horse/symbol/head presence grows coherently
  // within real masks rather than revealing unrelated random screen pixels.
  const incomingGate=item.kind==='pattern'?1:p;
  const next=paintChapter(t,score,s,cycle,item,elapsed,incomingGate);
  ng.clearRect(0,0,W,H);ng.drawImage(next.canvas,0,0);const to=occupied(),rootCells=item.kind==='plant'?occupied(plg):null;
  xg.clearRect(0,0,W,H);xg.drawImage(previousFrame,0,0);
  const role=(mask)=>(x,y)=>x<0||y<0||x>=nx||y>=ny?0:mask[y*nx+x];
  const a=role(from),b=role(to),visible=from.slice();let oldInk=0,newInk=0,shared=0,oldKept=0,newShown=0,transfer=0;
  xg.save();xg.beginPath();
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i,x=i-cols,y=j-rows,progress=travel(p,x,y),f=from[k],n=to[k];oldInk+=f;newInk+=n;shared+=f&&n?1:0;
   let choose;
   if(n&&rootCells?.[k]){choose=true;}else if(f===n){choose=progress>=.5;}else{choose=motifRole(a,b,i,j,progress)===(n?'ink':'ground');}
   if(!choose){oldKept+=f;continue}
   newShown+=n;transfer++;visible[k]=n;
   const x0=Math.round(W/2+P*(x-.5)),x1=Math.round(W/2+P*(x+.5)),y0=Math.round(H/2+P*.75*(y-.5)),y1=Math.round(H/2+P*.75*(y+.5));
   xg.rect(x0,y0,x1-x0,y1-y0);
  }
  xg.clip();xg.drawImage(incomingFrame,0,0);xg.restore();
  return {...next,canvas:mixed,transition:p,previousKind:old.kind,previousPaletteId:former.paletteId,paletteProgress:p,oldInk,newInk,shared,oldKept,newShown,transfer,bridgeMask:score.bridgeMotif?{data:visible,nx,ny,rows,cols,W,H,P}:null};
 }
 return {render,charts,central,palette:sourcePalette,W,H,warmPalettes};
}

// Sync historical entry is preserved exactly; only explicit preparation yields
// a finite sequence of construction tasks and prebuilds bounded palette plates.
export function createGarden(...args){const it=gardenBuild(...args);let q=it.next();while(!q.done)q=it.next();return q.value;}
export async function prepareGarden(...args){
 const pause=()=>new Promise(resolve=>setTimeout(resolve,0)),metrics={slices:[],totalMs:0},start=performance.now(),it=gardenBuild(...args);
 let q;do{const t=performance.now();q=it.next();metrics.slices.push(performance.now()-t);if(!q.done)await pause();}while(!q.done);
 await q.value.warmPalettes(pause,metrics);metrics.totalMs=performance.now()-start;
 q.value.preparation=Object.freeze({totalMs:metrics.totalMs,maxSliceMs:Math.max(...metrics.slices),slices:metrics.slices.length});return q.value;
}
