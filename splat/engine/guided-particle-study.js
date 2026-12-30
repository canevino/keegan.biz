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

// A successful actual presentation is the only source of the resize hold.
// Keeping old pixels is not a new sort/frame receipt; callers still retire
// the current source ticket and hold the guided chapter clock on resize.
export function particleResizeMatch(witness,owner,width,height){
 return !!witness&&!!owner&&!!owner.run&&!!owner.load&&Number.isSafeInteger(owner.epoch)&&guidedParticleStep(owner.step)&&witness.run===owner.run&&
 witness.step===owner.step&&witness.epoch===owner.epoch&&witness.load===owner.load&&
 witness.width===width&&witness.height===height&&Number.isSafeInteger(width)&&Number.isSafeInteger(height)&&width>0&&height>0;
}
export function captureParticleBackbuffer(gl,width,height){
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Invalid particle resize state');
 let fb=null,rb=null,keep=false;const oldRenderbuffer=gl.getParameter(gl.RENDERBUFFER_BINDING);
 const oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
 const scissor=gl.isEnabled(gl.SCISSOR_TEST);
 try{
  if(scissor)gl.disable(gl.SCISSOR_TEST);
  fb=gl.createFramebuffer();rb=gl.createRenderbuffer();
  if(!fb||!rb)return null;
  gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,width,height);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readBuffer(gl.BACK);
  gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return null;
  keep=true;return{fb,rb,width,height};
 }finally{
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);
  gl.bindRenderbuffer(gl.RENDERBUFFER,oldRenderbuffer);if(scissor)gl.enable(gl.SCISSOR_TEST);
  if(!keep){if(fb)gl.deleteFramebuffer(fb);if(rb)gl.deleteRenderbuffer(rb);}
 }
}
export function restoreParticleBackbuffer(gl,hold,width,height){
 if(!hold)return false;
 const scissor=gl.isEnabled(gl.SCISSOR_TEST);
 try{
  if(gl.isContextLost())return false;
  if(scissor)gl.disable(gl.SCISSOR_TEST);
  const scale=Math.min(width/hold.width,height/hold.height),w=Math.max(1,Math.round(hold.width*scale)),h=Math.max(1,Math.round(hold.height*scale));
  const x=Math.floor((width-w)/2),y=Math.floor((height-h)/2);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,hold.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.drawBuffers([gl.BACK]);
  gl.blitFramebuffer(0,0,hold.width,hold.height,x,y,x+w,y+h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  return gl.getError()===gl.NO_ERROR&&!gl.isContextLost();
 }finally{
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(hold.fb);gl.deleteRenderbuffer(hold.rb);if(scissor)gl.enable(gl.SCISSOR_TEST);
 }
}

// One existing in-flight sort at a time. Start early on *real, current* shape
// displacement; avoid the old extra 220–750ms wait after slower replies.
// Stationary shape stays stationary and never requests a synthetic future age.
// Extremely slow measured sorts fall back to the old cadence rather than
// endlessly requesting already-stale work.
export const PARTICLE_SORT_STEP=.022;
export function particleSortDemand(step,shape,snapshotShape,sortMs){
 return guidedParticleStep(step)&&Number.isFinite(sortMs)&&sortMs>=0&&sortMs<350&&Number.isFinite(shape)&&shape>=0&&shape<=.96&&
 (!Number.isFinite(snapshotShape)||Math.abs(shape-snapshotShape)>=PARTICLE_SORT_STEP);
}
export function particleSortInterval(step,frameMean,sortMs){
 if(!guidedParticleStep(step)||!Number.isFinite(sortMs)||sortMs<0||sortMs>=350)return null;
 const dt=Number.isFinite(frameMean)?Math.max(0,frameMean):16.7;
 return Math.max(100,Math.min(180,dt*2.5));
}
