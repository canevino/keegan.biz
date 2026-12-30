// Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
// Source coordinate front is -Y. Travel is increasing signed curve index, not camera direction.
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),mag=Math.hypot;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const normal=a=>{const l=mag(...a);return l>1e-7&&Number.isFinite(l)?a.map(x=>x/l):null};
const clamp=x=>Math.max(0,Math.min(1,x)),identity=[1,0,0,0,1,0,0,0,1];
export function serpentSignedIndex(slot){return slot===0?0:(slot%2?1:-1)*Math.ceil(slot/2);}
export function serpentFacing(ensemble,baseline){
 if(!Array.isArray(baseline)||baseline.length!==9||!baseline.every(Number.isFinite))return null;
 const weight=clamp(ensemble?.serpentView||0);
 if(weight<.002||!['snake','serpentStudy',''].includes(ensemble?.kind)||!Array.isArray(ensemble?.slots)||ensemble.pile>.002)return null;
 // Keep the exact slot identities. A retiring copy contributes its last visible center.
 const compact=ensemble.compactSerpent===true;const frontAxis=normal(baseline.slice(3,6).map(x=>-x));const centers=[{slot:0,index:0,offset:[0,0,0]}];
 for(let i=0;i<Math.min(8,ensemble.slots.length);i++){const s=ensemble.slots[i];if(finite3(s.offset)&&(s.opacity>.002||compact&&frontAxis&&dot(s.offset,frontAxis)<-.03))centers.push({slot:i+1,index:compact?-(i+1):serpentSignedIndex(i+1),offset:s.offset.slice()});}
 centers.sort((a,b)=>a.index-b.index);
 if(centers.length<2)return null;
 const front=normal(baseline.slice(3,6).map(x=>-x)),up=normal(baseline.slice(6,9)),baseRight=normal(baseline.slice(0,3));if(!front||!up||!baseRight)return null;
 const rotations=Array.from({length:9},()=>baseline.slice()),tangents=[];
 for(let i=0;i<centers.length;i++){
  const c=centers[i],prev=centers[i-1]||c,next=centers[i+1]||c;
  let tangent=normal(sub(next.offset,prev.offset));
  if(!tangent||dot(tangent,front)<.10)continue; // never flip toward a backward or degenerate curve.
  const turn=compact?.72*weight:weight;const f=normal(front.map((x,j)=>x*(1-turn)+tangent[j]*turn));if(!f)continue;
  let right=normal(cross(up,f));if(!right)right=normal(baseRight.map((x,j)=>x-f[j]*dot(baseRight,f)));if(!right)continue;
  const u=normal(cross(f,right));if(!u)continue;
  const R=[...right,...f.map(x=>-x),...u];rotations[c.slot]=R;tangents.push({slot:c.slot,index:c.index,tangent,front:f});
 }
 return tangents.length?{primary:rotations[0],copies:rotations.slice(1),tangents,weight,spacing:compact?1:1+1.55*weight,copyScale:compact?1:1-.12*weight}:null;
}
export function properFacingMatrix(R,tol=1e-5){
 if(!Array.isArray(R)||R.length!==9||!R.every(Number.isFinite))return false;
 const a=R.slice(0,3),b=R.slice(3,6),c=R.slice(6,9);
 return Math.abs(dot(a,a)-1)<tol&&Math.abs(dot(b,b)-1)<tol&&Math.abs(dot(c,c)-1)<tol&&Math.abs(dot(a,b))<tol&&Math.abs(dot(a,c))<tol&&Math.abs(dot(b,c))<tol&&Math.abs(dot(cross(a,b),c)-1)<tol;
}

// Source portrait bound: old J's largest original canonical centre radius is 1.498913.
// The extra projection margin accounts for Gaussian support. A new scan must be re-qualified.
export function serpentCameraFrame(view,ensemble,pose,aspect,scale=1){
 if(!finite3(view?.aim)||!finite3(view?.eye)||!Number.isFinite(view.fov)||view.fov<=0||view.fov>=160||!properFacingMatrix(pose?.rotation)||!finite3(pose?.offset)||!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(scale)||scale<=0||!Array.isArray(ensemble?.slots))return null;
 const weight=clamp(ensemble.serpentView||0),compact=ensemble.compactSerpent===true,R=compact&&properFacingMatrix(ensemble.leadRotation)?ensemble.leadRotation:pose.rotation;
 const q=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
 // Establish the front, reveal the joined profile with one long orbit,
 // rest at the side, then return to the lead before leaving the formation.
 const phase=Number.isFinite(ensemble.compactSerpentPhase)?clamp(ensemble.compactSerpentPhase):0;
 const arc=compact?q((phase-.22)/.25)*q((.87-phase)/.23):0;
 const sideSign=ensemble.compactSerpentSign===-1?1:-1;
 const theta=sideSign*(.045+.78*arc)*weight,forward=compact?Math.cos(theta):1,side=compact?Math.sin(theta):2.15*weight;
 const away=normal([-forward*R[3]+side*R[0]+.10*R[6],-forward*R[4]+side*R[1]+.10*R[7],-forward*R[5]+side*R[2]+.10*R[8]]);if(!away)return null;
 const right=normal(cross(away,[0,0,1]));if(!right)return null;const up=normal(cross(right,away));if(!up)return null;
 const ease=x=>{x=clamp(x);return .5-.5*Math.cos(Math.PI*x);};
 // A nearly invisible incoming or outgoing copy should not jerk the camera target.
 const subjects=[{offset:[0,0,0],radius:1.50*scale}];
 for(const s of ensemble.slots){if(!finite3(s.offset)||![s.opacity,s.scale,s.stretchX??1,s.stretchZ??1].every(Number.isFinite)||s.scale<=0)return null;const w=ease((s.opacity-.002)/.178);if(w<=0)continue;subjects.push({offset:s.offset.map(x=>x*w),radius:s.scale*scale*1.50*Math.max(1,s.stretchX??1,s.stretchZ??1)*w});}
 const mid=[0,1,2].map(i=>(Math.min(...subjects.map(s=>s.offset[i]))+Math.max(...subjects.map(s=>s.offset[i])))*.5*(compact?.58+.42*arc:1)),focus=[-.65,-.55,1.45].map((x,i)=>x+pose.offset[i]+mid[i]),tan=Math.tan(view.fov*Math.PI/360);
 let radius=3.4;for(const s of subjects){const p=sub(s.offset,mid),r=s.radius;radius=Math.max(radius,dot(p,away)+r+1.12*Math.max((Math.abs(dot(p,right))+r)/(tan*aspect),(Math.abs(dot(p,up))+r)/tan));}
 const w=ease((ensemble.strength||0)/.48),mix=(a,b)=>a.map((x,i)=>x+(b[i]-x)*w);
 return {aim:mix(view.aim,focus),eye:mix(view.eye,focus.map((x,i)=>x+away[i]*radius)),fov:view.fov,radius,weight:w,...(compact?{arc,phase,angle:theta}: {})};
}
