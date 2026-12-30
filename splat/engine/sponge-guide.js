// SPDX-License-Identifier: AGPL-3.0-only
export const SPONGE_GUIDE_PIN='775cf33855760ae5def7afc5553a17e78df48b772f404316ececac445dc4c0b1';
// Only the exact authenticated original source can use the measured lettering
// mask; the native source inspection remains available outside this study.
export function spongeGuideSelected(step,chapter,rows){
 if(chapter!==4||!step||step.name!=='SpongeBob'||step.scene!=='head'||step.duration!==30||step.object!=='sponge-portrait'||step.inspect!==true||step.clean!==true||step.fixedView!==true||step.sourceInspection!==true||step.simpleObject!==true)return false;
 const keys=new Set(['name','scene','duration','inspect','object','clean','fixedView','sourceInspection','simpleObject']);
 if(Object.keys(step).some(k=>!keys.has(k)))return false;
 if(!Array.isArray(rows))return false;
 const matches=rows.filter(r=>r?.group===14);
 return matches.length===1&&matches[0].file==='sponge-v13.spz'&&matches[0].count===71038&&matches[0].bytes===1381013&&matches[0].sha256===SPONGE_GUIDE_PIN&&matches[0].head===false&&matches[0].additive===false&&matches[0].windowBacking===false;
}
// One turn from original front through all sides, held at both endpoints.
// Raised-cosine speed ramps avoid acceleration discontinuities; central
// almost constant speed rather than a rush through the hidden rear.
export function spongeGuideTurn(age,duration=30){
 if(!Number.isFinite(age)||!Number.isFinite(duration)||duration<=0)return 0;
 const hold=duration*.06,span=duration-2*hold,ramp=duration*.11;
 if(age<=hold+1e-9)return 0;if(age>=duration-hold-1e-9)return Math.PI*2;
 const t=Math.max(0,Math.min(span,age-hold));
 const run=x=>.5*(x-ramp/Math.PI*Math.sin(Math.PI*x/ramp));
 let travelled;
 if(t<ramp)travelled=run(t);
 else if(t>span-ramp)travelled=span-ramp-run(span-t);
 else travelled=t-.5*ramp;
 return Math.PI*2*Math.max(0,Math.min(1,travelled/(span-ramp)));
}
