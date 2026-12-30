// Project the same V39 and Ball rows as the offline study, directly from pinned SPZ v2.
const asset=file=>new URL('../assets/'+file,import.meta.url);
const memo=new Map();
export function points(name){
 if(!memo.has(name))memo.set(name,decode(name).catch(e=>{memo.delete(name);throw e}));
 return memo.get(name)
}
async function decode(name){
 const room=name==='room',step=room?5:2;
 const files=room?(await (await fetch(asset('manifest-room-v39-main.json'))).json()).files.filter(f=>f.group<6&&!f.synthetic):
 [{file:'soccer-ball.spz',count:198265,sha256:'560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1'}];
 const out=new Float32Array(8*files.reduce((k,f)=>k+Math.ceil(f.count/step)+(f.layer_ids?.length||0),0));
 let off=0,next=0;
 async function worker(){
  while(next<files.length){
   const f=files[next++],r=await fetch(asset(f.file)),raw=await r.arrayBuffer();
   const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(n=>n.toString(16).padStart(2,'0')).join('');
   if(!r.ok||sha!==f.sha256)throw Error('Scan check failed');
   const b=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   const n=new DataView(b.buffer).getUint32(8,true),scale=2**b[13],a=16+n*9,c=a+n,s=c+n*3;
   if(b[4]!==2||n!==f.count||b.length<s+3*n)throw Error('Unsupported SPZ');
   let boundary=0,layer=0;
   for(let i=0;i<n;i++){
    if(i===boundary)boundary+=f.layer_ids?.[layer++]?.count||n;
    else if(i%step)continue;
    for(let j=0;j<3;j++){const o=16+i*9+j*3;out[off++]=((b[o]<<8|b[o+1]<<16|b[o+2]<<24)>>8)/scale}
    const k=s+3*i,x=b[k],y=b[k+1],z=b[k+2];
    out[off++]=Math.exp((x+y+z-Math.min(x,y,z)-Math.max(x,y,z))/16-10);
    for(let j=0;j<3;j++)out[off++]=Math.min(1,Math.max(0,.5+(b[c+i*3+j]/255-.5)*(.2820948/.15)));
    out[off++]=b[a+i]/255
   }
  }
 }
 await Promise.all([worker(),worker(),worker()]);return out.subarray(0,off)
}
