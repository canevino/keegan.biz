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
 const border=make(),bg=border.getContext('2d'),bands=make(),bc=bands.getContext('2d');let cache='';
 for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){
 const k=(j*nx+i)*4,x=placement[k]+P,y=placement[k+1]+P,d=Math.round(Math.min(x/P,(W-x)/P,y/(P*.75),(H-y)/(P*.75))),l=Math.round(Math.min(x,W-x)/P)<Math.round(Math.min(y,H-y)/(P*.75))?j:i;
 if(d>5)continue;
 const stitch=designs['fair isle yoke'](l,d,0),r=d===1?5:d===5?2:stitch===3?3:stitch?2:4;
 tile(bg,r,placement[k+2],placement[k],placement[k+1])}
 function render(t,score={}){const media=deps.media,pulse=clamp(score.pressure||0);
  const cycle=Math.floor(t/64),z=((t%64)+64)%64,head=z>=16&&z<24;
  // Only one of three deterministic cycle classes admits the horse; no invented substitute.
  const horseCycle=((seed+2*cycle)%3+3)%3===2;
  const horse=z>=30&&z<42&&horseCycle&&media?.frames?.length,symbol=(z>=46&&z<54)||((!horseCycle||!media?.frames?.length)&&z>=30&&z<42);
  const hw=head?Math.min(ease((z-16)/.75),ease((24-z)/.75)):0;
  const section=((Math.floor(t/16)+seed-41)%fields.length+fields.length)%fields.length,age=z%16,a=designs[fields[section]],b=designs[fields[(section+1)%fields.length]],blend=ease((age-12)/4),shift=Math.sin(z*Math.PI/32)*2;
  dg.clearRect(0,0,W,H);dg.drawImage(ground,0,0);og.fillStyle='#'+palette[4];og.fillRect(0,0,W,H);
  const animal=horse?frameAt(media,(z-30)*1000):null,horseWeight=horse?Math.min(ease((z-30)/2),ease((42-z)/2)):0,horseW=side*(.34+.22*horseWeight+.026*pulse),horseH=horseW*(media?media.height/media.width:1);
  const symbolStart=z>=46?46:30,symbolEnd=z>=46?54:42,symbols=['Claddagh','stars','hearts','Alphabet','spades','numbers'],symbolName=symbols[((cycle+seed-41+(z<46?2:0))%symbols.length+symbols.length)%symbols.length];
  let fieldCells=0,horseCells=0,symbolCells=0,plantCells=0;
  const key=[section,Math.round(shift),Math.round(blend*24),Math.round(z*10)].join(':');
  const stable=(blend===0)&&(z<12||z>=16&&z<24||z>=30&&z<42||z>=46&&z<54||z>=60);
  const id=stable?[section,Math.round(shift),z<12?0:z<24?1:z<42?2:z<54?3:4].join('/'):key;
  if(cache!==id){bc.clearRect(0,0,W,H);
  for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){
   const k=(j*nx+i)*4,x=i-cols,y=j-rows,px=x*P,py=y*P*.75;
   const u=px/reserveX,v=py/reserveY,sx=px+W/2,sy=py+H/2;
   // Continuous signed-distance handoffs between three textile openings; reserve only demanded focus.
   const pointed=Math.max(Math.abs(u)*.93,Math.abs(v)*.83,Math.abs(u)*.6+Math.max(0,-v)*.62);
   const oval=Math.hypot(u,v),band=Math.max(Math.abs(u)*.76,Math.abs(v)*1.4),diamond=Math.abs(u)*.90+Math.abs(v)*.72;
   let center=pointed;const morph=(a,b,k)=>a+(b-a)*ease(k);
   if(z>=12&&z<16)center=morph(pointed,oval,(z-12)/4);
   else if(z>=16&&z<24)center=oval;
   else if(z>=24&&z<30)center=morph(oval,band,(z-24)/6);
   else if(z>=30&&z<42)center=band;
   else if(z>=42&&z<46)center=morph(band,diamond,(z-42)/4);
   else if(z>=46&&z<54)center=diamond;
   else if(z>=54)center=morph(diamond,pointed,(z-54)/6);
   const plantReserve=charts.some(({g,x,y})=>sx>=x-2*P&&sx<=x+g.width*P+2*P&&sy>=y-2*P&&sy<=y+g.height*P*.75+2*P),quiet=center<1||plantReserve;
   let role=4;
   if(!quiet){const cut=.5+.36*Math.sin(x*.19+y*.13+z*.1),fn=blend>cut?b:a,n=fn(x+Math.round(shift),y,0);role=[4,2,3,5][n]??4;fieldCells++}
   if(role!==4)tile(bc,role,placement[k+2],placement[k],placement[k+1])
  }
  cache=id}dg.drawImage(bands,0,0);
  if(animal||symbol){
   const motif={name:symbolName,motion:cycle%2?'grow':'rotate',phase:.37,index:((seed+cycle)%26+26)%26},rx=Math.ceil(side*.56/P),ry=Math.ceil(side*.56/(P*.75));
   for(let j=Math.min(ny-1,rows+ry);j>=Math.max(0,rows-ry);j--)for(let i=Math.min(nx-1,cols+rx);i>=Math.max(0,cols-rx);i--){
    const k=(j*nx+i)*4,px=(i-cols)*P,py=(j-rows)*P*.75;
    let role=4;
   if(animal&&horseWeight>0){const U=.5+px/horseW,V=.5+py/horseH;if(U>=0&&U<1&&V>=0&&V<1&&animal.mask[Math.floor(V*media.height)*media.width+Math.floor(U*media.width)]>=46){role=5;horseCells++}}
   if(symbol){const n=centralSymbolRole(motif,designs,px,py,side*(1+.065*pulse),(z-symbolStart)*1000,Math.min(ease((z-symbolStart)/1.5),ease((symbolEnd-z)/1.5)));if(n){role=[4,5,3,2][n]??5;symbolCells++}}
    if(role!==4)tile(dg,role,placement[k+2],placement[k],placement[k+1])
   }
  }
  for(let i=0;i<charts.length;i++){const {g,x,y}=charts[i],start=i*2,gr=z<14?ease((z-start)/(12-start)):z<56?1:ease((64-z)/8);plantCells+=paintPlant(dg,g,x,y,gr)}
  if(!head&&!horse&&!symbol){const cg=z<16?Math.min(ease(z/5),ease((16-z)/2)):z>=24&&z<30?Math.min(ease((z-24)/2),ease((30-z)/1.5)):z>=42&&z<46?Math.min(ease((z-42)/1.5),ease((46-z)/1.5)):z>=54?Math.min(ease((z-54)/4),ease((64-z)/3)):0;
   plantCells+=paintPlant(dg,central,(W-central.width*P)/2,(H-central.height*P*.75)/2,cg)}
  if(head){
   dg.globalCompositeOperation='destination-out';dg.drawImage(mask,0,0);dg.globalCompositeOperation='source-over';
   if(portraitTick!==Math.floor(t*8)){
    portraitTick=Math.floor(t*8);sg.clearRect(0,0,W,H);
    const q=old.render(t,'portrait');sg.imageSmoothingEnabled=false;sg.drawImage(q.scan,hx,hy,hs,hs)
   }
  }
  og.drawImage(decor,0,0);if(head&&hw>0){og.globalAlpha=hw;og.drawImage(scan,0,0);og.globalAlpha=1}
  og.drawImage(border,0,0);return {canvas:out,decor,scan,coverage,head,horse:!!horse,symbol,headWeight:hw,fieldCells,horseCells,symbolCells,plantCells,palette,cycle,horseCycle,field:fields[section],symbolName};
 }
 return {render,charts,central,palette,W,H};
}
