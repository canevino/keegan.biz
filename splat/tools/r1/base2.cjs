const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const sha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const name=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(v)&&!v.includes('..')&&!['constructor','prototype','__proto__'].includes(v);
const fail=m=>{throw Error(m)};
const required=(o,k)=>own(o,k)?o[k]:fail('missing own '+k);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const MAX=0xffffff, MAX_BYTES=1024*1024*1024;
function normalizeRow(x){
 const file=required(x,'file'),count=required(x,'count'),bytes=required(x,'bytes'),sha256=required(x,'sha256'),group=required(x,'group');
 if(!name(file)||!file.endsWith('.spz')||!int(count,1,MAX)||!int(bytes,1,MAX_BYTES)||!sha(sha256)||!int(group,0,14))fail('invalid geometry row');
 const head=required(x,'head'),additive=required(x,'additive'),windowBacking=required(x,'windowBacking'),layers=required(x,'layers'),normal=required(x,'normal');
 if([head,additive,windowBacking].some(v=>typeof v!=='boolean')||!Array.isArray(layers))fail('invalid role/layers');
 let sum=0;const seen=new Set();
 const ls=layers.map(l=>{let id=required(l,'id'),count=required(l,'count');if(!int(id,1,65535)||!int(count,1,MAX)||seen.has(id))fail('invalid layer');seen.add(id);sum+=count;if(sum>MAX)fail('layer overflow');return Object.freeze({id,count})});
 if(ls.length&&sum!==count)fail('layer total');
 let n=null;if(normal!==null){const nf=required(normal,'file'),nb=required(normal,'bytes'),ns=required(normal,'sha256'),source=required(normal,'sourceSHA256');if(!head||!name(nf)||!nf.endsWith('.bin')||nb!==2*count||!sha(ns)||source!==sha256)fail('normal binding');n=Object.freeze({file:nf,bytes:nb,sha256:ns,sourceSHA256:source});}
 return Object.freeze({file,count,bytes,sha256,group,head,additive,windowBacking,layers:Object.freeze(ls),normal:n});
}
function createLoadIdentity({worker,sceneEpoch,loadSerial,manifestSHA256,selected,canonical,allowlist}){
 if(typeof worker!=='string'||!worker||!int(sceneEpoch,0,Number.MAX_SAFE_INTEGER)||!int(loadSerial,1,Number.MAX_SAFE_INTEGER)||!sha(manifestSHA256)||!Array.isArray(selected)||!Array.isArray(canonical)||!selected.length||selected.length!==canonical.length||!allowlist||typeof allowlist!=='object')fail('invalid identity');
 let total=0,rawTotal=0;const files=new Set(),layers=new Set(),rows=[];
 for(let i=0;i<selected.length;i++){const r=normalizeRow(selected[i]),c=normalizeRow(canonical[i]);if(!eq(r,c)||files.has(r.file)||!own(allowlist,r.file)||!eq(r,normalizeRow(allowlist[r.file])))fail('noncanonical row');files.add(r.file);
 if(r.normal&&(!own(allowlist,r.normal.file)||!eq(r.normal,allowlist[r.normal.file])))fail('normal not allowlisted');
 for(const l of r.layers){if(layers.has(l.id))fail('duplicate global layer');layers.add(l.id);}
 total+=r.count*(r.head?2:1);rawTotal+=r.bytes+(r.normal?.bytes||0);if(total>MAX||rawTotal>MAX_BYTES)fail('allocation bound');rows.push(r);}
 return Object.freeze({worker,sceneEpoch,loadSerial,manifestSHA256,total,rows:Object.freeze(rows)});
}
async function authenticateBytes(bytes,descriptor,digest){
 if(!(bytes instanceof Uint8Array)||typeof digest!=='function'||!int(descriptor.bytes,1,MAX_BYTES)||!sha(descriptor.sha256)||bytes.byteLength!==descriptor.bytes)fail('byte length/pin/digest');
 const copy=Uint8Array.from(bytes),actual=await digest(copy);
 if(!sha(actual)||actual!==descriptor.sha256)fail('SHA mismatch');return copy;
}
async function authenticateRow(identity,index,geometry,normal,digest,decodedCount){
 const row=identity.rows[index];if(!row||decodedCount!==row.count)fail('decode count');
 const g=await authenticateBytes(geometry,row,digest);let n=null;if(row.normal){n=await authenticateBytes(normal,row.normal,digest);}else if(normal!==null)fail('unexpected normal');
 return {geometry:g,normal:n,receipt:Object.freeze({index,row})};
}
function verifyLoadReceipt(identity,receipt){
 if(!receipt||typeof receipt!=='object'||!['worker','sceneEpoch','loadSerial','manifestSHA256','total','rows'].every(k=>own(receipt,k)))return false;
 if(receipt.worker!==identity.worker||receipt.sceneEpoch!==identity.sceneEpoch||receipt.loadSerial!==identity.loadSerial||receipt.manifestSHA256!==identity.manifestSHA256||receipt.total!==identity.total||!Array.isArray(receipt.rows)||receipt.rows.length!==identity.rows.length)return false;
 try{return receipt.rows.every((r,i)=>own(r,'index')&&r.index===i&&own(r,'row')&&eq(normalizeRow(r.row),identity.rows[i]));}catch{return false;}
}
const {createHash}=require('node:crypto');const assert=require('node:assert/strict');
const digest=async b=>createHash('sha256').update(b).digest('hex'), B=s=>Uint8Array.from(Buffer.from(s)), D=s=>createHash('sha256').update(s).digest('hex');
const a={file:'a.spz',count:2,bytes:3,sha256:D('abc'),group:0,head:true,additive:false,windowBacking:false,layers:[{id:1,count:2}],normal:{file:'a.bin',bytes:4,sha256:D('norm'),sourceSHA256:D('abc')}};
const b={file:'b.spz',count:2,bytes:3,sha256:D('def'),group:11,head:false,additive:false,windowBacking:false,layers:[{id:2,count:2}],normal:null};
const cfg=()=>({worker:'workerA',sceneEpoch:5,loadSerial:1,manifestSHA256:D('manifest'),selected:[structuredClone(a),structuredClone(b)],canonical:[structuredClone(a),structuredClone(b)],allowlist:Object.assign(Object.create(null),{'a.spz':structuredClone(a),'b.spz':structuredClone(b),'a.bin':structuredClone(a.normal)})});
const pass=[];function check(label,f){return Promise.resolve().then(f).then(()=>pass.push(label));}
const badCfg=(label,fn)=>check(label,()=>{let c=cfg();fn(c);assert.throws(()=>createLoadIdentity(c));});
(async()=>{
 const c=cfg(),id=createLoadIdentity(c);
 const r0=await authenticateRow(id,0,B('abc'),B('norm'),digest,2),r1=await authenticateRow(id,1,B('def'),null,digest,2);
 const receipt={...id,rows:[r0.receipt,r1.receipt]};const badReceipt=(l,fn)=>check(l,()=>{let r=structuredClone(receipt);fn(r);assert.equal(verifyLoadReceipt(id,r),false);});
 await check('01 known SHA vector abc',()=>assert.equal(D('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
 await check('02 valid count/order/normal/head copy',()=>{assert.equal(id.total,6);assert(verifyLoadReceipt(id,receipt));});
 await check('03 mutation snapshot immutable',()=>{c.selected[0].layers[0].count=8;assert.equal(id.rows[0].layers[0].count,2);assert(Object.isFrozen(id.rows[0].layers[0]));});
 await check('04 caller mutation during hash',async()=>{let buf=B('abc');let copy=await authenticateBytes(buf,a,async x=>{buf[0]=0;return digest(x)});assert.equal(Buffer.from(copy).toString(),'abc');});
 await check('05 changed compressed byte',()=>assert.rejects(authenticateBytes(B('abd'),a,digest)));
 await check('06 equal size other geometry',()=>assert.rejects(authenticateBytes(B('def'),a,digest)));
 await check('07 size mismatch',()=>assert.rejects(authenticateBytes(B('ab'),a,digest)));
 await check('08 wrong normal same size',()=>assert.rejects(authenticateRow(id,0,B('abc'),B('zzzz'),digest,2)));
 await check('09 missing normal',()=>assert.rejects(authenticateRow(id,0,B('abc'),null,digest,2)));
 await check('10 unexpected normal',()=>assert.rejects(authenticateRow(id,1,B('def'),B('norm'),digest,2)));
 await check('11 decoded count mismatch',()=>assert.rejects(authenticateRow(id,0,B('abc'),B('norm'),digest,3)));
 await check('12 absent crypto',()=>assert.rejects(authenticateBytes(B('abc'),a,null)));
 await check('13 crypto rejection',()=>assert.rejects(authenticateBytes(B('abc'),a,async()=>{throw Error('crypto')})));
 await badCfg('14 missing hash pin',c=>delete c.selected[0].sha256);
 await badCfg('15 inherited allowlist key',c=>{c.allowlist=Object.create(c.allowlist)});
 await badCfg('16 traversal path',c=>{c.selected[0].file='../a.spz'});
 await badCfg('17 duplicate source',c=>{c.selected[1]=c.selected[0];c.canonical[1]=c.canonical[0]});
 await badCfg('18 order mismatch',c=>c.selected.reverse());
 await badCfg('19 wrong group',c=>{c.selected[1].group=12});
 await badCfg('20 unsupported group15',c=>{for(const x of [c.selected[1],c.canonical[1],c.allowlist['b.spz']])x.group=15});
 await badCfg('21 normal wrong source',c=>{c.selected[0].normal.sourceSHA256=D('def')});
 await badCfg('22 normal wrong count',c=>{c.selected[0].normal.bytes=2});
 await badCfg('23 inherited row property',c=>{const x=c.selected[0];c.selected[0]=Object.create(x)});
 await badCfg('24 global duplicate layer',c=>{for(const x of [c.selected[1],c.canonical[1],c.allowlist['b.spz']])x.layers[0].id=1});
 await badCfg('25 fractional layer ID',c=>{c.selected[0].layers[0].id=1.5});
 await badCfg('26 layer sum mismatch',c=>{c.selected[0].layers[0].count=1});
 await badCfg('27 head-copy allocation overflow',c=>{for(const x of [c.selected[0],c.canonical[0],c.allowlist['a.spz']]){x.count=0xffffff;x.layers[0].count=x.count;x.normal=null}});
 await badReceipt('28 stale worker',r=>r.worker='old');
 await badReceipt('29 stale epoch',r=>r.sceneEpoch--);
 await badReceipt('30 stale serial',r=>r.loadSerial++);
 await badReceipt('31 wrong manifest',r=>r.manifestSHA256=D('other'));
 await badReceipt('32 wrong row despite same count',r=>r.rows[0].row.sha256=D('def'));
 await badReceipt('33 reordered receipt',r=>r.rows.reverse());
 console.log(pass.length+' checks PASS\n'+pass.join('\n'));
})().catch(e=>{console.error(e);process.exitCode=1});

