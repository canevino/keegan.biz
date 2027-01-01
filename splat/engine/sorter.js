/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
function peelPairProof(out,headIds,baseHeadIds,positions,amount,weight){
 if(!Number.isFinite(amount)||amount<0||amount>2||headIds.length!==baseHeadIds.length||!headIds.length)return {ok:false,reason:'inventory'};
 const count=headIds.length,hs=headIds[0],bs=baseHeadIds[0],slots=Array(9).fill(null);for(let j=0;j<count;j++){if(headIds[j]!==hs+j||baseHeadIds[j]!==bs+j)return {ok:false,reason:'noncontiguous'};}
 let shell=0,base=0,required=0,missing=0,mainShell=0,mainRequired=0,duplicates=0;
 for(const packed of out){const slot=packed>>>24,id=packed&0xffffff;if(slot>8)continue;let j=-1,bit=0;if(id>=hs&&id<hs+count){j=id-hs;bit=1;shell++;if(slot===0)mainShell++;}else if(id>=bs&&id<bs+count){j=id-bs;bit=2;base++;}else continue;const f=slots[slot]||(slots[slot]=new Uint8Array(count));if(f[j]&bit)duplicates++;f[j]|=bit;}
 const needed=new Uint32Array(shell);let written=0;for(let slot=0;slot<9;slot++){const f=slots[slot];if(!f)continue;for(let j=0;j<count;j++){if(!(f[j]&1))continue;const k=(hs+j)*4,w=weight(positions[k]+.65,positions[k+1]+.55,positions[k+2]-1.45,amount);if(!Number.isFinite(w))return {ok:false,reason:'nonfinite mask'};if(w>.0001){required++;if(slot===0)mainRequired++;needed[written++]=((hs+j)|(slot<<24))>>>0;if(!(f[j]&2))missing++;}}}
 return {ok:missing===0&&duplicates===0&&mainShell>0,shell,base,required,missing,mainShell,mainRequired,duplicates,needed:needed.subarray(0,written),amount};
}
// The isolated, fixed-pose particle chapter has no room, peels, props,
// stars or copy transforms. Keep the ordinary source order and depth bucket
// formula, but avoid the generic per-point scene/feature dispatch. Every
// other request (including any non-neutral/malformed state) uses sort().
let particleRows=null;
// The decode owns immutable source arrays. Lay out just the head shell in
// existing sampling order once per head inventory. Avoid random gathers from
// the full room arrays during every recovery sort; no new point nor reordering.
function guidedParticleRows(){
 if(particleRows?.owner===headSampleIds)return particleRows;
 const rows=new Float32Array(headSampleIds.length*8),groupRows=new Uint8Array(headSampleIds.length);
 for(let j=0;j<headSampleIds.length;j++){
  const i=headSampleIds[j],k=i*4,q=i*3,o=j*8;
  if(i>0xffffff||i>=positions.length/4||subjects[i]!==1)throw Error('Invalid guided source shell');
  rows[o]=positions[k];rows[o+1]=positions[k+1];rows[o+2]=positions[k+2];rows[o+3]=positions[k+3];rows[o+4]=cloud[q];rows[o+5]=cloud[q+1];rows[o+6]=cloud[q+2];rows[o+7]=morphSeed[i];groupRows[j]=groups[i];
 }
 return particleRows={owner:headSampleIds,rows,groupRows};
}
function tryGuidedParticleSort(m){
 if(m.guidedParticleSort!==true||m.arrival||m.serpentFacing||m.paperStudy||m.prewarmRoom||m.prewarmHead||m.auditLayers||!Number.isFinite(m.pile)||m.pile<0||m.pile>.002)return false;
 const g=m.geometry,S=m.sceneMix,R=m.headRotation,O=m.headOffset;
 const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
 const zero=(a,n)=>finite(a,n)&&a.every(x=>x===0);
 const identity=a=>finite(a,9)&&a.every((x,i)=>x===(i%4===0?1:0));
 if(!g||!finite(S,4)||S[1]<0||S[1]>=.003||S[3]<.003||S[3]>1||S[2]<=0||!identity(g.headMatrix)||!zero(g.headField,2)||!zero(g.regional,3)||!finite(g.shift,4)||g.shift[3]!==0||g.peel!==0||(g.peelTarget??0)!==0||!finite(R,9)||!finite(O,3)||
    !Number.isFinite(g.headShape)||g.headShape<0||g.headShape>.96||g.headShape!==m.shape||m.spin!==0||m.ring!==0||m.ribbon!==0||!zero(m.celestial,4)||
    !Array.isArray(m.headCopies)||m.headCopies.some(c=>!Number.isFinite(c.opacity)||c.opacity>.002)||!Array.isArray(m.objects)||m.objects.some(c=>!Number.isFinite(c.opacity)||c.opacity>.002)||
    !finite(m.eye,3)||!finite(m.right,3)||!finite(m.up,3)||!finite(m.forward,3)||!Number.isFinite(m.tanX)||!Number.isFinite(m.tanY)||!Array.isArray(m.mask)||
    !Number.isSafeInteger(m.seq)||!Number.isSafeInteger(m.budget)||m.budget<0)return false;
 const fullBudget=Math.min(m.budget,ids.length,keys.length),limit=Math.min(fullBudget,headSampleIds.length),rawCount=positions.length/4,scale=S[2],shape=g.headShape;
 const [ex,ey,ez]=m.eye,[fx,fy,fz]=m.forward,[rx,ry,rz]=m.right,[ux,uy,uz]=m.up,fovX=m.tanX+1.5,fovY=m.tanY+1.3,wideView=m.wideView;
 const {rows,groupRows}=guidedParticleRows();let n=0;counts.fill(0);
 for(let j=0;j<limit;j++){
  const i=headSampleIds[j],group=groupRows[j],k=j*8;if(!m.mask[group])continue;
  let px=rows[k],py=rows[k+1],pz=rows[k+2];
  if(shape>.001&&group<=3){let t=clamp((shape-rows[k+7])/.52,0,1);t=t*t*(3-2*t);if(t>0){
   const tx=rows[k+4],ty=rows[k+5],tz=rows[k+6];
   px+=(-.65+tx-px)*t;py+=(-.55+ty-py)*t;pz+=(1.45+tz-pz)*t;
  }}
  const X=(px+.65)*scale,Y=(py+.55)*scale,Z=(pz-1.45)*scale;
  px=-.65+R[0]*X+R[3]*Y+R[6]*Z+O[0];py=-.55+R[1]*X+R[4]*Y+R[7]*Z+O[1];pz=1.45+R[2]*X+R[5]*Y+R[8]*Z+O[2];
  const x=px-ex,y=py-ey,z=pz-ez,d=x*fx+y*fy+z*fz,extent=.65+Math.min(2.0,rows[k+3]*scale*3);
  if(d>32||d< -16||(!wideView&&(d<.025*Math.max(.12,Math.min(1,scale))||Math.abs(x*rx+y*ry+z*rz)>d*fovX+extent||Math.abs(x*ux+y*uy+z*uz)>d*fovY+extent)))continue;
  const key=clamp(Math.floor((d+16)*1365),0,65535);
  if(n>=fullBudget||!Number.isInteger(i)||i<0||i>=rawCount||i>0xffffff||subjects[i]!==1||!Number.isInteger(key)||key<0||key>65535)throw Error('Invalid guided sorter emission');
  ids[n]=i;keys[n]=key;counts[key]++;n++;
 }
 let off=0;for(let k=65535;k>=0;k--){offsets[k]=off;off+=counts[k];}
 const out=new Uint32Array(n);for(let j=0;j<n;j++)out[offsets[keys[j]]++]=ids[j];
 postMessage({type:'sort',ids:out,seq:m.seq,visible:n,peelProof:null,baseRoomVisible:0,layerReport:null,objectVisible:0,objectSlots:[0,0,0,0],objectSlotGroups:[0,0,0,0],peelPrepared:0,peelBaseVisible:0,peelCoreVisible:0,peelShellVisible:n,headVisible:n,roomVisible:0,repairVisible:0,lightVisible:0,copyVisible:0,coverage:1},[out.buffer]);
 return true;
}
function sortNeutralWideRoom(list,count,limit,n,fullBudget,rawCount,skip,ranked,windowList,mask,scale,roomOffset,eye,forward){
 const [ox,oy,oz]=roomOffset,[ex,ey,ez]=eye,[fx,fy,fz]=forward;
 let base=0,scanned=0,room=0,repair=0,light=0;
 for(let j=skip;j<count&&n<limit;j++){const i=list[j],g=groups[i],k=i*4;if(ranked)scanned++;
  if(!mask[g]&&!windowList)continue;
  const px=positions[k],py=positions[k+1],pz=positions[k+2];
  if(g<6&&scale<.25&&(px< -3.20||px>1.85||py< -3.20||py>1.40||pz< -.10||pz>3.30))continue;
  const X=(px+.65)*scale,Y=(py+.55)*scale,Z=(pz-1.45)*scale;
  const x=-.65+X+ox-ex,y=-.55+Y+oy-ey,z=1.45+Z+oz-ez,d=x*fx+y*fy+z*fz;
  if(d>32||d< -16)continue;
  const key=clamp(Math.floor((d+16)*1365),0,65535);
  if(n>=fullBudget||!Number.isInteger(i)||i<0||i>=rawCount||i>0xffffff||!Number.isInteger(key)||key<0||key>65535)throw Error('Invalid sorter emission');
  ids[n]=i;keys[n]=key;counts[key]++;n++;room++;if(g===3)repair++;if(g>=6&&g<=9)light++;if(ranked)base++;
 }
 return {n,base,scanned,room,repair,light};
}
function sortNeutralChairRoom(list,count,limit,n,fullBudget,rawCount,skip,ranked,windowList,mask,scale,roomOffset,eye,forward,right,up,fovX,fovY){const [ox,oy,oz]=roomOffset,[ex,ey,ez]=eye,[fx,fy,fz]=forward,[rx,ry,rz]=right,[ux,uy,uz]=up;let base=0,scanned=0,room=0,repair=0,light=0;for(let j=skip;j<count&&n<limit;j++){const i=list[j],g=groups[i],k=i*4;if(ranked)scanned++;if(!mask[g]&&!windowList)continue;if(subjects[i]!==0)throw Error('Chair room source identity');const px=positions[k],py=positions[k+1],pz=positions[k+2];if(g<6&&scale<.25&&(px< -3.20||px>1.85||py< -3.20||py>1.40||pz< -.10||pz>3.30))continue;const X=(px+.65)*scale,Y=(py+.55)*scale,Z=(pz-1.45)*scale,x=-.65+X+ox-ex,y=-.55+Y+oy-ey,z=1.45+Z+oz-ez,d=x*fx+y*fy+z*fz,extent=.65+Math.min(2.0,positions[k+3]*scale*3);if(d>32||d< -16||(!(g>=6&&g<=9)&&(d<.025*Math.max(.12,Math.min(1,scale))||Math.abs(x*rx+y*ry+z*rz)>d*fovX+extent||Math.abs(x*ux+y*uy+z*uz)>d*fovY+extent)))continue;const key=clamp(Math.floor((d+16)*1365),0,65535);if(n>=fullBudget||!Number.isInteger(i)||i<0||i>=rawCount||i>0xffffff||!Number.isInteger(key)||key<0||key>65535)throw Error('Invalid sorter emission');ids[n]=i;keys[n]=key;counts[key]++;n++;room++;if(g===3)repair++;if(g>=6&&g<=9)light++;if(ranked)base++;}return {n,base,scanned,room,repair,light};}
function sort(m,otherFace=null){if(!positions)return;if(tryGuidedParticleSort(m))return;const {eye,right,up,forward,tanX,tanY,budget:requestedBudget,mask,seq,shape=0,spin=0,ring=0,ribbon=0,repair=1,wideView=false,prewarmRoom=false,prewarmHead=false,arrival=false,roomOffset=[0,0,0],geometry=null,sceneMix=[1,1,1,0],headOffset=[0,0,0],headRotation=[1,0,0,0,1,0,0,0,1],headCopies=[],celestial=[0,0,0,0],celestialMotion=[0,0],roomWarpAmount=0,phase=0}=m;
 const fullBudget=Number.isSafeInteger(requestedBudget)&&requestedBudget>=0?Math.min(requestedBudget,ids.length,keys.length):0;
 const rawCount=positions.length/4;
 function checkPoint(i,key){
  if(n>=fullBudget||!Number.isInteger(i)||i<0||i>=rawCount||i>0xffffff||!Number.isInteger(key)||key<0||key>65535)throw Error('Invalid sorter emission');
 }
 const [ex,ey,ez]=eye,[fx,fy,fz]=forward,[rx,ry,rz]=right,[ux,uy,uz]=up,cs=Math.cos(spin),sn=Math.sin(spin);let n=0,objectVisible=0,base=0,scanned=0,headVisible=0,roomVisible=0,repairVisible=0,lightVisible=0,copyVisible=0;counts.fill(0);const objectSlots=[0,0,0,0],objectSlotGroups=[0,0,0,0];
 const fovX=tanX+1.5,fovY=tanY+1.3;const G=globalThis.SplatGeometry,neutral=G.identity,warped=[0,0,0],hf=geometry?.headField||[0,0],rf=geometry?.roomField||[0,0],hm=geometry?.headMatrix||neutral,rm=geometry?.roomMatrix||neutral,region=geometry?.region||[0,0,0,1],shift=geometry?.shift||[0,0,0,0],peel=geometry?.peel||0,regional=geometry?.regional||[0,0,0];const roomWarp=rf.some(x=>Math.abs(x)>.0001)||rm.some((x,i)=>Math.abs(x-neutral[i])>.0001),headWarp=hf.some(x=>Math.abs(x)>.0001)||hm.some((x,i)=>Math.abs(x-neutral[i])>.0001)||shift[3]>.0001||peel>.0001||regional.some(x=>Math.abs(x)>.0001);
 const peelRelease=geometry?.peelRelease||0,peelStyle=geometry?.peelStyle||0;
 const archMode=geometry?.architecture?.[0]||0,archAmount=geometry?.architecture?.[1]||0,hasArch=Math.abs(archAmount)>.0001||Math.abs(roomWarpAmount)>.0001,roomMeltGate=1-clamp(hf[1]-rf[1],0,1);
 const oriented=m.serpentFacing===true;
 const validRotation=R=>{if(!Array.isArray(R)||R.length!==9||!R.every(Number.isFinite))return false;const a=R.slice(0,3),b=R.slice(3,6),c=R.slice(6,9),d=(x,y)=>x.reduce((v,q,i)=>v+q*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];return Math.abs(d(a,a)-1)<1e-4&&Math.abs(d(b,b)-1)<1e-4&&Math.abs(d(c,c)-1)<1e-4&&Math.abs(d(a,b))<1e-4&&Math.abs(d(a,c))<1e-4&&Math.abs(d(b,c))<1e-4&&Math.abs(d(cross(a,b),c)-1)<1e-4;};
 if(oriented&&(!validRotation(headRotation)||headCopies.some(c=>c.opacity>.002&&!validRotation(c.rotation))))throw Error('Unverified serpent rotation');
 const props=(m.objects||[]).filter(s=>s.opacity>.002&&objectIds?.[s.group]?.length);const objectBudget=Math.min(Math.floor(fullBudget*(sceneMix[1]<.003?.22+.56*(m.objectHeadFade||0):.22)),props.reduce((n,s)=>n+objectIds[s.group].length,0));const budget=fullBudget-objectBudget;
 const support=G.roomSupport(geometry?.roomShape??shape,celestial[1]||0);
 const reserve=sceneMix[1]>=.003?Math.max(prewarmRoom?Math.min(32000,Math.floor(budget*.40)):0,Math.min(budget,Math.max(Math.min(Math.ceil(extraIds.length*support),budget),Math.floor(budget*.28),Math.floor(budget*.65*Math.min(1,Math.max(sceneMix[1],prewarmRoom ? .65 : 0)))))):0;
 // J and K have different point counts and sampling patterns. The second
 // surface uses the other scan's original positions, normals and color.
 // Its reveal mask is evaluated in portrait space in the vertex shader.
 const alternate=peel>.0001&&otherFace?.length?otherFace:null;
 const peelTarget=Math.max(peel,geometry?.peelTarget||0),layered=peelTarget>.001&&peelStyle>=3;const coreWant=layered?Math.min(36000,Math.floor(budget*.13)):0;const cost=headIds.length+(peelTarget>.001?(alternate||baseHeadIds).length:0)+coreWant;
 const paidCopies=Math.max(0,Math.floor((budget-reserve-cost)/Math.max(1,cost)));
 const activeCopies=headCopies.slice(0,8).map((c,i)=>({...c,slot:i+1})).filter(c=>c.opacity>.002).slice(0,paidCopies);const copyBudget=activeCopies.length?Math.min(Math.max(0,budget-reserve-cost),activeCopies.length*headIds.length*(peelTarget>.001?2:1)):0;const perCopy=Math.floor(copyBudget/Math.max(1,activeCopies.length));
 function localWindowAllowed(){return support>.0001;}
 let repairStep=0,priorityCount=0;const headLimit=prewarmHead?Math.max(Math.floor(budget*.24),budget-reserve-copyBudget):Math.max(0,budget-reserve-copyBudget);
 // Prepare a small future hinge margin. Pair every admitted revealed point
 // with the corresponding captured shell point, even at a reduced budget.
 const prepared=peelTarget>.0005?Math.min(2,peelTarget+.22):0;
 function chooseLayers(limit,allowCore){
  if(alternate){
   // Both surfaces keep the same fraction of their stable sample prefixes.
   const size=headIds.length+alternate.length,available=Math.min(size,limit);
   if(available<2)return {shell:[],base:[],cores:[]};
   const n=Math.max(1,Math.min(available-1,Math.round(available*headIds.length/size)));
   const base=alternate.subarray(0,available-n);
   const cores=allowCore&&layered?base.subarray(0,Math.min(coreWant,Math.max(0,limit-size))):[];
   return {shell:headSampleIds.subarray(0,n),base,cores};
  }
  if(!prepared)return {shell:headSampleIds.subarray(0,Math.max(0,limit)),base:[],cores:[]};const shell=[],base=[],cores=[],coreReserve=allowCore&&layered?Math.min(coreWant,Math.floor(limit*.12*Math.max(0,Math.min(1,(prepared-.94)/.68)))):0,pairedLimit=Math.max(0,limit-coreReserve);
  for(let j=0;j<headOrder.length;j++){const h=headOrder[j],i=headIds[h],k=i*4,x=positions[k]+.65,y=positions[k+1]+.55,z=positions[k+2]-1.45,needsBase=prepared>0&&G.peelWeight(x,y,z,prepared)>.0001;
   if(shell.length+base.length+1+(needsBase?1:0)>pairedLimit)break;
   shell.push(i);if(needsBase){const q=baseHeadIds[h];base.push(q);if(coreReserve&&cores.length<coreReserve&&G.innerReveal(x,y,z,prepared)>.018&&rnd(q^0x3bd7)<.42)cores.push(q);}}
  return {shell,base,cores};}
 const main=sceneMix[3]>=.003?chooseLayers(headLimit,true):{shell:[],base:[],cores:[]};const copies=activeCopies.length?chooseLayers(perCopy,false):null;
 const entries=[{list:headIds,copy:null,selection:main.shell},{list:baseHeadIds,copy:null,selection:main.base},{list:baseHeadIds,copy:null,core:true,selection:main.cores},...activeCopies.flatMap(copy=>[{list:headIds,copy,selection:copies.shell},{list:baseHeadIds,copy,selection:copies.base}]),...(sceneMix[1]>=.003?[...(support>.0001?[extraIds,...(m.windowBacking&&localWindowAllowed()?[windowIds]:[]),repairIds]:[]),rankedBase,...(support>.0001?[repairIds]:[])].map(list=>({list,copy:null})):[])];
 let peelBaseVisible=0,peelCoreVisible=0,peelShellVisible=0;
 for(const {list,copy,core=false,selection=null} of entries){const priorityRepair=list===repairIds&&repairStep===0;if(list===repairIds)repairStep++;const repairQuota=priorityRepair?Math.min(list.length,Math.floor((budget-n)*.52)):0;if(priorityRepair)priorityCount=repairQuota;
 const limit=selection?Math.min(copy?budget-reserve:headLimit,n+selection.length):priorityRepair?n+repairQuota:budget;
 // Wide passage requests admit every room row in the same ranked order and
 // depth slab. In a neutral room, avoid the general transform path's per-row
 // head/copy checks, allocation, extent and frustum math. Never skip points
 // based on speculative visibility, and never change budget or scene timing.
 if((wideView||m.chairArcSort===true)&&!selection&&!copy&&!core&&(list===extraIds||list===windowIds||list===repairIds||list===rankedBase)&&
    Number.isFinite(sceneMix[0])&&Number.isFinite(sceneMix[1])&&sceneMix[1]>=.003&&!hasArch&&!roomWarp&&(geometry?.roomShape??shape)<=.001&&(arrival||!(celestial[1]>.0001))){
   const r=(wideView?sortNeutralWideRoom:sortNeutralChairRoom)(list,priorityRepair?repairQuota:list.length,limit,n,fullBudget,rawCount,
      list===repairIds&&!priorityRepair?priorityCount:0,list===rankedBase,list===windowIds,mask,sceneMix[0],roomOffset,eye,forward,right,up,fovX,fovY);
   n=r.n;scanned+=r.scanned;base+=r.base;roomVisible+=r.room;repairVisible+=r.repair;lightVisible+=r.light;
   continue;
 }
 for(let j=0;j<(selection?selection.length:priorityRepair?repairQuota:list.length)&&n<limit;j++){if(list===repairIds&&!priorityRepair&&j<priorityCount)continue;const i=selection?selection[j]:list[j],g=groups[i],k=i*4;if(list===rankedBase)scanned++;const head=subjects[i]>0,baseLayer=subjects[i]===2,localShape=baseLayer?0:head?(geometry?.headShape??shape):(geometry?.roomShape??shape),scale=head?sceneMix[2]*(copy?.scale??1):sceneMix[0],opacity=head?sceneMix[3]*(copy?.opacity??1):sceneMix[1];if(opacity<.003)continue;if(!mask[g]&&list!==windowIds)continue;
 let px=positions[k],py=positions[k+1],pz=positions[k+2];if(!head&&g<6&&scale<.25&&(px< -3.20||px>1.85||py< -3.20||py>1.40||pz< -.10||pz>3.30))continue;if(!head&&hasArch){let q=clamp((localShape-.02)/.23,0,1);const gate=roomMeltGate*(1-q*q*(3-2*q));G.architecturePoint(px,py,pz,archMode,archAmount*gate,roomWarpAmount*gate,phase,warped);px=warped[0];py=warped[1];pz=warped[2];}if(baseLayer){const x=px+.65,y=py+.55,z=pz-1.45;G.innerPoint(x,y,z,peel,peelStyle,core,rnd(i^0x26c1),warped);px=warped[0]-.65;py=warped[1]-.55;pz=warped[2]+1.45;}if(arrival&&head&&localShape>0){const q=i*3;G.arrivalPoint(px+.65,py+.55,pz-1.45,localShape,cloud[q],cloud[q+1],cloud[q+2],warped);px=warped[0]-.65;py=warped[1]-.55;pz=warped[2]+1.45;}else if(localShape>.001&&g<=3){let t=clamp((localShape-morphSeed[i])/.52,0,1);t=t*t*(3-2*t);if(t>0){const q=i*3;let tx=cloud[q],ty=cloud[q+1],tz=cloud[q+2];if(ring>.001||ribbon>.001){const rho=Math.hypot(tx,ty),ax=tx/Math.max(.0001,rho),ay=ty/Math.max(.0001,rho);if(ring>.001){const r=1.65+.46*tz;tx=tx*(1-ring)+ax*r*ring;ty=ty*(1-ring)+ay*r*ring;tz=tz*(1-ring)+.48*(rho-1.3)*ring;}if(ribbon>.001){const rho2=rho, r=.60+.95*Math.abs(tz)+.15*rho2,c=Math.cos(tz*1.7),s=Math.sin(tz*1.7),x=ax*r,y=ay*r;tx=tx*(1-ribbon)+(c*x-s*y)*ribbon;ty=ty*(1-ribbon)+(s*x+c*y)*ribbon;tz*=1+.22*ribbon;}}px+=( -.65+cs*tx-sn*ty-px)*t;py+=(-.55+sn*tx+cs*ty-py)*t;pz+=(1.45+tz-pz)*t;}}
 const starAmount=!arrival&&!baseLayer&&g<3?(head?celestial[0]:celestial[1]):0;if(starAmount>.0001){const q=i*3;G.celestialPoint(px+.65,py+.55,pz-1.45,cloud[q],cloud[q+1],cloud[q+2],rnd(i),rnd(i^0x26c1),starAmount,celestial[2],celestial[3],celestialMotion[0],celestialMotion[1],warped,celestialMotion[2]||0);px=warped[0]-.65;py=warped[1]-.55;pz=warped[2]+1.45;}let lx=px+.65,ly=py+.55,lz=pz-1.45;if(head?headWarp:roomWarp){G.warp(lx,ly,lz,head?hm:rm,head?hf:rf,region,shift,head,baseLayer,(m.paperStudy===true&&head&&!baseLayer?0:peel),warped,peelStyle,regional,head&&!baseLayer&&peel>.0001?[positions[k]+.65,positions[k+1]+.55,positions[k+2]-1.45]:null,peelRelease);lx=warped[0];ly=warped[1];lz=warped[2];}const X=lx*scale*(copy?.stretchX??1),Y=ly*scale,Z=lz*scale*(copy?.stretchZ??1);const R=oriented&&copy?copy.rotation:headRotation,co=copy?.offset||[0,0,0];if(head){px=-.65+R[0]*X+R[3]*Y+R[6]*Z+headOffset[0]+co[0];py=-.55+R[1]*X+R[4]*Y+R[7]*Z+headOffset[1]+co[1];pz=1.45+R[2]*X+R[5]*Y+R[8]*Z+headOffset[2]+co[2];}else{px=-.65+X+roomOffset[0];py=-.55+Y+roomOffset[1];pz=1.45+Z+roomOffset[2];}const x=px-ex,y=py-ey,z=pz-ez,d=x*fx+y*fy+z*fz,extent=.65+Math.min(2.0,positions[k+3]*scale*(headWarp&&head||roomWarp&&!head?5:3));if(d>32||d< -16||(!(wideView||!head&&g>=6&&g<=9||head&&(arrival||peel>.0001))&&(d<.025*Math.max(.12,Math.min(1,scale))||Math.abs(x*rx+y*ry+z*rz)>d*fovX+extent||Math.abs(x*ux+y*uy+z*uz)>d*fovY+extent)))continue;const key=clamp(Math.floor((d+16)*1365),0,65535);checkPoint(i,key);ids[n]=core?(i|0x10000000)>>>0:copy?(i|(copy.slot<<24))>>>0:i;keys[n]=key;counts[key]++;n++;if(copy)copyVisible++;if(head&&!copy){if(core)peelCoreVisible++;else if(baseLayer)peelBaseVisible++;else peelShellVisible++;}if(head)headVisible++;else{roomVisible++;if(g===3)repairVisible++;if(g>=6&&g<=9)lightVisible++;}if(list===rankedBase)base++;}}
 if(m.pile>.002&&sceneMix[3]>.05&&sceneMix[1]<.003&&headIds.length<=131072){
 if(headIds.length&&headIds[headIds.length-1]-headIds[0]!==headIds.length-1)throw Error("Noncontiguous pile");const left=Math.max(0,Math.min(budget,ids.length)-n),copies=Math.min(2048,Math.floor(left/96)),fill=m.pileFill??1,spread=m.pileSpread||0,remaining=left-96*copies,poses=[];let weightSum=0;
 // LOD allocation uses all potential copies (including ones not yet visible), so
 // accumulating heads do not cause existing heads to abruptly lose their detail.
 for(let slot=0;slot<copies;slot++){const c=G.pilePose(slot,spread),cx=-.65+headOffset[0]+c[0]*sceneMix[2],cy=-.55+headOffset[1]+c[1]*sceneMix[2],cz=1.45+headOffset[2]+c[2]*sceneMix[2],distance=Math.hypot(cx-ex,cy-ey,cz-ez),weight=clamp(10/(distance+1),.40,2.6);poses.push({c,cx,cy,cz,weight});weightSum+=weight;}
 for(let slot=0;slot<copies;slot++){if(G.pileVisibility(slot,fill+.10)<.0005)continue;const {c,cx,cy,cz,weight}=poses[slot],s=c[3]*sceneMix[2],per=Math.min(480,96+16*Math.floor((remaining*weight/Math.max(1,weightSum))/16));for(let j=0;j<per&&n<Math.min(budget,ids.length);j++){const rel=G.pileSample(j,slot,headIds.length),id=headIds[rel],k=id*4,lx=(positions[k]+.65)*s,ly=(positions[k+1]+.55)*s,lz=(positions[k+2]-1.45)*s,R=headRotation,px=cx+R[0]*lx+R[3]*ly+R[6]*lz,py=cy+R[1]*lx+R[4]*ly+R[7]*lz,pz=cz+R[2]*lx+R[5]*ly+R[8]*lz,d=(px-ex)*fx+(py-ey)*fy+(pz-ez)*fz;if(d<.01||d>32)continue;const key=clamp(Math.floor((d+16)*1365),0,65535);checkPoint(id,key);if(id-headIds[0]!==rel||rel<0||rel>0x1ffff)throw Error("Invalid pile span");ids[n]=(0x80000000|(slot<<17)|(id-headIds[0]))>>>0;keys[n]=key;counts[key]++;n++;copyVisible++;headVisible++;}}}
 // Objects use the same world transform and stable radial dissolve as the shader.
 const perObject=Math.floor(objectBudget/Math.max(1,props.length));for(const s of props){const original=objectIds[s.group],limit=Math.min(original.length,perObject),list=coverageList(s.group,limit,original),M=s.matrix;for(let j=0;j<limit&&n<fullBudget;j++){const i=list[j],k=i*4;let x,y,z;if(s.sky>.0001){
  const q=i*3;
  G.celestialPoint(positions[k],positions[k+1],positions[k+2],cloud[q],cloud[q+1],cloud[q+2],rnd(i),rnd(i^0x26c1),s.sky,s.skyMode,.86,s.skyAngle,.18*s.skyTide,warped,s.skyTide);
  x=warped[0]*s.size;y=warped[1]*s.size;z=warped[2]*s.size;
 }else if(m.chairArcSort===true&&s.group===11&&s.slot===9&&s.cloud===0&&s.twist===0){x=positions[k]*s.size;y=positions[k+1]*s.size;z=positions[k+2]*s.size;}else{const h=s.cloud||0,f=1+h*(1.2+1.8*rnd(i^0x26c1));x=(positions[k]*f+h*(rnd(i^0x914)-.5)*.65)*s.size,y=(positions[k+1]*f+h*(rnd(i^0x927)-.5)*.65)*s.size,z=(positions[k+2]*f+h*(rnd(i^0x939)-.5)*.65)*s.size;const tw=(s.twist||0)*z/Math.max(.001,s.size),ct=Math.cos(tw),st=Math.sin(tw),xx=ct*x-st*y;y=st*x+ct*y;x=xx;}const px=s.center[0]+M[0]*x+M[3]*y+M[6]*z,py=s.center[1]+M[1]*x+M[4]*y+M[7]*z,pz=s.center[2]+M[2]*x+M[5]*y+M[8]*z,d=(px-ex)*fx+(py-ey)*fy+(pz-ez)*fz;if(d<.01||d>32)continue;const key=clamp(Math.floor((d+16)*1365),0,65535);checkPoint(i,key);if(groups[i]!==s.group||!Number.isInteger(s.slot)||s.slot<9||s.slot>12)throw Error("Invalid object slot");ids[n]=(i|(s.slot<<24))>>>0;keys[n]=key;counts[key]++;n++;objectVisible++;objectSlots[s.slot-9]++;objectSlotGroups[s.slot-9]=s.group;}}
 let off=0;for(let b=65535;b>=0;b--){offsets[b]=off;off+=counts[b];}const out=new Uint32Array(n);for(let i=0;i<n;i++)out[offsets[keys[i]]++]=ids[i];const layerReport=m.auditLayers?new Uint32Array(layerTotals.length):null;if(layerReport){for(let j=0;j<n;j++){const id=ids[j];if(id<layerIds.length&&layerIds[id])layerReport[layerIds[id]]++;}}const peelProof=alternate?{alternate:true,amount:peel,shell:main.shell.length,base:main.base.length}:peel>.0001?peelPairProof(out,headIds,baseHeadIds,positions,peel,G.peelWeight):null;postMessage({type:'sort',ids:out,seq,visible:n,peelProof,baseRoomVisible:base,layerReport,objectVisible,objectSlots,objectSlotGroups,peelPrepared:peelBaseVisible>0?prepared:0,peelBaseVisible,peelCoreVisible,peelShellVisible,headVisible,roomVisible,repairVisible,lightVisible,copyVisible,repairCoverage:repairIds.length?repairVisible/repairIds.length:1,coverage:base?Math.min(1,scanned/rankedBase.length):1},[out.buffer,...(peelProof?.needed?[peelProof.needed.buffer]:[])]);}
