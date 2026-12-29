/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Detached analytic model: orientation only, not a renderer change.
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);return n>1e-8?a.map(x=>x/n):null;};
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export const identity=Object.freeze([1,0,0,0,1,0,0,0,1]);
// Model face is local -Y, scalp is +Z (face-library aim & eyes establish sign).
// Orientation maps -Y to negative-along tangent; no scale, mirror, or translation.
export function noseFrame(forward){
 const f=unit(forward);if(!f)return null;
 const right=unit(cross([0,0,1],f));if(!right)return null;
 const back=f.map(x=>-x),up=unit(cross(right,back));
 return [...right,...back,...up];
}
export const slotAlong=i=>(i%2?-1:1)*Math.ceil((i+1)/2);
export function serpentHeading(kind,slots){
 if(kind!=='snake'&&kind!=='serpentStudy')return null;
 const result={primary:null,copies:Array.from({length:8},()=>null)};
 const knots=[{along:0,offset:[0,0,0],slot:-1}];
 for(let i=0;i<Math.min(slots.length,8);i++){
  const s=slots[i];if(s.opacity>.002&&finite3(s.offset))knots.push({along:slotAlong(i),offset:s.offset.slice(),slot:i});
 }
 knots.sort((a,b)=>a.along-b.along);
 if(knots.length<3)return result; // no reliable tangent; retain original head pose
 for(let i=0;i<knots.length;i++){
  const a=knots[Math.max(0,i-1)],b=knots[Math.min(knots.length-1,i+1)];
  const forward=sub(a.offset,b.offset),rotation=noseFrame(forward);
  if(knots[i].slot<0)result.primary=rotation;
  else result.copies[knots[i].slot]=rotation;
 }
 return result;
}
export function applyFrame(R,v){return [0,1,2].map(i=>R[i]*v[0]+R[3+i]*v[1]+R[6+i]*v[2]);}
export function verifySerpentHeading(makeReview,makeNormal){
 let checks=0;const check=(x,n)=>{if(!x)throw Error(n);checks++;};
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),close=(a,b)=>Math.abs(a-b)<1e-10;
 for(const make of [makeReview,makeNormal])for(const variant of ['snake','serpentStudy']){
  if(variant==='serpentStudy'&&make===makeNormal)continue;
  for(const scale of [.14,1])for(const room of [false,true])for(const maxCopies of [4,6,8]){
   let mirrorFrames=[];
   for(const sign of [-1,1]){
    const d=make(()=>.3),frames=[];
    for(let step=0;step<251;step++){
     const directed={id:1,variant,length:50,sign,count:8,age:step*.13},frame=d.update(.13,{allowed:true,directed,headScale:scale,room,maxCopies,beat:.44});
     if(step%5)continue;
     const before=JSON.stringify(frame),result=serpentHeading(frame.kind,frame.slots);check(JSON.stringify(frame)===before,'no positions/roles/treatments mutated');
     check(result?.copies.length===8,'slot identity exact');
     if(!result.primary)continue;
     const knots=[{along:0,p:[0,0,0],R:result.primary}];
     for(let i=0;i<8;i++)if(result.copies[i])knots.push({along:slotAlong(i),p:frame.slots[i].offset,R:result.copies[i]});
     knots.sort((a,b)=>a.along-b.along);const noses=[];
     for(let i=0;i<knots.length;i++){
      const a=knots[Math.max(0,i-1)].p,b=knots[Math.min(knots.length-1,i+1)].p,R=knots[i].R,n=applyFrame(R,[0,-1,0]),up=applyFrame(R,[0,0,1]),right=applyFrame(R,[1,0,0]);
      check(close(dot(n,unit(sub(a,b))),1),'nose points toward leading neighbor');
      check(close(dot(n,up),0)&&close(dot(n,right),0)&&close(dot(up,right),0),'orthogonal');
      check(close(dot(right,right),1)&&close(dot(up,up),1)&&close(dot(n,n),1),'unit, no scaling');
      check(close(dot(cross(right,n.map(x=>-x)),up),1),'proper rotation, no mirror');
      check(up[2]>0,'head stays upright');noses.push(n);
     }
     const stable=serpentHeading(frame.kind,frame.slots);check(eq(stable,result),'zero elapsed/paused deterministic');
     frames.push(noses);
    }
    mirrorFrames.push(frames);
   }
   check(mirrorFrames[0].length===mirrorFrames[1].length,'mirror counts');
   for(let i=0;i<mirrorFrames[0].length;i++)for(let j=0;j<mirrorFrames[0][i].length;j++){
    const [a,b]=[mirrorFrames[0][i][j],mirrorFrames[1][i][j]];
    check(close(a[0],-b[0])&&close(a[1],b[1])&&close(a[2],b[2]),'mirrored direction');
   }
  }
 }
 for(const k of ['row','trio','braid','merge','echo','budding','pile',''])check(serpentHeading(k,[])===null,'non-serpent no orientation change');
 check(serpentHeading('snake',[]).primary===null,'no geometry means no rotation');
 check(noseFrame([0,0,0])===null&&noseFrame([0,0,1])===null,'degenerate tangent safe');
 return {checks};
}
