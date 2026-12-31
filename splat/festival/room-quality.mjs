// SPDX-License-Identifier: AGPL-3.0-only
// Actual current-browser full-frame admission, not a hardware prediction.
export const ROOM_FRAME_BUDGET=1000/24;
export function roomQualityRequest(params,normalPrelude){
 if(params.get('safe')==='1')return 'safe';
 const a=params.getAll('nyeFineRoom');if(a.length)return a.length===1&&a[0]==='1'?'fine':'legacy';
 return 'fine';
}
function valid(r){
 return !!r&&r.source==='source-gaussian'&&[901452,1352099,2704068].includes(r.sourceRows)&&r.ballSeconds===r.seconds&&r.seconds>=0&&r.seconds<=60&&r.coverage>=.995&&r.coverage<=1&&r.sourceMeanAlpha>=.90&&r.sourceMeanAlpha<=1.00001&&Number.isFinite(r.ms)&&r.ms>=0;
}
export async function assessFineRoom(sample){
 const samples=[];
 try{
  const warm=await sample(-60);samples.push(warm);
  if(!valid(warm))return {accepted:false,reason:'source-receipt',samples};
  for(const t of [-45,-15]){
   const r=await sample(t);samples.push(r);
   if(!valid(r))return {accepted:false,reason:'source-receipt',samples};
   if(r.ms>ROOM_FRAME_BUDGET)return {accepted:false,reason:'frame-budget',samples};
  }
  const mean=(samples[1].ms+samples[2].ms)/2;
  return {accepted:mean<=35,reason:mean<=35?'qualified-full-frame':'frame-headroom',samples};
 }catch(e){return {accepted:false,reason:'probe-failed',samples};}
}

export function prewarmRequest(params,normalPrelude){
 const a=params.getAll('nyePrewarm');return a.length?a.length===1&&a[0]==='1':normalPrelude===true;
}
// A failed optional prewarm must not block the original countdown.
export async function prepareWithFallback(make,requested,warm){
 let host=make(requested);if(!requested)return {host,prewarm:false,reason:'not-requested'};
 try{if(await warm(host))return {host,prewarm:true,reason:'prepared'};}catch{}
 host.reset();return {host:make(false),prewarm:false,reason:'warm-failed'};
}

export function hasPreparationTime(remaining,minimum){return remaining===Infinity||Number.isFinite(remaining)&&remaining>=minimum;}

// A direct source-only room study has no Ball or full host plate. Verify
// its actual source rows, bounded camera station, source alpha and complete
// readback, using the same real measured frame budget as the NYE host.
export async function assessDirectFineRoom(sample){
 const samples=[];
 try{
  for(const [i,seconds] of [18,26,42].entries()){
   const r=await sample(seconds);samples.push(r);
   if(!r||r.source!=='source-gaussian'||![901452,1352099,2704068].includes(r.rows)||r.seconds!==seconds||!Number.isFinite(r.ms)||r.ms<0||!Number.isFinite(r.coverage)||r.coverage<.35||r.coverage>1||!Number.isFinite(r.meanAlpha)||r.meanAlpha<.30||r.meanAlpha>1.00001)return {accepted:false,reason:'source-receipt',samples};
   if(i>0&&r.ms>ROOM_FRAME_BUDGET)return {accepted:false,reason:'frame-budget',samples};
  }
  const mean=(samples[1].ms+samples[2].ms)/2;return {accepted:mean<=35,reason:mean<=35?'qualified-source-frame':'frame-headroom',samples};
 }catch{return {accepted:false,reason:'probe-failed',samples};}
}
