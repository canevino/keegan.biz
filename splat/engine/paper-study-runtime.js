// Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
// Explicit guided-only wallpaper study. Original source, real remaining shell and paired base.
import {paperDomains,paperStripPlan,createPaperStripRenderer} from './paper-strip-render.js?v=r5-762aa9598ac0';
export function paperStudySelected(params,authorized,step){
 return authorized===true&&params.getAll('paperPeelStudy').length===1&&params.get('paperPeelStudy')==='1'&&step?.name==='Detached drifting facial sheet'&&step.scene==='head'&&step.mode===8&&step.fullPeel===true&&step.peelStyle===2&&step.vanishPeel===true&&!step.sourceInspection&&!step.cloud&&!step.object&&!step.passage&&step.fx==null&&!step.subjectFx;
}
export function paperStudyCamera(aspect=1){
 const fit=Math.max(.35,Math.min(1,Number.isFinite(aspect)?aspect:1)),eye=[.401,-.55-4.8/fit,1.449];return{eye,aim:[.401,-.55,1.449],fov:2*Math.atan(192/320)*180/Math.PI};
}
export const paperProgress=(age,settle,duration)=>Math.max(0,Math.min(1,(age-settle)/Math.max(1,duration-settle)));
export function paperStudyLease({selected,owned,ticket,progress,headRows,headCount,baseCount,peel,pairsValid,manual,solo,protectedView,objects,copies,subjectFx,headOnly,manifest}){
 if(!selected)return false;
 return owned===true&&ticket?.paperStudy===true&&Number.isFinite(ticket.paperProgress)&&ticket.paperProgress>=0&&ticket.paperProgress<=1&&Number.isFinite(progress)&&progress>=0&&progress<=1&&Math.abs(ticket.paperProgress-progress)<=.04&&headRows===headCount&&headCount>0&&Number.isSafeInteger(headCount)&&Number.isSafeInteger(baseCount)&&baseCount>=0&&Number.isFinite(peel)&&peel>=0&&peel<=2&&(peel<.001||pairsValid===true&&(peel<.25||baseCount>0))&&!(progress>=1&&peel>=.001)&&manual===false&&solo===false&&protectedView===false&&objects===false&&copies===false&&subjectFx===false&&headOnly===true&&typeof manifest==='string'&&/^[0-9a-f]{64}$/.test(manifest);
}
export function createGuidedPaperRuntime(gl){
 let captureTarget=null,domain=null,domainKey=null,serial=0,renderer=createPaperStripRenderer(gl),closed=false;
 function reset(){domain=null;domainKey=null;}
 function retire(){if(captureTarget){gl.deleteFramebuffer(captureTarget.fb);gl.deleteTexture(captureTarget.tex);captureTarget=null;}reset();}
 function target(w,h){
  if(captureTarget?.width===w&&captureTarget.height===h)return captureTarget;retire();
  const tex=gl.createTexture(),fb=gl.createFramebuffer(),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),oldActive=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const oldTex=gl.getParameter(gl.TEXTURE_BINDING_2D);
  try{if(!tex||!fb)throw Error('paper capture allocation');gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('paper capture incomplete');return captureTarget={tex,fb,width:w,height:h};}
  catch(e){if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);throw e;}finally{gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindTexture(gl.TEXTURE_2D,oldTex);gl.activeTexture(oldActive);}
 }
 function capture(t,mode,draw,current){
  if(!current())return false;
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,t.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.clearBufferfv(gl.COLOR,0,new Float32Array([0,0,0,0]));
  draw(mode,t.fb);return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&current();
 }
 function render(spec){
  if(closed||!spec.current()||gl.isContextLost())return null;
  const {width:w,height:h,progress,peel,drawSource,drawRemaining,overlay,identity,current}=spec;
  if(!Number.isFinite(progress)||progress<0||progress>1||!Number.isFinite(peel)||peel<0||peel>2)return null;
  if(progress>=1&&peel>=.001)return null;
  if(peel<.001||progress===0){if(!drawRemaining(0)||!current())return null;return {mode:'source',frameTicket:identity.frameTicket};}
  const t=target(w,h),key=[identity.owner,identity.worker,identity.epoch,identity.generation,identity.manifestSHA256,identity.cameraStamp,w,h];
  if(!domainKey||key.some((v,i)=>v!==domainKey[i])){
   if(!capture(t,3,drawSource,current))return null;
   const priorRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),priorPack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);const px=new Uint8Array(w*h*4);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,t.fb);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);try{gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);}finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,priorPack);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,priorRead);}
   if(gl.getError()!==gl.NO_ERROR||!current())return null;
   const top=new Uint8Array(px.length);for(let y=0;y<h;y++)top.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
   domain=paperDomains(top,w,h);domainKey=key;
  }
  if(!capture(t,1,drawSource,current))return null;
  const rawDrawSerial=++serial,plan=paperStripPlan(progress,domain);
  const receipt=Object.freeze({...identity,texture:t.tex,domain,width:w,height:h,rawDrawSerial,sourceBottomUp:true});
  const readLive=()=>current()&&captureTarget===t&&serial===rawDrawSerial&&domain===plan.domain?{...spec.readIdentity(),texture:t.tex,domain,width:w,height:h,rawDrawSerial:serial,sourceBottomUp:true}:null;
  const paper=renderer.render(plan,t.tex,receipt,readLive);
  if(!paper||!readLive()||!drawRemaining(2)||!readLive()||!overlay(paper.texture)||!readLive())return null;
  return {mode:'paired paper',frameTicket:identity.frameTicket,source:receipt,plan};
 }
 return Object.freeze({render,reset,dispose(){if(closed)return;closed=true;retire();renderer.dispose();}});
}
