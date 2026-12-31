// Read-only display of actual authenticated Advanced V39 route lifecycle.
// No input, networking, storage, timers or GL polling; no presentation credit.
export function routeDiagnosticsAllowed({unlocked, candidate, pathname}){
 return unlocked===true&&pathname==='/splat/review-next1/'&&candidate?.variant==='v39'&&['pupil-window','window-pupil'].includes(candidate.directTest)&&!candidate.routeMaterial;
}
export function createRouteDiagnostics({unlocked,candidate,pathname,document:doc,clock=()=>performance.now()}){
 if(!routeDiagnosticsAllowed({unlocked,candidate,pathname}))return null;
 const host=doc.createElement('details'),summary=doc.createElement('summary'),out=doc.createElement('pre');
 host.id='v39RouteDiagnostic';host.open=true;
 host.style.cssText='position:fixed;bottom:12px;left:12px;z-index:2147483646;max-width:min(95vw,46rem);background:#000;color:#fff;padding:7px 10px;font:13px/1.4 system-ui;white-space:normal';
 summary.textContent='V39 route status · copy or screenshot if stalled';summary.style.color='#65eda7';out.style.cssText='margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text';
 host.append(summary,out);doc.body.append(host);
 const started=clock();let state={route:candidate.directTest,mode:candidate.compactPassage?'compact':'full',stage:'authorized',worker:'not started',draw:'not attempted',reason:'initializing'},longGaps=0,largestGap=0,lastPrint=-Infinity,lastFrameWall=clock(),lastSubmitted=null,lastAcceptedSort=null,submissions=0;
 const number=x=>Number.isFinite(x)?x:null;
 function render(force=false){
  const now=clock();if(!force&&now-lastPrint<500)return;lastPrint=now;
  const show=(v,unit='')=>v===null||v===undefined?'—':v+unit;
  out.textContent=[
   state.route+' · '+state.mode+' · '+state.stage,
   'Chapter '+show(state.chapter,'s')+' · '+state.reason+' · '+show(state.passage),
   'RAF latest '+show(state.raf,'ms')+' · max '+Math.round(largestGap)+'ms · >2s gaps '+longGaps,
   'Worker '+state.worker+' · sort request '+show(state.requestSeq)+' / accepted '+show(lastAcceptedSort)+' / resident '+show(state.residentSeq)+' · pending '+show(state.sortPending)+' '+show(state.sortAge,'ms'),
   'Draw '+state.draw+' · submissions '+submissions+' · frame '+show(state.frameSeq)+' · current '+show(state.current)+' · last submission '+show(lastSubmitted===null?null:Math.round(now-lastSubmitted),'ms ago'),
   'Inventory '+show(state.integrity)+' · visible '+show(state.visible)+' · GPU '+show(state.gpu)+' · '+show(state.size)+' · '+show(state.error),
   'Observed t+'+((now-started)/1000).toFixed(1)+'s · last loop '+Math.round(now-lastFrameWall)+'ms ago (does not certify visual quality)'
  ].join('\n');
 }
 render(true);
 return Object.freeze({
  event(stage,data={}){state={...state,...data,stage};if(data.raf!==undefined){lastFrameWall=clock();const g=number(data.raf);if(g!==null){largestGap=Math.max(largestGap,g);if(g>2000)longGaps++;}state.raf=g===null?null:Math.round(g);}if(data.acceptedSort!==undefined)lastAcceptedSort=data.acceptedSort;if(data.submitted===true){lastSubmitted=clock();submissions++;}render(stage==='failed'||stage==='context lost'||stage==='blocked RAF gap');},
  snapshot(){return Object.freeze({...state,longGaps,largestGap,lastSubmitted,lastAcceptedSort,submissions});}
 });
}
