/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
 * REVIEW ONLY: stable identity for the Advanced Testing guided Effects picker.
 * Does not select a scene, authorize testing, touch the renderer, or alter automatic playback.
 * A missing or ambiguous identity must stay in a neutral preview, never silently launch another effect.
 */
const presentation = new Set([
  'name', 'scene', 'duration', 'inspect', 'clean', 'fixedView',
  'object', 'slotId', 'simpleObject', 'simplePreview'
]);
const studies = Object.freeze({
  stitchEffect: [43,44], asciiStudy: [45], inkCutoutStudy: [46],
  glyphRainStudy: [47], codecStudy: [48], donetskStudy: [49],
  densityStudy: [50], branchStudy: [51], erosionStudy: [53],
  hexTunnelStudy: [54], charcoalStudy: [55], landmarkStudy: [57],
  spectralStudy: [58], filmLeakStudy: [60]
});
const field = new Set([...presentation, 'fx', 'fxCombo', 'printPlate',
  'landmarkLabels', ...Object.keys(studies)]);
const has = (o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const basic = x=>Number.isInteger(x)&&x>=0&&x<=42;

export function guidedEffectKey(step) {
  if(!step || typeof step !== 'object' || Array.isArray(step) ||
     Object.keys(step).some(k=>!field.has(k)))return null;
  const owners = ['fx', ...Object.keys(studies)].filter(k=>has(step,k));
  if(owners.length !== 1)return null;
  const owner=owners[0],id=step[owner];
  if(has(step,'fxCombo')&&owner!=='fx' ||
     has(step,'printPlate')&&owner!=='inkCutoutStudy' ||
     has(step,'landmarkLabels')&&owner!=='landmarkStudy')return null;
  if(owner==='fx'){
    if(!basic(id))return null;
    if(!has(step,'fxCombo'))return 'fx:'+id;
    const c=step.fxCombo;
    if(!Array.isArray(c)||c.length<1||c.length>42||
       c.some(p=>!Array.isArray(p)||p.length!==2||!basic(p[0])||p[0]===id||
                 !Number.isFinite(p[1])||p[1]<=0||p[1]>1)||
       new Set(c.map(p=>p[0])).size!==c.length)return null;
    // Order and strength are part of the effect recipe. Never sort by label or array position.
    return 'fx:'+id+':'+JSON.stringify(c);
  }
  if(!studies[owner].includes(id))return null;
  const variant=owner==='inkCutoutStudy'?'printPlate':
    owner==='landmarkStudy'?'landmarkLabels':null;
  if(variant&&has(step,variant)&&typeof step[variant]!=='boolean')return null;
  return owner+':'+id+(variant&&step[variant]===true?':'+variant:'');
}

export function planGuidedSubjectChange(previousStep,targetRows) {
  const key=guidedEffectKey(previousStep);
  const preview=reason=>({category:'preview',index:0,key:null,reason});
  if(key===null || !Array.isArray(targetRows))return preview('unknown-effect');
  const hits=[];
  for(let i=0;i<targetRows.length;i++)if(guidedEffectKey(targetRows[i])===key)hits.push(i);
  if(hits.length===1)return {category:'effects',index:hits[0],key,reason:null};
  return preview(hits.length>1?'ambiguous-effect':'effect-not-available');
}
