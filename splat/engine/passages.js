/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Private abstract passage study. SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */

import {frameSteps,renderSize} from './policy.js';
import {plan,cabinet,clamp} from './passage-plan.js';
import {postVS,surface,composite,nightPrint} from './passage-art.js';

// Ownership contract: supply a dedicated overlay canvas. Never borrow the scan GL context.
export function createPassages(canvas,seed=1,{nightPrintStudy=false,matterAtlasStudy=false,matterRaw=false,ownedClock=false,maxSize=1600}={}){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)throw Error('WebGL2 unavailable');
 const director=plan(seed);
 let matterOnly=false,art,post,print,targets=[],recipe,physics,active=false,age=0,t=0,fade=0,scale=.78,pressure=0,quiet=0;
 function program(source){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,postVS],[gl.FRAGMENT_SHADER,source]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const locations={};
  return {p,loc:key=>locations[key]??=gl.getUniformLocation(p,key)};
 }
 function release(){
  for(const {tex,fb} of targets){gl.deleteTexture(tex);gl.deleteFramebuffer(fb)}
  targets=[];
 }
 function size(){
  const [w,h]=renderSize(canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight,devicePixelRatio,scale,maxSize);
  if(targets.length&&w===canvas.width&&h===canvas.height)return;
  release();canvas.width=w;canvas.height=h;fade=2;
  for(let i=0;i<(nightPrintStudy?4:3);i++){
   const tex=gl.createTexture(),fb=gl.createFramebuffer();
   gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete passage target');
   gl.clear(gl.COLOR_BUFFER_BIT);targets.push({tex,fb});
  }
  gl.viewport(0,0,w,h);
 }
 function choose(energy=.35,index=-1){
  if(gl.isContextLost())return;
  const old=active;canvas.hidden=false;size();
  if(old){
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,targets[0].fb);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,targets[2].fb);
   const w=canvas.width,h=canvas.height;
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  }
  for(const target of targets.slice(0,2)){
   gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);gl.clear(gl.COLOR_BUFFER_BIT);
  }
  recipe=director.next(energy,index);physics=cabinet(recipe.seed);
  // Only an explicitly selected Matter Atlas in its isolated opt-in uses this authored 34s clock.
  matterOnly=matterAtlasStudy&&index===0&&recipe.i===0;
  if(matterOnly)recipe={...recipe,seconds:34};
  active=true;age=t=quiet=0;fade=old?0:2;
  return recipe;
 }
 function bind(unit,tex){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
 }
 function draw(ms,{bands=[0,0,0],accent=0,energy=0,tempo=0,confidence=0,phrase=false,reduce=false,paused=false,auto=true,cost=0,ownedSeconds=null}={}){
  if(!active||paused)return;if(gl.isContextLost()){if(ownedClock)throw Error("Passage context lost");return;}
  const dt=frameSteps(ms).composition;
  if(cost>0){
   pressure=cost>29?Math.max(0,pressure)+1:cost<17?Math.min(0,pressure)-1:0;
   if(pressure>=12||pressure<=-180){
    scale=Math.max(.45,Math.min(.8,scale+(pressure>0?-.09:.04)));pressure=0;
   }
  }
  size();
  const e=clamp(energy),silent=e<.018;
  quiet=silent?quiet+dt:0;
  const step=reduce?0:dt*(silent&&!ownedClock?Math.max(0,1-quiet/1.6):1);
  if(ownedClock&&Number.isFinite(ownedSeconds)){age=t=Math.max(0,ownedSeconds);}
  else if(matterOnly){
   // Silent by design; tied to visible presentation time, not tempo or diagnostic energy.
   // Hold the endpoint; Randomize/Start deliberately replays from zero.
   if(!reduce)age=Math.min(34,age+dt);
   t=age;
  }else{
   t+=step*(confidence>.65?Math.max(.6,Math.min(1.45,tempo/115)):1);
   if(!silent&&(!reduce||!nightPrintStudy||recipe.i!==1))age+=dt;
   if(auto&&!silent&&fade>=2&&age>=recipe.seconds*(reduce?1.6:1)&&(phrase||age>recipe.seconds*(reduce?1.6:1)+4))choose(e);
  }
  fade+=dt;
  const [prev,dest,still,raw]=targets;
  const printActive=nightPrintStudy&&recipe.i===1;
  gl.bindFramebuffer(gl.FRAMEBUFFER,printActive?raw.fb:dest.fb);gl.useProgram(art.p);
  bind(0,prev.tex);bind(1,null);
  const u=art.loc;
  gl.uniform1i(u('previous'),0);gl.uniform1i(u('family'),recipe.i);gl.uniform1f(u('nightMotionStudy'),printActive&&!reduce?1:0);
  gl.uniform1f(u('matterAtlasStudy'),matterOnly?1:0);gl.uniform1f(u('matterTreatment'),matterOnly&&!matterRaw?1:0);
  gl.uniform2f(u('res'),canvas.width,canvas.height);
  gl.uniform4f(u('design'),...recipe.axes.slice(0,4));gl.uniform4f(u('look'),...recipe.axes.slice(4));
  gl.uniform4f(u('clockData'),t,matterOnly?age/34:reduce?.45:Math.min(1,age/recipe.seconds),recipe.seed,matterOnly?(reduce?0:dt):step);
  const f=reduce||silent?[0,0,0,0]:[bands[0],bands[1],bands[2],accent].map(clamp);
  gl.uniform4f(u('features'),...f);
  if(recipe.i===12)gl.uniform3fv(u('discs[0]'),physics(step,t,f[3]));
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(printActive){
   gl.bindFramebuffer(gl.FRAMEBUFFER,dest.fb);gl.useProgram(print.p);bind(0,raw.tex);
   const u=print.loc;
   gl.uniform1i(u('current'),0);gl.uniform2f(u('res'),canvas.width,canvas.height);
   gl.uniform4f(u('design'),...recipe.axes.slice(0,4));
   gl.uniform4f(u('clockData'),reduce?8:t,reduce?.45:Math.min(1,age/recipe.seconds),recipe.seed,step);
   gl.uniform1f(u('amount'),1);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(post.p);
  bind(0,still.tex);bind(1,dest.tex);
  gl.uniform1i(post.loc('previous'),0);gl.uniform1i(post.loc('current'),1);
  gl.uniform2f(post.loc('blend'),clamp(fade/(reduce?2:1.45)),reduce?0:recipe.transition);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(ownedClock&&gl.getError()!==gl.NO_ERROR)throw Error("Passage frame rejected");
  targets[0]=dest;targets[1]=prev;
  return {recipe,age,t,scale,fade};
 }
 function off(){canvas.hidden=true;active=false;matterOnly=false;release();age=t=fade=pressure=0;scale=.78}
 function init(){art=program(surface);post=program(composite);if(nightPrintStudy)print=program(nightPrint);off()}
 function lost(e){e.preventDefault();canvas.hidden=true;active=false;targets=[]}
 init();
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',init);
 return {choose,draw,off,history:director.history,dispose(){
  off();gl.deleteProgram(art.p);gl.deleteProgram(post.p);if(print)gl.deleteProgram(print.p);
  canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',init);
 }};
}

