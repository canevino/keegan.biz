const fs=require('fs'),[file,caseJSON]=process.argv.slice(2),settings=JSON.parse(caseJSON);
const src=fs.readFileSync(file+'.html','utf8');global.window=global;global.MS={};
for(let [,n,t] of src.matchAll(/<script data-engine-module="([^"]+)">([\s\S]*?)<\/script>/g))if(n!=='app')new Function(t)();
let svg=MS.render(settings);if(/NaN|undefined|Infinity/.test(svg))throw Error('invalid');
console.log(JSON.stringify({svg,axes:MS.lastGrowthPaths,sockets:MS.sockets,diagnostics:MS.diagnostics}));
