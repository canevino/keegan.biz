/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as api from './contour.mjs';
import {makeContourCandidate} from './candidate.mjs';
import {runChecks} from './checks.mjs';
const pins={
  "engine/review-next1-ui2-effects-measured1.js": "dca93ca200b639ae592bc49084eb265e610abfaed16ae91a78a5c6e2146d9fa7",
  "engine/review-next1-scene.js": "41005b0e0c42765d0beed65e3e52508a07c825a387f27bd748f6aee07aed7807",
  "engine/review-next1-shaders.js": "6af38be124591198e5e9c2b30ee9d2493cd6e5a1f03330ab1b2ebec7136d0d85",
  "engine/sorter.js": "a4d98f64f28da8eeb4bff16531962367ca25052dc7ec9aff4eb58a3b425a147f",
  "engine/review-next1-visual-test.js": "6518c9f8d385a2c3eaf9cd6df37a8e987906e2289906a64a50935c965eac4d22",
  "engine/lighting.js": "962c7c122101833ce7af30815711393af27a5a2b1abd00b818db9869330ba0f3",
  "engine/review7-policy.js": "7bd37202f4556f9eded4dea0be23352efc87dee2fe67f0df67f337d7ac2be145",
  "assets/manifest.json": "541eb860fe2be942d9ca39a470d11abb7d840d911856285161f0cf77828ee546",
  "assets/object-manifest.json": "bd2b5e173bb7de5866cbbf554333320986f7cfa9b0a76cd685679d6d90210635",
  "assets/head-manifest.json": "39905769fcf07139d078a422261d9c25b5e3c6f477e143623589fcaef2b0dd19"
};
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const locked=p=>{const b=read(p);if(sha(b)!==pins[p])throw Error('Pinned source changed: '+p);return b.toString('utf8');};
const effect=locked('engine/review-next1-ui2-effects-measured1.js'),host=locked('engine/review-next1-scene.js'),shader=locked('engine/review-next1-shaders.js'),sorter=locked('engine/sorter.js');
const r=JSON.parse(locked('assets/manifest.json')),o=JSON.parse(locked('assets/object-manifest.json')),h=JSON.parse(locked('assets/head-manifest.json'));
const files=[...r.files,...o.files,...h.files.map(f=>({...f,head:true}))].map(f=>({...f,file:'https://keegan.biz/splat/assets/'+f.file+'?v='+f.sha256.slice(0,12)}));
const strip=s=>s.replace(/^export /gm,'').replace(/^import .*;\n/gm,'');
const {roomLooks,portraitLooks}=new Function(strip(locked('engine/lighting.js'))+'\nreturn {roomLooks,portraitLooks}')();
const {effectProfiles}=new Function(strip(locked('engine/review7-policy.js'))+'\nreturn {effectProfiles}')();
const reg=new Function('roomLooks','portraitLooks','effectProfiles',strip(locked('engine/review-next1-visual-test.js'))+'\nreturn {selectTestSteps,inkCutoutStudyFrame}')(roomLooks,portraitLooks,effectProfiles);
const step=reg.selectTestSteps('effects','head').find(r=>r.inkCutoutStudy===46&&!r.printPlate);
const candidate=makeContourCandidate(effect,host);
if(sha(candidate.effect)!=='237d72265f5bdeff19a014a08e62d09cc337e58fdcaeda97c33042ef30417ec8'||sha(candidate.host)!=='016431d0e33cbdc3d0e4ab56afbd3d570636bf4bcd6cbe44b174433a2ae6915d')throw Error('Candidate byte mismatch');
console.log(JSON.stringify(runChecks({api,makeContourCandidate,effect,host,shader,sorter,files,step,frame:reg.inkCutoutStudyFrame}),null,2));
