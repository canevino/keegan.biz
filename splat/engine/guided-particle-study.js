// SPDX-License-Identifier: AGPL-3.0-only
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function guidedParticleStep(step){return step?.name==='Cloud / full recovery'&&step.scene==='head'&&step.cloud===true&&!step.ring&&!step.cloudTarget&&step.mode==null&&!step.passage;}
export function particleShape(age,duration){if(!Number.isFinite(age)||!Number.isFinite(duration)||duration<=0)return 0;const t=age/duration;return .96*smooth((t-.07)/.22)*smooth((.82-t)/.34);}
export function particleCamera(scale=1,aspect=1){scale=Number.isFinite(scale)&&scale>0?scale:1;aspect=Number.isFinite(aspect)&&aspect>0?aspect:1;const fov=58,angle=.18,half=Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1,aspect)),r=scale*Math.max(6.4,Math.min(15,3.1/Math.sin(half)+.3)),center=[-.65,-.55,1.45];return {eye:[center[0]+Math.sin(angle)*r,center[1]-Math.cos(angle)*r,center[2]+.08*scale],aim:center,fov};}

// The renderer and depth sort must describe nearly the same cloud shape.
export const PARTICLE_SORT_TOLERANCE=.05;
export function particleFastSort(step,sortMs){return guidedParticleStep(step)&&Number.isFinite(sortMs)&&sortMs>=0&&sortMs<200;}
export function particleSortMatch(step,ticket,shape,owned){
 if(!guidedParticleStep(step))return true;
 return owned===true&&!!ticket&&Number.isFinite(shape)&&shape>=0&&shape<=.96&&Number.isFinite(ticket.particleShape)&&ticket.particleShape>=0&&ticket.particleShape<=.96&&Math.abs(ticket.particleShape-shape)<=PARTICLE_SORT_TOLERANCE;
}
