// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {classicRenderer} from '../festival/classic.mjs';
import {vs,fs} from '../engine/shaders.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('Classic grid includes faces and preserves raw inspection',()=>{
 assert.match(vs,/scanQuad\(projected,e1,e2,corner,subjectHead\)/);
 assert.match(vs,/sourceInspection\|\|guidedParticle\|\|!classicScans/);
 assert.match(vs,/head\?176\.:192\./);
 assert.match(vs,/subjectHead&&classicScans&&!sourceInspection&&!guidedParticle/);
 assert.match(vs,/max\(regions.w,detail.x\)/);
 assert.match(fs,/if\(tileSize>0\.\)\{\s*\/\/ Ordered shading/);
});
test('Original mode and inspection bypass the canvas pass',()=>{
 const draw=()=>({width:640,height:400});
 try {
  for (const path of ['?retro=0','check.html?retro=0']) {
   globalThis.location={href:'https://example.org/splat/'+path};
   assert.equal(classicRenderer(draw,'study'),draw);
  }
 } finally {delete globalThis.location;}
 const frame=draw(),source=()=>frame;
 assert.equal(classicRenderer(source,'study')(1,640,400,null,{studyOptics:false}),frame);
 assert.equal(classicRenderer(source,'scan')(640,400,[],[],60,-1,5,{size:32}),frame);
});
test('Canvas presentation forwards diagnostics, time, alpha and disposal',()=>{
 let disposed=0, samples=0;
 const image={width:640,height:400};
 const source=t=>{assert.equal(t,7);source.studyPresentation={canvas:image,layout:'panel'};return image};
 source.dispose=()=>disposed++;
 source.roomCull=()=>42;
 const draw=classicRenderer(source,'study');
 globalThis.document={createElement:()=>({getContext:()=>({
  drawImage(){},getImageData(x,y,w,h){samples++;assert.equal(w,320);assert.equal(h,200);return {data:new Uint8ClampedArray(w*h*4).fill(92)}},
  putImageData(frame){assert.equal(frame.data[3],92)}
 })})};
 try {
  const out=draw(7);
  assert.notEqual(out,image);
  assert.equal(draw.studyPresentation.canvas,out);
  assert.equal(draw.roomCull(),42);
  assert.equal(out.width,640);
  assert.equal(samples,1);
  draw.dispose();assert.equal(disposed,1);assert.equal(out.width,1);
 } finally {delete globalThis.document;}
});
test('Classic module pins match the shipped files',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url));
 const manifest=JSON.parse(read('build-manifest.json'));
 const routeFiles=['engine/root-fallback-policy.mjs','festival/compatible.mjs'];
 const motionFiles=['engine/scene.js','scene.js','launch.mjs','engine/playback-progress.mjs','nye/index.html'];
 for(const path of [...motionFiles,...routeFiles,'music.js','engine/effects.js','engine/effect-repertoire.js','engine/policy.js','engine/composition.js','engine/shaders.js','festival/classic.mjs','festival/objects.mjs','festival/scan.mjs']){
  const pin=manifest.probe.find(row=>row.path===path);
  assert.equal(pin.url,path+(motionFiles.includes(path)?'?v=motion2':path==='music.js'?'?v=motion1':routeFiles.includes(path)?'?v=nye1':path==='engine/shaders.js'?'?v=director1':path.startsWith('festival/')?'?v=solstice42':'?v=optics3'));
  assert.equal(pin.sha256,createHash('sha256').update(read(path)).digest('hex'));
 }
});
