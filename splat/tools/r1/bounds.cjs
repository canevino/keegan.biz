const assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../../engine/'+f+'.js','utf8');
(async()=>{
 for(const file of ['decoder','review-next1-room-ab-decoder']){
  const decode=new Function(read(file)+';return decode')();
  const row={file:'invalid.spz',group:11,count:1,layers:[]};
  for(const patch of [{group:10},{group:15},{group:11.5},{count:0x1000000},{count:0x800000,head:true,group:0},{layers:[{id:65536,count:1}]},{layers:[{id:1.5,count:1}]},{layers:[{id:1,count:2}]}])
    await assert.rejects(decode([{...row,...patch}]),/Invalid point inventory|Packed point overflow|Invalid layer|Layer count mismatch/);
  await assert.rejects(decode([1,2].map(group=>({...row,group,layers:[{id:1,count:1}]}))),/Invalid layer/);
 }
 const source=read('sorter');
 const setup=fs.readFileSync(__dirname+'/base0.cjs','utf8').split('function run(')[1].split('const want')[0];
 const run=new Function('return function run('+setup.replace('headIds:new Uint32Array([0,1])','headIds:new Uint32Array([0,2])').replace('budget,mask:', 'pile:1,budget,mask:'))();
 assert.throws(()=>run(source,2,2),/Noncontiguous pile/);
 console.log('18 decoder negatives + pile span PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
