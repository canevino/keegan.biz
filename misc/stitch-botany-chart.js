/* Counted botanical chart: only the actual owned Botany trace outlines and
 * clustered woody axes, not a rendered image, are sampled into yarn roles. */
import { createBotanyEngine } from './botany-engine.js?v=shared1';
const I=[1,0,0,1,0,0],number=/-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const nums=s=>(s.match(number)||[]).map(Number);
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const apply=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
function matrix(s=''){
  let M=I;
  let rest=s.replace(/(translate|rotate|scale)\(([^)]+)\)/g,(_,kind,v)=>{
    const a=nums(v); if(!a.length||a.some(x=>!Number.isFinite(x)))throw Error('invalid transform');
    let b=I;
    if(kind==='translate'&&a.length<=2)b=[1,0,0,1,a[0],a[1]||0];
    else if(kind==='scale'&&a.length<=2)b=[a[0],0,0,a[1]??a[0],0,0];
    else if(kind==='rotate'&&(a.length===1||a.length===3)){
      const r=a[0]*Math.PI/180,c=Math.cos(r),sn=Math.sin(r);b=[c,sn,-sn,c,0,0];
      if(a.length===3)b=mul(mul([1,0,0,1,a[1],a[2]],b),[1,0,0,1,-a[1],-a[2]]);
    }else throw Error('unsupported transform');
    M=mul(M,b);return '';
  }).trim();
  if(rest)throw Error('unsupported transform'); return M;
}
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)="([^"]*)"/g)].map(x=>[x[1],x[2]]));
function flattenPath(d){
  const tokens=d.match(/[MLQCZ]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)||[];
  const remainder=d.replace(/[MLQCZ]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[\s,]/g,'');
  if(remainder||tokens[0]!=='M')throw Error('unsupported trace path');
  let i=0,points=[],p=null,closed=false;
  const get=()=>{const a=[Number(tokens[i++]),Number(tokens[i++])];if(a.some(x=>!Number.isFinite(x)))throw Error('trace coordinate');return a;};
  while(i<tokens.length){
    const c=tokens[i++];
    if(c==='M'){if(p)throw Error('multiple trace subpaths');p=get();points.push(p);}
    else if(c==='L'){p=get();points.push(p);}
    else if(c==='Z'){closed=true;if(i!==tokens.length)throw Error('unexpected trace tail');}
    else if(c==='Q'||c==='C'){
      const a=p,b=get(),q=get(),e=c==='C'?get():q;
      for(let j=1;j<=6;j++){const t=j/6,u=1-t;points.push(c==='C'?[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*q[0]+t*t*t*e[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*q[1]+t*t*t*e[1]]:[u*u*a[0]+2*u*t*b[0]+t*t*q[0],u*u*a[1]+2*u*t*b[1]+t*t*q[1]]);}
      p=e;
    }else throw Error('trace command');
  }
  if(points.length<2)throw Error('short trace');return {points,closed};
}
// The exact generator's trusted SVG has a nested group per leaf/socket and
// each traced specimen's first path is its actual outline clipping path.
// Only these paths, actual woody centerlines and reported fruit shapes qualify.
export function parseBotanicalGeometry(svg,diagnostic){
  if(!diagnostic?.study||!Array.isArray(diagnostic.arcs)||!diagnostic.arcs.length)throw Error('cluster study required');
  const stack=[{m:I,leaf:null,specimen:null,organ:null}],leaves=[],organs=[],basePaths=[];
  for(const match of svg.matchAll(/<\/?g\b[^>]*>|<path\b[^>]*>|<circle\b[^>]*>/g)){
    const tag=match[0],parent=stack.at(-1);
    if(tag.startsWith('</g')){if(stack.length<2)throw Error('group underflow');stack.pop();continue;}
    const a=attrs(tag);
    if(tag.startsWith('<g')){
      const m=mul(parent.m,matrix(a.transform));
      const leaf=a['data-attachment']?{anchor:nums(a['data-attachment']),axis:a['data-axis'],node:Number(a['data-node'])}:parent.leaf;
      const specimen=a['data-specimen']?{species:a['data-specimen'],variant:Number(a['data-variant']),done:false}:parent.specimen;
      const organ=a['data-life-origin']?{origin:apply(m,nums(a['data-life-origin'])),stalks:[],shapes:[]}:parent.organ;
      if(a['data-life-origin'])organs.push(organ);
      stack.push({m,leaf,specimen,organ});continue;
    }
    if(tag.startsWith('<path')&&parent.specimen&&!parent.specimen.done){
      if(!parent.leaf||!a.d)throw Error('trace without socket');
      const {points,closed}=flattenPath(a.d); if(!closed)throw Error('open leaf');
      const {species,variant}=parent.specimen;parent.specimen.done=true;
      const q=points.map(p=>apply(parent.m,p));
      leaves.push({...parent.leaf,species,variant,outline:q,base:q[0]});
    }
    if(parent.organ&&a['data-pixel-organ']==='1'&&!String(a.fill).startsWith('url(')){
      if(tag.startsWith('<circle')){
        const center=apply(parent.m,[Number(a.cx),Number(a.cy)]),r=Number(a.r);
        if(!Number.isFinite(r)||r<=0)throw Error('fruit radius');
        const p=Array.from({length:20},(_,i)=>apply(parent.m,[Number(a.cx)+Math.cos(i*2*Math.PI/20)*r,Number(a.cy)+Math.sin(i*2*Math.PI/20)*r]));
        parent.organ.shapes.push({center,outline:p});
      } else if(a.d){
        const q=flattenPath(a.d);if(!q.closed)throw Error('open fruit');
        const p=q.points.map(z=>apply(parent.m,z));parent.organ.shapes.push({outline:p,center:p.reduce((u,v)=>[u[0]+v[0]/p.length,u[1]+v[1]/p.length],[0,0])});
      }
    }
    if(tag.startsWith('<path')&&a.fill==='none'&&a.d&&/^M[^MLQCZ]+Q[^MLQCZ]+$/.test(a.d)&&Number(a['stroke-width'])>=.9){
      const q=flattenPath(a.d).points.map(p=>apply(parent.m,p));
      if(parent.organ)parent.organ.stalks.push(q);else basePaths.push(q);
    }
  }
  if(stack.length!==1||leaves.length!==diagnostic.blades||!leaves.length)throw Error('foliage receipt mismatch');
  const arcs=diagnostic.arcs.map(a=>({...a,points:a.points.map(p=>[...p])}));
  for(const l of leaves){
    const host=arcs.find(a=>a.id===l.axis);if(!host||!host.points[l.node]||Math.hypot(host.points[l.node][0]-l.anchor[0],host.points[l.node][1]-l.anchor[1])>.03)throw Error('leaf socket mismatch');
  }
  for(const o of organs){
    const b=basePaths.find(p=>Math.hypot(p.at(-1)[0]-o.origin[0],p.at(-1)[1]-o.origin[1])<.05);
    if(!b||!o.shapes.length){o.skip=true;continue;}o.base=b;
  }
  return {arcs,leaves,organs:organs.filter(o=>!o.skip)};
}
const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
const bounds=p=>p.reduce((b,a)=>[Math.min(b[0],a[0]),Math.min(b[1],a[1]),Math.max(b[2],a[0]),Math.max(b[3],a[1])],[Infinity,Infinity,-Infinity,-Infinity]);
export function chartFromGeometry(geo,width=52,height=72){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<24||height<32||width>72||height>96)throw Error('invalid chart size');
  const all=[...geo.arcs.flatMap(a=>a.points),...geo.leaves.flatMap(a=>a.outline),...geo.organs.flatMap(o=>o.shapes.flatMap(a=>a.outline))];
  const [x0,y0,x1,y1]=bounds(all),scale=Math.min((width-6)/(x1-x0),((height-6)*.75)/(y1-y0));
  if(!Number.isFinite(scale)||scale<=0)throw Error('bad geometry bounds');
  const pos=p=>[(p[0]-(x0+x1)/2)*scale+width/2,(p[1]-(y0+y1)/2)*scale/.75+height/2];
  const grid=new Uint8Array(width*height);
  const put=(x,y,v)=>{x=Math.floor(x);y=Math.floor(y);if(x>=0&&x<width&&y>=0&&y<height)grid[y*width+x]=v;};
  // Four-connected supercover of actual transformed centerlines, preserving
  // slender stems and petioles that would vanish under area sampling.
  function line(a,b,color){
    let x=Math.floor(a[0]),y=Math.floor(a[1]),ex=Math.floor(b[0]),ey=Math.floor(b[1]);
    const dx=Math.abs(ex-x),dy=Math.abs(ey-y),sx=Math.sign(ex-x),sy=Math.sign(ey-y);let e=dx-dy;
    put(x,y,color);
    while(x!==ex||y!==ey){const e2=2*e;if(e2>-dy&&x!==ex){e-=dy;x+=sx;put(x,y,color);}if(e2<dx&&y!==ey){e+=dx;y+=sy;put(x,y,color);}}
  }
  function stroke(path,color){for(let i=1;i<path.length;i++)line(pos(path[i-1]),pos(path[i]),color);}
  function fill(poly,color){
    const p=poly.map(pos),[a,b,c,d]=bounds(p),painted=[];
    for(let y=Math.max(0,Math.floor(b));y<Math.min(height,Math.ceil(d));y++)for(let x=Math.max(0,Math.floor(a));x<Math.min(width,Math.ceil(c));x++){
      let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)if(inside([x+(i+.5)/4,y+(j+.5)/4],p))n++;
      if(n>=4){put(x,y,color);painted.push([x,y]);}
    }
    return painted;
  }
  for(const a of geo.arcs){
    stroke(a.points,3);
    if(a.depth===0&&a.width*scale>.7){
      // Subtle trunk weight only when wide enough for two real yarn cells.
      for(let i=1;i<a.points.length*.62;i++){
        const p=pos(a.points[i-1]),q=pos(a.points[i]),dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1;
        const r=.27*a.width*scale*(1-i/a.points.length);
        line([p[0]-dy/n*r,p[1]+dx/n*r],[q[0]-dy/n*r,q[1]+dx/n*r],3);
      }
    }
  }
  for(const l of geo.leaves){
    line(pos(l.anchor),pos(l.base),3);
    const pixels=fill(l.outline,1);
    if(!pixels.length)continue;
    const q=pos(l.base),nearest=pixels.reduce((a,b)=>Math.hypot(a[0]+.5-q[0],a[1]+.5-q[1])<=Math.hypot(b[0]+.5-q[0],b[1]+.5-q[1])?a:b);
    line(q,[nearest[0]+.5,nearest[1]+.5],1);
  }
  for(const o of geo.organs){
    stroke(o.base,3);for(const path of o.stalks)stroke(path,3);
    for(const z of o.shapes){let p=fill(z.outline,2);if(!p.length)put(...pos(z.center),2);}
  }
  // Quantized tiny, detached slivers are removed from the root component;
  // intentional narrow leaf and fruit connectors remain part of that component.
  const root=pos(geo.arcs[0].points[0]).map(Math.floor),start=root[1]*width+root[0],seen=new Uint8Array(grid.length),queue=[start];seen[start]=1;
  for(let i=0;i<queue.length;i++){const k=queue[i],x=k%width,y=Math.floor(k/width);for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(u>=0&&u<width&&v>=0&&v<height){const j=v*width+u;if(grid[j]&&!seen[j]){seen[j]=1;queue.push(j);}}}
  let discarded=0;for(let i=0;i<grid.length;i++)if(grid[i]&&!seen[i]){grid[i]=0;discarded++;}
  const counts=[0,0,0,0];for(const v of grid)counts[v]++;
  return {data:grid,width,height,counts,discarded,leaves:geo.leaves.length,arcs:geo.arcs.length,organs:geo.organs.length};
}
const mod=(a,b)=>((a%b)+b)%b;
export function createBotanicalPattern(seed=1,options={}){
  seed=Number(seed)>>>0||1;const engine=createBotanyEngine();
  const rand=engine.rng(engine.childSeed(seed,83901));
  const species=options.species||rand.choose(['oak','holly']);
  if(!['oak','holly'].includes(species))throw Error('unsupported traced species');
  const season=options.season||rand.choose(species==='oak'?['summer','autumn']:['summer','winter']);
  if(!['summer','autumn','winter'].includes(season)||(species==='oak'&&season==='winter'))throw Error('unsupported season');
  const settings={geometry:rand.choose(['ogee','gothic-pointed']),conform:18,ornament:0,pattern:'single',species,season,palette:'future',seed,leafForm:'traced-clusters',foliage:rand.int(70,84),finishLevel:0,bloom:65,curl:50,detail:15,pigment:0,wear:0,registration:0};
  const svg=engine.render(settings),geometry=parseBotanicalGeometry(svg,engine.diagnostics);
  const chart=chartFromGeometry(geometry,options.width,options.height);
  const {data,width,height}=chart;
  // Repeat at fixed stitch coordinates; optional gentle one-cell sway bends
  // whole upper rows, not grain, opacity or an image drawn over the stitches.
  const sample=(x,y,time=0)=>{
    const row=mod(Math.floor(y)+Math.floor(height/2),height);
    const taper=Math.sin(Math.PI*row/(height-1))*(1-row/(height-1));
    const shift=Math.round(1.8*taper*Math.sin(time*2*Math.PI/18));
    const col=mod(Math.floor(x)+Math.floor(width/2)-shift,width);
    return data[row*width+col];
  };
  return {...chart,species,season,seed,sample};
}
