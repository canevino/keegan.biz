// SPDX-License-Identifier: AGPL-3.0-only
// Renderer-private contract. No runtime import. A missing GPU witness is a clean frame.
import {detachedSlit} from './host.mjs';

export function coverageGate(io,arbiter){
 let borrowed=false,lease=null,open=null,frame=null,epoch=-1,sortHigh=-1,dead=false,busy=false,identity=null;
 const held=()=>lease?.owns()===true;
 // The outer lease spans clear, draw, validation, history and disposal.
 // The inner controller borrows it and cannot acquire an independent lock.
 const slit=detachedSlit({
  snapshot:()=>frame,current:f=>held()&&f===frame&&io.current(f)===true,
  allocate:p=>io.allocate(p),free:r=>io.free(r),
  display:(...args)=>io.display(...args),captureAndFence:(...args)=>io.captureAndFence(...args),
  pollZero:s=>io.pollZero(s),drop:s=>io.drop(s)
 },{claim:()=>{
  if(!held()||borrowed)return null;
  borrowed=true;
  return {owns:held,release(){borrowed=false;}};
 }});
 function reset(){
  const p=open;open=frame=identity=null;
  try{if(p)io.cancel(p.probe);}
  finally{try{slit.reset();}finally{lease?.release();lease=null;}}
  return null;
 }
 function begin(){
  if(dead||busy)return null;
  busy=true;
  try{
   const s=Object.freeze({...io.latch()});
   if(!Number.isSafeInteger(s.seq)||s.seq<=epoch)return reset();
   const gap=epoch>=0&&s.seq!==epoch+1;epoch=s.seq;
   if(!Number.isSafeInteger(s.sortSeq)||s.sortSeq<sortHigh)return reset();
   sortHigh=s.sortSeq;
   const key=[s.gl,s.run,s.step,s.scene,s.worker,s.recipe,s.face,s.source,s.coverage,
    s.fb,s.w,s.h,s.targetGeneration,s.cameraGeneration,s.track,s.audioGeneration];
   if(open||gap||key.some(x=>x==null)||s.seq<0||s.face!=='j'||!s.idBuffer||
      s.nativeQualified!==true||s.eligible!==true||s.historyIdle!==true||
      s.discontinuity!==false||s.sortPending!==false||s.sortDiscard!==false||
      s.sortRestarting!==false||s.source===s.coverage||!s.source||!s.coverage||!s.fb||
      !Number.isSafeInteger(s.sortSeq)||s.sortSeq<0||s.gl.isContextLost()||
      !Number.isSafeInteger(s.w)||!Number.isSafeInteger(s.h)||s.w<8||s.h<8||
      s.w>8192||s.h>8192||io.current(s)!==true)return reset();
   if(identity&&!key.every((x,i)=>Object.is(x,identity[i])))return reset();
   identity=key;
   lease??=arbiter.claim();
   if(!held())return reset();
   // Host consumes a private completed-upload record, never the visible count.
   const upload=io.completedUpload(s);
   if(!upload||upload.seq!==s.sortSeq||upload.buffer!==s.idBuffer||
      upload.scene!==s.scene||upload.worker!==s.worker||upload.gl!==s.gl||
      upload.run!==s.run||upload.step!==s.step||upload.typed!==true||
      upload.complete!==true||io.current(s)!==true)return reset();
   const probe=io.beginCoverage(s,upload);
   if(!probe)return reset();
   const token=Object.freeze({});
   open={s,upload,probe,token};
   return token;
  }catch{dead=true;return reset();}
  finally{busy=false;}
 }
 function finish(token){
  if(dead||busy)return null;
  busy=true;
  try{
   if(!open||token!==open.token||!held())return reset();
   const {s,upload,probe}=open;
   if(io.current(s)!==true||s.gl.isContextLost())return reset();
   // Consume exactly once. Host owns cleanup even on timeout or fault.
   open=null;
   const proof=io.consumeZero(probe);
   if(!proof||proof.probe!==probe||proof.upload!==upload||proof.seq!==s.seq||
      proof.source!==s.source||proof.coverage!==s.coverage||proof.fb!==s.fb||
      proof.gl!==s.gl||proof.w!==s.w||proof.h!==s.h||
      proof.cleared!==true||proof.drawn!==true||proof.complete!==true||
      proof.alphaSupported!==true||proof.cleanGL!==true||!held()||
      s.gl.isContextLost()||io.current(s)!==true)return reset();
   frame=Object.freeze({...s,sourceSeq:s.seq,coverageSeq:s.seq,uploadSeq:upload.seq,coverageCleared:true});
   const result=slit.present();
   if(!borrowed||!held()||io.current(frame)!==true||s.gl.isContextLost())return reset();
   frame=null;
   return result;
  }catch{dead=true;return reset();}
  finally{busy=false;}
 }
 return Object.freeze({begin,finish,reset,dispose(){dead=true;reset();slit.dispose();}});
}
