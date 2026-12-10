/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
export function openingProgress(t,hold=2.5,total=15){return ease((t-hold)/(total-hold));}
export function slew(value,target,dt,seconds=5,maxRate=.18){const delta=(target-value)*(1-Math.exp(-Math.max(0,dt)/seconds));return value+Math.max(-maxRate*dt,Math.min(maxRate*dt,delta));}
export function createPaletteTransition(seconds=20){let from=null,target=null,elapsed=seconds;const blend=(a,b,u)=>a.map((c,i)=>c.map((v,j)=>v+(b[i][j]-v)*u));return {update(colors,dt,moving=false){if(!target){from=colors.map(c=>c.slice());target=from.map(c=>c.slice());}const current=blend(from,target,ease(elapsed/seconds));if(moving){from=current.map((c,i)=>c.map((v,j)=>slew(v,colors[i][j],dt,5,30)));target=from.map(c=>c.slice());elapsed=seconds;return {colors:from.map(c=>c.slice()),progress:1};}if(colors.some((c,i)=>c.some((v,j)=>v!==target[i][j]))){from=current;target=colors.map(c=>c.slice());elapsed=0;}elapsed=Math.min(seconds,elapsed+Math.max(0,dt));return {colors:blend(from,target,ease(elapsed/seconds)),progress:elapsed/seconds};}};}

// First shot should continue out of the reveal, not pause and then suddenly begin.
// Keep every lane continuous, but let camera, effects, and geometry enter at different rates.
export function portraitArrival(age){const t=Math.max(0,age);return {clock:ease((t-.15)/5.8),camera:ease((t-.35)/11.5),material:ease((t-1.1)/13.5),effects:ease((t-.6)/10.5),geometry:ease((t-4.2)/14.5),scene:ease((t-6.5)/11.5)};}
// Two continuous stages keep a target switch from instantly changing visible velocity.
// Releases are slightly longer than attacks so effect families can hand off without obvious popping.
export function createEffectTransition(count=43){const inner=new Float64Array(count),out=new Float64Array(count);return {reset(values=[]){for(let i=0;i<count;i++)inner[i]=out[i]=values[i]||0;},update(values,dt,profiles,quick=false){dt=Math.max(0,Math.min(.2,dt));for(let i=0;i<count;i++){const target=clamp(values[i]||0),p=profiles[i],rising=target>inner[i],seconds=quick? .85 : (rising?Math.max(3.2,p.attack*.82):Math.max(4.4,p.release*.86));inner[i]=slew(inner[i],target,dt,seconds*.58,quick?.55:.19);out[i]=slew(out[i],inner[i],dt,seconds*.52,quick?.50:.16);}return out;}};}
