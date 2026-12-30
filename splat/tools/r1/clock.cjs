const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../../engine/'+name+'.js','utf8');
const runner=read('review-next1-visual-test').split('\n').find(l=>l.startsWith('export function createVisualTest(')).slice(7);
for(const name of ['scene','review-next1-scene','review-next1-scene-palette1']){
 const source=read(name);
 const gate=source.slice(source.indexOf('let chapterFrameReceipt='),source.indexOf('function updateTest(dt,now'));
 assert(source.includes('testRun.update(chapterTick(dt)'));
 const run=new Function('assert',runner+'\n'+gate+`
 let valid=true,paused=false,reduce=false,ready=true,introActive=false,document={hidden:false},testSettle=0;
 const frameCurrent=()=>valid,frameTicket={},lightingLook={spatial:{}},visual={shape:0},sceneMix=[1,0,1,1],objectFrame={slots:[]},simpleObjectGroup=()=>0;
 let step={scene:'head',duration:1},testRun=createVisualTest([step]),testState=testRun.update(0),sortedSubjects={room:30000,roomBase:30000,headPrimary:0};
 const submit=()=>{chapterFrameReceipt=captureChapter();if(chapterFrameReceipt)chapterQualified=true;return chapterFrameReceipt};
 const advance=()=>testState=testRun.update(chapterTick(.2));
 for(let i=0;i<5;i++)advance();assert.equal(testState.age,0);
 assert(!submit());for(let i=0;i<5;i++)advance();assert.equal(testState.age,0);
 sortedSubjects.headPrimary=5;assert(submit());paused=true;advance();paused=false;valid=false;advance();assert.equal(testState.age,0);
 valid=true;for(let i=0;i<5;i++)advance();assert(testState.finished);
 step.cloud=true;visual.shape=1;assert.equal(submit().mode,'cloud');
 step.scene='room';sceneMix[1]=1;step.cloud=false;lightingLook.spatial.roomName='Blackout';step.roomLight=5;
 assert.equal(submit().mode,'blackout');sortedSubjects.roomBase=0;assert(!submit());
 step.scene='head';sceneMix[1]=0;step.object='can-portrait';chapterQualified=false;testState.age=0;
 assert(objectProgress(step,0,.1)>0);assert(!submit());
 objectFrame.slots=[{group:12,opacity:1}];sortedSubjects.objectSlots=[100];sortedSubjects.objectSlotGroups=[11];assert(!submit());
 sortedSubjects.objectSlotGroups=[12];assert(submit());
 testRun=createVisualTest([step]);assert(!guidedSubjectPresented(step));
 `);run(assert);
 console.log(name,'clock negative, valid completion, cloud, blackout, timed prop, wrong group, changed run PASS');
}
