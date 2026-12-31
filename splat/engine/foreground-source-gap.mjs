// Private S25 candidate. A long foreground callback is not synonymous with a suspended page.
// A currently authenticated source lease may do one bounded maintenance step;
// hidden, seek, manual, reduced and protected-route states retain their original policies.
export function foregroundSourceGap({elapsed,hidden,ready,visible,paused,reduced,intro,manual,dragging,keys,passage,recovery,changing,owner,source,jump,contextLost,ordinary,hadDraw}){
 return Number.isFinite(elapsed)&&elapsed>2000&&!hidden&&ready&&visible>0&&!paused&&!reduced&&!intro&&!manual&&!dragging&&!keys&&!passage&&!recovery&&!changing&&owner===true&&source===true&&!jump&&!contextLost&&ordinary===true&&hadDraw===true;
}

// Exact opt-in, normal player only. This does not unlock or select a test.
export function boundedFrameGapEnabled(params,path,solo,unlocked){
 return path==='/splat/'&&!solo&&params?.getAll('boundedFrameGap')?.length===1&&params.get('boundedFrameGap')==='1'&&!params.has('safe')&&(!(params.has('test')||params.has('testCase'))||unlocked===true);
}
