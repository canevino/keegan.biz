/* Review only, not referenced by a public entry. */
importScripts('../../engine/geometry-kernel.js?v=84.54.3','unique-contract.js','unique-decoder.js','../../engine/sorter.js?v=84.54.3','../../engine/review-next1-download.js?v=84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1');
fetchGeometry=createGeometryDownload();
let loaded=null,loading=false;
onmessage=async e=>{const m=e.data;try{
 if(m.type==='load'){
  if(loading||loaded)throw Error('Worker geometry load is single-use');
  const plan=preflightUniqueFiles(m.files);loading=true;
  try{await decode(m.files,m.recovery===true);if(N!==plan.total)throw Error('Decoded total mismatch');loaded=plan;}finally{loading=false;}
 }else if(m.type==='sort'){preflightUniqueSort(m,loaded);sort(m);}
}catch(error){postMessage({type:'error',error:error.message});}};
