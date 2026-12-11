/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
(function(root){'use strict';
class AudioTimeline {
 constructor(delay=30){this.delay=delay;this.clear();}
 clear(){this.frames=[];}
 push(frame){const last=this.frames.at(-1);if(!Number.isFinite(frame.t)||last&&frame.t<=last.t)return;this.frames.push(frame);while(this.frames.length>2&&(this.frames[1].t<frame.t-this.delay-35||this.frames.length>12000))this.frames.shift();}
 at(t,maxAge=Infinity){if(!Number.isFinite(t))return null;let lo=0,hi=this.frames.length;while(lo<hi){const m=(lo+hi)>>1;if(this.frames[m].t<=t)lo=m+1;else hi=m;}return lo&&t-this.frames[lo-1].t<=maxAge?this.frames[lo-1]:null;}
 forecast(t,offsets){return offsets.map(offset=>({offset,frame:this.at(t+offset)})).filter(v=>v.frame&&Math.abs(v.frame.t-t-v.offset)<.25).map(v=>({offset:v.offset,t:v.frame.t,bands:v.frame.bands.slice(),groove:{...v.frame.groove},section:{...v.frame.section}}));}
 static route(label,requested,settings){if(label==='mic')return 'live';if(settings.suppressLocalAudioPlayback!==true)return 'live';if(label==='device'&&settings.restrictOwnAudio!==true)return 'unsafe';return requested?'buffer':'monitor';}
}
root.SplatAudioTimeline=AudioTimeline;if(typeof module!=='undefined')module.exports=AudioTimeline;
})(globalThis);
