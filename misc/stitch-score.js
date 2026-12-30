// Watch review. Chart geometry comes from the existing counted samplers.
// Compare complete trials, including the cost of reaching a following field.
export function merit(c, prior, field, following, contrast) {
  const crowd=c.horses.reduce((a,h)=>a+h.size*h.size*.73,0);
  const quiet=(1-crowd)*(1-field.density);
  const fit=c.layout==='patterned'?.66:c.layout==='miniature'?.42:.52;
  const same=prior && c.horses.length===prior.horses.length;
  const walk=same?c.horses.reduce((d,h,i)=>{
    const a=prior.horses[i];
    return d+Math.hypot(a.x-h.x,a.y-h.y)+Math.abs(a.size-h.size);
  },0):.55;
  const legible=Math.min(6,contrast(c.roles.ink,c.roles.ground));
  const rails=Number(c.outerFrame)+Number(c.innerFrame);
  const next=following.some(f=>f.category!==field.category && Math.abs(f.density-field.density)<.24);
  return Math.exp(1.8-3*Math.abs(quiet-fit)-walk*.55+.12*legible+
    (next?.28:0)-(rails===2&&field.density>.5?.8:0)-
    (prior?.chapter===field.category?.10:0)+(prior?.story?.family===c.story?.family?.32:0)-(c.degraded?5:0));
}

export function schedule(cues,random) {
  let total=0,clock=0;
  cues.forEach((c,i)=>{
    const draw=random(),detail=random(),long=i%5===3||draw>.8,next=cues[(i+1)%cues.length];
    const hold=long?24+6*detail:draw<.45?12+4*detail:18+4*detail;
    // Counted rhythm is still seed-weighted rather than a repeating fixed
    // timer. Quiet repeats release sooner; rooted or central tableaux get
    // enough room for the real terminal growth and the horse gait.
    const focal=!!(c.horseVisible||c.symbol||c.botany);
    c.hold=Math.round(1000*(c.botany?Math.max(hold,18+5*detail):focal?hold:Math.min(19,9+hold*.32)));
    if(i===0)c.hold=2200;
    const change=random(),rootHandoff=c.botany||next?.botany,soloHandoff=c.horseVisible!==next?.horseVisible;
    c.change=Math.round(rootHandoff?6900+2700*change:soloHandoff?5800+2600*change:5100+2800*change);
    c.start=total;c.length=c.hold+c.change;c.clock=clock;
    clock+=c.hold;total+=c.length;
    c.anchors=['field',...(c.outerFrame?['perimeter']:[]),...(c.innerFrame?['rail']:[]),
      ...c.horses.map((_,j)=>'horse/'+j),...(c.symbol?['center']:[]),
      ...Array.from({length:c.botany?.plantCount||0},(_,j)=>'root/'+j)];
  });
  return total;
}

// One fixed lattice. Cache connectivity once, using actual cell coordinates.
function neighbours(grid) {
  if(grid.links)return grid.links;
  const byKey=new Map(grid.cells.map(({x,y},i)=>[x+65536*y,i]));
  return grid.links=grid.cells.map(({x,y})=>{
    const k=x+65536*y;
    return [1,-1,65536,-65536,65535,-65535,65537,-65537]
      .map(d=>byKey.get(k+d)).filter(i=>i!==undefined);
  });
}

// Walk each connected shape from shared foreground stitches. Where no
// anchor survives, start at the lowest connected root or nearest centre.
function distances(grid,part,other,fieldFlow=null,role=null,otherRole=null) {
  const links=neighbours(grid),cells=grid.cells;
  const seen=new Uint8Array(cells.length),rank=new Float32Array(cells.length);
  for(let i=0;i<cells.length;i++){
    if(seen[i]||!part[i])continue;
    const component=[i],queue=[];
    seen[i]=1;
    let root=i,best=Infinity,shared=-1,sharedCost=Infinity;
    const sparse=fieldFlow?.has(part[i]);
    for(const j of component){
      const {x,y}=cells[j],cost=part[j]===4?-y*1024+Math.abs(x):x*x+y*y;
      if(cost<best){root=j;best=cost;}
      if(other[j]===part[j]&&part[j]!==4){
        if(!sparse){queue.push(j);seen[j]=2;}
        else{
          const score=cost+(role[j]===otherRole[j]?0:1e12);
          if(score<sharedCost){shared=j;sharedCost=score;}
        }
      }
      for(const n of links[j])if(!seen[n]&&part[n]===part[i]){
        component.push(n);seen[n]=1;
      }
    }
    if(!queue.length){const anchor=shared>=0?shared:root;queue.push(anchor);seen[anchor]=2;}
    let depth=1;
    for(const j of queue)for(const n of links[j])if(seen[n]===1&&part[n]===part[i]){
      seen[n]=2;rank[n]=rank[j]+1;depth=Math.max(depth,rank[n]);queue.push(n);
    }
    for(const j of component)rank[j]/=depth;
  }
  return rank;
}

export function connect(grid,a,b) {
  // Role 1 is the repeat field, 3 is the focal motif. Rank these
  // independently so their motion windows never collapse into one.
  const plant=a.growth||b.growth,fields=new Map([[1,[]],[3,[]]]);
  for(let i=0;i<grid.cells.length;i++){
    const old=a.part[i],next=b.part[i];
    if((old!==next||a.role[i]!==b.role[i])&&!(next===4&&b.growth)&&!(old===4&&a.growth))
      fields.get(next||old)?.push(i);
  }
  const broad=new Set();
  for(const [id,list] of fields)if(list.length>=32&&list.length>=grid.cells.length*.10)broad.add(id);
  const leave=distances(grid,a.part,b.part,broad,a.role,b.role);
  const enter=distances(grid,b.part,a.part,broad,b.role,a.role);
  const plantLeave=plant&&broad.size?distances(grid,a.part,b.part):leave;
  const plantEnter=plant&&broad.size?distances(grid,b.part,a.part):enter;
  const starts=[0,0,.29,.52,.76,.52],spans=[0,.29,.23,.24,.24,.24];
  const clear=plant?new Float32Array(grid.cells.length):null;
  const when=grid.cells.map((cell,i)=>{
    const old=a.part[i],next=b.part[i],region=next||old;
    // Old stitches beneath a future stem must recede with their old
    // neighbours, never prefigure the outline of an unborn leaf.
    const offset=(Math.sin(cell.x*.17+cell.y*.12)+1)*.075;
    if(next===4&&b.growth){
      clear[i]=.56*(starts[old]+spans[old]*(.85*(1-plantLeave[i])+offset));
      return .44+.55*b.growth[i];
    }
    if(old===4&&a.growth){
      clear[i]=.01+.55*(1-a.growth[i]);
      return .57+.56*(starts[next]+spans[next]*(.85*plantEnter[i]+offset));
    }
    if(!region||old===next&&a.role[i]===b.role[i])return 0;
    const local=next?enter[i]:1-leave[i];
    const t=starts[region]+spans[region]*(.85*local+offset);
    return !plant?t:b.growth?t*.56:.57+t*.56;
  });
  for(const id of broad){
    const field=fields.get(id),rank=i=>b.part[i]?enter[i]:1-leave[i];
    field.sort((i,j)=>rank(i)-rank(j)||when[i]-when[j]||i-j);
    for(let k=0;k<field.length;k++){
      const t=starts[id]+spans[id]*(k+.5)/field.length;
      when[field[k]]=!plant?t:b.growth?t*.56:.57+t*.56;
    }
  }
  return {when,clear};
}

// Follow the actual projected wood, then its petioles and leaf cells.
// A parent always precedes its children. Exclude detached raster fragments
// rather than seeding a new independent plant at every isolated leaf.
export function rootFrame(grid,chart,wood,descriptor) {
  const {part,role}=chart,links=neighbours(grid),cells=grid.cells;
  const growth=new Float32Array(part.length),parent=new Int32Array(part.length).fill(-1);
  const roots=[],order=[],seen=new Uint8Array(part.length);
  const candidates=[];
  for(let i=0;i<part.length;i++)if(part[i]===4)candidates.push(i);
  const turn=['tree','asymmetric'].includes(descriptor.routeStyle)?0:descriptor.pathVariant||0;
  // Invert the orientation used by the trained paths in Botany.
  for(let j=0;j<descriptor.plantCount;j++){
    let x=descriptor.plantCount===2?(j?.076:-.076):-.05,y=.37;
    for(let n=0;n<turn;n++)[x,y]=[-y,x];
    let root=-1,best=Infinity;
    for(const i of candidates){
      if(seen[i])continue;
      const dx=cells[i].x*grid.pitch/(grid.width-24*grid.pitch)-x;
      const dy=cells[i].y*.75*grid.pitch/(grid.height-24*grid.pitch)-y;
      const d=dx*dx+dy*dy+(wood[i]?0:.035);
      if(d<best){best=d;root=i;}
    }
    if(root<0)continue;
    roots.push(root);seen[root]=1;
  }
  // Integer path costs make travel along stems faster than spreading
  // across a broad leaf. Stagger the two roots without clipping the frame.
  const buckets=[];
  const push=(i,t)=>{growth[i]=t;(buckets[t]??=[]).push(i);};
  roots.forEach((i,j)=>push(i,1+j*9));
  let end=1;
  for(let t=1;t<buckets.length;t++)for(const i of buckets[t]||[]){
    if(growth[i]!==t)continue;
    end=t;order.push(i);
    for(const n of links[i]){
      if(part[n]!==4||seen[n])continue;
      const arrival=t+(wood[n]?1:4);
      if(growth[n]&&growth[n]<=arrival)continue;
      parent[n]=i;push(n,arrival);
    }
  }
  for(const i of candidates){
    if(!growth[i]){part[i]=0;role[i]='ground';}
    else growth[i]/=end;
  }
  if(order.length)Object.assign(chart,{growth,parent,roots});
}

// Connected foreground components persist from the visible swatch.
// Grow through newly occupied stitch cells from surviving intersections.
// Ground follows nearby stitches, with no fixed rectangular subdivision.
export function entryPlan(grid,tiles,colorOf,target) {
  const counts=new Map(),colors=tiles.map(colorOf);
  for(const color of colors)counts.set(color,(counts.get(color)||0)+1);
  const ground=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
  const links=neighbours(grid),cells=grid.cells;
  const ink=colors.map(c=>Number(c!==ground)),seen=new Uint8Array(cells.length);
  const motifs=[],when=new Float32Array(cells.length),front=[];
  const enter=distances(grid,target.part,ink),leave=distances(grid,ink,target.part);
  for(let i=0;i<cells.length;i++){
    if(seen[i]||!ink[i])continue;
    const members=[i];seen[i]=1;
    let anchor=i,best=Infinity;
    for(const j of members){
      const {x,y}=cells[j],cost=(target.part[j]?0:1e9)+x*x+y*y;
      if(cost<best){best=cost;anchor=j;}
      for(const n of links[j])if(!seen[n]&&ink[n]){
        seen[n]=1;members.push(n);
      }
    }
    const {x,y}=cells[anchor];
    motifs.push({id:'entry/'+x+'/'+y,anchor,members,shared:best<1e9});
    const start=.24+.21*Math.sin(.41*x+.27*y+Math.sin(y*.43));
    for(const j of members){
      when[j]=start+.24*(1-leave[j]);front.push(j);
    }
  }
  for(const j of front)for(const n of links[j])if(!seen[n]){
    seen[n]=1;when[n]=when[j];front.push(n);
  }
  for(let i=0;i<when.length;i++){
    const {x,y}=cells[i],bend=.5+.25*Math.sin(x*.31+y*.16)+.25*Math.cos(y*.37-x*.12);
    if(!ink[i])when[i]=.48*when[i]+.28*bend+.12*enter[i];
    if(target.part[i]>1)when[i]=.75+.23*enter[i];
  }
  return {motifs,when,tiles,colors,ground};
}
