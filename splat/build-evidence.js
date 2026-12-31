/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// On-demand identity checks; no audio access, extra fetches or frame probes during playback.
(()=>{
 const build='solstice34-root', evidence={build,sceneBuild:null,manifest:null,state:null,contextEvents:[]};
 const buildEvidenceScriptURL=document.currentScript?.src||null;let currentGeometry=()=>null;const runtimeSnapshot=()=>({buildEvidenceScriptURL,sceneModuleURL:evidence.sceneModuleURL||null,geometry:currentGeometry()});const status=()=>document.getElementById('buildStatus');
 const show=()=>{if(status())status().textContent=`V${build} · scene ${evidence.sceneBuild||'not reported'}`;};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const hash=async r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');};
 const get=async (url,cache)=>{try{const r=await fetch(url,{cache,signal:AbortSignal.timeout(20000)});return {sha256:await hash(r),status:r.status,url:r.url,cacheControl:r.headers.get('cache-control'),age:r.headers.get('age')};}catch(e){return {error:String(e)};}};
 window.splatBuildEvidence={scene(id,route,moduleURL,geometry){evidence.sceneBuild=id;evidence.route=route;evidence.sceneModuleURL=moduleURL||null;currentGeometry=typeof geometry==='function'?geometry:()=>null;show();},manifest(m){evidence.manifest=copy(m);},state(s){evidence.state=copy(s);},snapshot(){return copy({...evidence,runtime:runtimeSnapshot()});},async verify(){
  const report=copy({...evidence,runtime:runtimeSnapshot()});report.page=location.origin+location.pathname;
  const r=await fetch('build-manifest.json?v='+build,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Build manifest HTTP '+r.status);const manifestRaw=await r.arrayBuffer();report.expectedManifestSHA256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',manifestRaw)),x=>x.toString(16).padStart(2,'0')).join('');const expected=JSON.parse(new TextDecoder().decode(manifestRaw));report.expectedBuild=expected.build;report.expectedBaseline=expected.baseline_sha256;report.expectedSource=expected.sourceCommit||null;report.expectedCacheEpoch=expected.cacheEpoch||null;// Mixed epochs are intentional: the scene and diagnostic script changed, the verified worker did not.
  const pins=expected.runtimePins;
  if(Object.prototype.hasOwnProperty.call(expected,'runtimePins')){
   const exactURL=(actual,pinned)=>{try{
    if(typeof actual!=='string'||!actual||typeof pinned!=='string'||!pinned||!pinned.startsWith('/')||pinned.startsWith('//'))return false;
    const target=new URL(pinned,location.origin),observed=new URL(actual);
    return target.origin===location.origin&&observed.href===target.href&&!observed.username&&!observed.password&&!observed.hash;
   }catch{return false;}};
   report.runtimePinChecks={buildEvidenceScriptURL:exactURL(report.runtime.buildEvidenceScriptURL,pins?.buildEvidenceScriptURL),sceneModuleURL:exactURL(report.runtime.sceneModuleURL,pins?.sceneModuleURL),workerURL:exactURL(report.runtime.geometry?.workerURL,pins?.workerURL),geometryCacheEpoch:typeof pins?.geometryCacheEpoch==='string'&&!!pins.geometryCacheEpoch&&report.runtime.geometry?.cacheEpoch===pins.geometryCacheEpoch};
   report.runtimeURLTagsMatch=Object.values(report.runtimePinChecks).every(Boolean);
  }else{
   const urls=[report.runtime.buildEvidenceScriptURL,report.runtime.sceneModuleURL,report.runtime.geometry?.workerURL];
   report.runtimeURLTagsMatch=urls.every(u=>{try{return !!expected.cacheEpoch&&new URL(u).searchParams.get('v')===expected.cacheEpoch;}catch{return false;}})&&report.runtime.geometry?.cacheEpoch===expected.cacheEpoch;
  }
  const sameInventory=(a,b)=>{if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return false;const keys=Object.keys(a).sort(),other=Object.keys(b).sort();return JSON.stringify(keys)===JSON.stringify(other)&&keys.every(k=>Array.isArray(a[k])&&Array.isArray(b[k])&&JSON.stringify(a[k])===JSON.stringify(b[k]));};
  const inventory=m=>Object.fromEntries(Object.entries(m||{}).map(([k,v])=>[k,(v.files||[]).map(f=>[f.file,f.group,f.count,f.sha256,f.source||null,f.source_sha256||null])]));
  report.effectiveManifestMatch=report.manifest?sameInventory(inventory(report.manifest),report.route?expected.soloInventory[report.route]:expected.manifestInventory):null;
  const entries=performance.getEntriesByType('resource');report.resources=entries.filter(e=>/\.(js|json|spz|bin)(\?|$)/.test(e.name)).map(e=>({url:e.name,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize,duration:e.duration}));report.files=[];
  for(let i=0;i<expected.probe.length;i+=4){const batch=await Promise.all(expected.probe.slice(i,i+4).map(async f=>{const url=new URL(f.url,document.baseURI).href;const cached=await get(url,'default'),fresh=await get(url,'reload');return {path:f.path,expected:f.sha256,cached,fresh,cachedMatch:cached.sha256===f.sha256,freshMatch:fresh.sha256===f.sha256,observedResource:entries.some(e=>e.name===url)};}));report.files.push(...batch);}
  report.warning='Response probes are subsequent fetches, not proof of bytes already executed. Zero transfer size is ambiguous. No physical audio or pixel proof.';return report;
 }};
 for(const type of ['webglcontextlost','webglcontextrestored'])document.getElementById('view').addEventListener(type,()=>{evidence.contextEvents.push({type,ms:performance.now()});if(evidence.contextEvents.length>20)evidence.contextEvents.shift();});
 const button=document.getElementById('verifyBuild');button.addEventListener('click',async()=>{button.disabled=true;try{const report=await window.splatBuildEvidence.verify();const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='splat-build-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);document.getElementById('buildCheckResult').textContent=report.expectedBuild===build&&report.sceneBuild===build&&report.effectiveManifestMatch===true&&report.runtimeURLTagsMatch===true&&report.files.every(f=>f.cachedMatch&&f.freshMatch)?'Response checks and executing URL tags matched; runtime snapshot saved.':'Mismatch or unavailable response; inspect saved report.';}catch(e){document.getElementById('buildCheckResult').textContent=String(e);}finally{button.disabled=false;}});show();
})();
