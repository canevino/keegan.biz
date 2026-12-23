/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Register future scans here after conversion to the same center, orientation and normalized height.
// Each entry has its own masks, eye/ear route calibration and manifest. The selected face's
// original splats and reveal copy share the existing renderer and sorting pipeline.
export const faces=Object.freeze([Object.freeze({id:'j',label:'FACE J',manifest:'head-manifest.json',
 regions:[[-.376,-.61,.078,.31],[.220,-.63,.097,.31],[0,-.89,-.20,.30],[-.07,-.64,-.56,.38],[-.86,-.15,-.19,.31],[.81,-.15,-.19,.31],[-.02,-.55,.57,.46],[-.53,-.56,-.29,.33],[.48,-.56,-.29,.33]],
 aim:[-.035,-.46,.06],pupils:[[-.376,-.590,.078],[.220,-.612,.097]],ears:[[-.844,.29,-.12],[.748,.30,-.10]],eyeX:[-.376,.220],eyeY:-.601,eyeZ:.088,earX:[-.844,.748],earY:.295,earZ:-.11})]);
export function selectFace(id){return faces.find(x=>x.id===id)||faces[0];}
export const activeFace=selectFace(typeof location==='undefined'?null:new URLSearchParams(location.search).get('face'));
export function validateSceneManifest(manifest){if(!Array.isArray(manifest?.files)||!manifest.files.length)throw Error('Empty scene manifest');const names=new Set();for(const f of manifest.files){if(!/^[A-Za-z0-9_-]+\.spz$/.test(f.file)||names.has(f.file)||!Number.isInteger(f.group)||f.group<0||f.group>14||(f.group===14)!==(f.file==='sponge-v13.spz')||f.group===10||!Number.isSafeInteger(f.count)||f.count<=0||!(/^[0-9a-f]{64}$/i.test(f.sha256)))throw Error('Invalid scene manifest entry: '+f.file);names.add(f.file);}return manifest;}
