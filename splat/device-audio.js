/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * SPDX-License-Identifier: AGPL-3.0-only */
(function(root){
'use strict';
// Desktop sharing can leave both the original app and Splat in the mix.
// Only an isolated route can be monitored continuously. For other shares,
// keep the last delay window silent until every capture track has stopped.
function plan(policy,requested){
 if(!requested||policy.route==='buffer')return policy;
 return {...policy,route:'replay',reason:'Pause your music, then play the buffer. Sharing stops before playback.'};
}

// Only offer identifiable virtual inputs, never a microphone or a moving
// system default. The latter might follow the user onto the cable itself.
const cableName=/\b(?:BlackHole|VB[- ]Audio|CABLE(?:-[A-D])? (?:Input|Output)|Soundflower|Loopback Audio)\b/i;
function choices(devices){
 const named=devices.filter(d=>d.label&&d.deviceId&&!['default','communications'].includes(d.deviceId));
 return {
  inputs:named.filter(d=>d.kind==='audioinput'&&cableName.test(d.label)),
  outputs:named.filter(d=>d.kind==='audiooutput'&&!cableName.test(d.label))
 };
}
function pair(devices,inputId,outputId){
 const {inputs,outputs}=choices(devices);
 const input=inputs.find(d=>d.deviceId===inputId),output=outputs.find(d=>d.deviceId===outputId);
 if(!input||!output||inputId===outputId||input.groupId&&input.groupId===output.groupId)
  throw Error('Choose a virtual cable and a separate speaker or headphones. Refresh the device list if needed.');
 return {inputId,outputId};
}
function create(){
 const media=navigator.mediaDevices,by=id=>document.getElementById(id);
 const find=by('findDevices'),start=by('startDevice'),input=by('deviceInput'),output=by('deviceOutput'),status=by('deviceStatus');
 let release=null,scanning=false,retired=false;
 function update(){
  start.disabled=retired||scanning||!input.value||!output.value||!!release;
 }
 function populate(el,options,placeholder){
  const previous=el.value;
  el.replaceChildren(new Option(placeholder,''),...options.map(d=>new Option(d.label,d.deviceId)));
  el.value=options.some(d=>d.deviceId===previous)?previous:'';
 }
 async function scan(){
  if(scanning||retired)return;
  scanning=true;find.disabled=true;update();
  try{
   if(!media?.enumerateDevices||!media.getUserMedia||!window.AudioContext?.prototype.setSinkId)
    throw Error('Use desktop Chrome over HTTPS to choose a separate output.');
   let devices=await media.enumerateDevices();
   if(!devices.some(d=>d.kind==='audioinput'&&d.label)){
    status.textContent='Allow microphone access to list device names.';
    const permission=await media.getUserMedia({audio:true});
    try{devices=await media.enumerateDevices();}
    finally{permission.getTracks().forEach(t=>t.stop());}
   }
   if(retired)return;
   const {inputs,outputs}=choices(devices);
   populate(input,inputs,'Choose a virtual cable');
   populate(output,outputs,'Choose headphones or speakers');
   by('deviceChoices').hidden=!inputs.length||!outputs.length;
   status.textContent=!inputs.length?'No virtual cable found. Install BlackHole 2ch or VB-CABLE, then refresh.':!outputs.length?'Connect speakers or headphones and refresh.':'Choose where Splat should play your delayed music.';
  }catch(e){status.textContent=e.name==='NotAllowedError'?'Allow microphone access in Chrome to list audio devices.':e.message;}
  finally{scanning=false;find.disabled=retired;update();}
 }
 async function request(){
  const route=pair(await media.enumerateDevices(),input.value,output.value);
  const stream=await media.getUserMedia({audio:{deviceId:{exact:route.inputId},channelCount:{ideal:2},echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  if(stream.getAudioTracks()[0]?.getSettings().deviceId!==route.inputId){
   stream.getTracks().forEach(t=>t.stop());
   throw Error('Chrome did not open the selected virtual cable.');
  }
  return {stream,route};
 }
 // Sink changes are asynchronous. Queue restoration behind any in-flight
 // selection, including when Stop is pressed while Chrome is switching.
 let pending=Promise.resolve();
 function setSink(ctx,id){
  const change=pending.then(()=>ctx.setSinkId(id));
  pending=change.catch(()=>{});
  return change;
 }
 async function routeTo(ctx,route,lost){
  const {inputId,outputId}=route;
  const changed=async()=>{
   try{
    if(ctx.sinkId!==outputId)throw Error();
    pair(await media.enumerateDevices(),inputId,outputId);
   }catch{if(release===dispose)lost();}
  };
  const dispose=()=>{
   media.removeEventListener('devicechange',changed);
   ctx.removeEventListener('sinkchange',changed);
   release=null;update();
   setSink(ctx,'').catch(()=>{status.textContent='Could not restore the default output. Reload to reset audio.';});
  };
  release=dispose;update();
  await setSink(ctx,outputId);
  if(release!==dispose)return;
  if(ctx.sinkId!==outputId)throw Error('Could not select that playback device.');
  media.addEventListener('devicechange',changed);
  ctx.addEventListener('sinkchange',changed);
  await changed();
 }
 find.onclick=scan;input.onchange=output.onchange=update;
 return {request,routeTo,disconnect(){release?.();},ready(){find.disabled=false;update();},
  retire(){retired=true;release?.();find.disabled=true;update();}};
}
const api={plan,choices,pair,create};
if(typeof module!=='undefined')module.exports=api;else root.SplatDeviceAudio=api;
})(globalThis);
