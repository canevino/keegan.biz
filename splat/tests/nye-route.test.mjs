// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isNyeRoute,rootFallbackURL} from '../engine/root-fallback-policy.mjs';
import {renderNyePage} from '../tools/build-nye.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('Only the NYE path enables the festival player',()=>{
 for(const path of ['/splat/nye','/splat/nye/','/splat/nye/index.html'])assert.equal(isNyeRoute(path),true);
 for(const path of ['/splat','/splat/','/splat/index.html','/splat/nye-preview/','/splat/nye/else','/splat/facej/',undefined])assert.equal(isNyeRoute(path),false);
 assert.equal(isNyeRoute(new URL('https://keegan.biz/splat/?nye=1#/splat/nye/').pathname),false);
});

test('Automatic graphics recovery preserves the choice of show and runs once',()=>{
 for(const path of ['/splat/','/splat/nye/','/splat/nye/index.html']){
  const url='https://keegan.biz'+path+'?renderLoad=reduced';
  const next=rootFallbackURL(url+'#music');
  assert.equal(next,url+'&safe=1#music');
  assert.equal(rootFallbackURL(next),null);
  assert.equal(rootFallbackURL(url+'&test'),null);
  assert.equal(rootFallbackURL(url+'&safe=0'),null);
 }
});

test('The NYE build shares the current Splat player and owns all show controls',()=>{
 const root=read('index.html'),nye=read('nye/index.html');
 assert.equal(nye,renderNyePage(),'Run node tools/build-nye.mjs after editing the player');
 assert.doesNotMatch(root,/festivalControls|nyeTiming|rehearse|midnight|new year|\/splat\/nye/i);
 assert.match(nye,/<base href="\/splat\/">/);
 assert.match(nye,/id="rehearse" class="primary-action"/);
 for(const id of ['rehearse','nyeTiming','festivalControls','festivalMessage','festivalMute','skipToYear','festivalExit']){
  assert.equal(nye.split('id="'+id+'"').length,2,id);
 }
 assert.doesNotMatch(nye,/href="\?safe=/);
 assert.match(nye,/href="\/splat\/nye\/\?safe=1"/);
 for(const html of [root,nye])for(const id of ['view','watchOnly','deviceAudio','musicPanel'])assert(html.includes('id="'+id+'"'));
});
