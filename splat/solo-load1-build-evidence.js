/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// On-demand identity checks; no audio access, extra fetches or frame probes during playback.
(()=>{
 const build='84.55.9-sponge1-solo-load1', evidence={build,sceneBuild:null,manifest:null,state:null,soloReceipt:null,contextEvents:[]};
 const status=()=>document.getElementById('buildStatus');
 const show=()=>{if(status())status().textContent=`V${build} · scene ${evidence.sceneBuild||'not reported'}`;};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const hash=async r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');};
 const get=async (url,cache)=>{try{const r=await fetch(url,{cache,signal:AbortSignal.timeout(20000)});return {sha256:await hash(r),status:r.status,url:r.url,cacheControl:r.headers.get('cache-control'),age:r.headers.get('age')};}catch(e){return {error:String(e)};}};
 window.splatBuildEvidence={scene(id,route){evidence.sceneBuild=id;evidence.route=route;show();},manifest(m){evidence.manifest=copy(m);},soloReceipt(r){evidence.soloReceipt=r?copy(r):null;},state(s){evidence.state=copy(s);},snapshot(){return copy(evidence);},async verify(){
  const report=copy(evidence);report.page=location.origin+location.pathname;
  const r=await fetch('solo-load1-build-manifest.json?v='+build,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Build manifest HTTP '+r.status);const expected=await r.json();report.expectedBuild=expected.build;report.expectedBaseline=expected.baseline_sha256;
  const inventory=m=>Object.fromEntries(Object.entries(m||{}).map(([k,v])=>[k,(v.files||[]).map(f=>[f.file,f.group,f.count,f.sha256,f.source||null,f.source_sha256||null])]));
  report.effectiveManifestMatch=report.manifest&&expected.soloInventory[report.route]?JSON.stringify(inventory(report.manifest))===JSON.stringify(expected.soloInventory[report.route]):false;
  const receipt=report.soloReceipt,pin=expected.soloReceipts[report.route];
  report.soloReceiptMatch=!!(receipt&&pin&&['slug','group','count','bytes','sha256'].every(key=>receipt[key]===pin[key])&&Number.isSafeInteger(receipt.geometryEpoch)&&Number.isSafeInteger(receipt.sortSequence)&&typeof receipt.recovering==='boolean');
  const entries=performance.getEntriesByType('resource');report.resources=entries.filter(e=>/\.(js|json|spz|bin)(\?|$)/.test(e.name)).map(e=>({url:e.name,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize,duration:e.duration}));report.files=[];
  const routeProbe=expected.soloProbe[report.route];if(!Array.isArray(routeProbe)||routeProbe.length!==1)throw Error('Unrecognized standalone route.');const probes=[...expected.probe,...routeProbe];
  for(let i=0;i<probes.length;i+=4){const batch=await Promise.all(probes.slice(i,i+4).map(async f=>{const url=new URL(f.url,document.baseURI).href;const cached=await get(url,'default'),fresh=await get(url,'reload');return {path:f.path,expected:f.sha256,cached,fresh,cachedMatch:cached.sha256===f.sha256,freshMatch:fresh.sha256===f.sha256,observedResource:entries.some(e=>e.name===url)};}));report.files.push(...batch);}
  report.warning='The standalone receipt reports verified compressed bytes and decoded count from the active local worker before texture upload or sort recovery. Response probes are subsequent fetches, not proof of all bytes already executed. No real-pixel, audible, or frame-timing proof.';return report;
 }};
 for(const type of ['webglcontextlost','webglcontextrestored'])document.getElementById('view').addEventListener(type,()=>{evidence.contextEvents.push({type,ms:performance.now()});if(evidence.contextEvents.length>20)evidence.contextEvents.shift();});
 const button=document.getElementById('verifyBuild');button.addEventListener('click',async()=>{button.disabled=true;try{const report=await window.splatBuildEvidence.verify();const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='splat-build-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);document.getElementById('buildCheckResult').textContent=report.expectedBuild===build&&report.sceneBuild===build&&report.effectiveManifestMatch===true&&report.soloReceiptMatch===true&&report.files.every(f=>f.cachedMatch&&f.freshMatch)?'Selected scan receipt and response checks matched; runtime snapshot saved.':'Mismatch or unavailable response; inspect saved report.';}catch(e){document.getElementById('buildCheckResult').textContent=String(e);}finally{button.disabled=false;}});show();
})();
