/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runChecks({api,makeContourCandidate,effect,host,shader,sorter,files,step,frame}){
 const {rawHeadRange,captureContourReceipt,contourReceiptFresh,contourDistance,contourRails,shadeContour}=api;
 let checked=0;const check=(x,m='assertion')=>{checked++;if(!x)throw Error(m);},eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const source=[.32,.43,.51],clamp=x=>Math.max(0,Math.min(1,x)),range=rawHeadRange(files);
 check(range?.[1]-range?.[0]===116112);
 check(shader.includes('outHead=vec4(color.rgb*a*headContribution,a);'),'source alpha identity changed');
 check(sorter.includes('if(head)headVisible++;else{roomVisible++')&&sorter.includes('peelShellVisible++'),'sort receipt semantics changed');
 check(step?.inkCutoutStudy===46&&step.clean&&step.fixedView&&!step.object&&!step.printPlate&&step.scene==='head');
 check([0,3,31,36].every(a=>frame(a).amount===0)&&[8,13,25].every(a=>frame(a).amount===1));
 check(rawHeadRange(files.map((f,i)=>i===files.length-1?{...f,head:false}:f))===null);
 check(rawHeadRange(files.map((f,i)=>i===files.length-1?{...f,file:f.file.replace('9aa8033da414','bad')}:f))===null);
 const ids=Uint32Array.from({length:116112},(_,i)=>range[0]+i),n=ids.length;
 const packet={ids,visible:n,seq:29,headVisible:n,peelShellVisible:n,roomVisible:0,repairVisible:0,lightVisible:0,copyVisible:0,objectVisible:0,peelBaseVisible:0,peelCoreVisible:0,peelPrepared:0,objectSlots:[0,0,0,0]};
 const identity={worker:{},buffer:{},step,run:{},epoch:4,seq:29,visible:n,files,scene:{},coverage:{},pending:false,discard:false,restarting:false,contextLost:false,validTargets:true};
 const receipt=captureContourReceipt(packet,files,identity,true);check(receipt&&contourReceiptFresh(receipt,identity),'fresh isolated source refused');
 const badIds=ids.slice();badIds[500]=range[1];const duplicates=ids.slice();duplicates[500]=ids[501];
 for(const bad of [{roomVisible:1},{repairVisible:1},{lightVisible:1},{copyVisible:1},{objectVisible:1},{peelBaseVisible:1},{peelCoreVisible:1},{peelPrepared:1},{peelShellVisible:n-1},{objectSlots:[0,1,0,0]},{ids:badIds},{ids:duplicates},{ids:ids.slice(1)},{seq:28},{headVisible:n-1},{roomVisible:undefined}]){
  check(captureContourReceipt({...packet,...bad},files,identity,true)===null,'bad isolation packet accepted');
 }
 check(captureContourReceipt(packet,files,identity,false)===null);
 for(const bad of [{pending:true},{discard:true},{restarting:true},{contextLost:true},{validTargets:false},{epoch:5},{seq:30},{visible:n-1},{worker:{}},{buffer:{}},{step:{...step}},{run:{}},{scene:{}},{coverage:{}},{files:files.slice()}])check(!contourReceiptFresh(receipt,{...identity,...bad}),'stale receipt accepted');
 let pixels=0,railA=0,railB=0,interior=0,outside=0,changed=0,maxDepth=0;
 const shape=[
  {name:'box',distance:(x,y)=>Math.min(x-17,79-x,y-22,73-y)},
  {name:'circle',distance:(x,y)=>31-Math.hypot(x-48,y-48)},
  {name:'ring',distance:(x,y)=>Math.min(34-Math.hypot(x-48,y-48),Math.hypot(x-48,y-48)-19)},
  {name:'diagonal',distance:(x,y)=>Math.min(16-Math.abs((x-y)*.7071),x-10,85-x,y-10,85-y)},
  {name:'thin',distance:(x,y)=>Math.min(1.5-Math.abs(x-48),y-10,85-y)}
 ];
 const stats=[];
 for(const {name,distance} of shape)for(const pitch of [.8,1,1.7]){
  const w=96,h=96,data=Float32Array.from({length:w*h},(_,i)=>clamp(distance(i%w+.5,Math.floor(i/w)+.5)+.5));
  const sample=(x,y)=>{x=Math.max(0,Math.min(w-1,x-.5));y=Math.max(0,Math.min(h-1,y-.5));const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=x-x0,v=y-y0;return (data[y0*w+x0]*(1-u)+data[y0*w+x1]*u)*(1-v)+(data[y1*w+x0]*(1-u)+data[y1*w+x1]*u)*v;};
  let ca=0,cb=0,gap=0;
  for(let y=.5;y<h;y++)for(let x=.5;x<w;x++){
   const edge=contourDistance(sample,x,y,pitch);check(edge&&edge.a>=0&&edge.a<=1&&edge.d>=0&&edge.d<=6);
   const rails=contourRails(x,y,pitch,edge.d),out=shadeContour(source,edge,x,y,pitch,1);
   check(rails.c2-rails.c1>=2.29&&rails.c2-rails.c1<=2.51,'rail spacing');
   check(!(rails.railA>0&&rails.railB>0),'rails overlap');
   check(out.every(v=>v>=0&&v<=1&&Number.isFinite(v)));
   check(eq(shadeContour(source,edge,x,y,pitch,0),source),'not exact recovery');
   if(edge.a<=.065){outside++;check(eq(out,source),'outside coverage altered');}
   if(distance(x,y)>5.6*pitch+1.5){interior++;check(eq(out,source),'deep interior altered');}
   if(edge.a>.065){if(rails.railA>.05){ca++;railA++;}if(rails.railB>.05){cb++;railB++;}if(edge.d>rails.c1+.72&&edge.d<rails.c2-.76){gap++;check(eq(out,source),'gap filled');}}
   if(!eq(out,source)){changed++;maxDepth=Math.max(maxDepth,distance(x,y)/pitch);check(edge.a>.065&&distance(x,y)<=5.6*pitch+1.5,'unbounded change');}
   pixels++;
  }
  if(name!=='thin')check(ca>30&&cb>30&&gap>30,'both rails and clear gap not present '+name+' '+pitch);
  stats.push({name,pitch,ca,cb,gap});
 }
 check(contourDistance(()=>NaN,0,0,1)===null);check(contourDistance(()=>1,0,0,2)===null);check(eq(shadeContour(source,{a:1,d:NaN},0,0,1,1),source));check(eq(shadeContour(source,{a:1,d:1},NaN,0,1,1),source));
 const candidate=makeContourCandidate(effect,host);
 check(candidate.host.includes('contourReceipt=captureContourReceipt(m,geometryFiles,contourState(),true)'));
 check(candidate.host.includes('if(contourRequested()&&inkFrame?.amount>0&&(gl.isContextLost()||gl.getError()!==gl.NO_ERROR))'));
 check(candidate.host.includes('(!contourRequested()||contourReady())'));
 check(candidate.host.includes("if(!enabled){if(previewBg)compositePreviewSource(previewBg);else{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb)"),'neutral fallback missing');
 const pre=effect.slice(effect.indexOf('const inkCutoutFS='),effect.indexOf('// Original Donetsk-inspired'));
 check(candidate.effect.includes(pre),'old cutout shader altered');
 const p0=candidate.host.indexOf('function contourRequested('),p1=candidate.host.indexOf('function sourceReconstructionEligible(',p0),policy=candidate.host.slice(p0,p1);
 function policyFixture(o={}){
  const config={step,files,...identity,...o};
  return new Function('cfg','contourReceiptFresh',`
   const params={getAll:()=>cfg.q??['1']},test=cfg.test??true,simpleTestMode=cfg.simple??false,solo=cfg.solo??null,roomStudy=cfg.room??null,experimentalRun=cfg.experimental??null,location={pathname:cfg.path??'/splat/review-next1/'},activeFace={id:cfg.face??'j'},inkCutoutStudyId=46,testState={step:cfg.step},worker=cfg.worker,idBuffer=cfg.buffer,testRun=cfg.run,sceneEpoch=cfg.epoch,sortSeq=cfg.seq,visible=cfg.visible,geometryFiles=cfg.files,sceneTarget={tex:cfg.scene},headContributionTarget={tex:cfg.coverage},sortPending=cfg.pending,sortDiscard=cfg.discard,sortRestarting=cfg.restarting,gl={isContextLost:()=>cfg.contextLost},contourReceipt=cfg.receipt,sceneMix=[1,0,1,1],geometry={mode:cfg.mode??'still',headShape:0},presentedPeel=0,presentedFade=[0,0],passageRecovery=null,dragging=false,testCameraOverride=false;
   ${policy}
   return {requested:contourRequested(),ready:contourReady()};
  `)(config,contourReceiptFresh);
 }
 check(policyFixture({receipt}).requested&&policyFixture({receipt}).ready);
 for(const bad of [{q:[]},{q:['1','1']},{q:['0']},{test:false},{simple:true},{solo:{}},{room:{}},{experimental:{}},{path:'/splat/'},{face:'i'},{step:{...step,object:'ball-portrait'}},{step:{...step,printPlate:true}},{step:{...step,fixedView:false}}])check(!policyFixture({...bad,receipt}).requested,'non-isolated option requested');
 for(const bad of [{pending:true},{mode:'warp'},{epoch:9},{scene:{}},{coverage:{}}])check(!policyFixture({...bad,receipt}).ready,'unsafe scope ready');
 const f0=candidate.effect.indexOf('let inkCutoutFailed=false'),f1=candidate.effect.indexOf('let donetskStudyFailed',f0),handler=candidate.effect.slice(f0,f1);
 function renderFixture(fail=false){return new Function('fail',`
  const programs={},events=[],vs={},inkContourFS='contour',inkCutoutFS='legacy',printPlateFS='plate',w=960,h=720,console={warn:()=>{}};
  const link=(s,f)=>{events.push(['compile',f]);if(f==='contour'&&fail)throw Error('fixture');return f;};
  const run=(...args)=>events.push(['draw',...args]);
  ${handler}
  return {events,renderInkCutout,inkCutoutAvailable};
 `)(fail);}
 const r=renderFixture(),tex={},mask={};check(r.renderInkCutout(tex,mask,.7,15,false,true));check(r.events.at(-1)[1]==='inkContour'&&r.events.at(-1)[5].inkAmount===.7&&r.events.at(-1)[6].coverageTex===mask);
 check(!r.renderInkCutout(tex,mask,1,15,true,true));check(!r.renderInkCutout(tex,null,1,15,false,true));check(!r.renderInkCutout(tex,mask,NaN,15,false,true));check(r.renderInkCutout(tex,mask,.7,15)&&r.events.at(-1)[1]==='inkCutout');check(r.renderInkCutout(tex,mask,.7,15,true)&&r.events.at(-1)[1]==='printPlate');
 const fail=renderFixture(true);check(!fail.renderInkCutout(tex,mask,.7,15,false,true)&&!fail.inkCutoutAvailable(false,true));check(!fail.events.some(e=>e[0]==='draw'),'failure rendered old effect');check(fail.renderInkCutout(tex,mask,.7,15)&&fail.events.at(-1)[1]==='inkCutout');
 return {checked,range,pixels,railA,railB,interior,outside,changed,maxDepth,stats};
}
