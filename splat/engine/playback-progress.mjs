// SPDX-License-Identifier: AGPL-3.0-only

// One request is allowed in flight. During a crossing, consume the last
// displayed frame before swapping its geometry. Otherwise every replacement
// looks like a lost destination and brakes the camera back to zero.
export function createSortHandoff(){
 let pending=null;
 return {
  receive(apply,crossing){
   if(!crossing){apply();return;}
   pending??=apply;
  },
  flush(){
   const apply=pending;pending=null;
   apply?.();
  },
  clear(){pending=null;}
 };
}

// A sort may finish between every two animation frames. Present a newly
// loaded destination once before scheduling the next replacement. The
// director can then read the checked frame on its next tick.
export function needsPresentation(crossing,resident,submitted,owned){
 return !!(crossing&&resident&&resident!==submitted&&owned);
}

// Measure only consecutive foreground waiting. Long tracks, a slow but
// advancing passage, user pauses and time in another tab are not stalls.
export function createCrossingWatch(){
 let origin=null,target=null,blocked=0;
 function reset(){origin=target=null;blocked=0;}
 function update(dt,state,ready){
  if(!state?.changing){reset();return null;}
  if(target!==state.targetKind){
   origin=state.kind;target=state.targetKind;blocked=0;
  }
  if(ready){blocked=0;return null;}
  blocked+=Math.min(.5,Math.max(0,dt));
  if(blocked<8)return null;
  const from=origin;reset();return from;
 }
 return {reset,update};
}

// A selected, playing input can briefly lose its timestamps. Keep the
// visual clock alive during a sustained outage without inventing beats.
// The next real sample re-anchors the transport instead of catching up.
export function createAudioWatch(){
 let last=null,stuck=0;
 return (sample,seconds,running)=>{
  if(!running||!sample){last=null;stuck=0;return sample;}
  const same=last&&last.source===sample.source&&last.serial===sample.serial&&last.alignment===sample.alignment;
  if(!same||sample.time!==last.time)stuck=0;
  else stuck+=Math.max(0,Math.min(.5,seconds));
  last=sample;
  return stuck>=2?null:sample;
 };
}
