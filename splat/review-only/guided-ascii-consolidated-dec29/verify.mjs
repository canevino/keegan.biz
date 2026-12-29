/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runHandlerChecks} from './handler-checks.mjs';
import {runIntegratedAsciiChecks} from './dispatch-checks.mjs';
import {makeCandidate} from '../ascii-tone-dec29/candidate-patch.mjs';
import {runChecks} from '../ascii-tone-dec29/checks.mjs';
import * as originalASCII from '../ascii-tone-dec29/ascii-tone-calibration.mjs';
const pins={
  "splat/engine/review-next1-ui2-effects-asciitone1.js": "57b5e13828976df470c3e3812c1628aa39f8af6589a8647a3181dbf958c947a0",
  "splat/engine/review-next1-ascii-tone-calibration.js": "dec7ca2b5a675a6cb5ddd2f9ebd38f40e9b1a6a4de96f2f2db52e835cb7d88b2",
  "splat/engine/review-next1-scene.js": "60ab1e8aae76e4e163ccfcac42118ee52a13ed5d07d16ddca4d5b04d69f00985",
  "splat/review-next1-scene.js": "f6611e1cf8b2a8d7776f748377093307894334e93ba8868cfbefcda586136c1f",
  "splat/review-next1-build-evidence.js": "aaa1955883bd5a701b1ea41a6399762848c83a88955b87b989d34ffd463462ce",
  "splat/review-next1/index.html": "f46eb6bda79e02b2b975e1f79b70411c46312285ecdb20a7829bccbe73cad8b3",
  "splat/review-next1/ball/index.html": "05d10b89689b3faf78db9a11d62d10f8788e6273f6e626ac12b1a9d3a6a27e2d",
  "splat/review-next1/cheese/index.html": "90440b4ff6ff80fd4024b3c803405a733adcf8d278783605d482f55fc94f56d2",
  "splat/review-next1/facej/index.html": "e1548a89d532e48a0da0720a04ee5f46620144176b2b79dd4a499a3d5c5a4f6c",
  "splat/review-next1/gira/index.html": "e6c6dcdc46a55d1d199fdc8cf58cd2f490bfb288f3a8625769dd4f3a06fb11ea",
  "splat/review-next1/sponge/index.html": "9242796cf331eaf57efd7829b92731bb75d7bc8a360047309b8de4a78d4d96d5",
  "splat/review-next1/facei/index.html": "a130702fa6fc9f407657647a052ea2e87b8c34e2a866e014083583130d99d3e1",
  "splat/review-next1/facek/index.html": "7bc1416899dd6706d1e8fd69c1bb9c03122124e8efa22a134b469d7b91140c66",
  "splat/review-next1/gansett/index.html": "b49091de97ce4387ad934e5ebf59cae94788ced421f8f6ebd899b57701732b6c",
  "splat/review-next1/guinness/index.html": "34fb3d6ec830e17e020014a664f288f5ba1a709c3b51915467d26239793b7da7",
  "splat/review-next1-source.html": "92c931275e27e95006e14e1ddc2ccbefb87606af228695eca9f7baf727b25a32",
  "splat/engine/review-next1-scene-palette1.js": "43b6ad1cc624e06e0b8a792900a80ad5616a3fd4597025d262671e52caeda69d",
  "splat/review-next1-scene-palette1.js": "b22a6f73d165a1688c2f8c029440481594d4ff9bef49bc08e376ba2b48bade8a",
  "splat/review-next1-build-evidence-palette1.js": "7770946c2bfb8a471dc042d80d2989e40c490e04137222fd2ebf45ec57087ab3",
  "splat/review-next1/palette/index.html": "daca05e1ab4e52ff27dc3a6a273d4c10e2d8b54f85c1033fb2601fe4b91e37c3",
  "splat/review-next1-source-palette1.html": "2e8b2552638a5fe4240d86d1a7eb32ed61f9fbf09a1c895b3b31187bba9cd24d",
  "splat/review-next1-build-manifest.json": "20ce1f03357edf52966bf53d9a52a789529969ed69cf53cbafe2f0020418533a",
  "splat/review-next1-build-manifest-palette1.json": "b638d031eb0ae9c696f7add9d733f0cf20bc7087ff449e28269afc547d9b7097",
  "splat/review-gansett-v10-build-manifest.json": "910b92d5500b63d61e9da27cd457cff57de53db27d6caed0a1bfabd810b2b51e",
  "splat/review-guinness-v02-build-manifest.json": "be449f1972efc5de712a2253d6a6c7ec324a72f2bd061ab297c397d55762ff5a",
  "splat/review-only/ascii-tone-dec29/ascii-tone-calibration.mjs": "9d46a0d437a30fb8806dd4bf1ca10c0ce44d022fca76c4bfbe0ef8f29ea39bc4",
  "splat/review-only/ascii-tone-dec29/candidate-patch.mjs": "3a300cca10438335f126d5bc0bbdfc7a7bc554e737d87c5771566ee288f3d1ef",
  "splat/review-only/ascii-tone-dec29/checks.mjs": "d85c883b15254b7d2fe37a677f5affe95689493a353e06a3ae6abeaa45be0a62",
  "splat/review-only/ascii-tone-dec29/verify.mjs": "781692626702a059c55d51177fbbaa2d0e104f54d61b0f5318e09f5a67158f66",
  "splat/review-only/ascii-tone-dec29/README.md": "59a508511c7648e5b0f5b76e3663a2b18bbd18121ef3caec2c3f1717f0185efa",
  "splat/review-only/guided-ascii-consolidated-dec29/handler-checks.mjs": "08a57cc58ded767f528e258d2d4a0a4b4baf915eaba2af52a01c3f99dea16482",
  "splat/review-only/guided-ascii-consolidated-dec29/dispatch-checks.mjs": "e405be80ee988676c2fb34eef7de8509e5bbb7961a1a294988ccfdc5db3a9cd4",
  "splat/engine/lighting.js": "962c7c122101833ce7af30815711393af27a5a2b1abd00b818db9869330ba0f3",
  "splat/engine/review7-policy.js": "7bd37202f4556f9eded4dea0be23352efc87dee2fe67f0df67f337d7ac2be145",
  "splat/engine/review-next1-visual-test.js": "6518c9f8d385a2c3eaf9cd6df37a8e987906e2289906a64a50935c965eac4d22",
  "splat/engine/review-next1-guided-effect-selection.js": "3261c4aed61e03abf2b88758f49f28ac4789fb0a08f08a5c1827a03df11c4e3a",
  "splat/engine/review-next1-ui2-effects-measured1.js": "dca93ca200b639ae592bc49084eb265e610abfaed16ae91a78a5c6e2146d9fa7"
};
const hash=x=>createHash('sha256').update(x).digest('hex'),read=p=>readFileSync(new URL('../../../'+p,import.meta.url));
const text=p=>read(p).toString('utf8'),strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
for(const [p,sha] of Object.entries(pins))if(hash(read(p))!==sha)throw Error('Candidate pin changed: '+p);
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const changed=['splat/engine/review-next1-scene.js','splat/engine/review-next1-scene-palette1.js','splat/engine/review-next1-ui2-effects-asciitone1.js','splat/engine/review-next1-ascii-tone-calibration.js','splat/review-next1-scene.js','splat/review-next1-scene-palette1.js','splat/review-next1-build-evidence.js','splat/review-next1-build-evidence-palette1.js'];
for(const p of changed)new AsyncFunction(strip(text(p)));
const {roomLooks,portraitLooks}=new Function(strip(text('splat/engine/lighting.js'))+'\nreturn {roomLooks,portraitLooks}')();
const {effectProfiles}=new Function(strip(text('splat/engine/review7-policy.js'))+'\nreturn {effectProfiles}')();
const registry=new Function('roomLooks','portraitLooks','effectProfiles',strip(text('splat/engine/review-next1-visual-test.js'))+'\nreturn {selectTestSteps,testSubjectChoices,createVisualTest}')(roomLooks,portraitLooks,effectProfiles);
const identity=new Function(strip(text('splat/engine/review-next1-guided-effect-selection.js'))+'\nreturn {guidedEffectKey,planGuidedSubjectChange}')();
for(const p of changed.slice(0,2)){const s=text(p),handler=s.slice(s.indexOf('function changeGuidedTestSubject(){'),s.indexOf('function seekTest(i)')),populate=s.match(/function populateTestSubjects\(\)[^\n]+/)[0];console.log(p,runHandlerChecks(registry,identity,handler,populate));}
const oldEffect=text('splat/engine/review-next1-ui2-effects-measured1.js'),newEffect=text('splat/engine/review-next1-ui2-effects-asciitone1.js');
console.log('Original ASCII detached proof',runChecks(originalASCII,makeCandidate,oldEffect));
const strict=new Function(strip(text('splat/engine/review-next1-ascii-tone-calibration.js'))+'\nreturn {measureAsciiAtlasCoverage,selectCalibratedGlyph,validRow,reconstructInk}')();
console.log('Strict blank-row proof',runChecks(strict,makeCandidate,oldEffect));
console.log('Integrated dispatch',runIntegratedAsciiChecks(newEffect,strict));
let total=0;for(const p of ['splat/review-next1-build-manifest.json','splat/review-next1-build-manifest-palette1.json','splat/review-gansett-v10-build-manifest.json','splat/review-guinness-v02-build-manifest.json']){
 const m=JSON.parse(text(p));for(const row of m.probe){const path='splat/'+row.url.split('?')[0];if(path.includes('..')||hash(read(path))!==row.sha256)throw Error('Manifest mismatch '+p+' '+row.url);total++;}
}
console.log('Manifest probes',total,'Full corresponding-source ZIP and native acceptance still required.');
