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
export function createGarden(old,W,H,factory,deps,{seed=41}={}){
 const {makeJerseyAtlas,jerseyGrid,createPatterns,frameAt,centralSymbolRole}=deps,P=6,side=Math.min(W,H),palette=old.richPalette;
 const make=()=>{const c=factory();c.width=W;c.height=H;return c},ground=make(),decor=make(),out=make(),scan=make(),mask=make();
 const gg=ground.getContext('2d'),dg=decor.getContext('2d'),og=out.getContext('2d'),sg=scan.getContext('2d'),mg=mask.getContext('2d');
 const atlas=makeJerseyAtlas(P,palette,factory),grid=jerseyGrid(W,H,P),{nx,ny,cols,rows,placement}=grid,designs=createPatterns(()=>false);
 const fields=['split checks','tartan','braid rows','diagonal blooms','herringbone','asanoha','barleycorn','rosette','gansey ladders','birdseye','sawtooth quilt','fair isle'];if(fields.some(n=>!designs[n]))throw Error('Missing canonical stitch pattern');
 const tile=(c,r,v,x,y)=>c.drawImage(atlas.canvas,1+v*atlas.stride,1+r*atlas.stride,atlas.tileWidth,atlas.tileWidth,x,y,atlas.tileWidth,atlas.tileWidth);
 gg.fillStyle='#'+palette[4];gg.fillRect(0,0,W,H);for(let k=placement.length-4;k>=0;k-=4)tile(gg,4,placement[k+2],placement[k],placement[k+1]);
 const hs=Math.round(side*1.10),hx=Math.round((W-hs)/2),hy=Math.round((H-hs)/2);mg.imageSmoothingEnabled=false;mg.drawImage(old.source,hx,hy,hs,hs);
 const coverage=mg.getImageData(0,0,W,H).data,opaque=mg.createImageData(W,H);
 for(let i=3;i<coverage.length;i+=4)if(coverage[i])opaque.data[i]=255;
 mg.putImageData(opaque,0,0);
 let portraitTick=-1;
 const wide=W>=1.3*H,inset=36,charts=[],reserveX=side*.34,reserveY=side*.36;
 let cw=wide?Math.min(32,Math.floor((W/2-reserveX-inset-12)/P)):Math.min(40,Math.floor((W-24)/P));
 let ch=wide?Math.min(76,Math.floor((H-24)/(P*.75))):Math.min(36,Math.floor((H/2-reserveY-inset-12)/(P*.75)));
 if(cw>=24&&ch>=32){
  for(let i=0;i<2;i++){
   const g=rootedPlant(i?72019:38911,i?'holly':'oak',cw,ch,deps),w=cw*P,h=ch*P*.75;
   const x=wide?(i?W-inset-w:inset):Math.round((W-w)/2),y=wide?Math.round((H-h)/2):(i?H-inset-h:inset);
   charts.push({g,x,y});
  }
 }
 const central=rootedPlant(38911,'oak',Math.max(24,Math.min(40,Math.floor(side*.62/P))),Math.max(32,Math.min(58,Math.floor(side*.62/(P*.75)))),deps);
 const paintPlant=(c,g,x,y,growth)=>{let n=0;const cut=clamp(growth)*g.maximum;
  if(growth<=0)return n;
  for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){const k=j*g.width+i,r=g.data[k];if(!r||g.arrival[k]>cut)continue;tile(c,[0,5,3,2][r],(i*19+j*7)%6,Math.round(x+i*P),Math.round(y+j*P*.75));n++}
  return n};
 // Borderless textile chapters: stand-alone pattern fields, quiet focal motifs,
 // or a single asymmetric textile panel with a separate focal ownership zone.
 const repeatFields=Object.keys(designs).filter(name=>{const f=designs[name];let n=0;for(let y=-8;y<8;y++)for(let x=-8;x<8;x++){const v=f(x,y,0);if(!Number.isInteger(v)||v<0||v>3)return false;if(v)n++;}return n>=12&&n<=244});
 if(!repeatFields.length)throw Error('No usable canonical textile fields');
 const random=(s,c,k)=>{let x=(Math.imul(s|0,0x9e3779b1)^Math.imul(c|0,0x85ebca6b)^Math.imul(k|0,0xc2b2ae35))>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
 const permutations=bag=>{const rows=[];function visit(left,chosen){if(!left.length){rows.push(chosen);return}for(const k of new Set(left))if(k!==chosen.at(-1)){const next=left.slice();next.splice(next.indexOf(k),1);visit(next,[...chosen,k])}}visit(bag,[]);return rows};
 function rawCycle(s,c){const r=k=>random(s,c,k),focus=['head','horse','symbol'],first=focus.splice(Math.floor(r(1)*focus.length),1)[0],second=focus[Math.floor(r(2)*focus.length)],bag=['pattern','plant',first,second,r(3)<.72?'pattern':focus.find(x=>x!==second)],choices=permutations(bag);return {choices,chosen:choices[Math.floor(r(4)*choices.length)]}}
 function cyclePlan(s,c){const q=rawCycle(s,c),prior=rawCycle(s,c-1).chosen.at(-1),valid=q.choices.filter(a=>a[0]!==prior&&a.at(-1)===q.chosen.at(-1)),order=valid.length?valid[Math.floor(random(s,c,5)*valid.length)]:q.chosen,durations=order.map((_,i)=>8+random(s,c,10+i)*9),total=durations.reduce((a,b)=>a+b,0);let start=0;return order.map((kind,i)=>{const length=64*durations[i]/total,entry=Math.min(2.4,length*.24),item={kind,start,length,entry,id:c*order.length+i,pattern:repeatFields[Math.floor(random(s,c,30+i)*repeatFields.length)],key:random(s,c,50+i),variant:random(s,c,70+i),pair:random(s,c,90+i)<.37,panel:random(s,c,110+i)<.60,side:random(s,c,130+i)<.5?-1:1};start+=length;return item})}
 const plantCache=new Map([['oak',central]]),symbols=['Claddagh','stars','hearts','Alphabet','spades','numbers','celtic cross','eternity knot'];
 function plantChart(kind){if(plantCache.has(kind))return plantCache.get(kind);let g;try{g=rootedPlant(kind==='holly'?72019:38911,kind,central.width,central.height,deps)}catch{g=central}plantCache.set(kind,g);return g}
 const bands=make(),bc=bands.getContext('2d');let cache='',bandCount=0,planKey='',plan=null;
 function render(t,score={}){const media=deps.media,pulse=clamp(score.pressure||0),cycle=Math.floor(t/64),z=((t%64)+64)%64,s=Number.isSafeInteger(score.gardenSeed)?score.gardenSeed:seed,key=s+':'+cycle;if(planKey!==key){plan=cyclePlan(s,cycle);planKey=key}
  const item=plan.find(p=>z<p.start+p.length)||plan.at(-1),elapsed=z-item.start,phase=clamp(elapsed/item.length),gate=Math.min(ease(elapsed/item.entry),ease((item.length-elapsed)/item.entry)),head=item.kind==='head',horse=item.kind==='horse'&&!!media?.frames?.length,symbol=item.kind==='symbol'||item.kind==='horse'&&!horse,patternOnly=item.kind==='pattern',plant=item.kind==='plant',pair=plant&&item.pair&&charts.length===2,panel=!patternOnly&&!head&&!pair&&item.panel&&Math.max(W,H)>=Math.min(W,H)*1.4,landscape=W>=H,offsetX=panel&&landscape?-item.side*W*.12:0,offsetY=panel&&!landscape?-item.side*H*.12:0;
  const symbolName=symbols[Math.floor(item.key*symbols.length)],hw=head?gate:0;
  dg.clearRect(0,0,W,H);dg.drawImage(ground,0,0);og.fillStyle='#'+palette[4];og.fillRect(0,0,W,H);
  let fieldCells=0,horseCells=0,symbolCells=0,plantCells=0,visibleHeadCells=0;
  const rank=(x,y)=>clamp(.5+.31*Math.sin(x*.083+y*.061+item.key*6.283)+.17*Math.cos(y*.137-x*.029+item.variant*6.283));
  const inPanel=(px,py)=>item.side*(landscape?px:py)>=(landscape?W:H)*.235+side*.013*Math.sin((landscape?py:px)*.035+phase*Math.PI*2);
  if(patternOnly||panel){const f=designs[item.pattern],shift=1.65*Math.sin(phase*Math.PI*2+item.key*6.283),integer=Math.floor(shift),frac=shift-integer,roles=panel?[4,2,3,2]:item.variant<.33?[4,5,2,3]:item.variant<.66?[4,2,5,3]:[4,3,2,5],id=[s,item.id,Math.round(gate*32),Math.round(shift*12),Math.floor(phase*10)].join(':');
   if(cache!==id){bc.clearRect(0,0,W,H);bandCount=0;for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=(j*nx+i)*4,x=i-cols,y=j-rows;if(rank(x,y)>gate||panel&&!inPanel(x*P,y*P*.75))continue;const n=f(x+integer+(rank(x+31,y+13)<frac?1:0),y,phase*2),role=roles[n]??4;if(role!==4){tile(bc,role,placement[k+2],placement[k],placement[k+1]);bandCount++}}cache=id}
   dg.drawImage(bands,0,0);fieldCells=bandCount;
  }
  if(plant){if(pair){for(const {g,x,y} of charts)plantCells+=paintPlant(dg,g,x,y,gate)}else{const kind=item.variant<.5?'oak':'holly',g=plantChart(kind);plantCells+=paintPlant(dg,g,(W-g.width*P)/2+offsetX,(H-g.height*P*.75)/2+offsetY,gate)}}
  else if(horse||symbol){const animal=horse?frameAt(media,elapsed*1000):null,horseW=side*(.49+.32*item.variant+.02*pulse),horseH=horseW*(media?media.height/media.width:1),motif={name:symbolName,motion:item.variant<.5?'grow':'rotate',phase:item.key*6.283,index:Math.floor(item.variant*26)},rx=Math.ceil((side*.52+Math.abs(offsetX))/P),ry=Math.ceil((side*.52+Math.abs(offsetY))/(P*.75));
   for(let j=Math.min(ny-1,rows+ry);j>=Math.max(0,rows-ry);j--)for(let i=Math.min(nx-1,cols+rx);i>=Math.max(0,cols-rx);i--){const k=(j*nx+i)*4,x=i-cols,y=j-rows,px=x*P-offsetX,py=y*P*.75-offsetY;let role=4;if(panel&&inPanel(x*P,y*P*.75))continue;
    if(animal&&gate>0){const U=.5+px/horseW,V=.5+py/horseH;if(U>=0&&U<1&&V>=0&&V<1&&animal.mask[Math.floor(V*media.height)*media.width+Math.floor(U*media.width)]>=46&&rank(x,y)<gate){role=5;horseCells++}}
    if(symbol){const n=centralSymbolRole(motif,designs,px,py,side*(1.45+item.key*.65),elapsed*1000,gate);if(n){role=[4,5,3,2][n]??5;symbolCells++}}
    if(role!==4)tile(dg,role,placement[k+2],placement[k],placement[k+1]);
   }
  }else if(head&&hw>0){if(portraitTick!==Math.floor(t*8)){portraitTick=Math.floor(t*8);sg.clearRect(0,0,W,H);const q=old.render(t,'portrait');sg.imageSmoothingEnabled=false;sg.drawImage(q.scan,hx,hy,hs,hs)}}
  og.drawImage(decor,0,0);
  if(head&&hw>0){og.save();if(hw<.999){og.beginPath();for(let y=0;y<H;y+=P*.75)for(let x=0;x<W;x+=P){if(rank((x-W/2)/P,(y-H/2)/(P*.75))>=hw)continue;og.rect(x,y,P+.5,P*.75+.5);visibleHeadCells++}og.clip()}else visibleHeadCells=nx*ny;og.drawImage(scan,0,0);og.restore()}
  return {canvas:out,decor,scan,coverage,head,horse,symbol,headWeight:hw,fieldCells,horseCells,symbolCells,plantCells,palette,cycle,horseCycle:horse,field:patternOnly||panel?item.pattern:null,symbolName,kind:item.kind,patternOnly,panel,segment:item.id,planSeed:s,borderCells:0,visibleHeadCells,gate};
 }

 return {render,charts,central,palette,W,H};
}
