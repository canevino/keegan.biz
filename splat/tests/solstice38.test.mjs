import {scoreStudy,studyProgress} from '../engine/composition.js?v=solstice38';
import assert from 'node:assert/strict';
import test from 'node:test';
test('19 active studies and audible scene planning',async()=>{
 const {objectNames}=await import('../festival/objects.mjs?v=solstice38');assert.equal(objectNames.length,19);assert.ok(!objectNames.includes('coat'));
 const input={time:100,sceneEvents:()=>[{type:'section',t:129,strength:.82},{type:'rise',t:112,strength:.86},{type:'section',t:135,strength:.1}]};
 const plan=scoreStudy({length:34},input);assert.equal(plan.length,29);assert.equal(studyProgress(12/29,plan),.5);
 for(const age of [0,2,6]){let last=0;for(let i=0;i<=1000;i++){let v=studyProgress(i/1000,plan,age);assert.ok(v>=last&&v-last<.002);last=v}assert.equal(last,1)}
 for(const change of [{jump:true},{busy:true},{festivalLease:{}},{sceneEvents:()=>[]}])assert.deepEqual(scoreStudy({length:34},{...input,...change}),{length:34});
});
