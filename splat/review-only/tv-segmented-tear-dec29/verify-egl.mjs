/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {makeRoomCandidate,proposeLegacyFlagRepair} from './candidate.mjs';
const pins={
 "engine/review-next1-room-ab.js":"726a4ba4439e8314f53c847cc7508ad7b00c71916774986e021179308a102844",
 "engine/review-next1-scene.js":"41005b0e0c42765d0beed65e3e52508a07c825a387f27bd748f6aee07aed7807",
 "engine/review-next1-shaders.js":"6af38be124591198e5e9c2b30ee9d2493cd6e5a1f03330ab1b2ebec7136d0d85",
 "engine/geometry-kernel.js":"af08c89c6c8e126a27c4abcf07423eebf2a4b0741c062d445ee1c774e9f7b3a8",
 "engine/lighting.js":"962c7c122101833ce7af30815711393af27a5a2b1abd00b818db9869330ba0f3",
 "engine/decoder.js":"2ae3d9899810c684f108eed6e104de957cbbe6d84c6b8cc45966714f23ea6417"
};
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const locked=p=>{const b=read(p);if(sha(b)!==pins[p])throw Error('Pinned source changed: '+p);return b.toString('utf8');};
const room=locked('engine/review-next1-room-ab.js'),host=locked('engine/review-next1-scene.js'),shader=locked('engine/review-next1-shaders.js'),geometry=locked('engine/geometry-kernel.js'),lighting=locked('engine/lighting.js'),decoder=locked('engine/decoder.js');
const strip=s=>s.replace(/^export /gm,'').replace(/^import .*;\n/gm,'');
const vertex=new Function('globalThis',geometry+'\n'+strip(lighting)+'\n'+strip(shader.split('// Lazy separate geometry material variant;')[0])+'\nreturn vs')({});
const frag=shader.match(/export const fs=`([\s\S]*?)`;/)[1];
const candidate=makeRoomCandidate(room,host);
if(sha(candidate.room)!=='9231187956950c989ef007c8080c583b3bb6a6fb183523bd238ab7851232a03d'||sha(candidate.host)!=='89d6dfa9afe75becb680ab69a9fa9d449ff139210f12fefa49b06780a476c379')throw Error('Detached candidate changed');
const inject=new Function(strip(candidate.room)+'\nreturn tvSignalShader')(),legacy=inject(vertex),tear=inject(vertex,'tear1'),fixed=proposeLegacyFlagRepair(legacy);
const tail='rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);',u='uniform sampler2D opticalHistory; uniform float opticalStrength;';
const block=s=>s.slice(s.indexOf('// Original generated signal on layer 44 only.'),s.indexOf(tail)),blocks={legacy:block(legacy),tear:block(tear),fixed:block(fixed)};
const expected={"vertex":"d74eac3d399a2f1c5d8bbfc58b42d24c0e2c6f11b2788705e427e987c087c938","frag":"c31b6477d5a3b9bf76ed4d06c01eaa9dad701d2bd81e946f0057e2e6b579e5de","legacy":"af2ba7a341cf9f6f722807f8e1321894c38d1c4f1fd9ecdf710b5967659f1a82","tear":"89b9fd660811b382c4f3c37099cce02737b35aec08f92029cf4ab94787bda6d1","fixed":"3621cb7dd2b9bfae846cb706d8c367d579f604749cec3184c7ce88fbd5356c4f"};
if(sha(vertex)!==expected.vertex||sha(frag)!==expected.frag)throw Error('Expanded shader mismatch');
for(const [name,blockBody] of Object.entries(blocks)){const actual=vertex.replace(u,'uniform vec4 tvSurfacePacket;'+u).replace(tail,blockBody+tail);if(sha(actual)!==expected[name])throw Error('Injected shader changed: '+name);}
const packed=read('assets/v33-part-2-3.spz');
if(packed.length!==248544||sha(packed)!=='27e92eefe6c471188937696a8a867a28475aba0bbc720ec3d8ebd9b3ac0134c1')throw Error('TV source chunk changed');
const b=gunzipSync(packed),d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(8,true),degree=b[12],stride=[0,9,24,45][degree];
if(d.getUint32(0,true)!==0x5053474e||d.getUint32(4,true)!==2||n!==27182||degree!==1||b.length!==16+n*(19+stride))throw Error('SPZ header/count mismatch');
const i24=new Function(decoder.match(/function i24\([^\n]+/)[0]+'\nreturn i24')(),fixture=Buffer.alloc(857*10);
for(let j=8246;j<9103;j++){const o=16+j*9,sc=2**b[13],dest=(j-8246)*10;for(let k=0;k<3;k++){const v=i24(b,o+3*k)/sc*4096;if(!Number.isInteger(v)||v<-32768||v>32767)throw Error('Lossless point packing failed');fixture.writeInt16LE(v,dest+2*k);fixture[dest+6+k]=b[16+10*n+3*j+k];}fixture[dest+9]=b[16+9*n+j];}
const result=spawnSync('python3',[fileURLToPath(new URL('./egl-fixture.py',import.meta.url))],{encoding:'utf8',input:JSON.stringify({vertex,frag,blocks,packed:fixture.toString('base64')}),maxBuffer:1024*1024});
if(result.stdout)console.log(result.stdout);if(result.stderr)console.error(result.stderr);if(result.error)throw result.error;if(result.status!==0)process.exit(result.status??1);
