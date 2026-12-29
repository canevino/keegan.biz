/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// CPU oracle of the isolated procedural screen tint; no captured image or geometry offset.
export const BAND_COUNT=10, START=1712146, END=1713003;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),fract=x=>x-Math.floor(x);
const box=[[-1.146,-.385],[-2.267,-2.242],[1.075,1.562]];
const rgbOK=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function bandTone(orig,t){
 if(!rgbOK(orig)||!Number.isFinite(t)||t<0||t>36||orig.some((n,i)=>n<box[i][0]||n>box[i][1]))return null;
 const screen=[(orig[0]+1.1455)/.760,(orig[2]-1.0757)/.4861];
 const bandY=clamp(screen[1],0,.999999)*10,row=Math.floor(bandY),edge=fract(bandY);
 const beat=Math.floor(t*2),q=Math.floor((Math.sin(row*1.31+beat*.37)+.45*Math.sin(row*.67-beat*.21))*3+.5);
 const shift=q/32,x=screen[0]+shift;
 const split=Math.floor((.28+.44*(.5+.5*Math.sin(row*1.9+t*.25)))*16+.5)/16;
 const runner=fract(.34+t*.075+row*.071);
 let color=[.008,.009,.025],kind='ground';
 if(x>=split&&x<split+.25){color=[.04,.14,.95];kind='cobalt';}
 if(Math.abs(x-(split-.07))<.075){color=[.98,.035,.49];kind='magenta';}
 if(Math.abs(x-runner)<.0375){color=[.035,.92,.98];kind='cyan';}
 if(edge<.085||edge>.93||x<0||x>1||Math.abs(x-(split+.255))<.02){color=[0,0,0];kind='gap';}
 return {row,shift,kind,color};
}
export function tintScreen({id,normalBits,maskedGroup,slot,sourceInspection,subjectHead,piled,core,orig,rgb,sourceRGB,packet}){
 if(!rgbOK(rgb))return null;
 if(!Array.isArray(packet)||packet.length!==4||!packet.every(Number.isFinite)||packet[0]!==START||packet[1]!==END||packet[2]<=.0001||packet[2]>.94||!Number.isInteger(id)||id<START||id>=END||normalBits!==259||maskedGroup!==3||slot!==0||sourceInspection!==false||subjectHead!==false||piled!==false||core!==false||!rgbOK(sourceRGB)||Math.max(...rgb)<=.008||Math.max(...sourceRGB)<=.008)return rgb.slice();
 const tone=bandTone(orig,packet[3]);if(!tone)return rgb.slice();
 const a=clamp(packet[2]/.94,0,1);
 return rgb.map((v,i)=>v*(1-a)+tone.color[i]*a);
}
export const tearTintGLSL=`vec2 screen=(orig.xz-vec2(-1.1455,1.0757))/vec2(.760,.4861);
  float t=tvSurfacePacket.w,bandY=clamp(screen.y,0.,.999999)*10.,row=floor(bandY),edge=fract(bandY);
  float beat=floor(t*2.),shift=floor((sin(row*1.31+beat*.37)+.45*sin(row*.67-beat*.21))*3.+.5)/32.,x=screen.x+shift;
  float split=floor((.28+.44*(.5+.5*sin(row*1.9+t*.25)))*16.+.5)/16.;
  float runner=fract(.34+t*.075+row*.071);
  vec3 tint=vec3(.008,.009,.025);
  if(x>=split&&x<split+.25)tint=vec3(.04,.14,.95);
  if(abs(x-(split-.07))<.075)tint=vec3(.98,.035,.49);
  if(abs(x-runner)<.0375)tint=vec3(.035,.92,.98);
  if(edge<.085||edge>.93||x<0.||x>1.||abs(x-(split+.255))<.02)tint=vec3(0.);
  rgb=mix(rgb,tint,clamp(tvSurfacePacket.z/.94,0.,1.));`;
