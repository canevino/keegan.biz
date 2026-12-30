import {createCompositionDirector} from '../engine/composition.js';
let seed=41;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const enabled of [false,true]){
 const d=createCompositionDirector(rand),seen={},ids=new Set;let last=-100,prev;
 for(let i=0;i<36000;i++){
  const t=i*.1,p=d.update(.1,{enabled:true,materialsReady:enabled,available:true,hardSettled:true,settled:true,scene:'head',time:t,story:{energy:.45,texture:.4,harmony:.4},canNavigate:false,maxCopies:6});
  if(p?.material&&!ids.has(p.id)){if(!enabled||prev===p.material||t-last<71.9)throw Error(p.material);prev=p.material;last=t;ids.add(p.id);seen[prev]=(seen[prev]||0)+1}
 }
 console.log(enabled,seen);if(enabled&&Object.keys(seen).length!==3)throw Error('missing')
}
