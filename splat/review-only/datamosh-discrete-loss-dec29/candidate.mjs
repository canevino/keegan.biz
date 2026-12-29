// SPDX-License-Identifier: AGPL-3.0-only
// Offline source transform only. No routes, URL switches or runtime installation.
import {createHash} from 'node:crypto';
import {fineFlowBody} from '../datamosh-motion-dec29/study.mjs';
import {hardPredictBody as confidencePredictBody} from './hard-predict.mjs';

function rawLease(gl) {
  let pending=null, epoch=0, last=-1, sort=null, disposed=false;
  function invalidate(){
    const p=pending;
    pending=null;
    epoch++;
    if(p && !gl.isContextLost()) gl.deleteSync(p.sync);
  }
  function check(){
    if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('raw GL fault');
  }
  function enter(ticket){
    if(disposed || !ticket || !Number.isSafeInteger(ticket.frame) || ticket.frame<=last)
      return false;
    last=ticket.frame;
    if(ticket.eligible!==true || ticket.sortPending!==false ||
       !Number.isSafeInteger(ticket.sortEpoch) || ticket.sortEpoch<0 ||
       (sort!==null && ticket.sortEpoch<sort)) return false;
    if(sort!==ticket.sortEpoch){invalidate();sort=ticket.sortEpoch;}
    return true;
  }
  function prior(owner,clock){
    check();
    const p=pending;
    if(!p || p.epoch!==epoch || p.frame+1!==last || p.clock!==clock ||
       p.sort!==sort || !owner.every((v,i)=>Object.is(v,p.owner[i]))) return null;
    const status=gl.clientWaitSync(p.sync,0,0);
    const same=pending===p && p.epoch===epoch && !disposed;
    invalidate();
    check();
    if(!same || status===gl.TIMEOUT_EXPIRED) return null;
    if(status!==gl.ALREADY_SIGNALED && status!==gl.CONDITION_SATISFIED)
      throw Error('raw fence failed');
    return p.field;
  }
  function submit(owner,clock,field){
    check();
    if(pending || disposed) throw Error('invalid raw submission');
    const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!sync) throw Error('missing raw fence');
    pending={sync,field,clock,frame:last,sort,epoch,owner:owner.slice()};
    gl.flush();
    check();
  }
  return {enter,prior,submit,invalidate,dispose(){disposed=true;invalidate();}};
}

export function candidate(source,enabled=false){
  if(enabled!==true) return source;
  const hash=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex');
  if(hash!=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f')throw Error('unreviewed renderer');
  const start=source.indexOf('function renderCodecStudy(');
  const end=source.indexOf(' const value=id=>',start);
  const guard=source.slice(source.indexOf(' const owned=',start),source.indexOf(' if(!programs.codecStudy)',start));
  const body=`
function renderCodecStudy(tex,amount,age,clock,owner,ticket){
 if(!lease.enter(ticket)){codecReset();return false;}
 ${guard}
 const delta=codecClock===null?Infinity:clock-codecClock;
 const cut=!codecActive||!codecOwner||!owner.every((v,i)=>Object.is(v,codecOwner[i]))||
   delta<=0||delta>.25||age<codecAge||age-codecAge>.25;
 try{
  if(gl.isContextLost())throw Error('lost');
  const prior=cut?null:lease.prior(owner,codecClock);
  // A seed has no raw field. A history draw must have a completed one.
  const seed=cut || (needsPrior&&!prior) || lastSort!==ticket.sortEpoch;
  if(seed){
   codecReset();
   for(const dst of [buf.m0,buf.m1,buf.previous,null])run('copy',tex,dst,[w,h]);
  }else{
   programs.fine??=link(vs,header+${JSON.stringify(fineFlowBody)});
   programs.predict??=link(vs,header+${JSON.stringify(confidencePredictBody)});
   const field=prior===buf.flow?(buf.rawB??=target(buf.flow.w,buf.flow.h)):buf.flow;
   const prev=buf['m'+codecIndex],next=buf['m'+(1-codecIndex)];
   const params={fieldSize:[field.w,field.h],reach:8};
   run('fine',tex,field,[w,h],params,{previous:buf.previous.tex});
   run('predict',tex,next,[w,h],{...params,amount:Math.min(1,amount),age,
     previousFlowReady:prior?1:0,keyframe:0,diagnostic:0},
     {memory:prev.tex,flow:field.tex,previous:buf.previous.tex,previousFlow:prior?.tex??field.tex});
   run('copy',tex,buf.previous,[w,h]);
   run('copy',next.tex,null,[w,h]);
   lease.submit(owner,clock,field);
   codecIndex=1-codecIndex;
  }
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('draw failed');
  codecOwner=owner.slice();codecClock=clock;codecAge=age;codecActive=true;
  lastSort=ticket.sortEpoch;needsPrior=!seed;
  return seed?'seed':'history-pass';
 }catch(error){codecFailed=true;codecReset();valid=false;moshAge=0;return false;}
}
function disposeMotion(){
 lease.dispose();codecReset();codecFailed=true;
 if(!gl.isContextLost()){
  if(buf.rawB){gl.deleteTexture(buf.rawB.tex);gl.deleteFramebuffer(buf.rawB.fb);}
  for(const k of ['fine','predict'])if(programs[k]){loc.delete(programs[k]);gl.deleteProgram(programs[k]);delete programs[k];}
 }
 delete buf.rawB;
}
`;
  return (source.slice(0,start)+body+source.slice(end))
   .replace('function target(w,h,nearest=false){let tex=gl.createTexture();',
     "function target(w,h,nearest=false){let tex=gl.createTexture(),fb;try{if(!tex)throw Error('texture');")
   .replace('let fb=gl.createFramebuffer();gl.bindFramebuffer',
     "fb=gl.createFramebuffer();if(!fb)throw Error('framebuffer');gl.bindFramebuffer")
   .replace('return {tex,fb,w,h};}', 'return {tex,fb,w,h};}catch(e){if(!gl.isContextLost()){if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);}throw e;}}')
   .replace('let codecFailed=',rawLease.toString()+'\nconst lease=rawLease(gl);let needsPrior=false,lastSort=null;let codecFailed=')
   .replace('function codecReset(){','function codecReset(){lease.invalidate();needsPrior=false;')
   .replace("'glyphRow','ditherMode'","'glyphRow','ditherMode','keyframe','diagnostic','previousFlowReady'")
   .replace('return {resize,render,','return {disposeMotion,resize,render,');
}
