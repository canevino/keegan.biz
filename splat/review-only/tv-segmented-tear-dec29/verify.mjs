/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {bandTone,tintScreen} from './tone.mjs';
import {makeRoomCandidate,proposeLegacyFlagRepair} from './candidate.mjs';
import {runChecks} from './checks.mjs';
const pins={
  "engine/review-next1-room-ab.js": "726a4ba4439e8314f53c847cc7508ad7b00c71916774986e021179308a102844",
  "engine/review-next1-scene.js": "41005b0e0c42765d0beed65e3e52508a07c825a387f27bd748f6aee07aed7807",
  "engine/review-next1-shaders.js": "6af38be124591198e5e9c2b30ee9d2493cd6e5a1f03330ab1b2ebec7136d0d85",
  "engine/geometry-kernel.js": "af08c89c6c8e126a27c4abcf07423eebf2a4b0741c062d445ee1c774e9f7b3a8",
  "engine/lighting.js": "962c7c122101833ce7af30815711393af27a5a2b1abd00b818db9869330ba0f3",
  "engine/decoder.js": "2ae3d9899810c684f108eed6e104de957cbbe6d84c6b8cc45966714f23ea6417",
  "assets/manifest-room-v39-main.json": "8da1b8c8a18795dbc163ed5d18cedf22618adc0f81e52e8ab08b8c08b505ce64",
  "assets/manifest.json": "541eb860fe2be942d9ca39a470d11abb7d840d911856285161f0cf77828ee546"
};
const hash=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const locked=p=>{const b=read(p);if(hash(b)!==pins[p])throw Error('Pinned source changed: '+p);return b.toString('utf8');};
const room=locked('engine/review-next1-room-ab.js'),host=locked('engine/review-next1-scene.js'),shader=locked('engine/review-next1-shaders.js'),geometry=locked('engine/geometry-kernel.js'),lighting=locked('engine/lighting.js'),decoder=locked('engine/decoder.js');
const v39=JSON.parse(locked('assets/manifest-room-v39-main.json')),v33=JSON.parse(locked('assets/manifest.json'));
const strip=s=>s.replace(/^export /gm,'').replace(/^import .*;\n/gm,'');
const vertex=new Function('globalThis',geometry+'\n'+strip(lighting)+'\n'+strip(shader.split('// Lazy separate geometry material variant;')[0])+'\nreturn vs')({});
if(!decoder.includes('group|(windowBacking?2048:0)|(additive?256:0)'))throw Error('Group flag formula changed');
const packed=read('assets/v33-part-2-3.spz');
if(packed.length!==248544||hash(packed)!=='27e92eefe6c471188937696a8a867a28475aba0bbc720ec3d8ebd9b3ac0134c1')throw Error('TV chunk SHA mismatch');
const b=gunzipSync(packed),d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(8,true),degree=b[12],stride=[0,9,24,45][degree];
if(d.getUint32(0,true)!==0x5053474e||d.getUint32(4,true)!==2||n!==27182||degree!==1||b.length!==16+n*(19+stride))throw Error('SPZ header/count mismatch');
const i24=new Function(decoder.match(/function i24\([^\n]+/)[0]+'\nreturn i24')();
const points=[];
for(let j=8246;j<9103;j++){const o=16+j*9,sc=2**b[13];points.push({id:1712146+j-8246,orig:[0,3,6].map(k=>i24(b,o+k)/sc),rawRGB:[0,1,2].map(k=>b[16+10*n+3*j+k]),opacity:b[16+9*n+j]});}
const candidate=makeRoomCandidate(room,host);
if(hash(candidate.room)!=='9231187956950c989ef007c8080c583b3bb6a6fb183523bd238ab7851232a03d'||hash(candidate.host)!=='89d6dfa9afe75becb680ab69a9fa9d449ff139210f12fefa49b06780a476c379')throw Error('Candidate bytes changed');
console.log(JSON.stringify(runChecks({room,host,vertex,v39,v33,points,makeRoomCandidate,proposeLegacyFlagRepair,bandTone,tintScreen}),null,2));
