/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runChecks({room,host,vertex,v39,v33,points,makeRoomCandidate,proposeLegacyFlagRepair,bandTone,tintScreen}){
 const exportAPI=s=>new Function(s.replace(/^export /gm,'')+'\nreturn {roomStudySelection,selectRoomManifest,tvSignalSourceRange,tvSignalDecodedRange,tvSignalSortStamp,tvSignalPacket,tvSignalShader,V39,V33};')();
 const base=exportAPI(room),candidate=makeRoomCandidate(room,host),api=exportAPI(candidate.room);
 let checks=0;const check=(x,m='assertion')=>{checks++;if(!x)throw Error(m);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const p=o=>({has:k=>Object.hasOwn(o,k),getAll:k=>o[k]||[],get:k=>o[k]?.[0]||null});
 const location={pathname:'/splat/review-next1/'},oldParams=p({roomStudy:['v39'],roomSignal:['tv']}),params=p({roomStudy:['v39'],roomSignal:['tv-tear']});
 const oldSel=base.roomStudySelection(oldParams,location,true,null),sel=api.roomStudySelection(params,location,true,null);
 check(same(api.roomStudySelection(oldParams,location,true,null),oldSel),'legacy selection changed');
 check(sel.signal==='tv'&&sel.signalStyle==='tear1'&&sel.staticOnly&&!sel.motion&&sel.variant==='v39'&&sel.optional.length===0,'not guarded static V39');
 for(const [options,path,unlock,solo] of [
  [{roomStudy:['v33'],roomSignal:['tv-tear']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear','tv']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear'],roomMotion:['mini']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear'],budget:['300000']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear'],face:['i']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear'],feather:['1']},location,true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear']},{pathname:'/splat/'},true,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear']},location,false,null],
  [{roomStudy:['v39'],roomSignal:['tv-tear']},location,true,{slug:'ball'}]
 ]){let threw=false;try{api.roomStudySelection(p(options),path,unlock,solo);}catch{threw=true;}check(threw,'unsafe route accepted');}
 const plan=api.selectRoomManifest(v39,sel,v33),range=api.tvSignalSourceRange(plan,sel);
 check(same(range,[1712146,1713003]),'wrong manifest TV range');
 check(points.length===857&&points.every((q,i)=>q.id===range[0]+i),'actual decoded point identity mismatch');
 // Virtual buffer exposes actual decoded layer coordinates and exact decoder flag, does not claim other chunks decoded.
 const n=3412314, index=k=>Number(k),virtual=(get)=>new Proxy({length:n*4},{get:(o,k)=>k==='length'?o.length:get(index(k))});
 const positions=virtual(k=>{const p=points[Math.floor(k/4)-range[0]];return p?.orig[k%4];});
 const attr=virtual(k=>k%4===3?259:0);
 check(api.tvSignalDecodedRange(range,{n,positions,attr}),'actual coordinates do not meet guard');
 check(!api.tvSignalDecodedRange(range,{n,positions,attr:virtual(()=>3)}),'bad raw group accepted');
 check(!api.tvSignalDecodedRange(range,{n,positions:virtual(()=>NaN),attr}),'nonfinite point accepted');
 check(!api.tvSignalDecodedRange([range[0]+1,range[1]],{n,positions,attr}));
 const oldShader=base.tvSignalShader(vertex),defaultShader=api.tvSignalShader(vertex),tear=api.tvSignalShader(vertex,'tear1');
 check(tear!==oldShader&&oldShader===defaultShader,'legacy shader changed');
 check(tear.includes('normalBits==259u&&a.w==3u')&&!tear.includes('slot==0u&&a.w==259u'),'mask bug not resolved');
 check(vertex.indexOf('uint normalBits=a.w;')<vertex.indexOf('a.w&=255u;')&&vertex.indexOf('a.w&=255u;')<vertex.indexOf('rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);'),'source guard ordering not evidenced');
 const fixedLegacy=proposeLegacyFlagRepair(oldShader);
 check(fixedLegacy.replace('normalBits==259u&&a.w==3u&&tvSurfacePacket.x==1712146.&&tvSurfacePacket.y==1713003.&&tvSurfacePacket.z<=.94&&tvSurfacePacket.w>=0.&&tvSurfacePacket.w<=36.&&id>=uint(tvSurfacePacket.x)','a.w==259u&&id>=uint(tvSurfacePacket.x)')===oldShader,'legacy repair not isolated');
 check(candidate.host.replace("tvSignalShader(vs,roomStudy.signalStyle||'rings')","tvSignalShader(vs)")===host,'other host code changed');
 let refused=false;try{api.tvSignalShader(vertex.replace('uint normalBits=a.w;','uint otherBits=a.w;'),'tear1');}catch{refused=true;}check(refused,'new raw flag binding not fail closed');
 check(tear.includes('row=floor(bandY)')&&tear.includes('/32.')&&tear.includes('color=vec4(rgb,alpha);'),'shader geometry/alpha changed');
 const report=Array(145).fill(0);report[44]=857;
 let baseLeft=35000,repairLeft=1000;
 for(const l of plan.layers){if(l.id===44)continue;if(l.group<=2){const k=Math.min(baseLeft,l.count);baseLeft-=k;report[l.id]=k;}else if(l.group===3){const k=Math.min(repairLeft,l.count);repairLeft-=k;report[l.id]=k;}}
 check(baseLeft===0&&repairLeft===0);const m={seq:11,headVisible:0,copyVisible:0,objectVisible:0,lightVisible:8250,visible:35000+1857+8250,roomVisible:35000+1857+8250,repairVisible:1857,layerReport:report};
 const stamp=api.tvSignalSortStamp(m,range,plan.layers,700000,2,3,10);
 check(stamp?.screen===857,'sort fixture rejected');
 const packet=(age,allowed=true,epoch=2,budget=700000)=>api.tvSignalPacket(stamp,range,epoch,3,10,budget,age,allowed);
 for(const age of [0,2,34,36])check(packet(age)[2]===0,'recovery not zero');
 for(const age of [7,12,18,23,29])check(packet(age)[2]===.94,'plateau not full');
 check(packet(18,false).every(v=>v===0)&&packet(18,true,3).every(v=>v===0)&&packet(18,true,2,1200000).every(v=>v===0)&&packet(NaN).every(v=>v===0));
 const badReport=report.slice();badReport[44]=856;check(api.tvSignalSortStamp({...m,layerReport:badReport},range,plan.layers,700000,2,3,10)===null);
 const config={normalBits:259,maskedGroup:3,slot:0,sourceInspection:false,subjectHead:false,piled:false,core:false,packet:packet(18)};
 const example={...config,...points[400],rgb:[.21,.16,.22],sourceRGB:[.21,.16,.22]};
 const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 let excluded=0;for(let id=0;id<n;id++){if(id>=range[0]&&id<range[1])continue;check(eq(tintScreen({...example,id}),example.rgb),'non-screen changed');excluded++;}
 for(const negative of [{normalBits:3},{normalBits:771},{maskedGroup:4},{slot:1},{sourceInspection:true},{subjectHead:true},{piled:true},{core:true},{orig:[0,0,0]},{orig:[NaN,-2.25,1.3]},{rgb:[0,0,0]},{sourceRGB:[0,0,0]},{packet:[0,0,0,18]},{packet:[1712146,1713004,.94,18]},{packet:[1712146,1713003,1,18]},{packet:[1712146,1713003,.94,37]},{packet:[1712146,1713003,NaN,18]}]){
  const input={...example,...negative};check(eq(tintScreen(input),input.rgb),'negative guard altered point');
 }
 let samples=0,legacyReach=0;const colors={},bands=new Set(),shifts=new Set(),frames=[];
 for(const age of [7,9,12,15,18,21,24,28,29]){
  const dist={};let changed=0;
  for(const point of points){
   const sourceRGB=point.rawRGB.map(v=>Math.max(0,Math.min(1,.5+(v/255-.5)*(.2820948/.15))));
   const input={...config,...point,packet:packet(age),rgb:sourceRGB,sourceRGB};
   const tone=bandTone(point.orig,age),out=tintScreen(input);
   if((259&255)===259)legacyReach++;
   check(tone&&tone.row>=0&&tone.row<=9&&Number.isInteger(tone.shift*32)&&Math.abs(tone.shift)<=5/32);
   check(eq(out,tone.color),'full signal not shader model');
   check(eq(tintScreen(input),out),'nondeterministic tint');
   check(eq(tintScreen({...input,packet:packet(36)}),sourceRGB),'not exact recovery');
   check(eq(tintScreen({...input,packet:packet(0)}),sourceRGB),'not exact pre-signal');
   check(eq(tintScreen({...input,packet:packet(18,false)}),sourceRGB),'unowned signal');
   samples++;changed+=!eq(out,sourceRGB);dist[tone.kind]=(dist[tone.kind]||0)+1;colors[tone.kind]=(colors[tone.kind]||0)+1;bands.add(tone.row);shifts.add(tone.shift);
  }
  check(changed>800&&dist.magenta>40&&dist.cobalt>80&&dist.cyan>10&&dist.gap>50,'insufficient authored color regions');
  frames.push({age,dist});
 }
 check(legacyReach===0&&bands.size===10&&shifts.size>=7,'range/legacy proof');
 return {checks,excluded,samples,legacyReach,colors,bands:bands.size,shifts:shifts.size,frames};
}
