/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {roomLooks,portraitLooks} from './lighting.js?v=84.55.8-i2a-ball1-visual2';
import {effectProfiles} from './review7-policy.js?v=84.55.14-ink1-review7-preview1';
export async function unlockTest(params, promptFn=globalThis.prompt){
 if(!params.has('test'))return false;
 try{const text=promptFn.call(globalThis,'Testing password');if(!text)return false;const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('')==='23a1c368f2854df7f37b4276b6442ac1d9d839e2158ec31ab2750bd591aab613';}catch{return false;}
}
const s=(name,scene,duration,extra={})=>({name,scene,duration,...extra});
export const visualSteps=[s('Opening / one continuous arrival','head',28,{openingDemo:true}),s('Left pupil / left ear traversal','head',85,{passage:'ear',side:-1,clean:true}),s('Right pupil / right ear traversal','head',85,{passage:'ear',side:1,clean:true}),s('Left pupil / left window / room only','head',110,{passage:'window',side:-1,clean:true}),s('Right pupil / right window / room only','head',110,{passage:'window',side:1,clean:true}),s('Left window / left pupil / FACE J','room',120,{passage:'windowReverse',side:-1,clean:true}),s('Right window / right pupil / FACE J','room',120,{passage:'windowReverse',side:1,clean:true}),s('Right pupil / left pupil / room revealed','head',85,{passage:'eyes',side:1,clean:true}),s('Left pupil / right pupil / room revealed','head',85,{passage:'eyes',side:-1,clean:true}),s('Left pupil / room interior / head dissolves','head',90,{passage:'direct',side:-1,clean:true}),s('Right pupil / room interior / head dissolves','head',90,{passage:'direct',side:1,clean:true}),s('Left pupil / return through same eye / room surrounds head','head',85,{passage:'return',side:-1,clean:true}),s('Right pupil / return through same eye / room surrounds head','head',85,{passage:'return',side:1,clean:true}),s('Left pupil / miniature room within FACE J','head',90,{passage:'nested',side:-1,clean:true}),s('Right pupil / miniature room within FACE J','head',90,{passage:'nested',side:1,clean:true}),s('Room / lighting and additive layers','room',28,{palette:12,clean:true}),s('FACE J in room / growth and rotation','portrait',40,{mode:9}),s('Room inside FACE J','interior',32,{clean:true}),s('Head only / melt','portrait',42,{mode:6,target:'head'}),s('Room only / melt','portrait',42,{mode:6,target:'room'}),s('Head only / cloud / room remains','portrait',28,{cloud:true,cloudTarget:'head'}),s('Room only / cloud / head remains','portrait',28,{cloud:true,cloudTarget:'room'}),...[['Left eye',0],['Right eye',1],['Nose',2],['Mouth',3],['Forehead',6],['Left cheek',7],['Right cheek',8]].map(([name,region])=>s(name+' / local growth','head',22,{mode:7,region})),s('Face / partial lifted peel / rebuild','head',30,{mode:8,clean:true}),s('Face / complete peel / underlying scan / rebuild','head',36,{mode:8,fullPeel:true,clean:true}),s('Face / complete peel / disappear / rebuild','head',40,{mode:8,fullPeel:true,vanishPeel:true,clean:true}),s('Skin and hair / independent pigment','head',27,{material:true,palette:42,clean:true}),s('Head pigment / room retained','portrait',32,{materialLane:'head',clean:true}),s('Room pigment / head retained','portrait',32,{materialLane:'room',clean:true}),s('Room / practical and atmospheric lights','room',32,{materialLane:'lights',clean:true}),...['Stretch X','Stretch Y','Stretch Z','Directional compression','Shear','Twist'].map((name,mode)=>s(name,'head',22,{mode})),s('All-axis compression','head',22,{mode:3,compressAll:true}),s('Room deformation','room',36,{mode:4,target:'room'}),s('Filaments / return to portrait','head',24,{filament:true}),s('Cloud / full recovery','head',28,{cloud:true}),s('Ring / ribbon / recovery','room',42,{cloud:true,ring:true}),s('FACE J / physical row','head',38,{ensemble:'row'}),s('FACE J / serpentine arrangement','head',38,{ensemble:'snake'}),s('Room with several FACE J scans','portrait',38,{ensemble:'echo'}),s('Rhythmic repeated pupil / room / pupil','head',140,{passage:'pulse',side:-1,clean:true}),s('Television / physical head emergence','room',85,{passage:'tv',clean:true,surfaceStyle:[.50,.55,.65]}),s('Floor / physical head emergence','room',85,{passage:'floor',clean:true,surfaceStyle:[.85,.60,.35]}),s('Automatic composition','auto',65)];
export const celestialSteps=[s('Galactic band / head / recovery','head',32,{celestial:0}),s('Constellation portrait / layered face','head',32,{celestial:1}),s('Layered star fields / room / recovery','room',52,{celestial:2}),s('Spiral filaments / room / recovery','room',32,{celestial:3}),s('Nebula dust / head / recovery','head',46,{celestial:4}),s('Tidal clusters / interior flight / dispersal','room',54,{celestial:5}),s('Room / organic nebula / return','room',58,{celestial:4})];
visualSteps.splice(visualSteps.length-1,0,s('Left ear to pupil','head',62,{passage:'earReverse',side:-1,clean:true}),s('Right ear to pupil','head',62,{passage:'earReverse',side:1,clean:true}),s('Sliced facial reveal','head',29,{mode:8,fullPeel:true,peelStyle:1}),...celestialSteps,s('Head-only optical treatment / room retained','portrait',36,{subjectFx:'head',clean:true}),s('Room-only optical treatment / head retained','portrait',36,{subjectFx:'room',clean:true}),s('Central furniture / physical emergence','room',65,{passage:'table',clean:true}),s('Head / elastic squeeze','head',26,{mode:11}),s('Room / torsional fold','portrait',32,{mode:12,target:'room'}));
visualSteps.splice(visualSteps.length-1,0,s('Room / low practical light','room',34,{lightLook:0,clean:true}),s('Room / window wash','room',34,{lightLook:1,clean:true}),s('Room / side pools','room',34,{lightLook:2,clean:true}),s('Room / silhouette','room',34,{lightLook:3,clean:true}),s('Room / radical relight','room',34,{lightLook:4,clean:true}),s('FACE J / sustained glowing eyes','head',34,{lightLook:2,forceEyes:true,clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('Mass heads / accumulate / collapse / recovery','head',48,{ensemble:'pile'}),s('Braided serpents / separation','head',44,{ensemble:'braid'}),s('Heads / budding and separation','head',44,{ensemble:'budding'}));
visualSteps.splice(visualSteps.length-1,0,...['Wall bow','Floor wave','Central furniture lift','Rear furniture stretch','Window surround','Accordion wall fold','Upper-surface lift'].map((name,i)=>s('Room / '+name,'room',36,{mode:13+i,target:'room',clean:true})),s('Rear furniture / physical emergence','room',65,{passage:'rearFurniture',clean:true}),s('Window-adjacent wall / physical emergence','room',65,{passage:'windowWall',clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('Detached drifting facial sheet','head',36,{mode:8,fullPeel:true,peelStyle:2,vanishPeel:true}),s('Facial strata / inner surface','head',36,{mode:8,fullPeel:true,peelStyle:3}),s('Facial strata / luminous particles','head',36,{mode:8,fullPeel:true,peelStyle:4}),s('Converging heads / separation','head',40,{ensemble:'merge'}));
visualSteps.splice(visualSteps.length-1,0,
 s('All heads / shared chromatic separation','head',38,{ensemble:'snake',subjectFx:'head',subjectEffect:41,clean:true}),
 s('Facial region / localized refraction','head',36,{subjectFx:'region',subjectEffect:14,clean:true}),
 s('Room additives / local optical bloom','room',36,{subjectFx:'additive',subjectEffect:29,clean:true}),
 s('Head / persistent temporal feedback','portrait',42,{subjectFx:'head',subjectEffect:12,clean:true}),
 s('Room / persistent block trails','portrait',42,{subjectFx:'room',subjectEffect:17,clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('FACE J / jaw extension','head',30,{mode:20,clean:true}),s('FACE J / hair expansion','head',30,{mode:21,clean:true}),s('FACE J / counterposed regions','head',34,{mode:22,clean:true}),s('FACE J / eye, lip and hair pigment','head',34,{materialLane:'regions',clean:true}),s('Room / independent practical pools','room',34,{materialLane:'roomPools',clean:true}));
// Fixed phase studies support manual camera inspection from any angle.
 visualSteps.splice(visualSteps.length-1,0,...[['Intact',0],['Lifting',.16],['Curling',.34],['Revealing',.51],['Detaching',.63],['Drifting',.745],['Reconstruction',.91]].map(([name,peelProgress])=>s('FACE J peel / '+name,'head',24,{mode:8,fullPeel:true,peelStyle:2,vanishPeel:true,peelProgress,fixedView:true,clean:true})));
export const lightingSteps=[...portraitLooks.map((v,i)=>s('FACE J / '+v.name,'head',25,{portraitLook:i,lightOnly:true,clean:true})),...roomLooks.map((v,i)=>s('Room / '+v.name,'room',25,{roomLight:i,lightOnly:true,clean:true})),s('Room / TV monochrome signal / dark recovery','room',30,{roomLight:7,lightOnly:true,clean:true,tvSignalStudy:true}),s('FACE J in room / shared chandelier','portrait',32,{roomLight:5,portraitLook:4,lightOnly:true,clean:true}),s('FACE J in room / shared window','portrait',32,{roomLight:1,portraitLook:0,lightOnly:true,clean:true}),s('Room / window light leak / recovery','room',36,{roomLight:1,lightOnly:true,inspect:true,fixedView:true,clean:true,windowLeakStudy:true})];
// Isolated physical frequency lighting: a silent visual fixture and an actual transport-driven comparison.
lightingSteps.push(s('Room / frequency-zoned lights / visual check','room',40,{roomLight:0,lightOnly:true,inspect:true,fixedView:true,clean:true,roomZoneStudy:'fixture'}),s('Room / frequency-zoned lights / live sound','room',40,{roomLight:0,lightOnly:true,inspect:true,fixedView:true,clean:true,roomZoneStudy:'live'}));
export const objectSteps=[s('Cheese V4 / source inspection','head',38,{object:'cheese-portrait',inspect:true,sourceInspection:true,clean:true}),s('Soccer ball / enormous floating room form','room',52,{object:'ball-surreal',roomLight:2,clean:true}),s('Gira can / enormous tilted room form','room',52,{object:'can-surreal',roomLight:2,clean:true}),s('Soccer balls / overlapping room multiples','room',52,{object:'ball-multiples',roomLight:2,clean:true}),s('Gira cans / overlapping room multiples','room',52,{object:'can-multiples',roomLight:2,clean:true}),s('Soccer ball / standalone','head',38,{object:'ball-portrait',clean:true}),s('Gira can / standalone','head',38,{object:'can-portrait',clean:true}),s('Ball and can / room placement','room',52,{object:'both-room',roomLight:2,clean:true}),s('Soccer balls / both pupils','head',38,{object:'ball-eyes',portraitLook:5,clean:true}),s('Ball / particle dispersal','head',42,{object:'ball-cloud',clean:true}),s('Can / particle dispersal','head',42,{object:'can-cloud',clean:true}),s('Ball / orbit around FACE J','head',40,{object:'ball-orbit',clean:true}),s('Can / orbit around FACE J','head',40,{object:'can-orbit',clean:true}),s('Room objects / isolated refraction','room',52,{object:'both-room',objectEffect:14,objectSlot:2,roomLight:5,clean:true}),s('Gira can / isolated feedback','head',42,{object:'can-portrait',objectEffect:12,clean:true}),s('Soccer ball / isolated registration','head',42,{object:'ball-portrait',objectEffect:6,clean:true}),s('Soccer balls / calibrated over-pupil reveal and recovery','head',42,{object:'ball-eyes',eyeStudy:true,portraitLook:5,clean:true,fixedView:true})];
export const ballEffectSteps=effectProfiles.map((fx,i)=>s('Soccer ball / '+fx.name,'head',22,{object:'ball-portrait',fx:i,clean:true}));
export const canEffectSteps=effectProfiles.map((fx,i)=>s('Gira can / '+fx.name,'head',22,{object:'can-portrait',fx:i,clean:true}));
visualSteps.splice(visualSteps.length-1,0,...objectSteps);
visualSteps.splice(visualSteps.length-1,0,s('Tabletop emergence / deeper room arrival','room',78,{passage:'tableArrival',tableArrival:true,clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('Room inside FACE J / expand into full room','interior',84,{passage:'miniRoomExpansion',miniRoomExpansion:true,clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('Kitchen doorway / colored light and room arrival','room',88,{passage:'doorwayArrival',doorwayArrival:true,roomLight:0,clean:true}));
export const passageSteps=visualSteps.filter(s=>s.openingDemo||s.passage);
export const focusSteps=visualSteps.filter(s=>s.openingDemo||['ear','window','windowReverse'].includes(s.passage)||s.mode===8);
visualSteps.splice(1,0,s('Face I · Face J · Face K','head',36,{ensemble:'trio',clean:true}));
visualSteps.splice(visualSteps.length-1,0,s('Serpent / five to nine heads / recovery','head',56,{ensemble:'serpentStudy',clean:true,inspect:true}));
visualSteps.splice(visualSteps.length-1,0,s('Three faces / focused portrait tour and recovery','head',96,{ensemble:'trio',trioTour:true,clean:true}));
export const formationSteps=visualSteps.filter(s=>s.openingDemo||s.mode===8||!!s.ensemble);
export const effectSteps=effectProfiles.map((fx,i)=>s(fx.name,'head',i===0?36:15,{fx:i,clean:true}));
// Guided tests are selected by purpose, not by competing scene controls.
export const testSubjects=[['facei','Face I'],['head','FACE J'],['facek','Face K'],['gansett','Gansett'],['guinness','Guinness'],['room','Room'],['ball','Soccer ball'],['can','Gira can'],['cheese','Cheese'],['sponge','SpongeBob'],['portrait','FACE J in room'],['interior','Room inside FACE J']];
export function testSubjectChoices(category){return testSubjects.filter(([id])=>category==='lighting'?id!=='interior':['preview','effects'].includes(category));}
const subjectStep=(name,subject,duration,extra={})=>s(name,subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge'?'head':subject,duration,{inspect:true,...(subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge'?{object:subject+'-portrait'}:{}),...extra});
const geometrySteps=visualSteps.filter(v=>v.mode!=null||v.ensemble||v.material||v.materialLane);
const abstractSteps=visualSteps.filter(v=>v.celestial!=null||v.cloud||v.filament||v.ring);
const combinationSteps=visualSteps.filter(v=>!v.openingDemo&&!v.passage&&!geometrySteps.includes(v)&&!abstractSteps.includes(v)&&v.lightLook==null&&!v.forceEyes&&v.scene!=='auto');
export function selectTestSteps(category='preview',subject='head'){
 const alias={facei:'head',facek:'head',gansett:'can',guinness:'can'}[subject];
 if(alias&&['preview','effects','lighting'].includes(category)){
  const title=testSubjects.find(([id])=>id===subject)[1];
  return selectTestSteps(category,alias).filter(step=>step.landmarkStudy==null).map(step=>({...step,slotId:subject,name:title+' / '+(category==='preview'?'Preview':step.name)}));
 }
 const label=testSubjects.find(([id])=>id===subject)?.[1]||'FACE J';
 if(category==='preview')return [subjectStep(label,subject,30,{clean:true,fixedView:true,sourceInspection:subject==='cheese'||subject==='sponge'})];
 if(category==='effects')return [...effectProfiles.map((fx,i)=>subjectStep(fx.name,subject,22,{fx:i,clean:true,fixedView:true})),...[
 ['Datamosh / RGB / fragments',17,[[20,.38],[22,.32]]],['Directional sorting / linewarp',18,[[24,.38]]],['Recursive folds / refraction',13,[[14,.30]]],['Glyphs / dither',8,[[7,.32]]],['Blur / bloom',26,[[29,.45]]],
 ['Conflict study: threshold / negative',11,[[3,.50]]],['Conflict study: glyph / halftone',8,[[27,.50]]],['Conflict study: datamosh / sorting',17,[[18,.45]]],['Conflict study: folds / lens',13,[[40,.45]]]
 ].map(([name,fx,fxCombo])=>subjectStep(name,subject,28,{fx,fxCombo,clean:true,fixedView:true})),subjectStep('Stitch',subject,32,{stitchEffect:stitchEffectId,clean:true,fixedView:true}),subjectStep('Knit reconstruction',subject,32,{stitchEffect:crossStitchEffectId,clean:true,fixedView:true}),...(['head','ball','can','cheese','sponge'].includes(subject)?[subjectStep('ASCII reconstruction',subject,32,{asciiStudy:asciiStudyId,clean:true,fixedView:true}),subjectStep('Ragged ink / paper cutout',subject,36,{inkCutoutStudy:inkCutoutStudyId,clean:true,fixedView:true}),subjectStep('Falling glyphs / source-cell rain',subject,56,{glyphRainStudy:glyphRainStudyId,clean:true,fixedView:true}),subjectStep('Silver / cobalt print plate',subject,36,{inkCutoutStudy:inkCutoutStudyId,printPlate:true,clean:true,fixedView:true}),subjectStep('Datamosh / predictive macroblock loss',subject,36,{codecStudy:codecStudyId,clean:true,fixedView:false}),subjectStep('Donetsk embroidery / double cross',subject,36,{donetskStudy:donetskStudyId,clean:true,fixedView:true}),subjectStep('Optical density / radiograph',subject,36,{densityStudy:densityStudyId,clean:true,fixedView:true}),subjectStep('Calligraphic branches',subject,40,{branchStudy:branchStudyId,clean:true,fixedView:true}),subjectStep('Film edge / halation and scratches',subject,36,{filmLeakStudy:filmLeakStudyId,clean:true,fixedView:true}),subjectStep('Metal / acid etching',subject,36,{erosionStudy:erosionStudyId,clean:true,fixedView:true}),subjectStep('Hex glyph tunnel',subject,40,{hexTunnelStudy:hexTunnelStudyId,clean:true,fixedView:true}),subjectStep('Charcoal / dry brush filaments',subject,36,{charcoalStudy:charcoalStudyId,clean:true,fixedView:true}),subjectStep('Spectral lobes / independent sheets',subject,36,{spectralStudy:spectralStudyId,clean:true,fixedView:true})]:[]),...(subject==='head'?[subjectStep('Tracked facial landmarks',subject,36,{landmarkStudy:landmarkStudyId,clean:true,fixedView:false}),subjectStep('Tracked facial lettering',subject,36,{landmarkStudy:landmarkStudyId,landmarkLabels:true,clean:true,fixedView:false})]:[])];
 if(category==='lighting'){
   if(subject==='room')return lightingSteps.filter(v=>v.scene==='room').map(v=>({...v,inspect:true}));
   if(subject==='portrait')return lightingSteps.filter(v=>v.scene==='portrait').map(v=>({...v,inspect:true}));
   const looks=portraitLooks.map((v,i)=>subjectStep(v.name,subject,25,{portraitLook:i,lightOnly:true,clean:true,fixedView:true}));
   if(subject==='head')looks.push({...visualSteps.find(v=>v.forceEyes),inspect:true,fixedView:true});
   return looks;
 }
 if(category==='layers')return [
   ['Combined / normal budget',[0,1,2,3],false],['Combined / full source (slow)',[0,1,2,3],true],['Main captured scans',[0],true],['Recovered surfaces',[2],true],['Additive repairs',[3],true],['Exterior scans',[1],true],['Atmospheric lights',[6,7,8,9],true]
 ].map(([name,groups,full])=>s(name,'room',60,{inspect:true,fixedView:true,clean:true,layerAudit:true,layerGroups:groups,fullSource:full,sourceInspection:groups[0]<6,roomLight:2}));
 if(category==='crossings')return passageSteps;
 if(category==='geometry')return geometrySteps;
 if(category==='abstraction')return abstractSteps;
 if(category==='objects')return [subjectStep('SpongeBob','sponge',38,{clean:true,fixedView:true}),...objectSteps];
 if(category==='combined')return [...combinationSteps,s('Soccer ball / room floor','room',38,{object:'ball-room',clean:true}),s('Gira can / tabletop','room',38,{object:'can-room',clean:true}),s('Portrait / material sequence','head',72,{printStudy:true,inspect:true,clean:true}),s('Room / standing pattern','room',42,{nodalStudy:true,inspect:true,fixedView:true,clean:true}),s('Glyph / shape transition','head',36,{glyphMorphStudy:true,fx:8,inspect:true,fixedView:true,clean:true}),s('Portrait / paper fiber comparison','head',40,{paperFiberStudy:true,fx:15,inspect:true,fixedView:true,sourceInspection:true,clean:true}),s('Contour / halftone / tiles / recovery','head',42,{printStudy:'contour',inspect:true,fixedView:true,clean:true}),s('Planned musical score','auto',180,{plannedScore:true}),s('FACE J / regional voxel material','head',60,{clusterStudy:clusterStudyId,inspect:true,fixedView:true,clean:true})];
 return selectTestSteps('preview','head');
}
// A virtual lamp, not a captured physical fixture. Only inactive virtual slot 7 is reused.
// Real room-local falloff and existing material normals do the work; no screen mask or texture replacement.
export function doorwaySpillFrame(frame,age,enabled=true,reduced=false){
 if(!enabled||reduced||!Number.isFinite(age)||age<0||age>=70||!frame||!Array.isArray(frame.positions)||frame.positions.length!==32||!Array.isArray(frame.axes)||frame.axes.length!==32||!Array.isArray(frame.room)||frame.room.length!==32||![...frame.positions,...frame.axes,...frame.room].every(Number.isFinite)||Math.abs(frame.room[31])>.002)return frame;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x));},gain=e((age-4)/8)*(1-e((age-51)/19)),warm=e((age-20)/15);
 if(gain<=.000001)return frame;
 const pos=frame.positions.slice(),axes=frame.axes.slice(),room=frame.room.slice(),cold=[.20,.40,1],amber=[1,.52,.15];
 pos.splice(28,4,-3.35,0,1.55,.62);axes.splice(28,4,1,0,0,.34);room.splice(28,4,...cold.map((c,i)=>c+(amber[i]-c)*warm),3.2*gain);
 return {...frame,positions:pos,axes,room};
}
export function createVisualTest(steps=visualSteps,{autoAdvance=true}={}){let index=0,age=0,running=true,changed=true,finished=false;const seek=i=>{index=Math.max(0,Math.min(steps.length-1,i));age=0;changed=true;finished=false;running=true;};return {update(dt,{holdFinish=false}={}){if(running&&!finished&&!changed){age+=Math.max(0,Math.min(.2,dt));if(age>=steps[index].duration&&!holdFinish){if(!autoAdvance||index===steps.length-1){age=steps[index].duration;finished=true;running=false;}else seek(index+1);}}const step=steps[index],entry=changed;changed=false;return {step,index,age,entry,running,finished,count:steps.length};},seek,setAutoAdvance(on){autoAdvance=!!on;if(autoAdvance&&finished&&index<steps.length-1)seek(index+1);},toggle(){if(finished){seek(index);}else running=!running;},stop(){running=false;},get index(){return index;},get running(){return running;},get finished(){return finished;}};}
// One private guided study. The source stays intact; only existing image-derived treatments change.
const printStudyPhases=Object.freeze([
 {palette:'silver',fx:[[27,.28]]},
 {palette:'silver',fx:[[15,.46],[0,.20]]},
 {palette:48,fx:[[8,.55],[20,.10]]},
 {palette:110,fx:[[33,.30],[29,.23]]},
 {palette:153,fx:[[37,.42],[25,.22]]},
 {palette:null,fx:[]}
]);
export function printStudyFrame(age,study=true){
 if(!Number.isFinite(age)||age<0)return null;
 if(study==='contour'){
  const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const arrive=e((age-4)/4),dots=e((age-12)/5),tiles=e((age-20)/6),recover=1-e((age-29)/5);
  return {stage:age<4?0:age<12?1:age<20?2:age<29?3:age<34?4:5,palette:null,fx:[[30,.56*arrive*(1-dots)],[27,.48*dots*(1-tiles)],[37,.44*tiles*recover]]};
 }
 const stage=Math.min(5,Math.floor(age/12)),phase=printStudyPhases[stage],local=age-stage*12;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const level=stage===5?0:e(local/2)*e((12-local)/3);
 return {stage,palette:phase.palette,fx:phase.fx.map(([id,share])=>[id,share*level])};
}
export function nodalStudyAmplitude(age){
 if(!Number.isFinite(age)||age<5||age>=33)return 0;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 if(age<11)return .34*e((age-5)/6);
 if(age<17)return .34;
 const t=age-17;
 return .34*Math.cos(Math.PI*t/3)*(1-e(t/16));
}
// New guided-only effect ID 43. The original automatic 43-slot deck remains unchanged.
export const inkCutoutStudyId=46;
export function inkCutoutStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:inkCutoutStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:inkCutoutStudyId,age:a,amount:e((a-3)/5)*e((31-a)/6)};
}
export const glyphRainStudyId=47;
export function glyphRainStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:glyphRainStudyId,age:0,amount:0};
 const a=Math.min(56,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:glyphRainStudyId,age:a,amount:e((a-1)/4)*e((51-a)/6)};
}
export const codecStudyId=48;
export function codecStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:codecStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:codecStudyId,age:a,amount:e((a-3)/3)*e((31-a)/5)};
}
// Guided-only replacement of material and footprints in the calibrated canonical Face J clusters.
export const clusterStudyId=59;
export function clusterStudyFrame(age){
 const neutral={region:6,amount:0};
 if(!Number.isFinite(age)||age<0||age>=60)return neutral;
 const section=Math.floor(age/15),t=age-15*section,e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {region:[6,7,8,3][section],amount:e((t-2)/3)*e((13-t)/3)};
}
export const donetskStudyId=49;
export function donetskStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:donetskStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:donetskStudyId,age:a,amount:e((a-3)/5)*e((31-a)/6)};
}
export const densityStudyId=50;
export function densityStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:densityStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:densityStudyId,age:a,amount:e((a-2)/5)*e((32-a)/5)};
}
export const branchStudyId=51;
export function branchStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:branchStudyId,age:0,amount:0};
 const a=Math.min(40,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:branchStudyId,age:a,amount:e((a-2)/5)*e((36-a)/6)};
}
export const erosionStudyId=53;
export function erosionStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:erosionStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:erosionStudyId,age:a,amount:e((a-2)/5)*e((32-a)/5)};
}
export const hexTunnelStudyId=54;
export function hexTunnelStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:hexTunnelStudyId,age:0,amount:0};
 const a=Math.min(40,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:hexTunnelStudyId,age:a,amount:e((a-2)/5)*e((36-a)/6)};
}
export const charcoalStudyId=55;
export function charcoalStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:charcoalStudyId,age:0,amount:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:charcoalStudyId,age:a,amount:e((a-3)/5)*e((31-a)/6)};
}
export const spectralStudyId=58;
export function spectralStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:spectralStudyId,age:0,amount:0,phases:[0,1.7,3.5]};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:spectralStudyId,age:a,amount:e((a-3)/5)*e((31-a)/6),phases:[a*2*Math.PI/13,1.7-a*2*Math.PI/17,3.5+a*2*Math.PI/23]};
}
export const landmarkStudyId=57;
export function landmarkStudyFrame(age){return Number.isFinite(age)&&age>=0?{id:landmarkStudyId,amount:testEnvelope(age,36,4)}:{id:landmarkStudyId,amount:0};}
export const filmLeakStudyId=60;
export function filmLeakStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:filmLeakStudyId,age:0,amount:0,side:-1};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const side=a<18?-1:1,amount=side<0?e((a-2)/5)*e((16-a)/5):e((a-19)/5)*e((33-a)/5);
 return {id:filmLeakStudyId,age:a,amount,side};
}
export const asciiStudyId=45;
export function asciiStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:asciiStudyId,age:0,amount:0};
 const a=Math.max(0,Math.min(32,age)),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:asciiStudyId,age:a,amount:e((a-4)/5)*e((27-a)/6)};
}
export const stitchEffectId=43;
export function stitchEffectFrame(age){
 if(!Number.isFinite(age)||age<0)return {id:stitchEffectId,age:0,amount:0};
 const a=Math.min(32,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {id:stitchEffectId,age:a,amount:e((a-4)/5)*e((27-a)/6)};
}
// Separate guided-only reconstruction ID 44; original Stitch 43 remains A/B.
export const crossStitchEffectId=44;
export function crossStitchEffectFrame(age){return {...stitchEffectFrame(age),id:crossStitchEffectId};}
// Guided study of true SDF glyph interpolation; ordinary glyph effect keeps its original nearest-ID path.
export function glyphMorphStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {amount:0,morph:0};
 const a=Math.min(36,age),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {amount:e((a-3)/5)*e((32-a)/6),morph:e((a-11)/6)*e((26-a)/6)};
}
// Guided A/B: same fixed seed and source, old paper then original fibre variant; zero between.
export function paperFiberStudyFrame(age){if(!Number.isFinite(age)||age<0)return {amount:0,variant:0};const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};if(age<20)return {amount:e((age-3)/3)*e((16-age)/3),variant:0};return {amount:e((age-20)/3)*e((33-age)/3),variant:1};}
export const testEnvelope=(age,length,ramp=3)=>{const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};return e(age/ramp)*e((length-age)/ramp);};

// Guided-only monochrome TV signal. Spatial mask and practical light remain the real scan.
// Guided-only color accent on existing physical window emitters, not a fullscreen film overlay.
export function windowLeakStudyFrame(frame,age,enabled=true,reduced=false){
 if(!enabled||reduced||!frame?.room||frame.room.length!==32||!Number.isFinite(age)||age<0||age>=36)return frame;
 const e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const warm=e((age-3)/3)*e((14-age)/4),cool=e((age-17)/3)*e((28-age)/4);
 const a=warm>0?warm:cool,slot=warm>0?4:3;if(a<=0)return frame;
 const k=slot*4,original=frame.room.slice(k,k+4);if(!original.every(Number.isFinite)||original[3]<=0||original.slice(0,3).some(x=>x<0||x>1))return frame;
 const room=frame.room.slice(),tint=warm>0?[1,.20,.045]:[.20,.57,1],mix=.82*a;
 for(let i=0;i<3;i++)room[k+i]=original[i]+(tint[i]-original[i])*mix;
 room[k+3]=original[3]*(1+(warm>0?.35:.15)*a);
 return {...frame,room};
}
// The existing calibrated emitters, not an instrument classifier. Transients are low/mid/high
// spectral evidence; the fourth lane is sustained low-band level. No generated audio.
const zoneFields=new Set(['name','scene','duration','roomLight','lightOnly','inspect','fixedView','clean','roomZoneStudy']);
const zoneUnit=x=>Math.max(0,Math.min(1,x));
const zoneEase=x=>{const t=zoneUnit(x);return t*t*(3-2*t);};
const zoneFinite=(xs,n)=>Array.isArray(xs)&&xs.length>=n&&xs.slice(0,n).every(x=>Number.isFinite(x)&&x>=0&&x<=1);
export function roomZoneStudyKind(step){
 return step&&['fixture','live'].includes(step.roomZoneStudy)&&step.scene==='room'&&step.duration===40&&step.roomLight===0&&step.lightOnly===true&&step.inspect===true&&step.fixedView===true&&step.clean===true&&Object.keys(step).every(k=>zoneFields.has(k))?step.roomZoneStudy:null;
}
export function roomZoneStudyEligible(step,state){
 const k=roomZoneStudyKind(step);
 return k&&state.test&&state.run&&state.ready&&state.visible&&!state.simple&&!state.solo&&!state.manual&&!state.paused&&!state.reduced&&!state.intro&&!state.passage&&!state.recovery&&!state.changing&&!state.subjectFx&&!state.objects&&state.kind==='room'&&state.roomOpacity>.98&&state.headOpacity<.003&&state.presented?k:null;
}
const zoneZero=()=>[0,0,0,0];
export function createRoomZoneAudio(){
 let lanes=zoneZero(),bass=0,last=null,source=null,serial=null,stale=0;
 function reset(){lanes=zoneZero();bass=0;last=source=serial=null;stale=0;return lanes.slice();}
 return {reset,update(sample,clock,bands,wallDt,strength=1,enabled=true){
  if(!enabled||!Number.isFinite(strength)||strength<=0||!Number.isFinite(wallDt)||wallDt<0||wallDt>.30||!sample||!['local','tab','mic','device'].includes(sample.source)||!Number.isFinite(sample.time)||sample.time<0||!zoneFinite(sample.accent,3)||!zoneFinite(bands,1)||!Number.isFinite(clock?.dt)||clock.dt<0||clock.dt>.20)return reset();
  if(last===null||clock.jump||sample.source!==source||sample.serial!==serial||sample.time<last||sample.time-last>.70){reset();last=sample.time;source=sample.source;serial=sample.serial;return lanes.slice();}
  const dt=Math.min(.20,clock.dt,sample.time-last);last=sample.time;
  if(dt<=0){stale+=wallDt;return stale>.12?reset():lanes.slice();}
  stale=0;const gain=zoneUnit(strength);
  for(let k=0;k<3;k++){const t=zoneUnit(sample.accent[k]*gain);lanes[k]+= (t-lanes[k])*(1-Math.exp(-dt/(t>lanes[k]?.045:[.28,.22,.16][k])));if(lanes[k]<.002)lanes[k]=0;}
  // A brief low onset alone cannot open the sustained-bass window.
  const target=zoneUnit(bands[0]*gain);bass+=(target-bass)*(1-Math.exp(-dt/(target>bass?.85:.38)));lanes[3]=zoneEase((bass-.20)/.64);if(lanes[3]<.002)lanes[3]=0;
  return lanes.slice();
 }};
}
export function roomZoneFixture(age){
 if(!Number.isFinite(age)||age<0||age>=40)return zoneZero();
 const e=(start,end)=>zoneEase((age-start)/1.7)*zoneEase((end-age)/1.8);
 const together=e(32,38)*.52;
 return [e(4,10)+together,e(11,17)+together,e(18,24)+together,e(25,31)+together].map(zoneUnit);
}
export function roomZoneStudyFrame(frame,mode,age,signal,glow,enabled=true){
 if(!enabled||!['fixture','live'].includes(mode)||!Number.isFinite(age)||age<0||age>=40||!Number.isFinite(glow)||glow<=0||!frame?.room||frame.room.length!==32||!frame.room.every((x,i)=>Number.isFinite(x)&&x>=0&&(i%4===3||x<=1)))return frame;
 if(mode==='live'&&!zoneFinite(signal,4))return frame;
 const lanes=mode==='fixture'?roomZoneFixture(age):signal.slice(0,4);
 const gain=1.9*zoneUnit(glow)*zoneEase(age/3)*zoneEase((40-age)/3);
 if(!lanes.some(x=>x>.002)||gain<=0)return frame;
 // Low onset -> overhead chandelier; mid onset -> ribbed lamp; high onset -> right window;
 // sustained bass -> left window. Existing source tints, cones, masks, axes and room-space
 // geometry are preserved. Bookshelf practical remains the unchanged background reference.
 const slots=[0,2,3,4],amplitudes=[4.4,3.8,3.0,3.6],room=frame.room.slice();
 for(let k=0;k<4;k++)room[slots[k]*4+3]+=gain*amplitudes[k]*zoneUnit(lanes[k]);
 return {...frame,room};
}

export function tvSignalStudyFrame(frame,age,enabled=true,reduced=false){
 if(!enabled||!frame?.room||frame.room.length!==32||!Number.isFinite(age))return frame;
 const t=Math.max(0,Math.min(30,age)),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const a=t<8?e((t-2)/3):t<20?1-.68*e((t-8)/2)*Math.sin(Math.PI*(t-8)/2)**2*e((20-t)/2):1-e((t-20)/5);
 const energy=frame.room[23];
 if(!Number.isFinite(energy)||energy<=0)return frame;
 const room=frame.room.slice(),level=reduced?.72:a;
 const y=.2126*room[20]+.7152*room[21]+.0722*room[22];
 if(!Number.isFinite(y))return frame;
 room[20]=room[21]=room[22]=y;
 room[23]=energy*level;
 return {...frame,room};
}

// Focused subset; full exhaustive sequences remain available.
export const regressionSteps=visualSteps.filter(s=>s.openingDemo||(['ear','earReverse','window','windowReverse','nested','pulse','tv','floor','table'].includes(s.passage)&&s.side!==1)||s.vanishPeel||['snake','pile','braid','budding'].includes(s.ensemble)||[1,4,5].includes(s.celestial)||s.subjectFx==='head'||s.subjectFx==='room'||s.lightLook===4||s.forceEyes||s.scene==='auto');

// Experimental guided material score. This is a separate test-only scheduler, never an automatic FX slot.
// It uses the actual existing guide rows and real createVisualTest runner, without manufacturing testState.
// Test-only observed draw cadence estimates, not GPU timers or native certification.
export function createExperimentalPacing(){
 let start=null,last=null,values=[],windows=[];
 const reset=()=>{start=last=null;values=[];windows=[];};
 function sample(now,ms){
  if(!Number.isFinite(now)||!Number.isFinite(ms)||ms<0||ms>250||last!=null&&(now<=last||now-last>500)){reset();if(!Number.isFinite(now)||!Number.isFinite(ms)||ms<0||ms>250)return;}
  if(start===null)start=now;last=now;values.push(ms);
  if(now-start>=5000){if(values.length>=20){const sorted=values.slice().sort((a,b)=>a-b);windows.push(sorted[Math.ceil(.95*sorted.length)-1]);windows=windows.slice(-3);}else windows=[];values=[];start=now;}
 }
 return {reset,sample,diagnostics:()=>({windows:windows.slice(),latest:last})};
}
const pacingEligible=(input,limit)=>Number.isFinite(limit)&&Array.isArray(input.performance?.windows)&&input.performance.windows.length===3&&input.performance.windows.every(v=>Number.isFinite(v)&&v>=0&&v<limit);
const pacingUnsafe=(input,limit)=>Number.isFinite(limit)&&Array.isArray(input.performance?.windows)&&input.performance.windows.length>=2&&input.performance.windows.slice(-2).every(v=>Number.isFinite(v)&&v>limit+6);
const experimentalMaterials=Object.freeze([
 Object.freeze({key:'knit',id:44,field:'stitchEffect',duration:32,frame:crossStitchEffectFrame,moods:['quiet','steady'],cooldown:65,owner:'main post shader',cost:'moderate'}),
 Object.freeze({key:'ascii',id:45,field:'asciiStudy',duration:32,frame:asciiStudyFrame,moods:['steady','peak'],cooldown:65,owner:'ASCII source reconstruction',cost:'moderate'}),
 Object.freeze({key:'print',id:46,field:'inkCutoutStudy',plate:true,duration:36,frame:inkCutoutStudyFrame,moods:['steady','peak'],cooldown:65,owner:'print plate source reconstruction',cost:'moderate'}),
 Object.freeze({key:'charcoal',id:55,field:'charcoalStudy',duration:36,frame:charcoalStudyFrame,moods:['steady','peak'],cooldown:65,owner:'charcoal source reconstruction',cost:'moderate'}),
 Object.freeze({key:'metal',id:53,field:'erosionStudy',duration:36,frame:erosionStudyFrame,moods:['peak'],cooldown:65,owner:'metal source reconstruction',cost:'moderate'}),
 Object.freeze({key:'donetsk',id:49,field:'donetskStudy',duration:36,frame:donetskStudyFrame,moods:['quiet','steady'],cooldown:90,owner:'Donetsk source reconstruction',cost:'moderate',pacingLimit:34}),
 Object.freeze({key:'density',id:50,field:'densityStudy',duration:36,frame:densityStudyFrame,moods:['steady','peak'],cooldown:100,owner:'projected optical density reconstruction',cost:'moderate',pacingLimit:34}),
 Object.freeze({key:'branches',id:51,field:'branchStudy',duration:40,frame:branchStudyFrame,moods:['quiet','steady'],cooldown:100,owner:'calligraphic branch reconstruction',cost:'high',pacingLimit:26}),
 Object.freeze({key:'hex',id:54,field:'hexTunnelStudy',duration:40,frame:hexTunnelStudyFrame,moods:['steady','peak'],cooldown:110,owner:'projected hex glyph tunnel',cost:'high',pacingLimit:26}),
 Object.freeze({key:'spectral',id:58,field:'spectralStudy',duration:36,frame:spectralStudyFrame,moods:['steady','peak'],cooldown:100,owner:'projected spectral sheets',cost:'moderate',pacingLimit:34}),
 Object.freeze({key:'film',id:60,field:'filmLeakStudy',duration:36,frame:filmLeakStudyFrame,moods:['quiet','steady'],cooldown:90,owner:'source-aware film edge',cost:'moderate',pacingLimit:34}),
 Object.freeze({key:'rain',id:47,field:'glyphRainStudy',duration:56,frame:glyphRainStudyFrame,moods:['steady','peak'],cooldown:120,owner:'falling glyph source-cell reconstruction',cost:'high',pacingLimit:26})
]);
const expOwnerFields=experimentalMaterials.map(c=>c.field);
const expFields=new Set(['name','scene','duration','inspect','clean','fixedView','printPlate',...expOwnerFields]);
export function experimentalMaterialRegistry(){
 const guides=selectTestSteps('effects','head');
 return experimentalMaterials.map(c=>{
  const matches=guides.filter(s=>s[c.field]===c.id&&(c.field==='inkCutoutStudy'?s.printPlate===true:s.printPlate==null)&&s.scene==='head'&&s.clean===true&&s.inspect===true&&s.fixedView===true&&s.duration===c.duration&&Object.keys(s).every(k=>expFields.has(k)));
  const valid=matches.length===1&&Object.keys(matches[0]).filter(k=>expOwnerFields.includes(k)).length===1;
  return Object.freeze({...c,step:valid?Object.freeze({...matches[0]}):null,testReady:valid,autoAllowed:false,nativeApproved:false});
 });
}
function expRandom(seed){let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function createExperimentalMaterialScore(seed=0x53434f52){
 const stable=Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff?seed>>>0:0x53434f52;
 const registry=experimentalMaterialRegistry(),recovery=Object.freeze({...selectTestSteps('preview','head')[0]});
 let random,clock,last,seen,used,phase,lastMood,sequence,completed,limit;
 function reset(){random=expRandom(stable);clock=0;last=new Map();seen=new Set();used=0;phase='recovery';lastMood='steady';sequence=[];completed=null;limit=5;}
 reset();
 function choose(input={}){
  if(!sequence.length||completed!==sequence.at(-1))return null;
  // Caller advances clock only by actual valid guide playback. No future cue or invented meter.
  const audible=input.musicPresent===true&&Number.isFinite(input.time)&&input.jump!==true&&Number.isFinite(input.energy);
  const mood=audible?(input.energy<.25?'quiet':input.energy>.72?'peak':'steady'):'steady';
  lastMood=mood;
  const reasons=[];
  const possible=registry.filter(c=>{let why=null;
   if(!c.testReady)why='guide unavailable';
   else if(input.ready!==true)why='source not ready';
   else if(input.available?.[c.key]!==true)why='graphics capability not evidenced';
   else if(!c.moods.includes(mood))why='incompatible '+mood+' phase';
   else if(c.pacingLimit&&!pacingEligible(input,c.pacingLimit))why='three stable pacing windows required';
   else if(clock-(last.get(c.key)??-Infinity)<c.cooldown)why='cooldown';
   if(why)reasons.push(c.key+': '+why);
   return !why;
  });
  if(possible.some(c=>c.pacingLimit))limit=8;
  let picked=null;
  if(phase==='recovery'&&used<limit&&possible.length){
   const fresh=possible.filter(c=>!seen.has(c.key)),pool=fresh.length?fresh:possible;
   const weights=pool.map(c=>mood==='quiet'?1:mood==='peak'&&['metal','print','density','hex','spectral','rain'].includes(c.key)?2:1);
   let cursor=random()*weights.reduce((a,b)=>a+b,0);picked=pool.find((_,i)=>(cursor-=weights[i])<0)||pool.at(-1);
  }
  if(picked){phase='effect';used++;seen.add(picked.key);last.set(picked.key,clock);return record(picked.key,picked.step,mood,'weighted source-tested guide',reasons,picked.owner);}
  phase='recovery';return record('recovery',recovery,mood,used>=limit?'final portrait recovery':possible.length?'portrait recovery after material guide':'wait for eligible material guide',reasons,'clean source');
 }
 function record(key,step,mood,reason,excluded,owner){const row=Object.freeze({key,step,mood,reason,excluded:Object.freeze(excluded.slice()),owner,start:clock,duration:step.duration,autoAllowed:false,nativeApproved:false});sequence.push(row);return row;}
 function initial(){if(sequence.length)return null;return record('recovery',recovery,'steady','establish original portrait',[],'clean source');}
 function complete(row){if(!row||sequence.at(-1)!==row||completed===row)return false;completed=row;clock+=row.duration;return true;}
 return {reset,initial,choose,complete,diagnostics:()=>({seed:stable,clock,used,mood:lastMood,rows:sequence.slice(),limit,finished:used>=limit&&phase==='recovery'})};
}
// Preview is independent of the actual score director and may not render or claim native readiness.
export function previewExperimentalMaterialScore(seed,observations=[]){
 const director=createExperimentalMaterialScore(seed),rows=[director.initial()];
 for(let i=0;i<22;i++){
  const prev=rows.at(-1);if(!director.complete(prev))break;
  const d=director.diagnostics();if(d.finished||d.rows.length>=2*d.limit+3&&prev.key==='recovery')break;
  if(observations.length&&i>=observations.length)break;
  const input=observations.length?observations[i]:{ready:true,available:Object.fromEntries(experimentalMaterials.map(c=>[c.key,true])),performance:{windows:[20,20,20]}};
  rows.push(director.choose(input));
 }
 return {kind:observations.length?'supplied boundary trace preview':'assumed-ready silent example',nativeProof:false,seed:director.diagnostics().seed,rows,notes:'Guide lengths and exclusive recovery are preserved. Capability flags in preview are hypothetical; no audio or renderer proof.'};
}
export function createExperimentalMaterialRunner(seed){
 const score=createExperimentalMaterialScore(seed);let row,runner,state=null,fault=null,pausedWas=false,receiptSerial=-1,lastAcceptedAge=-1,completed=false,finished=false;
 const select=next=>{row=next;runner=createVisualTest([row.step],{autoAdvance:false});state=null;receiptSerial=-1;lastAcceptedAge=-1;completed=false;};
 const reset=()=>{score.reset();fault=null;pausedWas=false;finished=false;select(score.initial());};
 reset();
 const stop=reason=>{fault=reason||'Stopped';runner.stop();};
 const amount=()=>{if(row.key==='recovery')return 0;const a=experimentalMaterials.find(c=>c.key===row.key).frame(state?.age||0).amount;return row.key==='knit'&&a<=.001?0:a;};
 return {
  update(dt,input={}){
   if(fault||finished)return state=runner.update(0,{holdFinish:true});
   if(input.paused){pausedWas=true;return state=runner.update(0,{holdFinish:true});}
   if(pausedWas){pausedWas=false;if(row.key!=='recovery'&&state?.age>0){reset();return state=runner.update(0,{holdFinish:true});}}
   if(state&&state.age>0&&pacingUnsafe(input,experimentalMaterials.find(c=>c.key===row.key)?.pacingLimit)){stop('Sustained slow material pacing; original source retained');return state=runner.update(0,{holdFinish:true});}
   if(input.interrupted&&state&&state.age>0){stop('Interrupted: replay starts from source');return state=runner.update(0,{holdFinish:true});}
   if(!state)return state=runner.update(0,{holdFinish:true});
   const receipt=input.receipt,expected=amount()>0?'effect':'source';
   if(receipt?.failed===true&&receipt.step===row.step){stop('Renderer rejected material; original source retained');return state=runner.update(0,{holdFinish:true});}
   const valid=input.ready===true&&receipt&&receipt.step===row.step&&receipt.age===state.age&&receipt.kind===expected&&Number.isInteger(receipt.serial)&&receipt.serial>receiptSerial;
   if(!valid){if(row.key!=='recovery'&&state.age>0&&input.ready!==true)stop('Source submission lost; replay starts from source');return state=runner.update(0,{holdFinish:true});}
   receiptSerial=receipt.serial;lastAcceptedAge=state.age;
   if(state.finished){
    if(!completed){completed=score.complete(row);if(!completed){stop('Invalid guide completion');return state;}}
    if(score.diagnostics().finished||score.diagnostics().rows.length>=2*score.diagnostics().limit+3&&row.key==='recovery'){finished=true;return state;}
    const next=score.choose(input);
    if(!next){stop('No next eligible guide');return state;}
    select(next);return state=runner.update(0,{holdFinish:true});
   }
   return state=runner.update(input.holdFinish?0:dt,{holdFinish:!!input.holdFinish});
  },
  seek(){reset();},setAutoAdvance(){},toggle(){reset();},stop(){stop('Stopped');},
  get index(){return 0;},get running(){return !fault&&!finished&&runner.running;},get finished(){return finished||!!fault;},
  get row(){return row;},get amount(){return amount();},get fault(){return fault;},get state(){return state;},diagnostics:()=>({...score.diagnostics(),fault,finished,row:row.key,age:state?.age??0,lastAcceptedAge})
 };
}

