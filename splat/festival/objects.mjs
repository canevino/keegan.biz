import {classicRenderer} from './classic.mjs?v=solstice42';
export async function loadObject(...args){return classicRenderer(await originalRenderer(...args),'study');}
import {prepareLegacyProjection,renderLegacyProjection} from "./legacy-study-projection.mjs?v=solstice33";
import {wrapStudyComposition} from './study-composition.mjs?v=solstice38';
import {createStudyLayer} from './study-optics.mjs?v=solstice33';
import {authenticateLegacyStudy} from './legacy-study-source.mjs?v=solstice22';
const poses={
 panel:[0,0,0,1.02,1],telegraph:[0,-.32,0,1.31,0],orchid:[0,-.18,0,1.06,2],
 chair:[0,-.15,0,1.02,0],vase:[0,1.57,0,1.01,1],shell:[0,1.24,0,1.09,2],
 coral:[0,-.22,0,1.02,1],fossil:[0,0,0,1.27,0],refrigerator:[0,0,1.57,1.09,2],mansion:[1.57,-.76,0,1.35,1]
};
export const objectNames=[...Object.keys(poses),'berlin','headlamp','church','jar','interior','hammer','wall','stump','tower'];
const {sin,cos,min,max,round}=Math;
async function loadSourceObject(name){
 if(!objectNames.includes(name))throw Error('Unknown study');
 if(name==='tower')return (await import('./architecture-fifth-object.mjs?v=solstice34')).loadArchitectureObject(name);
 if(name==='wall'||name==='stump')return (await import('./architecture-fourth-object.mjs?v=solstice33')).loadArchitectureObject(name);
 if(name==='interior'||name==='hammer')return (await import('./architecture-third-object.mjs?v=solstice33')).loadArchitectureObject(name);
 if(name==='church'||name==='jar')return (await import('./architecture-next-object.mjs?v=solstice33')).loadArchitectureObject(name);
 if(name==='berlin'||name==='headlamp')return (await import('./architecture-object.mjs?v=solstice34')).loadArchitectureObject(name);
 const r=await fetch(new URL('./studies/'+name+'.bin',import.meta.url),{credentials:'same-origin'});
 const data=await authenticateLegacyStudy(name,r),n=data.byteLength/9;
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),studyLayer=createStudyLayer(name);
 const model=prepareLegacyProjection(name,data,poses[name]);
 let lastFrame,frame,depth,pixels;
 function draw(t,w,h,source,plan){
  const s=min(1,820/max(w,h)),W=max(1,round(w*s)),H=max(1,round(h*s));
  if(!frame||c.width!==W||c.height!==H){
   c.width=W;c.height=H;frame=g.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H)
  }
  renderLegacyProjection(name,model,W,H,t,plan,pixels,depth);
  lastFrame=studyLayer.apply(frame,frame,t,plan,0xff10090b);g.putImageData(lastFrame,0,0);return c
 }
 draw.sourceWitness=()=>({raw:frame,treated:lastFrame,backgroundWord:0xff10090b,background:"#0b0910"});
 draw.dispose=()=>{studyLayer.dispose();lastFrame=frame=depth=pixels=null;c.width=c.height=1};return draw
}

async function originalRenderer(name,options={}){if(name==='mansion'&&options.interiorPassage===true)return (await import('./mansion-interior.mjs?v=solstice34')).loadMansionInterior();return wrapStudyComposition(name,await loadSourceObject(name));}
