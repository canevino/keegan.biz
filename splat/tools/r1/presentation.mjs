import assert from 'node:assert/strict';import Module from 'node:module';const acm=new Module('acorn');acm._compile(process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'],'acorn');const acorn=acm.exports;
import {readFileSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url'; import {join} from 'node:path'; const dir=process.argv[2]||fileURLToPath(new URL('../../engine/',import.meta.url)); const {inventory,inspectIds,sameOwner}=await import(pathToFileURL(join(dir,'r1-presentation.js'))); const {guidedParticleStep,particleSortMatch}=await import(pathToFileURL(join(dir,'guided-particle-study.js')));
const load={owner:{},epoch:3,serial:1,total:6,rows:[{group:0,count:1},{group:3,count:1},{group:6,count:1},{group:12,count:1},{head:true,count:1}]};
const map=inventory(load);
const t={load,worker:load.owner,epoch:3,serial:1,limit:6,props:{9:12},copies:[true],generation:4,route:4,plan:{},target:'room',run:{},step:{},index:0,width:800,height:600};
const m={ids:new Uint32Array([0,1,2,9<<24|3,4,1<<24|4]),visible:6,headVisible:2,roomVisible:3,lightVisible:1,repairVisible:1,copyVisible:1,peelShellVisible:1,baseRoomVisible:1,objectSlots:[1,0,0,0],objectSlotGroups:[12,0,0,0],objectVisible:1};
assert.equal(inspectIds(m,map,t).roomBase,1);
for(const id of [1,2,3,4,5,6,9<<24,0x80000000])assert.throws(()=>inspectIds({...m,ids:new Uint32Array([id,...m.ids.slice(1)])},map,t));
assert(sameOwner(t,t));
for(const k of ['worker','serial','epoch','generation','route','plan','target','run','step','index','width','height','load'])assert(!sameOwner(t,{...t,[k]:null}),k);
for(const name of ['scene','review-next1-scene','review-next1-scene-palette1']){
 const s=readFileSync(join(dir,name+'.js'),'utf8');
 const ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'}); const fn=n=>{const f=ast.body.find(x=>x.type==='FunctionDeclaration'&&x.id?.name===n);if(!f)throw Error(n);return s.slice(f.start,f.end)};
 const run=new Function('assert','sameOwner','t','guidedParticleStep','particleSortMatch',`
 const roomStudy=null,roomCandidate=false,routeDiagnostic=null,routeMaterialOption=false,autoJerseyDrawPlan=null,starterBridgeAge=0,window={},paused=false,document={hidden:false},introActive=false,passageRecovery=null,openingGradeClock={interrupt(){}},observeOpeningGrade=()=>{},peelNeutral={peel:0},recordCuratedFrame=()=>{},asciiRequested=()=>false,manualMode=false,reduce=false,sceneState={changing:false},solo=null,experimentalRun=null,test=false;let particleResizeFrame=null,presentedPeel=0,sortDirty=false; const params=new URLSearchParams(); const chairArcSelected=()=>false,serpentLeaseRequested=()=>false,paperPeelRequested=()=>false;let chapterFrameReceipt=null,chapterQualified=false;const captureChapter=()=>null;const activeLoad=t.load,worker=t.worker,sceneEpoch=3,loadSerial=1,passage={id:4,plan:{kind:'room',prewarm:true}},testRun=t.run,testState={step:t.step,index:0},cv={width:800,height:600},idBuffer={},visible=40000,failed=false,pendingResize=false,sortRestarting=false,sortDiscard=false,ready=true;
 let lost=false,ok=true,error=0;
 const gl={NO_ERROR:0,isContextLost:()=>lost,getError:()=>error},draw=()=>ok,budget=700000,fixturePointCount=8250,$=()=>({checked:true});
 let sortedSubjects={head:0,room:30000,roomBase:0,lights:8250,repair:5601};
 let generation=0, residentTicket=null,frameTicket=null,peelHold=null,requestTicket=null;${['sortOwner','frameCurrent','residentPeel','peelStatus','particlePresentationCurrent','present','destinationReady'].map(fn).join('\n')}
 generation=4;residentTicket={...t,plan:passage.plan,buffer:idBuffer,count:visible,at:1};
 assert(!destinationReady(false,true));present(10);assert(!destinationReady(false,true));
 sortedSubjects.roomBase=1;ok=false;assert(!present(10));assert(!destinationReady(false,true));
 ok=true;present(10);assert(destinationReady(false,true));assert(passage.roomReady);
 lost=true;assert(!destinationReady(false,true));lost=false;
 generation++;assert(!destinationReady(false,true));generation--;error=1;assert.throws(()=>present(10));assert(!frameCurrent());
 `);run(assert,sameOwner,t,guidedParticleStep,particleSortMatch);
}
console.log('PASS raw geometry, packed ID negatives, owner dimensions and three actual destination gates');
