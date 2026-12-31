/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Field-specific URL receipts for the actual selected Advanced renderer.
// The special historical guided engines are intentionally not repinned.
function advancedRuntimePins(report,pins,loc){
 const params=new URLSearchParams(loc.search),main=['/splat/review-next1/','/splat/review-next1/index.html'].includes(loc.pathname);
 const solo=/^\/splat\/review-next1\/(?:ball|cheese|facei|facej|facek|gansett|gira|guinness|sponge)\/(?:index\.html)?$/.test(loc.pathname);
 const coherent=main&&params.has('test')&&params.getAll('testCase').length===1&&params.get('testCase')==='coherent-datamosh'&&params.getAll('coherentMoshStudy').length===1&&params.get('coherentMoshStudy')==='1'&&Array.from(params.keys()).every(k=>['test','testCase','coherentMoshStudy'].includes(k));
 const nye=main&&params.getAll('test').length===1&&params.getAll('roomStudy').length===1&&params.get('roomStudy')==='v39'&&params.getAll('roomSignal').length===1&&['nyeChairArc','nyeChairCountdown'].includes(params.get('roomSignal'))&&params.getAll('budget').length===1&&['260000','550000','700000','1200000'].includes(params.get('budget'))&&params.getAll('face').length===1&&params.get('face')==='j'&&Array.from(params.keys()).every(k=>['test','roomStudy','roomSignal','budget','face'].includes(k));
 const branch=nye?'nye':coherent?'coherent':'default',branchPin=pins?.branches?.[branch],roomIntent=params.has('roomStudy')||params.has('roomCandidate')||params.has('roomMotion')||params.has('roomSignal')||params.has('feather');
 const variant=roomIntent?(params.has('roomStudy')?params.get('roomStudy'):params.get('roomCandidate')):'v33';
 const geometry=report.runtime?.geometry;
 const exactURL=(actual,pinned)=>{try{if(typeof actual!=='string'||!actual||typeof pinned!=='string'||!pinned.startsWith('/')||pinned.startsWith('//'))return false;const expected=new URL(pinned,loc.origin),observed=new URL(actual);return expected.origin===loc.origin&&expected.href===observed.href&&!observed.username&&!observed.password&&!observed.hash;}catch{return false;}};
 const checks={
  canonicalPath:main||solo,
  evidence:exactURL(report.runtime?.buildEvidenceScriptURL,pins?.buildEvidenceScriptURL),
  renderer:exactURL(report.runtime?.sceneModuleURL,branchPin?.url),
  sceneMarker:typeof branchPin?.marker==='string'&&report.sceneBuild===branchPin.marker,
  worker:exactURL(geometry?.workerURL,roomIntent?pins?.roomWorkerURL:pins?.workerURL),
  workerEpoch:typeof pins?.geometryCacheEpoch==='string'&&geometry?.cacheEpoch===pins.geometryCacheEpoch,
  geometryVariant:['v33','v39'].includes(variant)&&geometry?.geometryVariant==='geometry-'+variant&&typeof pins?.manifestSHA256?.[variant]==='string'&&geometry?.manifestSHA256===pins.manifestSHA256[variant],
  roomReceipt:roomIntent?main&&report.roomAB?.variant===variant&&report.roomAB?.integrity===true:report.roomAB==null
 };
 return {branch,checks};
}
// On-demand identity checks; no audio access, extra fetches or frame probes during playback.
(()=>{
 const build='solstice37-advanced-evidence', evidence={build,sceneBuild:null,manifest:null,state:null,contextEvents:[]};
 const buildEvidenceScriptURL=document.currentScript?.src||null;let currentGeometry=()=>null;const runtimeSnapshot=()=>({buildEvidenceScriptURL,sceneModuleURL:evidence.sceneModuleURL||null,geometry:currentGeometry()});const status=()=>document.getElementById('buildStatus');
 const show=()=>{if(status())status().textContent=`V${build} · scene ${evidence.sceneBuild||'not reported'}`;};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const hash=async r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');};
 const get=async (url,cache)=>{try{const r=await fetch(url,{cache,signal:AbortSignal.timeout(20000)});return {sha256:await hash(r),status:r.status,url:r.url,cacheControl:r.headers.get('cache-control'),age:r.headers.get('age')};}catch(e){return {error:String(e)};}};
 window.splatBuildEvidence={scene(id,route,moduleURL,geometry){evidence.sceneBuild=id;evidence.route=route;evidence.sceneModuleURL=moduleURL||null;currentGeometry=typeof geometry==='function'?geometry:()=>null;show();},manifest(m){evidence.manifest=copy(m);},state(s){evidence.state=copy(s);},snapshot(){return copy({...evidence,runtime:runtimeSnapshot()});},async verify(){
  const report=copy({...evidence,runtime:runtimeSnapshot()});report.page=location.origin+location.pathname;
  const r=await fetch('review-next1-build-manifest.json?v='+build,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Build manifest HTTP '+r.status);const manifestRaw=await r.arrayBuffer();report.expectedManifestSHA256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',manifestRaw)),x=>x.toString(16).padStart(2,'0')).join('');const expected=JSON.parse(new TextDecoder().decode(manifestRaw));report.expectedBuild=expected.build;report.expectedBaseline=expected.baseline_sha256;report.expectedSource=expected.sourceCommit||null;report.expectedCacheEpoch=expected.cacheEpoch||null;report.roomAB=window.__roomAB?copy(window.__roomAB):null;
  if(Object.prototype.hasOwnProperty.call(expected,'runtimePins')){
   const result=advancedRuntimePins(report,expected.runtimePins,location);report.runtimeBranch=result.branch;report.runtimePinChecks=result.checks;report.runtimeURLTagsMatch=Object.values(result.checks).every(Boolean);
  }else{
   const urls=[report.runtime.buildEvidenceScriptURL,report.runtime.sceneModuleURL,report.runtime.geometry?.workerURL];report.runtimeURLTagsMatch=urls.every(u=>{try{return !!expected.cacheEpoch&&new URL(u).searchParams.get('v')===expected.cacheEpoch;}catch{return false;}})&&report.runtime.geometry?.cacheEpoch===expected.cacheEpoch;
  }
  const sameInventory=(a,b)=>{if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return false;const keys=Object.keys(a).sort(),other=Object.keys(b).sort();return JSON.stringify(keys)===JSON.stringify(other)&&keys.every(k=>Array.isArray(a[k])&&Array.isArray(b[k])&&JSON.stringify(a[k])===JSON.stringify(b[k]));};
  const inventory=m=>Object.fromEntries(Object.entries(m||{}).map(([k,v])=>[k,(v.files||[]).map(f=>[f.file,f.group,f.count,f.sha256,f.source||null,f.source_sha256||null])]));
  const roomExpected=report.roomAB?.variant==='v39'?expected.roomABInventory:expected.manifestInventory;report.effectiveManifestMatch=report.manifest?sameInventory(inventory(report.manifest),report.route?expected.soloInventory[report.route]:roomExpected)&&(!report.roomAB||report.roomAB.integrity===true):null;
  const entries=performance.getEntriesByType('resource');report.resources=entries.filter(e=>/\.(js|json|spz|bin)(\?|$)/.test(e.name)).map(e=>({url:e.name,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize,duration:e.duration}));report.files=[];
  for(let i=0;i<expected.probe.length;i+=4){const batch=await Promise.all(expected.probe.slice(i,i+4).map(async f=>{const url=new URL(f.url,document.baseURI).href;const cached=await get(url,'default'),fresh=await get(url,'reload');return {path:f.path,expected:f.sha256,cached,fresh,cachedMatch:cached.sha256===f.sha256,freshMatch:fresh.sha256===f.sha256,observedResource:entries.some(e=>e.name===url)};}));report.files.push(...batch);}
  report.warning='Response probes are subsequent fetches, not proof of bytes already executed. Zero transfer size is ambiguous. No physical audio or pixel proof.';return report;
 }};
 for(const type of ['webglcontextlost','webglcontextrestored'])document.getElementById('view').addEventListener(type,()=>{evidence.contextEvents.push({type,ms:performance.now()});if(evidence.contextEvents.length>20)evidence.contextEvents.shift();});
 const button=document.getElementById('verifyBuild');button.addEventListener('click',async()=>{button.disabled=true;try{const report=await window.splatBuildEvidence.verify();const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='splat-build-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);document.getElementById('buildCheckResult').textContent=report.expectedBuild===build&&report.sceneBuild===build&&report.effectiveManifestMatch===true&&report.runtimeURLTagsMatch===true&&report.files.every(f=>f.cachedMatch&&f.freshMatch)?'Response checks and executing URL tags matched; runtime snapshot saved.':'Mismatch or unavailable response; inspect saved report.';}catch(e){document.getElementById('buildCheckResult').textContent=String(e);}finally{button.disabled=false;}});show();
})();
