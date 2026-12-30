/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Curated plan uses only exact registered guide rows. No URL-provided commands.
const specs=[
 {
  "id": 1,
  "category": "preview",
  "subject": "head",
  "title": "Clean face",
  "expect": "Recognizable face, correct orientation and no residual effect.",
  "row": {
   "name": "FACE J",
   "scene": "head",
   "duration": 30,
   "inspect": true,
   "clean": true,
   "fixedView": true,
   "sourceInspection": false
  }
 },
 {
  "id": 2,
  "category": "preview",
  "subject": "ball",
  "title": "Soccer ball",
  "expect": "Correct isolated ball, no face showing through.",
  "row": {
   "name": "Soccer ball",
   "scene": "head",
   "duration": 30,
   "inspect": true,
   "object": "ball-portrait",
   "clean": true,
   "fixedView": true,
   "sourceInspection": false
  }
 },
 {
  "id": 3,
  "category": "preview",
  "subject": "can",
  "title": "Gira can",
  "expect": "Correct isolated can, stable silhouette, note transparent gaps.",
  "row": {
   "name": "Gira can",
   "scene": "head",
   "duration": 30,
   "inspect": true,
   "object": "can-portrait",
   "clean": true,
   "fixedView": true,
   "sourceInspection": false
  }
 },
 {
  "id": 4,
  "category": "preview",
  "subject": "sponge",
  "title": "SpongeBob",
  "expect": "Correct scan, one full turn, readable lettering without glare.",
  "row": {
   "name": "SpongeBob",
   "scene": "head",
   "duration": 30,
   "inspect": true,
   "object": "sponge-portrait",
   "clean": true,
   "fixedView": true,
   "sourceInspection": true
  }
 },
 {
  "id": 5,
  "category": "effects",
  "subject": "head",
  "title": "Stitch",
  "expect": "Stitches follow actual face, not a translucent overlay; recovery.",
  "row": {
   "name": "Knit reconstruction",
   "scene": "head",
   "duration": 32,
   "inspect": true,
   "stitchEffect": 44,
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 6,
  "category": "effects",
  "subject": "head",
  "title": "ASCII",
  "expect": "Readable object-derived glyph density; dark and bright areas remain recognizable.",
  "style": "ascii",
  "row": {
   "name": "ASCII reconstruction",
   "scene": "head",
   "duration": 32,
   "inspect": true,
   "asciiStudy": 45,
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 7,
  "category": "effects",
  "subject": "ball",
  "title": "Emoji / icons",
  "expect": "Icons reconstruct the object; no face substitution.",
  "style": "emoji",
  "row": {
   "name": "ASCII reconstruction",
   "scene": "head",
   "duration": 32,
   "inspect": true,
   "object": "ball-portrait",
   "asciiStudy": 45,
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 8,
  "category": "effects",
  "subject": "head",
  "title": "Dithering",
  "expect": "Clear tone structure, coherent grain, no washout.",
  "row": {
   "name": "dithering",
   "scene": "head",
   "duration": 22,
   "inspect": true,
   "fx": 7,
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 9,
  "category": "effects",
  "subject": "head",
  "title": "Combined glyphs + dither",
  "expect": "Both effects complement each other; readable composition.",
  "row": {
   "name": "Glyphs / dither",
   "scene": "head",
   "duration": 28,
   "inspect": true,
   "fx": 8,
   "fxCombo": [
    [
     7,
     0.32
    ]
   ],
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 10,
  "category": "effects",
  "subject": "head",
  "title": "Predictive datamosh",
  "expect": "Stale moving rectangular blocks and clean recovery. Current version; correction separate.",
  "row": {
   "name": "Datamosh / predictive macroblock loss",
   "scene": "head",
   "duration": 36,
   "inspect": true,
   "codecStudy": 48,
   "clean": true,
   "fixedView": false
  }
 },
 {
  "id": 11,
  "category": "effects",
  "subject": "head",
  "title": "Mixed-media ink",
  "expect": "Bounded irregular contours; object still readable.",
  "row": {
   "name": "Ragged ink / paper cutout",
   "scene": "head",
   "duration": 36,
   "inspect": true,
   "inkCutoutStudy": 46,
   "clean": true,
   "fixedView": true
  }
 },
 {
  "id": 12,
  "category": "geometry",
  "subject": "head",
  "title": "Geometry / peel",
  "expect": "Coherent geometry, clean reconstruction.",
  "row": {
   "name": "Face / partial lifted peel / rebuild",
   "scene": "head",
   "duration": 30,
   "mode": 8,
   "clean": true
  }
 },
 {
  "id": 13,
  "category": "abstraction",
  "subject": "head",
  "title": "Particles / recovery",
  "expect": "Dispersal and complete return to recognizable face.",
  "row": {
   "name": "Cloud / full recovery",
   "scene": "head",
   "duration": 28,
   "cloud": true
  }
 },
 {
  "id": 14,
  "category": "crossings",
  "subject": "head",
  "title": "Eye → window → room",
  "expect": "Continuous crossing, no distracting camera moves; stable destination.",
  "row": {
   "name": "Left pupil / left window / room only",
   "scene": "head",
   "duration": 110,
   "passage": "window",
   "side": -1,
   "clean": true
  }
 },
 {
  "id": 15,
  "category": "lighting",
  "subject": "room",
  "title": "Room practical lighting",
  "expect": "Local light reads naturally; avoid indiscriminate global wash.",
  "row": {
   "name": "Room / Low practical / bookshelf",
   "scene": "room",
   "duration": 25,
   "roomLight": 0,
   "lightOnly": true,
   "clean": true,
   "inspect": true
  }
 },
 {
  "id": 16,
  "category": "lighting",
  "subject": "room",
  "title": "Room window lighting",
  "expect": "Clear change in direction, contrast and atmosphere.",
  "row": {
   "name": "Room / Window wash",
   "scene": "room",
   "duration": 25,
   "roomLight": 1,
   "lightOnly": true,
   "clean": true,
   "inspect": true
  }
 },
 {
  "id": 17,
  "category": "layers",
  "subject": "room",
  "title": "Room layer support",
  "expect": "Stable geometry and lights; no unexpected missing room pieces.",
  "row": {
   "name": "Combined / normal budget",
   "scene": "room",
   "duration": 60,
   "inspect": true,
   "fixedView": true,
   "clean": true,
   "layerAudit": true,
   "layerGroups": [
    0,
    1,
    2,
    3
   ],
   "fullSource": false,
   "sourceInspection": true,
   "roomLight": 2
  }
 },
 {
  "id": 18,
  "category": "visual",
  "subject": "head",
  "title": "Automatic director",
  "expect": "Observe transitions, balanced effects and natural timing.",
  "row": {
   "name": "Automatic composition",
   "scene": "auto",
   "duration": 65
  }
 },
 {
  "id": 19,
  "category": "preview",
  "subject": "head",
  "title": "Clean recovery",
  "expect": "Correct face and clean output after all preceding chapters.",
  "row": {
   "name": "FACE J",
   "scene": "head",
   "duration": 30,
   "inspect": true,
   "clean": true,
   "fixedView": true,
   "sourceInspection": false
  }
 }
];
const locations=new Set(['/splat/review-next1/','/splat/review-next1/index.html','/splat/review-next1/palette/','/splat/review-next1/palette/index.html']);
const forbidden=['roomStudy','roomMotion','roomSignal','feather','study','audioTrace','cueLeaseTrace','scoreSeed'];
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const match=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export function curatedPlan(params,scope,registry){
 if(!params||typeof params.getAll!=='function'||typeof params.has!=='function')return {kind:'none'};
 const values=params.getAll('testCase');if(!values.includes('curated'))return {kind:'none'};
 if(!scope||scope.unlocked!==true)return {kind:'blocked',message:'Unlock testing first.'};
 if(!locations.has(scope.pathname)||scope.solo||scope.roomStudy)return {kind:'blocked',message:'Use the regular testing page for the curated review.'};
 if((params.has('roomCandidate')||scope.roomCandidate)&&!(scope.roomCandidate===true&&scope.pathname==='/splat/review-next1/'&&params.getAll('roomCandidate').length===1&&params.getAll('roomCandidate')[0]==='v39'))return {kind:'blocked',message:'V39 curated source is not checked.'};
 if(values.length!==1||forbidden.some(k=>params.has(k))||scope.face!=='j')return {kind:'neutral',message:'Curated review unavailable for this route. Showing Preview.'};
 try{
  const chapters=specs.map(s=>{
   const rows=s.category==='visual'?registry.visualSteps:registry.selectTestSteps(s.category,s.subject);
   if(!Array.isArray(rows))throw Error('missing registry');
   const hits=rows.filter(r=>match(r,s.row));if(hits.length!==1)throw Error('missing or ambiguous chapter '+s.id);
   if(s.style){const row=registry.asciiStudyStyleRow(s.style);if(!Number.isInteger(row)||row<0||row>7)throw Error('unknown glyph row');}
   return {...s,step:{...hits[0]}};
  });
  return {kind:'selected',chapters,total:chapters.reduce((n,c)=>n+c.step.duration,0)};
 }catch{return {kind:'neutral',message:'An exact curated chapter is unavailable in this build. Showing Preview.'};}
}
export function curatedReport(chapters,notes){
 return ['Splat curated review',...chapters.map((c,i)=>String(c.id)+'. '+c.title+' ('+c.step.duration+'s): '+(String(notes[i]||'').trim()||'not recorded'))].join('\n');
}
