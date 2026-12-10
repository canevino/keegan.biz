/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
const easeSine=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
const initialIntensity=.43+Math.random()*.23;
// Each visit has its own independent, overlapping effect envelopes. No fixed effect order.
export const openingEnd=12+Math.random()*7;
const openingSlots=[];
export function resetOpening(){openingSlots.length=0;}
export function openingEffects(t){
 const n=43, result=new Float32Array(n);
 const make=(start,initial=false)=>{
  const used=new Set(openingSlots.map(x=>x.k));
  const pool=Array.from({length:n},(_,k)=>k).filter(k=>!used.has(k)&&![8,14,17,18,26,29,42].includes(k));
  const k=pool[Math.floor(Math.random()*pool.length)];
  return {k,start,attack:initial?1.4+Math.random()*2.5:2+Math.random()*5,hold:k===35?5+Math.random()*8:14+Math.random()*30,release:8+Math.random()*12,level:initial?initialIntensity*(.62+Math.random()*.25):.30+Math.random()*.42,phase:Math.random()*Math.PI*2,rate:.13+Math.random()*.19};
 };
 if(!openingSlots.length){const n=1+Math.floor(Math.random()*2);for(let i=0;i<n;i++)openingSlots.push(make(-2-Math.random()*3,true));if(Math.random()<.65)openingSlots.push(make(9+Math.random()*7));}
 for(let i=openingSlots.length-1;i>=0;i--){const a=openingSlots[i];if(t>a.start+a.attack+a.hold+a.release){openingSlots.splice(i,1);openingSlots.push(make(t+Math.random()*5));}}
 for(const a of openingSlots){const age=t-a.start,env=easeSine(age/a.attack)*(1-easeSine((age-a.attack-a.hold)/a.release));result[a.k]=Math.min(a.level,a.k===35?.30:a.k===11?.65:1)*env*(.66+.34*Math.sin(t*a.rate+a.phase));}
 return result;
}
