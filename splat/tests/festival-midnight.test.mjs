import {createEventGate,localNewYear} from '../nye-clock-test/clock.mjs';
import assert from 'node:assert/strict';
for(const zone of ['America/New_York','Asia/Kathmandu','Pacific/Kiritimati','Europe/Dublin','Australia/Adelaide']){
 let t=0;const event=localNewYear(zone,2027);assert.ok(event);let claims=0,won=false;const args={enabled:true,clock:{now:()=>({low:t,high:t+200,width:200,estimate:t+100})},event,zone:()=>zone,monotonic:()=>t,claim:async()=>{claims++;if(won)return false;won=true;return true}};
 const gate=createEventGate(args);t=event.start-10;assert.ok(!(await gate.tick(t)).start);t+=11;assert.ok((await gate.tick(t)).start);assert.ok(!(await createEventGate(args).tick(t)).start);t=event.end-45;assert.equal((await gate.tick(t)).state,'boundaryHold');t+=50;assert.ok((await gate.tick(t)).climax);assert.ok(!(await gate.tick(t)).climax);console.log('PASS',zone,new Date(event.end).toISOString())
}
import test from 'node:test';
import {createInterruption} from '../festival/player.mjs?v=solstice35';
import {cameraAt} from '../festival/camera-contract.mjs';
import {readFileSync} from 'node:fs';
test('Source-owned countdown fade, recording recovery, stale events and muted input',()=>{
 const audio={muted:false,paused:false},events=[],nodes=[];
 const sound={state:'running',currentTime:4,createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}),
 createBufferSource(){const n={connect(){},start(at,offset){this.offset=offset},stop(){},disconnect(){}};nodes.push(n);return n}};
 const code=readFileSync(new URL('../music.js',import.meta.url),'utf8');
 const start=code.indexOf('setFestivalDucked(active,seconds=.15){'),end=code.indexOf('\n },\n stopForVisuals(){',start);assert.ok(start>=0&&end>start);
 const hook=code.slice(start,end+3),param=label=>({value:1,cancelAndHoldAtTime(){},setValueAtTime(){},linearRampToValueAtTime(value,at){events.push([label,value,at])}}),monitorGain={gain:param('monitor')},localOutputGain={gain:param('local')};
 let resets=0;
 const duck=Function('monitorGain','localOutputGain','ctx','metronomeReset','let festivalDucked=false,localOutputConnected=true;return ({'+hook+'}).setFestivalDucked')(monitorGain,localOutputGain,sound,()=>resets++);
 const bus=createInterruption(audio,duck),clip={duration:77.97};
 for(const t of [-1,78])assert.equal(bus.start(sound,clip,t),false);
 assert.equal(events.length,0);
 bus.prepareDuck(3.5);bus.prepareDuck(2);assert.equal(events.length,2);
 assert.ok(bus.start(sound,clip,0));assert.equal(audio.muted,false);assert.equal(bus.start(sound,clip,2),false);
 const old=nodes[0].onended;bus.release();assert.equal(audio.muted,false);
 assert.ok(bus.start(sound,clip,3.5));assert.equal(nodes[1].offset,3.5);old();assert.ok(bus.active);assert.equal(audio.muted,false);
 nodes[1].onended();assert.equal(audio.muted,false);assert.equal(bus.active,false);
 audio.muted=true;bus.start(sound,clip,0);bus.release();bus.release();assert.equal(audio.muted,true);
 assert.equal(resets,3);
 assert.deepEqual(events,[[0,7.5],[1,5.25],[0,4.15],[1,5.25],[0,4.15],[1,5.25]].flatMap(([v,t])=>[['monitor',v,t],['local',v,t]]));
 const direct={muted:false,paused:false},directBus=createInterruption(direct,()=>false);assert.ok(directBus.start(sound,clip,0));assert.ok(direct.muted);directBus.release();assert.equal(direct.muted,false);direct.muted=true;directBus.start(sound,clip,0);directBus.release();assert.ok(direct.muted);
});
test('Late asynchronous claims cannot grant a stale transition',async()=>{
 const event=localNewYear('America/New_York',2027),t=event.start+15000;let resolve;
 const gate=createEventGate({enabled:true,event,monotonic:()=>t,zone:()=>event.zone,claim:()=>new Promise(done=>resolve=done),
 clock:{now:()=>({estimate:t,low:t-200,high:t+200,width:400})}});
 const pending=gate.tick(t);gate.retire();resolve(true);assert.equal((await pending).state,'off');
});
test('Orbit and projected ball crop remain continuous in both orientations',()=>{
 for(const mode of ['portrait','desktop']){
  let prev=0;
  for(let i=0;i<=1440;i++){
   const p=cameraAt(i/24,mode);
   assert.ok(p.theta>=prev&&p.theta-prev<.002);prev=p.theta;
   assert.ok(p.radius>0&&p.radius<161);assert.ok(Math.abs(p.x-p.cropX-192)<1&&Math.abs(p.y-p.cropY-192)<1)
  }
  assert.equal(prev,Math.PI/2)
 }
});

test('The full recorded fireworks field stays centered without zoom',async()=>{
 const {footageFocus}=await import('../festival/coda-v6-visual.mjs?v=solstice35');
 for(let i=0;i<2103;i++)assert.deepEqual(footageFocus(i/12.5),{zoom:1,zoomY:1,anchorY:.5})
});
test('The ball clears the countdown and lands inside the frame',()=>{
 for(const mode of ['desktop','portrait'])for(let i=0;i<=1440;i++){
  const c=cameraAt(i/24,mode);
  assert.ok(c.y-c.radius>.16*c.h);
  assert.ok(c.y+c.radius<.8*c.h)
 }
});
