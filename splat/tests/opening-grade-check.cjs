const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const roots=['scene.js','review-next1-scene.js','review-next1-scene-palette1.js'];
const dir=process.argv[2]||path.join(__dirname,'..','engine');let checks=0;
const ok=(cond,msg)=>{assert.ok(cond,msg);checks++};
for(const file of roots){
 const p=path.join(dir,file),s=fs.readFileSync(p,'utf8');
 const start=s.indexOf('function createOpeningGradeClock()'),end=s.indexOf('\n}',s.indexOf('function observeOpeningGrade(now)'))+2;
 ok(start>=0&&end>start,'extract opening clock');
 const expression=s.match(/const neutralGrade=([^;]+);/)[1];
 const ctx={Math,Number,document:{hidden:false},console,
  easeSine:t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t))),
  $:()=>({value:ctx.palette}),palette:'auto',testRun:null,testState:null,manualMode:false,paused:false,
  introActive:false,sceneState:{changing:false},sceneMix:[1,0,1,1],geometry:{headShape:0,roomShape:0},celestial:{amount:0},presentedFade:[0,0],
  sortedSubjects:{headPrimary:60000,head:60000,roomBase:0,objectSlots:[],objectSlotGroups:[]},objectFrame:{slots:[]},
  budget:700000,solo:null,openingSubject:'head',requestedScene:'auto',sceneKind:'head',openingBridgeProof:null,sceneEpoch:1,frameTicket:{epoch:1,seq:1},valid:true,frameCurrent:()=>ctx.valid,
  source:false,preview:false,step:null};
 vm.createContext(ctx);vm.runInContext(s.slice(start,end)+'\nglobalThis.grade={value:()=>openingGradeClock.value(),reset:()=>openingGradeClock.reset(),interrupt:()=>openingGradeClock.interrupt(),candidate:openingGradeCandidate,observe:observeOpeningGrade,active:v=>openingGradeTickActive=v};globalThis.uniform=()=>'+expression+';',ctx);
 const g=ctx.grade, run=(n,base=0,dt=100)=>{for(let i=0;i<n;i++)g.observe(base+i*dt)}, reset=()=>{g.reset();g.active(true);ctx.valid=true;ctx.paused=false;ctx.document.hidden=false;ctx.palette='auto';ctx.testRun=null;ctx.testState=null;ctx.step=null;ctx.solo=null;ctx.introActive=false;ctx.sceneState.changing=false;ctx.openingSubject='head';ctx.openingBridgeProof=null;ctx.sceneEpoch=1;ctx.frameTicket={epoch:1,seq:1};ctx.sortedSubjects={headPrimary:60000,head:60000,roomBase:0,objectSlots:[],objectSlotGroups:[]};ctx.objectFrame={slots:[]};ctx.geometry.headShape=0;ctx.sceneMix=[1,0,1,1];ctx.presentedFade=[0,0];ctx.requestedScene='auto';ctx.sceneKind='head'};
 reset();ctx.introActive=true;run(250);ok(g.value()===1,'intro never consumes grade');ctx.introActive=false;run(81,25000);ok(g.value()===1,'first 8s neutral');run(60,33100);ok(g.value()<1&&g.value()>0,'active fade');run(150,39100);ok(g.value()===0,'20s cap');
 reset();ctx.openingSubject='ball';run(320);ok(g.value()===1,'unpresented selected ball neutral');ctx.openingBridgeProof={subject:'ball',seq:1,epoch:1,mode:'submitted'};ctx.presentedFade=[1,0];ctx.sortedSubjects={headPrimary:0,head:0,roomBase:0,objectSlots:[9000],objectSlotGroups:[12]};ctx.objectFrame={slots:[{solo:true,group:11,opacity:1,cloud:0}]};run(250,32000);ok(g.value()===1,'wrong group neutral');ctx.sortedSubjects.objectSlotGroups=[11];run(81,57000);ok(g.value()===1,'actual group starts hold');run(120,65100);ok(g.value()===0,'actual group fades');
 reset();ctx.openingSubject='ball';ctx.openingBridgeProof={subject:'head',seq:1,epoch:1,mode:'fallback-armed'};run(250);ok(g.value()===1,'fallback armed alone neutral');ctx.frameTicket.seq=2;ctx.geometry.headShape=.8;run(250,25000);ok(g.value()===1,'fallback cloud neutral');ctx.geometry.headShape=0;run(201,50000);ok(g.value()<1e-8,'stable recovered head fades');
 for(const group of [11,12,13,14]){reset();ctx.solo={group,subject:'object'};ctx.sortedSubjects={headPrimary:0,roomBase:0,objectSlots:[9000],objectSlotGroups:[group]};ctx.objectFrame={slots:[{solo:true,group,opacity:1,cloud:.8}]};run(250);ok(g.value()===1,'solo cloud');ctx.objectFrame.slots[0].cloud=0;run(201,25000);ok(g.value()<1e-8,'solo recovered');}
 reset();run(100);const prev=g.value();g.active(false);run(200,10000);ok(g.value()===prev,'transport stalled or jumped');g.active(true);run(1,30000);ok(g.value()===prev,'first active frame no catchup');ctx.valid=false;run(150,30100);ok(g.value()===prev,'invalid frame');ctx.valid=true;run(1,45100);ok(g.value()===prev,'first valid frame no catchup');ctx.paused=true;run(100,45200);ok(g.value()===prev,'paused');ctx.paused=false;ctx.document.hidden=true;run(100,55200);ok(g.value()===prev,'hidden');ctx.document.hidden=false;ctx.sortedSubjects={headPrimary:0,roomBase:0,head:80000,repair:9000,lights:10000,objectSlots:[],objectSlotGroups:[]};run(100,65200);ok(g.value()===prev,'support only after proof');
 reset();g.active(false);run(200);ok(g.value()===1,'no active ticks');g.active(true);run(201,20000);ok(g.value()<1e-8,'active stable source');ctx.frameTicket={epoch:2,seq:3};ctx.sceneEpoch=2;run(1,40100);ok(g.value()===1,'new epoch neutral');
 reset();ctx.testRun={};ctx.testState={step:{openingDemo:true}};ctx.step=ctx.testState.step;ok(ctx.uniform()===1,'openingDemo neutral');ctx.step={};ctx.testState.step=ctx.step;ok(ctx.uniform()===0,'unrelated test deliberate');ctx.preview=true;ok(ctx.uniform()===1,'preview natural');ctx.source=true;ok(ctx.uniform()===0,'raw source priority');ctx.source=ctx.preview=false;ctx.testRun=null;ctx.step=null;ctx.palette='natural';ok(ctx.uniform()===1,'natural override');ctx.palette='amber';ok(ctx.uniform()===0,'explicit grade override');ctx.palette='auto';ctx.manualMode=true;ok(ctx.uniform()===0,'manual grade preserved');ctx.manualMode=false;
 ok(/if\(!connected\)\{(?:materials\?\.hide\(\);)?openingGradeClock\.interrupt\(\);/.test(s)&&s.includes('if(sceneLoading){openingGradeClock.interrupt();')&&s.includes('function leaveTest(){openingGradeClock.reset();'),'loop and leave guards');
 ok(s.indexOf('observeOpeningGrade(now);',s.indexOf('function present(now'))>s.indexOf('frameTicket=residentTicket;',s.indexOf('function present(now')),'post draw receipt order');
 console.log(file,'pass');
}
console.log('actual extracted and source checks',checks);
