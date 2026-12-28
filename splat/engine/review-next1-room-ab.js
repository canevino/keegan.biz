/* Fixed Advanced room A/B. V33 default. V39 main only, no optional feather support. */
export const V33='541eb860fe2be942d9ca39a470d11abb7d840d911856285161f0cf77828ee546',V39='8da1b8c8a18795dbc163ed5d18cedf22618adc0f81e52e8ab08b8c08b505ce64';
const isSha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),pos=x=>Number.isSafeInteger(x)&&x>0;
export function roomStudySelection(params,location,unlocked,solo){
 if(!params.has('roomStudy')&&!params.has('feather'))return null;
 if(!unlocked||solo||location.pathname!=='/splat/review-next1/')throw Error('Room comparison is Advanced root only');
 const a=params.getAll('roomStudy');
 if(a.length!==1||!['v33','v39'].includes(a[0])||params.has('feather'))throw Error('Invalid room selection; optional feathers are not available');
 const variant=a[0];return Object.freeze({variant,optional:Object.freeze([]),path:variant==='v39'?'manifest-room-v39-main.json':'manifest.json',sha256:variant==='v39'?V39:V33,staticOnly:true});
}
export const roomStudyStep=Object.freeze({name:'Room A/B / fixed view and layer report',scene:'room',duration:3600,inspect:true,fixedView:true,clean:true,lightOnly:true,layerAudit:true,layerGroups:Object.freeze([0,1,2,3,6,7,8,9]),fullSource:false,roomLight:0,palette:12,roomAB:true});
export function selectRoomManifest(m,sel,legacy){
 if(!sel||!legacy||m.coordinates!=='Blender XYZ, Z up')throw Error('Room comparison manifest invalid');
 const lr=legacy.files;if(sel.variant==='v33'){if(m!==legacy||m.source_layers.length!==132||lr.length!==17||lr.reduce((n,x)=>n+x.count,0)!==2625659)throw Error('Unexpected V33 identity');const layers=m.source_layers.map((l,i)=>({...l,id:i+1,chunk:'v33-part-'+l.part+'-'+l.group+'.spz'}));return {manifest:m,layers,files:m.files.map(f=>({...f,layer_ids:layers.filter(l=>l.chunk===f.file).map(({id,count})=>({id,count}))}))};}
 if(m.version!=='room-v39-main-candidate-1'||m.baseManifestSHA256!==V33||m.files.length!==19||m.source_layers.length!==144)throw Error('Candidate manifest identity mismatch');
 if(m.optionalGroups&&Object.keys(m.optionalGroups).length)throw Error('Unexpected optional manifest groups');
 const seen=new Map(),used=new Set(),files=new Set();for(const l of m.source_layers){if(!pos(l.id)||l.id>144||seen.has(l.id)||!pos(l.count)||!isSha(l.sha256)||typeof l.source!=='string'||![0,1,2,3].includes(l.group)||l.optionalGroup!=null)throw Error('Invalid source layer');seen.set(l.id,l);}
 for(const f of m.files){if(!/^[a-z0-9_-]+\.spz$/.test(f.file)||files.has(f.file)||!pos(f.count)||!pos(f.bytes)||!isSha(f.sha256)||![0,1,2,3,6,7,8,9].includes(f.group)||!Array.isArray(f.layer_ids)||f.optionalGroup!=null)throw Error('Invalid source chunk');files.add(f.file);let sum=0;
  for(const {id,count} of f.layer_ids){const l=seen.get(id);if(!l||used.has(id)||l.count!==count||l.chunk!==f.file||l.group!==f.group||l.optionalGroup!=null)throw Error('Invalid explicit room mapping');used.add(id);sum+=count;}
  if(f.layer_ids.length?sum!==f.count:!(f.group>=6||f.synthetic==='window-light-backing'))throw Error('Unmapped room source count');
  if(f.reusedExactV33){const prior=lr.find(x=>x.file===f.file);if(!prior||!['file','group','count','sha256','bytes'].every(k=>prior[k]===f[k]))throw Error('Reused room source pin mismatch');}
  else if(!/^room-v39-part-[1-4]-g[023]\.spz$/.test(f.file)||f.group>=6||f.synthetic)throw Error('Unapproved candidate source path');
 }
 if(used.size!==144||seen.size!==144||m.source_layers.reduce((n,l)=>n+l.count,0)!==2704068||m.files.reduce((n,x)=>n+x.count,0)!==2714302)throw Error('Room inventory mismatch');
 return {manifest:m,files:m.files,layers:m.source_layers};
}
export async function readRoomManifest(path,sha,fetcher=fetch){
 const r=await fetcher('assets/'+path+'?v='+sha.slice(0,12),{cache:'reload',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Room manifest missing '+path);const bytes=await r.arrayBuffer();const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(actual!==sha)throw Error('Room manifest SHA mismatch');return JSON.parse(new TextDecoder().decode(bytes));
}
export function verifiedRoomFiles(plan,base){
 return plan.files.map(f=>({layers:f.layer_ids,file:new URL('assets/'+f.file+'?v='+f.sha256.slice(0,12),base).href,group:f.group,count:f.count,sha256:f.sha256,bytes:f.bytes,roomABVerified:true,windowBacking:f.synthetic==='window-light-backing',head:false,normalFile:null,additive:f.group===3}));
}
export function roomReceiptMatch(files,receipts,expectedTotal,n){
 if(!Array.isArray(receipts)||receipts.length!==files.length||n!==expectedTotal)return false;
 return files.every((f,i)=>{const r=receipts[i];return r&&r.file===f.file&&r.sha256===f.sha256&&r.bytes===f.bytes&&r.count===f.count&&JSON.stringify(r.layers)===JSON.stringify(f.layers);});
}
