import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inventory,inspectIds} from '../engine/r1-presentation.js';
test('Each scan owns its original shell and matching duplicate base even with unequal lengths',()=>{
 const {maps}=inventory({total:14,rows:[{group:0,count:4},{head:true,count:3},{head:true,count:2}]});
 assert.deepEqual(maps.map(x=>[x.headStart,x.headCount,x.baseStart]),[[4,3,9],[7,2,12]]);
 const inspect=(index,i,j)=>inspectIds({ids:Uint32Array.of(i,j),visible:2,peelShellVisible:1,headVisible:2,roomVisible:0,baseRoomVisible:0,lightVisible:0,repairVisible:0,copyVisible:0,objectVisible:0,objectSlots:[0,0,0,0],objectSlotGroups:[0,0,0,0]},maps[index],{limit:2});
 assert.equal(inspect(0,6,11).headPrimary,1);
 assert.equal(inspect(1,7,12).headPrimary,1);
 assert.throws(()=>inspect(0,7,9),/Inactive face/);
 assert.throws(()=>inspect(1,8,11),/Inactive face/);
});
