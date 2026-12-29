/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {tearTintGLSL} from './tone.mjs';
const once=(s,a,b)=>{if(typeof s!=='string'||s.split(a).length!==2)throw Error('Source anchor changed: '+a.slice(0,95));return s.replace(a,b);};
const oldGuard='slot==0u&&a.w==259u&&id>=uint(tvSurfacePacket.x)';
const newGuard='slot==0u&&normalBits==259u&&a.w==3u&&tvSurfacePacket.x==1712146.&&tvSurfacePacket.y==1713003.&&tvSurfacePacket.z<=.94&&tvSurfacePacket.w>=0.&&tvSurfacePacket.w<=36.&&id>=uint(tvSurfacePacket.x)';
const checkRaw=s=>{if(s.split('uint normalBits=a.w;').length!==2||s.split('a.w&=255u;').length!==2||s.indexOf('uint normalBits=a.w;')>s.indexOf('a.w&=255u;'))throw Error('Raw attribute mask ordering changed');};
// Separate possible legacy rings repair, never called by the new variant and not part of default behavior.
export function proposeLegacyFlagRepair(alreadyInjectedRingsShader){
 checkRaw(alreadyInjectedRingsShader);return once(alreadyInjectedRingsShader,oldGuard,newGuard);
}
export function makeRoomCandidate(room,host){
 let s=once(room,"signals[0]!=='tv'","!['tv','tv-tear'].includes(signals[0])");
 s=once(s,"...(signals.length?{signal:'tv'}:{})","...(signals.length?{signal:'tv',...(signals[0]==='tv-tear'?{signalStyle:'tear1'}:{})}:{})");
 s=once(s,'export function tvSignalShader(source){','export function tvSignalShader(source,style="rings"){\n if(!["rings","tear1"].includes(style))throw Error("Unqualified TV signal style");');
 const a=s.indexOf('vec2 screen=(orig.xz-vec2(-1.1455,1.0757))'),b=s.indexOf('\n }`;',a);
 if(a<0||b<a)throw Error('Original TV tint body not found');
 const oldTint=s.slice(a,b);
 const emit=" return source.replace(uniform,'uniform vec4 tvSurfacePacket;'+uniform).replace(tail,block+tail);";
 const replacement=` let signalBlock=block;
 if(style==="tear1"){
  if(source.split('uint normalBits=a.w;').length!==2||source.split('a.w&=255u;').length!==2||source.indexOf('uint normalBits=a.w;')>source.indexOf('a.w&=255u;'))throw Error('TV raw attribute mask mismatch');
  const oldGuard=${JSON.stringify(oldGuard)},newGuard=${JSON.stringify(newGuard)},oldTint=${JSON.stringify(oldTint)},tearTint=${JSON.stringify(tearTintGLSL)};
  if(block.split(oldGuard).length!==2||block.split(oldTint).length!==2)throw Error('TV signal guard/body mismatch');
  signalBlock=block.replace(oldGuard,newGuard).replace(oldTint,tearTint);
 }
 return source.replace(uniform,'uniform vec4 tvSurfacePacket;'+uniform).replace(tail,signalBlock+tail);`;
 s=once(s,emit,replacement);
 const h=once(host,"tvSignalShader(vs):studyPreview?.vs||vs","tvSignalShader(vs,roomStudy.signalStyle||'rings'):studyPreview?.vs||vs");
 return {room:s,host:h};
}
