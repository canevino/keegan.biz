/* SPDX-License-Identifier: AGPL-3.0-only */
// Only the ordinary public full player may use this workload control.
// The default is byte-for-byte equivalent to the platform defaults.
export function rootRenderProfile({windows=false,mac=false,mode='auto',eligible=true}={}){
 if(!eligible)return null;
 if(mode==='reduced')return {mode:'reduced',ceiling:320000,scale:.36,maxScale:.42,cap:768};
 if(mac)return {mode:'auto',ceiling:920000,scale:.55,maxScale:.72,cap:1440};
 return {mode:'auto',ceiling:windows?640000:1200000,scale:windows?.48:.63,maxScale:.80,cap:windows?1120:1600};
}
export function rootRenderCap(profile,actualMax){
 const gpu=Number.isFinite(actualMax)&&actualMax>0?actualMax:1600;
 return Math.min(profile?.cap??1600,gpu);
}

// The older explicit lower-room test link maps to real Reduced workload unless
// the new explicit selector says otherwise. Do not reinterpret fine-room links.
export function renderLoadMode(params){
 const values=params.getAll('renderLoad');
 if(values.length)return values.length===1&&values[0]==='reduced'?'reduced':'auto';
 return params.getAll('nyeFineRoom').length===1&&params.get('nyeFineRoom')==='0'?'reduced':'auto';
}
export function setRenderLoadMode(mode,href=location.href){
 const url=new URL(href);url.searchParams.set('renderLoad',mode==='reduced'?'reduced':'auto');return url.href;
}
// Shared low-load long-edge ceiling. Preserve aspect and the host's valid
// minimum viewport whenever the default canvas itself meets that minimum.
export function nyeRenderSize(width,height,mode='auto'){
 const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1),long=Math.max(w,h),automatic=Math.min(long,1120);
 const reduced=rootRenderProfile({mode:'reduced'}).cap;
 const cap=mode==='reduced'?Math.min(automatic,Math.max(reduced,Math.ceil(285*long/w),Math.ceil(220*long/h))):automatic;
 const scale=cap/long;return [Math.round(w*scale),Math.round(h*scale)];
}
