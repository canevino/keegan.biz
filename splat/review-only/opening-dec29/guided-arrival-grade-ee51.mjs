/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Review-only exact-anchor adapter. No runtime imports, route changes, or publication.
// ee51fb61f0e86c44902de47916bf603bac5f8d6d
export const sourcePins=Object.freeze({
 'splat/engine/review-next1-scene.js':{blob:'8132466e22bd4d98fd24f3f07ac249bdd4b477bd',chars:322909},
 'splat/engine/review-next1-scene-palette1.js':{blob:'48801398eaba0c2c953da20df34fecbc2b67133f',chars:323697},
});
export const before="gl.uniform1f(u(program,'arrivalGrade'),testState?.step.lightOnly||manualMode||reduce?0:introActive||testState?.step.openingDemo?1:1-easeSine((openingAge-INTRO_END-4)/24));";
export const after="gl.uniform1f(u(program,'arrivalGrade'),testState?.step.lightOnly||manualMode||reduce?0:introActive?1:1-easeSine((openingAge-INTRO_END-4)/24));";
// Caller MUST validate the fetched Git blob against sourcePins before applying.
// No inference from a filename alone; rejects already patched or ambiguous anchors.
export function patchGuidedArrivalGrade(source,path,blobSha){
 if(typeof source!=='string'||!sourcePins[path]||sourcePins[path].blob!==blobSha||source.length!==sourcePins[path].chars)throw Error('Unpinned source');
 if(source.split(before).length!==2||source.includes(after))throw Error('Expected exactly one untouched arrivalGrade anchor');
 const output=source.replace(before,after);
 if(output.replace(after,before)!==source||source.length-output.length!=="||testState?.step.openingDemo".length)throw Error('Unexpected source change');
 return output;
}
function extractExpr(anchor){return anchor.slice("gl.uniform1f(u(program,'arrivalGrade'),".length,-2);}
export function verifyGuidedArrivalGrade(paths){
 let checks=0;const check=(v,msg)=>{if(!v)throw Error(msg);checks++;};
 const evalFn=e=>new Function('testState','manualMode','reduce','introActive','openingAge','INTRO_END','easeSine','return '+extractExpr(e));
 const old=evalFn(before),updated=evalFn(after),easeSine=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)));
 const expectThrow=f=>{try{f();return false;}catch{return true;}};
 for(const [path,pin] of Object.entries(sourcePins)){
  const source=paths[path],next=patchGuidedArrivalGrade(source,path,pin.blob);
  check(next.replace(after,before)===source,'one-token reversible patch: '+path);
  check(expectThrow(()=>patchGuidedArrivalGrade(next,path,pin.blob)),'already patched rejected');
  check(expectThrow(()=>patchGuidedArrivalGrade(source,path,'wrong')),'wrong blob rejected');
  check(expectThrow(()=>patchGuidedArrivalGrade(source.replace(before,' '.repeat(before.length)),path,pin.blob)),'missing anchor rejected');
  check(expectThrow(()=>patchGuidedArrivalGrade(source.slice(0,-before.length)+before,path,pin.blob)),'duplicate anchor rejected');
  for(let age=0;age<100;age++)for(const manual of [false,true])for(const reduce of [false,true])for(const intro of [false,true])for(const lightOnly of [false,true]){
   const t={step:{openingDemo:false,lightOnly}},args=[t,manual,reduce,intro,age,25,easeSine];
   check(old(...args)===updated(...args),'unrelated state unchanged');
   const guided=[{step:{openingDemo:true,lightOnly}},manual,reduce,intro,age,25,easeSine];
   if(manual||reduce||intro||lightOnly)check(old(...guided)===updated(...guided),'guided override guards unchanged');
   else {check(old(...guided)===1,'old guided pin');check(updated(...guided)===updated(...args),'guided follows existing normal grade');}
  }
  const guide=age=>updated({step:{openingDemo:true}},false,false,false,age,25,easeSine);
  check(guide(25)===1&&guide(29)===1&&Math.abs(guide(41)-.5)<1e-10&&guide(53)===0&&guide(80)===0,'four-second hold then 24-second fade');
  for(let i=0;i<=720;i++){const age=29+i/30;check(guide(age)<=guide(age-1/30)+1e-10,'continuous monotonic recovery');}
 }
 return {checks,paths:Object.keys(sourcePins)};
}
