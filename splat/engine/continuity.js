/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
export function openingProgress(t,hold=2.5,total=15){return ease((t-hold)/(total-hold));}
export function slew(value,target,dt,seconds=5,maxRate=.18){const delta=(target-value)*(1-Math.exp(-Math.max(0,dt)/seconds));return value+Math.max(-maxRate*dt,Math.min(maxRate*dt,delta));}
export function createPaletteTransition(seconds=20){let from=null,target=null,elapsed=seconds;const blend=(a,b,u)=>a.map((c,i)=>c.map((v,j)=>v+(b[i][j]-v)*u));return {update(colors,dt,moving=false){if(!target){from=colors.map(c=>c.slice());target=from.map(c=>c.slice());}const current=blend(from,target,ease(elapsed/seconds));if(moving){from=current.map((c,i)=>c.map((v,j)=>slew(v,colors[i][j],dt,5,30)));target=from.map(c=>c.slice());elapsed=seconds;return {colors:from.map(c=>c.slice()),progress:1};}if(colors.some((c,i)=>c.some((v,j)=>v!==target[i][j]))){from=current;target=colors.map(c=>c.slice());elapsed=0;}elapsed=Math.min(seconds,elapsed+Math.max(0,dt));return {colors:blend(from,target,ease(elapsed/seconds)),progress:elapsed/seconds};}};}

// First shot continues the finished dolly: motion starts at rest, followed by a slow reveal.
export function portraitArrival(age){const t=Math.max(0,age);return {clock:ease((t-1.5)/7),camera:ease((t-7)/18),material:ease((t-5)/19),effects:ease((t-7)/22),geometry:ease((t-15)/15),scene:ease((t-20)/12)};}
// Two continuous stages keep a target switch from instantly changing visible velocity.
export function createEffectTransition(count=43){const inner=new Float64Array(count),out=new Float64Array(count);return {reset(values=[]){for(let i=0;i<count;i++)inner[i]=out[i]=values[i]||0;},update(values,dt,profiles,quick=false){dt=Math.max(0,Math.min(.2,dt));for(let i=0;i<count;i++){const target=clamp(values[i]||0),p=profiles[i],rising=target>inner[i],seconds=quick? .65 : (rising?Math.max(2.4,p.attack*.64):Math.max(3.0,p.release*.62));inner[i]=slew(inner[i],target,dt,seconds*.54,quick?.65:.25);out[i]=slew(out[i],inner[i],dt,seconds*.46,quick?.65:.20);}return out;}};}
