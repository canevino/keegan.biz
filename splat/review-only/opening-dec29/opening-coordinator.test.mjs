import * as opening from './opening-coordinator.mjs';
// Source-only deterministic tests; run this with module candidate exports bound.
export function runTests({chooseOpeningDestination,createOpeningCoordinator,reviewArrivalGrade,readyOpeningReceipt}){
 let count=0;const check=(v,label)=>{if(!v)throw Error(label);count++;};
 const all={head:true,room:true,ball:true,can:true,cheese:true,sponge:true};
 const tally={};for(let i=0;i<10000;i++){const k=chooseOpeningDestination(all,()=>(i+.5)/10000);tally[k]=(tally[k]||0)+1;}
 check(JSON.stringify(tally)===JSON.stringify({head:3500,room:3000,ball:1200,can:1200,cheese:550,sponge:550}),'weighted spread');
 check(chooseOpeningDestination({head:true},()=>.99)==='head','fallback only');
 check(chooseOpeningDestination({head:true,room:false,ball:true},()=>.99)==='ball','exclude unavailable room');
 const settings={budget:1000000,fixturePoints:200,lighting:true,backing:true};
 const C=()=>({head:12001,room:30000,lights:200,repair:1001,objectSlotGroups:[11,12,13,14],objectSlots:[1800,1800,1800,1800]});
 function make(r=.4){return createOpeningCoordinator({epoch:7,eligible:all,random:()=>r,holdSeconds:.2,fadeSeconds:.3,waitSeconds:.4});}
 function send(p,seq,over={},slot=0,counts=C()){const q=p.issue({seq,poseKey:'sort-'+seq,slot});if(!q)throw Error('cannot issue '+seq);return p.accept({...q,accepted:true,counts,...over},settings);}
 const room=make();check(room.state().subject==='room','room selected');
 check(send(room,1),'room count accepted');check(!room.state().ready,'single packet insufficient');
 check(send(room,2),'second accepted');check(room.state().ready,'two packets');
 for(let i=0;i<4;i++)room.step(.065);check(room.state().stage==='reveal','hold before reveal');
 let previous=room.state().blend;for(let i=0;i<5;i++){const state=room.step(.065);check(state.blend>=previous&&state.blend<=1,'monotonic crossfade');previous=state.blend;}
 check(room.state().stage==='done'&&room.state().handoff,'handoff only fully revealed');
 const stale=make(.70);check(stale.state().subject==='ball','ball selected');
 check(!send(stale,1,{},0,{...C(),objectSlotGroups:[12,11,13,14]}),'wrong object slot rejected');
 check(!send(stale,2,{owner:'unrelated'}),'wrong owner rejected');
 const q=stale.issue({seq:3,slot:0,poseKey:'test'});check(!stale.accept({...q,generation:q.generation-1,accepted:true,counts:C()},settings),'old generation rejected');
 check(stale.issue({seq:4,slot:0,poseKey:'second'})===null,'only one in flight');
 stale.resetEvidence();check(!stale.accept({...q,accepted:true,counts:C()},settings),'restart retires prior receipt');check(!stale.state().ready,'restart clears evidence');
 check(!send(stale,4,{},0,{...C(),objectSlots:[1799,1800,1800,1800]}),'below actual count threshold rejected');
 check(send(stale,5),'object verified');check(send(stale,6),'object verified twice');
 for(let i=0;i<5;i++)stale.step(.065);
 const before=stale.state().blend;stale.resetEvidence();check(stale.step(.065).blend===before,'no geometric jump on worker restart');
 let retreat=false;for(let i=0;i<7;i++)retreat=stale.step(.065).stage==='retreat'||retreat;check(retreat,'retreat on readiness loss');
 for(let i=0;i<10;i++)stale.step(.065);check(stale.state().subject==='head'&&stale.state().blend===0,'fallback only after returning to cloud');
 check(!stale.state().handoff,'no unproven fallback');
 check(send(stale,10),'fallback fresh count');check(send(stale,11),'fallback twice');for(let i=0;i<6;i++)stale.step(.065);check(stale.state().handoff,'safe fallback');
 const failRoom=make();check(!send(failRoom,1,{},0,{...C(),lights:199}),'room fixtures absent');
 check(!send(failRoom,2,{},0,{...C(),repair:1000}),'room backing insufficient');
 for(let i=0;i<12;i++)failRoom.step(.065);check(failRoom.state().subject==='head'&&failRoom.state().blend===0,'timeout fallback no snap');
 const pause=make();const paused=pause.step(1,{active:false});check(paused.cloudAge===0,'pause does not advance');
 const grade=age=>reviewArrivalGrade({openingAge:age});
 for(const [age,v] of [[0,1],[25,1],[29,1],[41,.5],[53,0],[90,0]])check(Math.abs(grade(age)-v)<1e-10,'grade '+age);
 check(reviewArrivalGrade({openingAge:80,introActive:true})===1,'original live intro retained');
 check(reviewArrivalGrade({introActive:true,openingAge:1,lightOnly:true})===0,'light-only preserved');
 check(reviewArrivalGrade({introActive:true,openingAge:1,manualMode:true})===0,'manual preserved');
 check(reviewArrivalGrade({introActive:true,openingAge:1,reduce:true})===0,'reduced preserved');
 for(let i=0;i<=720;i++)check(grade(29+i/30)<=grade(29+(i-1)/30)+1e-10,'monotonic grade');
 return {checks:count,tally};
}

console.log(JSON.stringify(runTests(opening),null,2));
