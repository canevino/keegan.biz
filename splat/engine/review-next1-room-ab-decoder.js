/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Decoder for the supplied gzip SPZ v2 format and asynchronous view-depth sorter.
// Independently authenticated exact scans and shape-specific coverage ordering.
let objectCoverageIds=Object.create(null);
const objectCoveragePins=Object.freeze([{"file":"soccer-ball.spz","count":198265,"bytes":3390275,"sha256":"560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1","group":11,"decodedSHA256":"c5e1bf47d41782932b81fe85027d9467b8e7b889dd5fcd7e7befb28600e75cd0"},{"file":"gira-can.spz","count":134403,"bytes":2334115,"sha256":"d5a95c1f904f77d0090c5c0d87a5b3d13e81040f186232f75d5694abc84b5532","group":12,"decodedSHA256":"18dc30640e202ba5ab6a43fca22e950c1ee449dc77fb8fa88fbeaa21e6866ab4"},{"file":"guinness-v02.spz","count":74582,"bytes":1309072,"sha256":"b68003750930151d1d63ae70d3f1b9afafb1fa9966f09216b02e0e60d73076a1","group":12,"decodedSHA256":"139fdbcee816f8819daeece48a734ccb5449feb2b0ae3bab6938be706291969c"},{"file":"gansett-v10.spz","count":110790,"bytes":1974470,"sha256":"36805b20e160eb4bb4e47eacf02dbd3821636bdd042ebabc58c4af5ec4719f2b","group":12,"decodedSHA256":"16ad5f2d557d342c50d53eb09c3633cfdf1a9fa1054af43876e0f9e9866add23"}].map(Object.freeze));
function coveragePin(f,files){
 if(!f||!Array.isArray(files)||files.filter(r=>r?.group===f.group).length!==1||f.head||f.additive||f.windowBacking||f.normalFile||(f.layers||[]).length)return null;
 let u;try{u=new URL(f.file);}catch{return null;}
 return objectCoveragePins.find(p=>p.group===f.group&&p.count===f.count&&p.bytes===f.bytes&&p.sha256===f.sha256&&u.pathname==='/splat/assets/'+p.file&&u.search==='?v='+p.sha256.slice(0,12))||null;
}
async function coverageVerified(f,files,b){
 const pin=coveragePin(f,files);if(!pin||!(b instanceof Uint8Array)||b.length!==16+pin.count*28||b[12]!==1||b[13]!==12)return false;
 try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');return hash===pin.decodedSHA256;}catch{return false;}
}
function coverageList(group,limit,original){
 const alt=objectCoverageIds[group];return limit<original.length&&alt?.length===original.length?alt:original;
}
function ballCoverageOrder(order,positions,attr){
 const side=80,representatives=new Int32Array(side*side),scores=new Float64Array(side*side);
 representatives.fill(-1);scores.fill(-1);
 for(let j=0;j<order.length;j++){const i=order[j],k=i*4,x=positions[k],y=positions[k+1],z=positions[k+2],den=Math.abs(x)+Math.abs(y)+Math.abs(z);
  if(!(den>0))continue;let u=x/den,v=y/den;if(z<0){const a=u;u=(1-Math.abs(v))*(u>=0?1:-1);v=(1-Math.abs(a))*(v>=0?1:-1);}
  const bx=Math.max(0,Math.min(side-1,Math.floor((u+1)*.5*side))),by=Math.max(0,Math.min(side-1,Math.floor((v+1)*.5*side))),bin=bx+by*side;
  const b=attr[k+1],sx=Math.exp((b&255)/16-10),sy=Math.exp(((b>>>8)&255)/16-10),sz=Math.exp(((b>>>16)&255)/16-10);
  const score=(attr[k]>>>24)/255*Math.sqrt(sx*sy*sz)*Math.min(1,.006/Math.max(sx,sy,sz));
  if(score>scores[bin]){scores[bin]=score;representatives[bin]=j;}
 }
 const rep=new Uint8Array(order.length),out=new Uint32Array(order.length);for(const j of representatives)if(j>=0)rep[j]=1;
 let at=0;for(let j=0;j<order.length;j++)if(rep[j])out[at++]=order[j];
 for(let j=0;j<order.length;j++)if(!rep[j])out[at++]=order[j];
 return out;
}
// Separate source-only proposal. Pass original decoded local ID order for one authenticated cylindrical object.
// Never call across mixed objects; no source data modification. Use this alternative only for reduced budgets.
function canCoverageOrder(order,positions,attr){
 const radii=[];
 for(let j=0;j<order.length;j++){const k=4*order[j],r=Math.hypot(positions[k],positions[k+1]);if(Math.abs(positions[k+2])<.44&&r>.1)radii.push(r);}
 if(!radii.length)return order.slice();
 radii.sort((a,b)=>a-b);const mid=radii.length>>1,R=radii.length%2?radii[mid]:(radii[mid-1]+radii[mid])/2;
 if(!Number.isFinite(R)||R<=.1)return order.slice();
 const W=128,H=96,C=40,sideCount=W*H,total=sideCount+2*C*C;
 const reps=new Int32Array(total),score=new Float64Array(total);reps.fill(-1);score.fill(-1);
 const clamp=(x,n)=>Math.max(0,Math.min(n-1,Math.floor(x)));
 for(let j=0;j<order.length;j++){
  const i=order[j],k=i*4,x=positions[k],y=positions[k+1],z=positions[k+2],r=Math.hypot(x,y);
  let bin;if(Math.abs(z)>=.44){bin=sideCount+(z>0?C*C:0)+clamp((x+R*1.15)/(2*R*1.15)*C,C)+C*clamp((y+R*1.15)/(2*R*1.15)*C,C);}
  else if(r>R*.78){bin=clamp((Math.atan2(y,x)+Math.PI)/(2*Math.PI)*W,W)+W*clamp((z+.44)/.88*H,H);}
  else continue;
  const b=attr[k+1],sx=Math.exp((b&255)/16-10),sy=Math.exp((b>>>8&255)/16-10),sz=Math.exp((b>>>16&255)/16-10);
  const s=(attr[k]>>>24)/255*Math.sqrt(sx*sy*sz)*Math.min(1,.010/Math.max(sx,sy,sz));
  if(s>score[bin]){score[bin]=s;reps[bin]=j;}
 }
 const seen=new Uint8Array(order.length),out=new Uint32Array(order.length);let at=0;
 for(const j of reps)if(j>=0)seen[j]=1;
 for(let j=0;j<order.length;j++)if(seen[j])out[at++]=order[j];
 for(let j=0;j<order.length;j++)if(!seen[j])out[at++]=order[j];
 return out;
}

let positions,groups,subjects,headIds,baseHeadIds,headOrder,headSampleIds,cloud,morphSeed,cloudSeed,candidateRank,rankedBase,repairIds,extraIds,layerIds,layerTotals,objectIds,windowIds,N=0,ids,keys,counts,offsets;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash32(x){x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);x^=x>>>16;return x>>>0;}
function rnd(x){return (hash32(x)&0x00ffffff)/16777216;}
function i24(b,i){const x=b[i]|b[i+1]<<8|b[i+2]<<16;return x&0x800000?x-0x1000000:x;}
async function fetchGeometry(f){const file=f.file;let last;for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(file,{...(attempt?{cache:'reload'}:{}),signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('HTTP '+r.status);let raw;if(f.roomABVerified){raw=await r.arrayBuffer();if(raw.byteLength!==f.bytes)throw Error('Compressed byte count mismatch');const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');if(actual!==f.sha256)throw Error('Compressed SHA mismatch');}const stream=(raw?new Blob([raw]).stream():r.body).pipeThrough(new DecompressionStream('gzip'));return new Uint8Array(await new Response(stream).arrayBuffer());}catch(error){last=error;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));}}throw Error('Scene asset '+file+': '+last.message);}
async function decode(files,recovery=false,verifyRow=null){N=0;objectCoverageIds=Object.create(null);const coverageVerifiedGroups=new Set();
 const layerSet=new Set();let expected=0;
 for(const f of files){
  if(!Number.isSafeInteger(f.count)||f.count<1||![0,1,2,3,6,7,8,9,11,12,13,14].includes(f.group)||(f.head&&f.group!==0))throw Error('Invalid point inventory');
  expected+=f.count*(f.head?2:1);if(expected>0xffffff)throw Error('Packed point overflow');
  let sum=0;for(const l of f.layers||[]){
   if(!Number.isInteger(l.id)||l.id<1||l.id>65535||layerSet.has(l.id)||!Number.isSafeInteger(l.count)||l.count<1)throw Error('Invalid layer');
   layerSet.add(l.id);sum+=l.count;
  }
  if(sum&&sum!==f.count)throw Error('Layer count mismatch');
 }
 let buffers=[],roomReceipts=[];const downloads=[];const launch=j=>{if(j<files.length)downloads[j]=fetchGeometry(files[j]).then(b=>({b}),error=>({error}));};for(let j=0;j<3;j++)launch(j);for(let j=0;j<files.length;j++){const f=files[j],result=await downloads[j];downloads[j]=null;if(result.error)throw result.error;const b=result.b;launch(j+3);const d=new DataView(b.buffer);if(d.getUint32(0,true)!==0x5053474e||d.getUint32(4,true)!==2)throw Error('Unsupported SPZ format '+f.file);const n=d.getUint32(8,true);if(f.count!=null&&n!==f.count)throw Error('Scene point count mismatch '+f.file);const degree=b[12],stride=[0,9,24,45][degree];if(stride===undefined||b.length!==16+n*(19+stride))throw Error('Invalid SPZ length '+f.file);if(f.roomABVerified){if(degree!==(f.group>=6||f.windowBacking?0:1)||b[13]!==12)throw Error('Unexpected room SPZ format '+f.file);roomReceipts.push({file:f.file,sha256:f.sha256,bytes:f.bytes,count:n,layers:f.layers});}let normals=verifyRow?await verifyRow(j,n):null;if(await coverageVerified(f,files,b))coverageVerifiedGroups.add(f.group);if(!verifyRow&&f.normalFile&&!recovery){try{const r=await fetch(f.normalFile,{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('HTTP '+r.status);const data=new Uint8Array(await r.arrayBuffer());if(data.length!==2*n)throw Error('normal count mismatch');normals=data;}catch(e){console.warn('Derived face normals unavailable; using procedural normals',e);}}buffers.push({b,n,degree,stride,group:f.group,head:f.head===true,additive:f.additive===true,scale:2**b[13],normals,layers:f.layers||[],windowBacking:f.windowBacking===true});N+=n;postMessage({type:'progress',value:Math.round((j+1)/files.length*75),text:'Loading scene '+(j+1)+' of '+files.length});}
 const originalN=N;N+=buffers.reduce((n,b)=>n+(b.head?b.n:0),0);positions=new Float32Array(N*4);groups=new Uint8Array(N);subjects=new Uint8Array(N);layerIds=new Uint16Array(N);layerTotals=new Uint32Array(1+buffers.reduce((m,b)=>Math.max(m,...b.layers.map(l=>l.id)),0));const layerAnchor=new Uint8Array(N),windowFlags=new Uint8Array(N);const attr=new Uint32Array(N*4),sh=new Uint32Array(N*4);let i=0;for(const {b,n,degree,stride,group,head,additive,scale,normals,layers,windowBacking} of buffers){const a=16+9*n,c=a+n,s=c+3*n,q=s+3*n,h=q+3*n;if(layers.length){let start=i;for(const l of layers){if(l.id<1||l.count<1||layerTotals[l.id])throw Error("Invalid source layer mapping");layerTotals[l.id]=l.count;layerIds.fill(l.id,start,start+l.count);const anchors=Math.min(64,l.count);for(let k=0;k<anchors;k++)layerAnchor[start+Math.floor(k*l.count/anchors)]=1;start+=l.count;}if(start!==i+n)throw Error("Source layer count mismatch");}for(let j=0;j<n;j++,i++){const k=i*4,t=j*3,o=16+j*9;positions[k]=i24(b,o)/scale;positions[k+1]=i24(b,o+3)/scale;positions[k+2]=i24(b,o+6)/scale;positions[k+3]=Math.exp(Math.max(b[s+t],b[s+t+1],b[s+t+2])/16-10);groups[i]=group;subjects[i]=head?1:0;attr[k]=(b[c+t]|b[c+t+1]<<8|b[c+t+2]<<16|b[a+j]<<24)>>>0;attr[k+1]=b[s+t]|b[s+t+1]<<8|b[s+t+2]<<16;attr[k+2]=b[q+t]|b[q+t+1]<<8|b[q+t+2]<<16;windowFlags[i]=windowBacking?1:0;attr[k+3]=(group|(windowBacking?2048:0)|(additive?256:0)|(head?512:0)|(normals?0x10000000|(normals[j*2]<<12)|(normals[j*2+1]<<20):0))>>>0;if(degree){for(let l=0;l<3;l++){const z=h+j*stride+l*3;sh[k+l]=b[z]|b[z+1]<<8|b[z+2]<<16;}sh[k+3]=1;}}}

 for(let j=0;j<originalN;j++){if(!subjects[j])continue;positions.set(positions.subarray(j*4,j*4+4),i*4);attr.set(attr.subarray(j*4,j*4+4),i*4);sh.set(sh.subarray(j*4,j*4+4),i*4);groups[i]=groups[j];subjects[i]=2;attr[i*4+3]|=1024;i++;}if(i!==N)throw Error("FACE J base layer count mismatch");
 // Select spatial representatives across the complete V33 scene, including the kitchen.
 const cell=.04,nx=250,ny=200,nz=110,ox=-6.5,oy=-4.5,oz=-.5;
 function voxel(k){const x=Math.floor((positions[k]-ox)/cell),y=Math.floor((positions[k+1]-oy)/cell),z=Math.floor((positions[k+2]-oz)/cell);return x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz?[x,y,z]:null;}
 const index=(x,y,z)=>(z*ny+y)*nx+x;
 buffers=null;cloud=new Float32Array(N*3);morphSeed=new Float32Array(N);cloudSeed=new Float32Array(N);candidateRank=new Float32Array(N);for(let i=0;i<N;i++){candidateRank[i]=rnd(i^0x5bd1e995);morphSeed[i]=rnd(i)*.48;cloudSeed[i]=rnd(i^0x71f2);const z=2*rnd(i^0x19a2)-1,a=2*Math.PI*rnd(i^0x94bd),r=2.85*Math.pow(rnd(i^0xafe2),.55)*(.72+.24*Math.sin(a*3+z*4)+.16*Math.sin(a*7-z*5)+.12*Math.sin(a*13+z*11)+.12*(rnd(i^0x6b19)-.5)),h=Math.sqrt(Math.max(0,1-z*z));cloud[i*3]=Math.cos(a)*h*1.08*r;cloud[i*3+1]=Math.sin(a)*h*.94*r;cloud[i*3+2]=z*.90*r;}// Preserve one representative captured splat per occupied 4 cm cell before filling the remaining detail budget.
 const reps=new Uint8Array(N);let repCount=0;
 if(N>200000){const representative=new Int32Array(nx*ny*nz),repScore=new Float32Array(nx*ny*nz);
 // Keep captured and backing coverage separately: a repair cannot evict the only captured sample in a voxel.
 for(const repairs of [false,true]){representative.fill(-1);repScore.fill(0);
 for(let j=0;j<N;j++){if(subjects[j]||groups[j]>3||(groups[j]===3)!==repairs)continue;const k=j*4,v=voxel(k);if(!v)continue;const i=index(...v),opacity=(attr[k]>>>24)/255;const score=opacity*Math.min(1,positions[k+3]/.012)*Math.min(1,.12/Math.max(.001,positions[k+3]));if(score>repScore[i]){repScore[i]=score;representative[i]=j;}}
 for(const j of representative)if(j>=0){reps[j]=1;repCount++;}}}console.info('Coverage representatives: '+repCount);
 // Stable budget prefixes: tiny layers and spatial representatives precede randomly sampled detail.
 const binOf=i=>{const rank=candidateRank[i];if(layerAnchor[i])return Math.floor(rank*8);if(reps[i])return 8+Math.floor(rank*32);const boost=Math.min(5,Math.max(1,Math.sqrt(12000/Math.max(1,layerTotals[layerIds[i]]||12000))));return 40+Math.min(215,Math.floor(rank*216/boost));};
 const binCounts=new Uint32Array(256),binOffsets=new Uint32Array(256),repairCounts=new Uint32Array(256),repairOffsets=new Uint32Array(256);let nh=0,nb=0,ne=0,nr=0,na=0;
 for(let i=0;i<N;i++){if(groups[i]>=11||windowFlags[i])continue;if(subjects[i]===2)nb++;else if(subjects[i])nh++;else if(groups[i]===3){repairCounts[binOf(i)]++;na++;}else if(groups[i]<=2){binCounts[binOf(i)]++;nr++;}else ne++;}
 for(let j=1;j<256;j++){binOffsets[j]=binOffsets[j-1]+binCounts[j-1];repairOffsets[j]=repairOffsets[j-1]+repairCounts[j-1];}headIds=new Uint32Array(nh);baseHeadIds=new Uint32Array(nb);rankedBase=new Uint32Array(nr);extraIds=new Uint32Array(ne);repairIds=new Uint32Array(na);nh=nb=ne=0;objectIds={11:[],12:[],13:[],14:[]};const windowList=[];
 for(let i=0;i<N;i++){if(windowFlags[i]){windowList.push(i);continue;}if(groups[i]>=11){objectIds[groups[i]].push(i);continue;}if(subjects[i]===2)baseHeadIds[nb++]=i;else if(subjects[i])headIds[nh++]=i;else if(groups[i]===3)repairIds[repairOffsets[binOf(i)]++]=i;else if(groups[i]<=2)rankedBase[binOffsets[binOf(i)]++]=i;else extraIds[ne++]=i;}
 // Stable sampling order shared by the original shell and its exact paired
 // reveal copy; reducing the budget removes a suffix, not a different pattern.
 headOrder=Uint32Array.from({length:headIds.length},(_,j)=>j);headOrder.sort((a,b)=>hash32(a^0x4b173)-hash32(b^0x4b173));headSampleIds=Uint32Array.from(headOrder,j=>headIds[j]);
 windowIds=Uint32Array.from(windowList);for(const k of [11,12,13,14]){const a=objectIds[k];a.sort((i,j)=>candidateRank[i]-candidateRank[j]);objectIds[k]=Uint32Array.from(a);}if(coverageVerifiedGroups.has(11))objectCoverageIds[11]=ballCoverageOrder(objectIds[11],positions,attr);if(coverageVerifiedGroups.has(12))objectCoverageIds[12]=canCoverageOrder(objectIds[12],positions,attr);ids=new Uint32Array(N);keys=new Uint16Array(N);counts=new Uint32Array(65536);offsets=new Uint32Array(65536);if(recovery){postMessage({type:'data',n:N,roomReceipts});}else{const p=positions.slice();postMessage({type:'data',n:N,positions:p,attr,sh,roomReceipts},[p.buffer,attr.buffer,sh.buffer]);}}
