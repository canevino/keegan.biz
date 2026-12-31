/* Source-color preservation for head geometry only. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const present=x=>x!==null&&x!==undefined&&x!==false;
const common=['name','scene','duration','inspect','fixedView','clean','simplePreview','sourceInspection','subject','subjectLabel'];
const formations=['serpentStudy','snake','trio','row'];
const passageKinds=['ear','earReverse','window','windowReverse','eyes','direct','return','nested','pulse','tv','floor','table','rearFurniture','windowWall','tableArrival','miniRoomExpansion','doorwayArrival'];
// Explicitly source-derived post treatments: the underlying scan must be neutral;
// the post shader still owns its full deliberate palette and glyph/material styling.
const sourcePost={stitchEffect:44,asciiStudy:45,inkCutoutStudy:46,codecStudy:48};
function sourceGuide(step){
 if(!step||step.object||step.subject&&step.subject!=='head')return false;
 const keys=Object.keys(step).filter(k=>!common.includes(k)&&present(step[k]));
 const only=names=>keys.every(k=>names.includes(k));
 if(step.clean&&passageKinds.includes(step.passage)&&['head','room','portrait','interior'].includes(step.scene)&&only(['passage','side','surfaceStyle','tableArrival','miniRoomExpansion','doorwayArrival']))return true;
 if(step.scene!=='head')return false;
 if(formations.includes(step.ensemble)&&only(['ensemble','trioTour']))return true;
 if(step.clean&&step.inspect){
  const found=Object.entries(sourcePost).filter(([k,v])=>step[k]===v);
  if(found.length===1&&only([found[0][0]]))return true;
  if([7,8].includes(step.fx)&&only(['fx','fxCombo'])&&(!step.fxCombo||Array.isArray(step.fxCombo)&&step.fxCombo.every(x=>Array.isArray(x)&&x.length===2&&[7,8].includes(x[0])&&Number.isFinite(x[1])&&x[1]>=0&&x[1]<=1)))return true;
 }
 if(step.clean&&step.mode===8&&only(['mode','fullPeel','vanishPeel','peelStyle','peelProgress']))return true;
 if(step.cloud===true&&only(['cloud']))return true;
 return !!(step.clean&&(step.inspect||step.fixedView)&&only([]));
}
export function naturalHeadGrade({step=null,testRun=false,source=false,palette='auto',manual=false,shape=0,peel=0,weights=[],localOptics=0,opening=0,protectedGeometry=false,preserveSourceOptics=false,intactPostSource=false}={}){
 if(source||step?.sourceInspection||!['auto','natural'].includes(palette))return 0;
 const automaticTest=step?.scene==='auto'&&Object.keys(step).every(k=>['name','scene','duration'].includes(k));
 if(testRun&&!step?.openingDemo&&!automaticTest)return sourceGuide(step)?1:0;
 if(manual&&palette!=='natural')return 0;
 // Automatic source-sampled optics own their deliberate color in the post
 // renderer. Their weights alone must not also unlock unrelated material
 // pigment. Local optics and every other effect retain the existing grade.
 const sourceOptics=preserveSourceOptics&&palette==='auto'&&!manual;
 const capturedPost=sourceOptics&&intactPostSource===true&&!testRun;
 const optical=Math.max(localOptics,...(capturedPost?[]:sourceOptics?Array.from(weights,(w,i)=>i===7||i===8||i===17||i===28?0:w):weights),0);
 // Intact portrait default is captured color; deliberately strong treatment can
 // still acquire its pigment. A passage is geometric ownership, not permission
 // to recolor the face. Head-only grade never changes room/window geometry.
 return (palette==='natural'?1:.96+.04*clamp(opening))*(1-smooth(.08,.32,shape))*(1-smooth(.02,.20,peel))*(1-smooth(.22,.68,optical));
}
// Light-only hides decorative global "glow", not captured additive support
// responding to the active measured emitter. Use a bounded fixture coefficient
// solely in the exact clean practical/window guided room rows.
export function guidedRoomAdditive(step,{lighting=false,source=false,level=0}={}){
 if(!lighting||source||step?.sourceInspection||step?.scene!=='room'||step.lightOnly!==true||step.clean!==true||
 ![0,1].includes(step.roomLight)||!Number.isFinite(level))return 0;
 if(Object.keys(step).some(k=>!['name','scene','duration','roomLight','lightOnly','clean','inspect','fixedView'].includes(k)&&present(step[k])))return 0;
 return Math.min(.55,Math.max(0,level)*.65);
}

// The existing effects are post-processing optics. They must not unlock an
// unrelated raw face recolor. Explicit manual/guided palette behavior remains old.
export function calmCapturedGrade(input,{enabled=false,owned=false,sourceSHA='',rows=0}={}){
 const prior=naturalHeadGrade(input);
 if(!enabled||!owned||sourceSHA!=='9aa8033da41495076553a4509978b34fb6641838d52987c66db360cc8c6cbdaf'||rows!==116112)return prior;
 const {step,testRun,source,palette,manual,shape=0,peel=0}=input;
 const automaticTest=step?.scene==='auto'&&Object.keys(step).every(k=>['name','scene','duration'].includes(k));
 if(source||step?.sourceInspection||manual||palette!=='auto'||testRun&&!step?.openingDemo&&!automaticTest)return prior;
 return (1-smooth(.08,.32,shape))*(1-smooth(.02,.20,peel));
}
