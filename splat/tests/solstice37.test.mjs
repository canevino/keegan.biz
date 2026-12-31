import test from 'node:test';
import assert from 'node:assert/strict';
import {localNewYear,createTrustedClock,createEventGate,scheduleReading} from '../nye-clock-test/clock.mjs?v=solstice37';
import {revealTime,festivalRelativeTime,festivalClimaxAnchor} from '../festival/player.mjs?v=solstice37';
const zone='America/New_York', event=localNewYear(zone,2027);
test('Boston live schedule, prelude, first countdown, protected midnight, once-only release',async()=>{
 assert.equal(new Date(event.end).toISOString(),'2027-01-01T05:00:00.000Z');
 let time=event.start-60001;
 const clock={now:()=>({low:time,high:time+800,estimate:time+400,width:800})};
 const gate=createEventGate({enabled:true,clock,event,leadMs:60000,claim:async()=>true,zone:()=>zone,monotonic:()=>time});
 assert.ok(!(await gate.tick(time)).start);time+=2;assert.ok((await gate.tick(time)).start);
 time=event.start;assert.equal(Math.ceil(-festivalRelativeTime(clock.now(),event,60000)),60);
 time=event.end-300;assert.equal((await gate.tick(time)).state,'boundaryHold');
 time=event.end;assert.ok((await gate.tick(time)).climax);assert.equal(festivalClimaxAnchor(clock.now(),event,800),400);assert.ok(!(await gate.tick(time)).climax);
});
test('delayed admission never jumps to an already-formed year',()=>{
 for(const offset of [0,.4,.9,1.25]){let last=0;assert.equal(revealTime(offset,offset),0);for(let i=0;i<=500;i++){let t=offset+i/100,f=revealTime(t,offset);assert.ok(f>=last&&f-last<.016);last=f;if(i===500)assert.equal(f,t)}}
});
test('slow path requires 4 fresh matching origin samples, rejects stale and incorrect clocks',()=>{
 for(const [error,age,ok] of [[0,0,true],[60000,0,false],[0,30,false]]){
 let now=0;const c=createTrustedClock({deviceNow:()=>event.end+now+error});
 for(let i=0;i<4;i++){now=i*4000+2600;c.observe({send:now-2600,recv:now,status:404,date:new Date(event.end+now-1000).toUTCString(),age});if(i<3)assert.equal(c.now(now),null)}
 const result=c.now(now);assert.equal(!!result,ok);if(ok){assert.ok(result.device);assert.ok(result.width>1800);assert.equal(scheduleReading(result).estimate,event.end+now)}
 }
});
