import {createBallDrop} from './ball-drop.mjs?v=solstice20';
export function createBallProvider(){
 const a=new Map(),mode=(w,h)=>w>=h?'desktop':'portrait';
 return {async ensure(w,h){let m=mode(w,h);if(!a.has(m))a.set(m,await createBallDrop({mode:m}))},ready:(w,h)=>a.has(mode(w,h)),render:(t,w,h)=>a.get(mode(w,h)).render(t,w,h),finalCells:(w,h)=>a.get(mode(w,h)).finalCells(w,h)}
}