/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runDeepChecks} from './checks.mjs';
import {runHandlerChecks} from '../guided-ascii-consolidated-dec29/handler-checks.mjs';
const pins={
  "splat/engine/review-next1-test-case.js": "80487630f4348ef06d909080d2d92474ac2d6eef2695abb371fda44ee2446593",
  "splat/engine/review-next1-scene.js": "fda48b87e34aafea544e28b91f56f17fd6d243096e5b88f9df6ac0d01ee444d9",
  "splat/review-next1-scene.js": "bc56c0e2622edf1ab274bfeb0c0e913fec1942d4b97029dd76a870102393b938",
  "splat/review-next1-build-evidence.js": "6757dadb49fb52e11b9b86d33dac9f090cbc76c9b433d612b0e361ef3520469a",
  "splat/review-next1/index.html": "27663dfa59080d73c96c5609dfc5425fb65882ad92bdcda53a45807ce7617156",
  "splat/review-next1/ball/index.html": "43e527f587cf1aa37db2ba6c4c9974ed139ba370767cf9e95fbc4a6f6ca0af87",
  "splat/review-next1/cheese/index.html": "db7becebb6500f9059f44af4f46c3ddfca94e51eb8dc6b4cfb73f88fb9aba79c",
  "splat/review-next1/facej/index.html": "873949b0f3c32b01747cd1dc9e0b148fefc44df2c4994c590f9db461c7c0d898",
  "splat/review-next1/gira/index.html": "f76f4fb2c5b4ceadc0c7927c785335d6282b0cc8196549a259f83f71c1a6b427",
  "splat/review-next1/sponge/index.html": "877fbe3ba3f3d7d745e6d9af656c800c11770f7a41935551d394684aebc2c7eb",
  "splat/review-next1/facei/index.html": "c13b8ea491f7fdd096bfa070b5307fad9183816c1e2f7de4f6d6ce139db438cb",
  "splat/review-next1/facek/index.html": "8b3d944b62b4a570f01a39f8c1d3f05a9999664e03bb0d226883853e0e9e4f63",
  "splat/review-next1/gansett/index.html": "597613bfdde27e3c47c3c5cbd25081604c157aaa6400072b58cf528689fef966",
  "splat/review-next1/guinness/index.html": "36cffda93070e5502f3bb7fcfec997d339b8d79cb03548125b83feeb153c6822",
  "splat/review-next1-source.html": "0dd79cedbf21530207145a589539b83a404356aa11640a86001f228fecc49ea0",
  "splat/engine/review-next1-scene-palette1.js": "69f3fa4ae69f0b57b1b80a417cc123503b8afd4fdc9392a78111d6c4df80195f",
  "splat/review-next1-scene-palette1.js": "6f4565a747d9d137ecb13d4317df64cb72a69be16517a58c83bd94533090c35a",
  "splat/review-next1-build-evidence-palette1.js": "22e6caa925da31fa574ae34093e10e461ad54da9bad9b4d8491e66330dfbf5e4",
  "splat/review-next1/palette/index.html": "16701f993f3093784995ed9be1ae24ca8e4ac90c949a61cccce67c2f69f93942",
  "splat/review-next1-source-palette1.html": "7feb095681a4eb305739fa7db2c62e79e7c542b81b477f72bce5eed56072cdbc",
  "splat/review-next1-build-manifest.json": "22bb8354339789ef8e7020e7a7d22532c35876f1e1568eacecd70ff8b8d11ce3",
  "splat/review-next1-build-manifest-palette1.json": "4cac8c5b2901bbbac3d8b73d02416274052f254b752d8d41e70cece460e48b72",
  "splat/review-gansett-v10-build-manifest.json": "2d1d0e891ace46b17c5ba9a73c15583ce5d7a20bd4f2f96aee30ce594849c28a",
  "splat/review-guinness-v02-build-manifest.json": "d6909deb84d06bf8eff6c788262c6714fb7c2ebb926dac919fca942ad69b271e",
  "splat/review-only/test-case-links-dec29/candidate.mjs": "188ade60625e61482242c3eb9eb7dbf070aca31f59c1ea886ded94429301a732",
  "splat/review-only/test-case-links-dec29/checks.mjs": "5f63aa922a2c103a6db4d67c66788599f56c6aa1ba1d22625713f922e28617a7",
  "splat/engine/lighting.js": "962c7c122101833ce7af30815711393af27a5a2b1abd00b818db9869330ba0f3",
  "splat/engine/review7-policy.js": "7bd37202f4556f9eded4dea0be23352efc87dee2fe67f0df67f337d7ac2be145",
  "splat/engine/review-next1-visual-test.js": "6518c9f8d385a2c3eaf9cd6df37a8e987906e2289906a64a50935c965eac4d22",
  "splat/engine/review-next1-guided-effect-selection.js": "3261c4aed61e03abf2b88758f49f28ac4789fb0a08f08a5c1827a03df11c4e3a"
};
const hash=x=>createHash('sha256').update(x).digest('hex'),read=p=>readFileSync(new URL('../../../'+p,import.meta.url)),text=p=>read(p).toString('utf8'),strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
for(const [p,v] of Object.entries(pins))if(hash(read(p))!==v)throw Error('Source changed '+p);
const {roomLooks,portraitLooks}=new Function(strip(text('splat/engine/lighting.js'))+'\nreturn {roomLooks,portraitLooks}')();
const {effectProfiles}=new Function(strip(text('splat/engine/review7-policy.js'))+'\nreturn {effectProfiles}')();
const registry=new Function('roomLooks','portraitLooks','effectProfiles',strip(text('splat/engine/review-next1-visual-test.js'))+'\nreturn {selectTestSteps,testSubjectChoices,createVisualTest}')(roomLooks,portraitLooks,effectProfiles);
const api=new Function(strip(text('splat/engine/review-next1-test-case.js'))+'\nreturn {resolveTestCase,locateTestCase,testCaseKeys}')();
const identity=new Function(strip(text('splat/engine/review-next1-guided-effect-selection.js'))+'\nreturn {guidedEffectKey,planGuidedSubjectChange}')();
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
for(const p of ['splat/engine/review-next1-scene.js','splat/engine/review-next1-scene-palette1.js']){
 const s=text(p);new AsyncFunction(strip(s));console.log(p,runDeepChecks(registry,api,s));
 const handler=s.slice(s.indexOf('function changeGuidedTestSubject(){'),s.indexOf('function seekTest(i)')),populate=s.match(/function populateTestSubjects\(\)[^\n]+/)[0];
 console.log('Existing stable subject selection',runHandlerChecks(registry,identity,handler,populate));
}
let n=0;for(const p of ['splat/review-next1-build-manifest.json','splat/review-next1-build-manifest-palette1.json','splat/review-gansett-v10-build-manifest.json','splat/review-guinness-v02-build-manifest.json'])for(const r of JSON.parse(text(p)).probe){const target='splat/'+r.url.split('?')[0];if(hash(read(target))!==r.sha256)throw Error('Manifest mismatch '+p+' '+r.url);n++;}
console.log('Manifest probes',n,'Archive and browser verification pending.');
