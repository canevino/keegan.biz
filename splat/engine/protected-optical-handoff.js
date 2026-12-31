// SPDX-License-Identifier: AGPL-3.0-only
// Reuses the existing optical phrase and host clock; no additional scheduler.
// Strictly safe print/raster treatments, no structural/camera/history nominations.
import {passagePhase,passageAdmission} from './passage-optics-study.js?v=r5-33a77677e85c';
const safe=[7,8],finite=(x)=>Number.isFinite(x)?Math.max(0,x):0;
export function protectedHandoffGate(x){
 return x?.active===true&&x.automatic===true&&x.current===true&&x.blocked!==true&&Number.isSafeInteger(x.id)&&x.id>=0&&Number.isSafeInteger(x.epoch)&&x.epoch>=0&&Number.isSafeInteger(x.generation)&&x.generation>=0&&x.frameRoute===x.id&&x.frameEpoch===x.epoch&&x.frameGeneration===x.generation&&!!passagePhase(x.frame)&&Number.isFinite(x.frameMs)&&x.frameMs>=0;
}
export function createProtectedOpticalHandoff(phrasing,profiles){
 let owner=null;
 function update(values,visible,dt,ordinary,input={}){
  const eligible=protectedHandoffGate(input),active=input.active===true;
  const key=eligible?input.id+':'+input.epoch+':'+input.generation:null;
  // A protected phrase only exists under its genuine current route owner.
  // A stale frame or route replacement cannot carry it into another source.
  if(owner!==null&&active&&!eligible||owner!==null&&active&&key!==owner){owner=null;phrasing.reset();values.fill(0);return {hardRetire:true,protected:false}}
  if(!active)owner=null;
  const d=phrasing.diagnostics();
  if(!eligible){phrasing.update(values,visible,dt,ordinary);return {hardRetire:false,protected:false}}
  const phase=passagePhase(input.frame),requested=input.requested||[];
  const safeValues=new Float32Array(43);
  for(const k of safe){
   const visualCap=k===8?.16:.42;
   const cap=Math.min(visualCap,profiles[k].max*.56*passageAdmission(profiles[k],k,phase,input.frameMs));
   safeValues[k]=Math.min(finite(requested[k]),cap);
  }
  const realRequest=safe.some(k=>safeValues[k]>.018);
  // An automatic passage otherwise prohibits ordinary phrase changes, even
  // when the old lead is now unsuitable and an actual safe print is wanted.
  // Request ordinary visible-threshold retirement once, never a fresh cue.
  const retire=owner===null&&realRequest&&d.lead>=0&&!d.pending&&(!safe.includes(d.lead)||safeValues[d.lead]<=.018);
  const mayAdmit=owner===key||d.pending||d.lead<0||retire;
  if(!mayAdmit||owner===null&&!realRequest){phrasing.update(values,visible,dt,ordinary);return {hardRetire:false,protected:false}}
  owner=key;values.set(safeValues);
  const preferred=safe.includes(ordinary.preferred)&&values[ordinary.preferred]>.018?ordinary.preferred:safe.slice().sort((a,b)=>values[b]-values[a]||a-b)[0];
  // The old phrase drains using the ordinary visible threshold. Only these
  // safe target values can acquire the empty phrase on a verified route.
  phrasing.update(values,visible,dt,{...ordinary,preferred,allowChange:true,retireProtected:retire});
  return {hardRetire:false,protected:true,owner,phase};
 }
 function beforeDraw(input={}){
  if(owner===null)return true;
  if(input.active!==true){owner=null;return true;}
  const key=protectedHandoffGate(input)?input.id+':'+input.epoch+':'+input.generation:null;
  if(key===owner)return true;
  owner=null;phrasing.reset();return false;
 }
 return {update,beforeDraw,reset(){owner=null;}};
}
