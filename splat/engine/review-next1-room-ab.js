import {routeMaterialSelection} from './route-material-policy.js?v=r5-33a77677e85c';
/* Fixed Advanced room A/B. V33 default. V39 main only, no optional feather support. */
export const V33='541eb860fe2be942d9ca39a470d11abb7d840d911856285161f0cf77828ee546',V39='8da1b8c8a18795dbc163ed5d18cedf22618adc0f81e52e8ab08b8c08b505ce64';
const isSha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),pos=x=>Number.isSafeInteger(x)&&x>0;
export function roomStudySelection(params,location,unlocked,solo){
 if(!params.has('roomStudy')&&!params.has('feather')&&!params.has('roomMotion')&&!params.has('roomSignal'))return null;
 if(!unlocked||solo||location.pathname!=='/splat/review-next1/')throw Error('Room comparison is Advanced root only');
 const a=params.getAll('roomStudy');
 if(a.length!==1||!['v33','v39'].includes(a[0])||params.has('feather'))throw Error('Invalid room selection; optional feathers are not available');
 const variant=a[0],motions=params.getAll('roomMotion'),motion=motions[0]==='mini'?'miniRoomExpansion':motions[0]||null;
 if(motions.length>1||motions.length===1&&(!['tableArrival','doorwayArrival','mini'].includes(motions[0])||variant!=='v39'||params.getAll('budget').length>1||params.has('budget')&&!['700000','1200000'].includes(params.get('budget'))||params.getAll('face').length>1||params.has('face')&&params.get('face')!=='j'))throw Error('Room motion not qualified for this option');
 const signals=params.getAll('roomSignal');if(signals.length&&(signals.length!==1||!['tv','nyeChairArc'].includes(signals[0])||variant!=='v39'||motions.length||params.getAll('budget').length>1||params.has('budget')&&!(signals[0]==='nyeChairArc'?['260000','550000','700000','1200000']:['700000','1200000']).includes(params.get('budget'))||params.getAll('face').length>1||params.has('face')&&params.get('face')!=='j'))throw Error('TV signal comparison unavailable for this option');
 if(signals[0]==='nyeChairArc'&&[...params.keys()].some(k=>!['test','roomStudy','roomSignal','budget','face'].includes(k)))throw Error('Chair arc exclusive scope');
 return Object.freeze({variant,optional:Object.freeze([]),path:variant==='v39'?'manifest-room-v39-main.json':'manifest.json',sha256:variant==='v39'?V39:V33,staticOnly:!motion,motion,...(signals.length?{signal:signals[0]}:{})});
}
export const roomStudyStep=Object.freeze({name:'Room A/B / fixed view and layer report',scene:'room',duration:3600,inspect:true,fixedView:true,clean:true,lightOnly:true,layerAudit:true,layerGroups:Object.freeze([0,1,2,3,6,7,8,9]),fullSource:false,roomLight:0,palette:12,roomAB:true});
export const tvSignalStep=Object.freeze({...roomStudyStep,name:'TV / procedural signal on captured screen support',duration:36,roomSignal:true});
const screenLayerPin=Object.freeze({id:44,count:857,group:3,source:'Scene/Additive - TV_screen (copied surface).ply',sha256:'1aeebb9fb2334e0e574ac93a36ee472a2ccecde317f31f2e3ac2e987cca6a72b',chunk:'v33-part-2-3.spz'});
export const tvSignalCamera=Object.freeze({eye:Object.freeze([-.63,.20,1.52]),aim:Object.freeze([-.765,-2.253,1.3218]),fov:38});
export function tvSignalSourceRange(plan,selection){
 if(selection?.variant!=='v39'||selection.sha256!==V39||selection.signal!=='tv'||selection.optional?.length!==0||!Array.isArray(plan?.layers)||plan.layers.length!==144||!Array.isArray(plan.files)||plan.files.length!==19)return null;
 const layers=plan.layers.filter(l=>l.id===44);if(layers.length!==1||!Object.keys(screenLayerPin).every(k=>layers[0][k]===screenLayerPin[k])||layers[0].optionalGroup!=null)return null;
 let p=0,found=null;
 for(const f of plan.files){if(!Number.isSafeInteger(f.count)||f.count<=0||f.optionalGroup!=null||!Array.isArray(f.layer_ids))return null;let i=p;
 for(const l of f.layer_ids){if(!Number.isSafeInteger(l.count)||l.count<=0)return null;if(l.id===44){if(found||f.file!==screenLayerPin.chunk||f.sha256!=='27e92eefe6c471188937696a8a867a28475aba0bbc720ec3d8ebd9b3ac0134c1'||f.group!==3||f.count!==27182||l.count!==857)return null;found=[i,i+l.count];}i+=l.count;}if(f.layer_ids.length&&i!==p+f.count)return null;p+=f.count;}
 return p===2714302&&found?.[0]===1712146&&found[1]===1713003?Object.freeze(found):null;
}
export function tvSignalDecodedRange(range,m){
 if(!Array.isArray(range)||range[0]!==1712146||range[1]!==1713003||m?.n!==3412314||m.positions?.length!==m.n*4||m.attr?.length!==m.n*4)return false;
 for(let i=range[0];i<range[1];i++){const j=i*4,p=m.positions;if(m.attr[j+3]!==259||!Number.isFinite(p[j])||!Number.isFinite(p[j+1])||!Number.isFinite(p[j+2])||p[j]<-1.146||p[j]>-.385||p[j+1]<-2.267||p[j+1]>-2.242||p[j+2]<1.075||p[j+2]>1.562)return false;}
 return true;
}
export function tvSignalSortStamp(m,range,layers,budget,epoch,sorterEpoch,entrySeq){
 if(range?.[0]!==1712146||range[1]!==1713003||layers?.length!==144||![700000,1200000].includes(budget)||!Number.isInteger(m?.seq)||m.seq<=entrySeq||!Number.isInteger(epoch)||!Number.isInteger(sorterEpoch)||m.headVisible!==0||m.copyVisible!==0||m.objectVisible!==0||m.lightVisible!==8250||!Number.isInteger(m.visible)||m.visible<=0||m.visible>budget||m.visible!==m.roomVisible)return null;
 const report=m.layerReport;if(!report||report.length!==145||report[0]!==0||!Number.isInteger(report[44])||report[44]!==857)return null;
 let base=0,repair=0;const seen=new Set();for(const l of layers){const n=report[l.id];if(!Number.isInteger(l.id)||l.id<1||l.id>144||seen.has(l.id)||!Number.isInteger(n)||n<0||n>l.count)return null;seen.add(l.id);if(l.group===3)repair+=n;else if(l.group>=0&&l.group<=2)base+=n;else return null;}
 const backing=m.roomVisible-base-repair-m.lightVisible;if(base<30000||repair<=1000||repair!==m.repairVisible||backing<0||backing>1984)return null;
 return Object.freeze({seq:m.seq,epoch,sorterEpoch,screen:report[44],budget});
}
export function tvSignalPacket(stamp,range,epoch,sorterEpoch,entrySeq,budget,age,allowed){
 if(!allowed||!stamp||stamp.epoch!==epoch||stamp.sorterEpoch!==sorterEpoch||stamp.seq<=entrySeq||stamp.budget!==budget||range?.[0]!==1712146||range[1]!==1713003||!Number.isFinite(age))return [0,0,0,0];
 const t=Math.max(0,Math.min(36,age)),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return [range[0],range[1],.94*e((t-2)/5)*(1-e((t-29)/5)),t];
}
// Compile ONLY for explicit TV scope; ordinary Advanced source and shader link remain identical.
export function tvSignalShader(source){
 const uniform='uniform sampler2D opticalHistory; uniform float opticalStrength;',tail='rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);';
 if(typeof source!=='string'||source.split(uniform).length!==2||source.split(tail).length!==2)throw Error('TV surface shader source mismatch');
 const block=`// Original generated signal on layer 44 only. Coordinates are not captured UV.
 if(tvSurfacePacket.z>.0001&&!sourceInspection&&!subjectHead&&!piled&&!core&&slot==0u&&a.w==259u&&id>=uint(tvSurfacePacket.x)&&id<uint(tvSurfacePacket.y)&&all(greaterThanEqual(orig,vec3(-1.146,-2.267,1.075)))&&all(lessThanEqual(orig,vec3(-.385,-2.242,1.562)))&&max(rgb.r,max(rgb.g,rgb.b))>.008&&max(sourceRGB.r,max(sourceRGB.g,sourceRGB.b))>.008){
  vec2 screen=(orig.xz-vec2(-1.1455,1.0757))/vec2(.760,.4861);float t=tvSurfacePacket.w;float row=floor(screen.y*15.);float drift=.10*sin(row*1.73+t*.41)*(.5+.5*sin(t*.23));float x=screen.x+drift;float line=.5+.5*sin((screen.y*11.-t*.29)*6.2831853);float rings=.5+.5*sin(6.2831853*(length(vec2((x-.5)*1.5,screen.y-.5))*5.-t*.18));float signal=smoothstep(.50,.72,line)*(.35+.65*rings);vec3 tint=mix(vec3(.035,.10,.28),vec3(.11,.92,.78),signal);float amp=tvSurfacePacket.z*mix(.65,1.,rings);rgb=mix(rgb,tint,amp);
 }`;
 return source.replace(uniform,'uniform vec4 tvSurfacePacket;'+uniform).replace(tail,block+tail);
}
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

// Qualified V39 main fixed-route source only. The geometry and sorter are unchanged.
export const V39_HEAD=Object.freeze({file:'maverick-head.spz',group:0,count:116112,bytes:2149950,sha256:'9aa8033da41495076553a4509978b34fb6641838d52987c66db360cc8c6cbdaf'});
export function exactMotionHead(manifest,files,activeFaceId){
 if(activeFaceId!=='j'||manifest?.files?.length!==1)throw Error('FACE J identity required');
 const h=manifest.files[0];if(!Object.keys(V39_HEAD).every(k=>h[k]===V39_HEAD[k]))throw Error('FACE J pin mismatch');
 const index=files.findIndex(f=>f.head===true);if(index<0||files.filter(f=>f.head===true).length!==1)throw Error('Unexpected head inventory');
 const f=files[index],u=new URL(f.file);if(u.pathname.split('/').pop()!==h.file||u.searchParams.get('v')!==h.sha256.slice(0,12)||f.group!==h.group||f.count!==h.count)throw Error('FACE J source URL mismatch');
 files[index]={...f,sha256:h.sha256,bytes:h.bytes,roomABVerified:true};return files;
}
export function roomMotionStudyRow(selection,rows){
 if(!selection?.motion)return roomStudyStep;
 if(selection.variant!=='v39'||selection.optional?.length)throw Error('Room motion scope invalid');
 const expected={tableArrival:['Tabletop emergence / deeper room arrival',78],doorwayArrival:['Kitchen doorway / colored light and room arrival',88],miniRoomExpansion:['Room inside FACE J / expand into full room',84]}[selection.motion];
 if(!expected)throw Error('Unqualified room route');
 const result=rows.filter(x=>x.name===expected[0]&&x.duration===expected[1]&&x.scene===(selection.motion==='miniRoomExpansion'?'interior':'room')&&x.passage===selection.motion&&x[selection.motion]===true&&x.clean===true);
 if(result.length!==1)throw Error('Measured route unavailable');
 return result[0];
}
export function roomMotionSortRecord(m,layers,route,budget,passageId,seq,epoch,sorterEpoch,at){
 if(!['tableArrival','doorwayArrival','miniRoomExpansion'].includes(route)||![700000,1200000].includes(budget)||!Number.isInteger(seq)||m?.seq!==seq||!Number.isInteger(passageId)||passageId<0||!Number.isFinite(at)||!Number.isInteger(epoch)||!Number.isInteger(sorterEpoch)||layers?.length!==144)return null;
 const report=m.layerReport,head=route==='miniRoomExpansion'||passageId>0&&route==='tableArrival'?116112:0;
 if(!report||report.length!==145||report[0]!==0||m.headVisible!==head||m.lightVisible!==8250||m.objectVisible!==0||m.copyVisible!==0||!Number.isSafeInteger(m.visible)||m.visible<=0||m.visible>budget||!Number.isSafeInteger(m.roomVisible)||m.visible!==m.roomVisible+head)return null;
 if((m.objectSlots||[]).some(x=>x!==0))return null;
 let base=0,repair=0;const seen=new Set();
 for(const l of layers){const n=report[l.id];if(!Number.isInteger(l.id)||l.id<1||l.id>144||seen.has(l.id)||!pos(l.count)||!Number.isInteger(n)||n<0||n>l.count)return null;seen.add(l.id);if(l.group===3)repair+=n;else if(l.group>=0&&l.group<=2)base+=n;else return null;}
 const backing=m.roomVisible-base-repair-m.lightVisible;
 if(base<30000||repair<=1000||repair!==m.repairVisible||backing<0||backing>1984)return null;
 return Object.freeze({route,budget,passageId,seq,epoch,sorterEpoch,at,base,repair,backing,head,lights:m.lightVisible,visible:m.visible});
}
export function roomMotionRecordFresh(record,route,budget,passageId,seqFloor,epoch,sorterEpoch,now){
 return !!(record&&record.route===route&&record.budget===budget&&record.passageId===passageId&&record.seq>seqFloor&&record.epoch===epoch&&record.sorterEpoch===sorterEpoch&&Number.isFinite(now)&&now>=record.at&&now-record.at<=8000);
}

export function roomCandidateSelection(params,location,unlocked,solo){if(!params.has('roomCandidate'))return null;if(params.has('routeMaterialStudy')){const opt=routeMaterialSelection(params,location,unlocked,solo);if(!opt)throw Error('V39 route material requires exact unlocked passage study');return Object.freeze({variant:'v39',optional:Object.freeze([]),path:'manifest-room-v39-main.json',sha256:V39,candidate:true,routeMaterial:opt});}if(!unlocked||solo||location.pathname!=='/splat/review-next1/'||params.getAll('test').length!==1||params.getAll('roomCandidate').length!==1||params.getAll('roomCandidate')[0]!=='v39'||params.getAll('testCase').length!==1||!['curated','pupil-window','window-pupil','lighting-room'].includes(params.getAll('testCase')[0])||params.getAll('face').length>1||params.has('face')&&params.get('face')!=='j'||params.getAll('budget').length!==1||!(['700000','1200000'].includes(params.get('budget'))||params.get('budget')==='260000'&&['pupil-window','window-pupil'].includes(params.get('testCase')))||Array.from(params.keys()).some(k=>!['test','testCase','roomCandidate','budget','face'].includes(k)))throw Error('V39 curated candidate requires checked Advanced room source and exact test route');return Object.freeze({variant:'v39',optional:Object.freeze([]),path:'manifest-room-v39-main.json',sha256:V39,candidate:true,directTest:params.get('testCase')==='curated'?null:params.get('testCase'),...(params.get('budget')==='260000'?{compactPassage:true}:{})});}
