import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,inspectIds,sameOwner} from '../../engine/r1-presentation.js';
const load={owner:{},epoch:3,serial:1,total:6,rows:[{group:0,count:1},{group:3,count:1},{group:6,count:1},{group:12,count:1},{head:true,count:1}]};
const map=inventory(load);
const t={load,worker:load.owner,epoch:3,serial:1,limit:6,props:{9:12},copies:[true],generation:4,route:4,plan:{},target:'room',run:{},step:{},index:0,width:800,height:600};
const m={ids:new Uint32Array([0,1,2,9<<24|3,4,1<<24|4]),visible:6,headVisible:2,roomVisible:3,lightVisible:1,repairVisible:1,copyVisible:1,peelShellVisible:1,baseRoomVisible:1,objectSlots:[1,0,0,0],objectSlotGroups:[12,0,0,0],objectVisible:1};
assert.equal(inspectIds(m,map,t).roomBase,1);
for(const id of [1,2,3,4,5,6,9<<24,0x80000000])assert.throws(()=>inspectIds({...m,ids:new Uint32Array([id,...m.ids.slice(1)])},map,t));
assert(sameOwner(t,t));
for(const k of ['worker','serial','epoch','generation','route','plan','target','run','step','index','width','height','load'])assert(!sameOwner(t,{...t,[k]:null}),k);
for(const name of ['scene','review-next1-scene','review-next1-scene-palette1']){
 const s=readFileSync(new URL('../../engine/'+name+'.js',import.meta.url),'utf8');
 const section=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 const run=new Function('assert','sameOwner','t',`
 const roomStudy=null;let chapterFrameReceipt=null,chapterQualified=false;const captureChapter=()=>null;const activeLoad=t.load,worker=t.worker,sceneEpoch=3,loadSerial=1,passage={id:4,plan:{kind:'room',prewarm:true}},testRun=t.run,testState={step:t.step,index:0},cv={width:800,height:600},idBuffer={},visible=40000,failed=false,pendingResize=false,sortRestarting=false,sortDiscard=false,ready=true;
 let lost=false,ok=true,error=0;
 const gl={NO_ERROR:0,isContextLost:()=>lost,getError:()=>error},draw=()=>ok,budget=700000,fixturePointCount=8250,$=()=>({checked:true});
 let sortedSubjects={head:0,room:30000,roomBase:0,lights:8250,repair:5601};
 ${section('let generation=0','function requestSort')}
 ${section('function destinationReady','\n}')} }
 generation=4;residentTicket={...t,plan:passage.plan,buffer:idBuffer,count:visible,at:1};
 assert(!destinationReady(false,true));present();assert(!destinationReady(false,true));
 sortedSubjects.roomBase=1;ok=false;assert(!present());assert(!destinationReady(false,true));
 ok=true;present();assert(destinationReady(false,true));assert(passage.roomReady);
 lost=true;assert(!destinationReady(false,true));lost=false;
 generation++;assert(!destinationReady(false,true));generation--;error=1;assert.throws(()=>present());assert(!frameCurrent());
 `);run(assert,sameOwner,t);
}
console.log('PASS raw geometry, packed ID negatives, owner dimensions and three actual destination gates');
