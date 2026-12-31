import {createBallDrop} from './ball-drop.mjs?v=solstice37';
export function createBallProvider({cpuJersey=false}={}){
 const a=new Map(),loading=new Map();let retired=false;const mode=(w,h)=>w>=h?'desktop':'portrait';
 return {async ensure(w,h){let m=mode(w,h);if(retired)throw Error('Ball provider retired');if(a.has(m))return;
 if(!loading.has(m))loading.set(m,createBallDrop({mode:m,cpuJersey}).then(v=>{if(retired){v.dispose?.();throw Error('Ball provider retired')}a.set(m,v)}).finally(()=>loading.delete(m)));
 return loading.get(m)},ready:(w,h)=>a.has(mode(w,h)),render:(t,w,h)=>a.get(mode(w,h)).render(t,w,h),finalCells:(w,h)=>a.get(mode(w,h)).finalCells(w,h),dispose(){retired=true;for(const v of a.values())v.dispose?.();a.clear();}}
}