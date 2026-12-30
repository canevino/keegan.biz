/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Private abstract passage study. SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */

export const names=['Matter Atlas','Night Department','Carbon Weather','Spectral Fold','Hanging Registers','Lacquer','Alphabet Machine','Resonance Table','Paper Quarry','Lost Frame','Signal Orchard','Dust Cathedral','Collision Cabinet','Interference Garden','Living Textile','Tidal Clock','Fault Lines'];
export const clamp=x=>Math.min(1,Math.max(0,Number(x)||0));
export function plan(seed=1){
 let state=seed>>>0;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const roll=n=>Math.floor(random()*n), history=[];
 const groups=[0,1,2,3,1,0,4,5,2,4,5,1,6,3,2,5,3];
 const drive=[.5,.85,.2,.91,.55,.4,.67,.22,.29,.7,.43,.6,.9,.1,.34,.16,.65];
 function next(energy=.4,forced=-1){
  let best,score=-Infinity;
  for(let i=0;i<names.length;i++){
   if(forced>=0&&i!==forced)continue;
   if(forced<0&&(history.slice(-5).some(h=>h.i===i)||history.slice(-2).some(h=>h.group===groups[i])))continue;
   for(let j=0;j<8;j++){
    const axes=[roll(4),roll(6),roll(4),roll(3),roll(4),roll(4),roll(3),roll(4)];
    const [shape,palette,layout,motion,camera,texture,transition,duration]=axes;
    let penalty=0;
    history.forEach((h,k)=>{
     const same=axes.filter((v,n)=>h.axes[n]===v).length;
     penalty+=(same*.18+(same>4?5:0)+(i===h.i?2:0)+(shape===h.shape&&texture===h.texture&&motion===h.motion?2:0))*Math.pow(.77,history.length-1-k);
    });
    const merit=Math.log(.15+1-Math.abs(clamp(energy)-drive[i]))-penalty-.52*Math.log(-Math.log(random()||1e-8));
    if(merit>score){
     score=merit;
     best={i,group:groups[i],axes,shape,palette,layout,motion,camera,texture,transition,duration,seconds:[14,22,33,46][duration]+roll(6),seed:roll(8192)};
    }
   }
  }
  history.push(best);if(history.length>12)history.shift();return best;
 }
 return {next,history};
}
// Pure fixed-step planar disc simulation with local gravity and hard contacts.
export function cabinet(seed){
 const bodies=Array.from({length:18},(_,i)=>[i%6*.27-.67,Math.floor(i/6)*.27-.2,0,0,.072+.035*Math.abs(Math.sin(seed+i))]);
 let debt=0;
 return (dt,phase,kick)=>{
  debt+=dt;
  while(debt>=1/120){
   debt-=1/120;
   for(const a of bodies){
    a[2]+=.018*Math.sin(phase*.85);a[3]+=.025-.065*kick;
    for(let k=0;k<2;k++){
     a[k]+=a[k+2]/120;const limit=(k? .87:1.21)-a[4];
     if(Math.abs(a[k])>limit){a[k]=Math.sign(a[k])*limit;a[k+2]*=-.69}
     a[k+2]*=.998;
    }
   }
   bodies.forEach((a,i)=>{for(const b of bodies.slice(i+1)){
    const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy)||.0001;
    const overlap=a[4]+b[4]-dist;if(overlap<=0)continue;
    const closing=Math.max(0,((a[2]-b[2])*dx+(a[3]-b[3])*dy)/dist);
    for(let k=0;k<2;k++){
     const normal=(k?dy:dx)/dist;
     a[k]-=normal*overlap*.5;b[k]+=normal*overlap*.5;
     a[k+2]-=closing*normal*.83;b[k+2]+=closing*normal*.83;
    }
   }});
  }
  return new Float32Array(bodies.flatMap(a=>[a[0],a[1],a[4]]));
 };
}
