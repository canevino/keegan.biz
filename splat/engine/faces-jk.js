// SPDX-License-Identifier: AGPL-3.0-only
import {faces as previous} from './face-library.js?v=84.55.9-sponge1';
export {validateSceneManifest} from './face-library.js?v=84.55.9-sponge1';
const j=Object.freeze({...previous[0],manifest:'head-j-manifest.json',count:151055});
const k=Object.freeze({id:'k',label:'FACE K',manifest:'head-k-manifest.json',count:68379,
 regions:[[-.385,-.59,.075,.31],[.238,-.63,.075,.31],[-.065,-.90,-.20,.30],[-.065,-.71,-.51,.38],[-.77,.19,-.14,.31],[.75,.24,-.14,.31],[-.02,-.54,.63,.46],[-.46,-.52,-.28,.33],[.36,-.54,-.28,.33]],
 aim:[-.055,-.45,.06],pupils:[[-.385,-.59,.075],[.238,-.63,.075]],ears:[[-.77,.19,-.14],[.75,.24,-.14]],eyeX:[-.385,.238],eyeY:-.61,eyeZ:.075,earX:[-.77,.75],earY:.215,earZ:-.14});
const path=globalThis.location?.pathname||'';
const params=new URLSearchParams(globalThis.location?.search||'');
// Keep source-comparison studies and legacy routes on their original pinned inventory.
const study=params.has('rootRoomV39')||params.has('roomStudy')||params.has('roomCandidate')||params.has('roomSignal')||params.get('testCase')==='coherent';
const current=/^\/splat\/(?:review-next1\/)?(?:face[jk]\/)?(?:index\.html)?$/.test(path);
export const faces=current&&!study?Object.freeze([j,k]):previous;
const route=/\/face([jk])\//.exec(path);
export let activeFace=faces.find(f=>f.id===(route?.[1]||params.get('face')))||faces[0];

export function selectResidentFace(index){if(!faces[index])throw Error('Missing face');activeFace=faces[index];}
