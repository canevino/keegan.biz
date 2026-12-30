import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {checkedPassageStep as tick,protectedAbstraction} from '../../engine/camera-motion.js';
import {roomStudySelection,selectRoomManifest,V39,V33,roomMotionSortRecord,roomMotionRecordFresh} from '../../engine/review-next1-room-ab.js';
const read=f=>readFileSync(new URL('../../'+f,import.meta.url));
for(const dt of [1/60,1/30,.065])for(const refresh of [false,true]){
 let age=0,rate=1.08,maxDelta=0;
 for(let i=0;i*dt<10;i++){
  const now=i*dt*1000,at=refresh?Math.floor(now/3000)*3000:0;
  const r=tick(age,rate,dt,{ready:true,required:true,at,now,pace:1.08,hold:3,duration:60,acquired:true});
  assert(r.age>=age);maxDelta=Math.max(maxDelta,Math.abs(rate-r.rate));assert(maxDelta<=.60*dt+1e-9);
  if(!refresh&&now>=6300)assert.equal(r.rate,0);
  age=r.age;rate=r.rate;
 }
 assert(refresh?age>10:age<7);console.log(dt,refresh,maxDelta.toFixed(4));
}
for(const now of [-1,8001,NaN,300])assert.deepEqual(tick(4,.8,.05,{required:true,ready:now!==300,now,at:0,acquired:true,hold:3,duration:30,pace:1}),{age:4,rate:0,waiting:true});
assert(protectedAbstraction({cloud:true}));assert(!protectedAbstraction({},false,false,0,false));
for(const file of ['routes','review-next1-routes']){
 const {createPassagePlan,windowPane,center}=await import('../../engine/'+file+'.js');
 for(const side of [-1,1])for(const variant of ['window','windowReverse']){
  const rev=variant==='windowReverse',p=createPassagePlan(variant,side,{eye:[-.65,-3.55,1.65],forward:[0,1,0],velocity:[0,0,0],fov:48,mix:rev?[1,1,1,0]:[1,0,1,1]});
  let last=-Infinity;
  for(let j=-20;j<=20;j++){
   const f=p.sample(p.marks.windowCenter+j*.05);
   const delta=f.eye.map((x,k)=>center[k]+(x-f.roomOffset[k]-center[k])/f.values[0]-windowPane(side)[k]);
   assert(Math.hypot(delta[0],delta[2])<1e-7);if(!j)assert(Math.abs(delta[1])<1e-7);
   const y=delta[1]*(rev?-1:1);assert(y>last);last=y;
  }
 }
}
const manifest=(name,sha)=>{const b=read('assets/'+name);assert.equal(createHash('sha256').update(b).digest('hex'),sha);return JSON.parse(b)};
const select=(q,auth=true)=>roomStudySelection(new URLSearchParams(q),{pathname:'/splat/review-next1/'},auth,null);
const sel=select('test&roomStudy=v39&roomMotion=doorwayArrival');
for(const q of ['roomStudy=v40','roomStudy=v39&feather=1','roomStudy=v39&roomStudy=v33'])assert.throws(()=>select(q));
assert.throws(()=>select('roomStudy=v39',false));
const plan=selectRoomManifest(manifest(sel.path,V39),sel,manifest('manifest.json',V33));
assert.equal(plan.layers.length,144);assert.equal(plan.files.length,19);
const report=new Uint32Array(145);let base=0,repair=0;
for(const l of plan.layers){const n=Math.min(l.count,1000);report[l.id]=n;if(l.group===3)repair+=n;else base+=n}
const m={seq:7,layerReport:report,visible:base+repair+8250,roomVisible:base+repair+8250,headVisible:0,lightVisible:8250,objectVisible:0,copyVisible:0,repairVisible:repair};
const record=x=>roomMotionSortRecord(x,plan.layers,sel.motion,700000,3,7,2,1,1000);
const good=record(m);assert(good);assert(roomMotionRecordFresh(good,sel.motion,700000,3,6,2,1,8999));
assert(!roomMotionRecordFresh(good,sel.motion,700000,3,6,2,1,9001));
for(const l of plan.layers)if(l.group!==3)report[l.id]=0;
assert(!record({...m,visible:repair+8250,roomVisible:repair+8250}));
for(const file of ['review-next1-scene','review-next1-scene-palette1']){
 const src=read('engine/'+file+'.js').toString();
 const check=new Function('V39','record','valid','base','other','sha',src.slice(src.indexOf('function checkedRoomFrame'),src.indexOf('function candidateMotionInitialReady'))+
 'const frameCurrent=()=>valid,activeLoad={identity:{worker:"geometry-v39",manifestSHA256:sha}},roomMotionRecord=record,frameTicket={seq:7,motionRecord:other},sortedSubjects={roomBase:base};return checkedRoomFrame()');
 assert(check(V39,good,true,base,good,V39));
 for(const args of [[false,base,good,V39],[true,0,good,V39],[true,base,{...good},V39],[true,base,good,V33]])assert(!check(V39,good,...args));
}
console.log('8 window routes, V39 pins and 144 layers, modeled motion receipts and negative controls PASS');
