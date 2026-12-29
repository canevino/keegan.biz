/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
 * Run from repository checkout: node splat/review-only/guided-effect-identity-dec29/run-checks.mjs
 * Pinned to exact 0a92b158; rejects a newer runtime rather than pretending this proof applies.
 */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as helper from './selection.mjs';
import {runGuidedSelectionChecks} from './checks.mjs';

function lockedSource(name,expected){
  const b=readFileSync(new URL('../../engine/'+name,import.meta.url));
  const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  if(sha!==expected)throw Error('Source changed: '+name+' ('+sha+'); requalify this proof.');
  return b.toString('utf8');
}
const lighting=lockedSource('lighting.js','8394af55c28e745b71b6cfac870239a9b6a71289');
const policy=lockedSource('review7-policy.js','8762fa1503a9f593faa6bc6e37f1cf40160bbfba');
const source=lockedSource('review-next1-visual-test.js','66cc4ce6d1b2fc4f183f3615cdad41a19bc978ea');
const scene=lockedSource('review-next1-scene.js','221bc030cefcd1dc743a7e866d7b6df69b5f433c');
const oldHandler="$('testSubject').onchange=()=>{if(simpleTestMode){startSimpleEffect(rememberedSimpleEffect);return;}const keep=$('testSequence').value==='effects'?(testRun?.index??Number($('testStep').value)):0;startTestSequence();if(keep>0)seekTest(keep);};";
if(!scene.includes(oldHandler))throw Error('Legacy subject-switch handler is not the exact expected one.');
const stripExports=s=>s.replace(/^export /gm,'');
const imports=source.match(/^import .*;$/gm)||[];
if(imports.length!==2 ||
  !imports[0].startsWith('import {roomLooks,portraitLooks}') ||
  !imports[1].startsWith('import {effectProfiles}'))throw Error('Registry imports changed.');
const {roomLooks,portraitLooks}=new Function(stripExports(lighting)+'\nreturn {roomLooks,portraitLooks};')();
const {effectProfiles}=new Function(stripExports(policy)+'\nreturn {effectProfiles};')();
const body=stripExports(source.replace(/^import .*;\n/gm,''));
const api=new Function('roomLooks','portraitLooks','effectProfiles',body+'\nreturn {selectTestSteps,testSubjectChoices,createVisualTest};')(roomLooks,portraitLooks,effectProfiles);
const registry=Object.fromEntries(api.testSubjectChoices('effects').map(([s])=>[s,api.selectTestSteps('effects',s)]));
const result=runGuidedSelectionChecks(registry,helper,api.createVisualTest);
console.log(JSON.stringify({proof:'source-only; no renderer or browser acceptance',...result},null,2));
