// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const src=readFileSync(new URL('../../engine/review-next1-scene.js',import.meta.url),'utf8');
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0').update(src).digest('hex'),'221bc030cefcd1dc743a7e866d7b6df69b5f433c');
const lines=src.split('\n'),line=n=>lines[n-1];
const calls=[];
const gl={COLOR_ATTACHMENT0:0,COLOR_ATTACHMENT1:1,NO_ERROR:0,getError:()=>0,isContextLost:()=>false,
 createBuffer:()=>({}),bindBuffer(){},bufferData(){},bufferSubData:(_,off,ids)=>calls.push('upload '+ids.join(',')),
 bindFramebuffer(){},drawBuffers:v=>calls.push('outputs '+v.join(',')),clearBufferfv:(_,i)=>calls.push('clear '+i),
 bindVertexArray(){},vertexAttribIPointer(){},drawArraysInstanced:()=>calls.push('draw')};
const ctx={gl,performance:{now:()=>20},worker:{},idBuffer:{},idUploadBuffers:[],idCapacity:[0,0],idUploadIndex:0,
 sortPending:true,sortSeq:7,sortDiscard:false,cueLeaseTrace:null,lastSort:0,roomStudy:null,passage:null,
 autoView:()=>false,lastSortWide:true,testState:{step:{}},experimentalRun:{},experimentalEntrySeq:2,sceneEpoch:4,
 $:()=>({hidden:true}),sceneTarget:{fb:{}},subjectFx:{active:false},asciiAmount:0,bg:[0,0,0],previewBg:null,
 inkFrame:null,rainFrame:null,donetsk:null,densityFrame:null,branch:null,erosionFrame:null,tunnel:null,
 charcoal:null,spectral:null,filmLeak:null,vao:{},now:20,blankRecoveryUntil:0,testRun:{},pal:{},b:{},focal:1,
 isolateSubjects:()=>calls.push('isolate'),post:()=>calls.push('post'),drawLandmarkStudy(){},sampleVisibility(){}};
const head=line(1064).slice(line(1064).indexOf('gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget.fb)'));
const tail=line(1095).slice(line(1095).indexOf('drawSplats(0,visible)'));
vm.runInNewContext([line(547),line(996),...lines.slice(1005,1014),'function drawSlice(){',head,tail,'}'].join('\n'),ctx);
const sorted=seq=>({ids:new Uint32Array([4,3]),visible:2,headVisible:2,seq});
ctx.uploadSort(sorted(6));assert(ctx.sortPending);assert.equal(calls.length,0);
ctx.uploadSort(sorted(7));assert.equal(ctx.experimentalSortSeq,7);assert(!ctx.sortPending);
ctx.sortPending=true;ctx.sortSeq=8;
ctx.drawSlice();
assert.deepEqual(calls,['upload 4,3','outputs 0','clear 0','draw','isolate','post']);
console.log('submitted 7, pending 8:',calls.join(' > '));
calls.length=0;ctx.retireSort();ctx.uploadSort(sorted(8));assert.equal(ctx.experimentalSortSeq,7);assert(!ctx.sortPending);
ctx.sortPending=true;ctx.sortSeq=9;ctx.uploadSort(sorted(9));ctx.asciiAmount=1;ctx.drawSlice();
assert.deepEqual(calls,['upload 4,3','outputs 0,1','clear 0','clear 1','draw','isolate','post']);
console.log('submitted 9, ASCII control:',calls.join(' > '));
