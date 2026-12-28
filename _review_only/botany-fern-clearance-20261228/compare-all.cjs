const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const opts=JSON.parse(fs.readFileSync('settings.json'));
function load(file){const context=vm.createContext({});context.window=context;context.MS={};for(let [,n,t] of fs.readFileSync(file+'.html','utf8').matchAll(/<script data-engine-module="([^"]+)">([\s\S]*?)<\/script>/g))if(n!=='app')vm.runInContext(t,context);return context.MS;}
const A=load('baseline'),B=load('candidate-strict'),rows=[];
for(let [name,s] of Object.entries(opts)){
 function sample(M){let svg=M.render(JSON.parse(JSON.stringify(s)));if(/NaN|undefined|Infinity/.test(svg))throw Error('invalid '+name);return {hash:crypto.createHash('sha256').update(svg).digest('hex'),axes:JSON.stringify(M.lastGrowthPaths),sockets:JSON.stringify(M.sockets),diagnostics:JSON.stringify(M.diagnostics)}}
 let a=sample(A),b=sample(B),fern=s.species==='fern',row={name,fern,svgEqual:a.hash===b.hash,axesEqual:a.axes===b.axes,socketsEqual:a.sockets===b.sockets,diagnosticsEqual:a.diagnostics===b.diagnostics};
 if(!row.axesEqual||!row.socketsEqual||!row.diagnosticsEqual||(!fern&&!row.svgEqual))throw Error(JSON.stringify(row));rows.push(row);
}
fs.writeFileSync('all-presets.json',JSON.stringify(rows,null,2));console.log('presets',rows.length,'nonfern byte-complete SVGs unchanged',rows.filter(r=>!r.fern&&r.svgEqual).length,'axes sockets and diagnostics exact',rows.filter(r=>r.axesEqual&&r.socketsEqual&&r.diagnosticsEqual).length);
