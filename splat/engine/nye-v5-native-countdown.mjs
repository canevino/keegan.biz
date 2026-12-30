import {createNumeralPainter} from '../nye-preview/numerals.mjs?v=r5-c192223b8490';
import {yearPalette,countdownPalette} from '../nye-preview/night-palette.mjs?v=r5-63a4c900c1e3';
import {chairBallPose} from './nye-v5-chair-arc-policy.js?v=r5-c192223b8490';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const countdownCue=seconds=>{
 if(!Number.isFinite(seconds)||seconds<0||seconds>60)return null;
 const remaining=Math.ceil(Math.max(0,60-seconds)),build=ease((seconds-8)/52),last=ease((seconds-47)/13);
 // A single localized brightness pulse at each count, never the room itself.
 // Last ten pulse grows stronger; full-screen optics evolve continuously, no repeated whole-frame flashes.
 const frac=seconds-Math.floor(seconds),pulse=remaining===0?0:(1-ease(frac/.27))*(remaining<=10?1:.15),weights=new Float32Array(43);
 const rise=(a,b)=>ease((seconds-a)/(b-a)),phrase=(a,b,c,d)=>rise(a,b)*(1-rise(c,d));weights[6]=.36*phrase(0,6,14,23)+.16*rise(49,58);weights[30]=.34*phrase(2,10,15,24);weights[25]=.48*phrase(9,17,24,32);weights[7]=.80*phrase(17,25,34,43)+.65*rise(46,58);weights[8]=.86*phrase(29,37,42,49);weights[4]=.42*rise(44,57);const jerseyAmount=.97*rise(41,56);
 return Object.freeze({seconds,remaining,text:remaining===0?'2027':String(remaining).padStart(2,'0'),build,pulse,brightness:1+.24*pulse,roomExposure:.88-.26*rise(4,25)-.26*rise(25,46)-.18*rise(46,60),jerseyAmount,weights});
};
export function ballScreen(p,w,h){const b=chairBallPose(p);if(!b||!(w>0&&h>0))return null;const f=h/(2*Math.tan(Math.PI/6)),cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),F=[-sy*cp,-cy*cp,sp],R=[-cy,sy,0],U=[R[1]*F[2],-R[0]*F[2],R[0]*F[1]-R[1]*F[0]],d=b.center.map((x,i)=>x-p.eye[i]),dot=(a,c)=>a.reduce((v,x,i)=>v+x*c[i],0),z=dot(d,F);
 return {x:w/2+f*dot(d,R)/z,y:h/2-f*dot(d,U)/z,r:f*.143/Math.sqrt(z*z-.143*.143)};
}
export function numeralPlacement(w,h,bounds,year=false){
 const desktop=w/h>=1.2,tx=year?w*.5:desktop?w*.22:w*.5,ty=year?h*.91:desktop?h*.43:h*.86;
 const dx=Math.round(tx-bounds.x-bounds.width/2),dy=Math.round(ty-bounds.y-bounds.height/2);
 return {dx,dy,bounds:{x:bounds.x+dx,y:bounds.y+dy,width:bounds.width,height:bounds.height}};
}
export function outsideBall(bounds,b,margin=8){const px=clamp(b.x,bounds.x,bounds.x+bounds.width),py=clamp(b.y,bounds.y,bounds.y+bounds.height);return Math.hypot(px-b.x,py-b.y)>=b.r+margin;}
export function createNativeCountdownOverlay(createCanvas=()=>document.createElement('canvas')){
 let layer=null,painter=null,last=null;
 const ensure=()=>{
  if(layer)return layer;
  layer=createCanvas();layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;pointer-events:none;z-index:2;display:none';document.body.append(layer);
  painter=createNumeralPainter(createCanvas);return layer;
 };
 function clear(){if(layer){layer.getContext('2d').clearRect(0,0,layer.width,layer.height);layer.style.display='none';}last=null;}
 return Object.freeze({
  draw(cv,pose,key){const cue=countdownCue(pose?.seconds);if(!cue||!key||!(cv?.width>0&&cv.height>0))return null;
   const w=cv.width,h=cv.height,b=ballScreen(pose,w,h),out=ensure(),rect=cv.getBoundingClientRect();if(!(rect.width>0&&rect.height>0)||!b){clear();return null;}
   out.style.left=rect.left+'px';out.style.top=rect.top+'px';out.style.width=rect.width+'px';out.style.height=rect.height+'px';out.style.display='block';
   if(out.width!==w||out.height!==h){out.width=w;out.height=h;painter.reset();last=null;}
   const glyph=painter.draw(w,h,cue.text,'archivo-black',cue.remaining===0?'year':'countdown',(cue.remaining===0?yearPalette:countdownPalette)('midnight'),{time:pose.seconds-60,layout:'top-center',ball:b}),placement={dx:0,dy:0,bounds:glyph.bounds},box=placement.bounds;
   if(box.x<0||box.y<0||box.x+box.width>w||box.y+box.height>h||!outsideBall(box,b,9)){clear();return null;}
   const g=out.getContext('2d');g.clearRect(0,0,w,h);g.save();g.filter='brightness('+cue.brightness.toFixed(3)+')';g.drawImage(glyph.canvas,placement.dx,placement.dy);g.restore();
   last=Object.freeze({key,seconds:pose.seconds,text:cue.text,bounds:box,ball:b,cells:glyph.cells,font:glyph.family,brightness:cue.brightness,pulse:glyph.pulse??null,stage:glyph.stage??null,opticalCells:glyph.opticalCells??null,accentCells:glyph.accentCells??null});return last;
  },clear,dispose(){clear();layer?.remove();layer=painter=null;},get receipt(){return last;}
 });
}

// Exact source-bound room tail only; actual Ball renderObject returns through its original branch.
// Optional shader compiled solely in exclusive native countdown route, no ordinary override.
export function countdownRoomShader(source){
 const uniform='uniform sampler2D opticalHistory; uniform float opticalStrength;',tail='rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);';
 if(typeof source!=='string'||source.split(uniform).length!==2||source.split(tail).length!==2)throw Error('Countdown room shader source mismatch');
 return source.replace(uniform,'uniform float roomCountdownExposure;'+uniform).replace(tail,'rgb=clamp(rgb,0.,1.)*arrivalExposure; if(!sourceInspection)rgb*=roomCountdownExposure; color=vec4(rgb,alpha);');
}
