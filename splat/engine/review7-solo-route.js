/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export const soloRoutes=Object.freeze([
  Object.freeze({slug:'facej',subject:'head',label:'Face J',file:'maverick-head.spz',group:0}),
  Object.freeze({slug:'facek',placeholderFor:'facej',subject:'head',label:'Face K',file:'maverick-head.spz',group:0}),
  Object.freeze({slug:'facei',placeholderFor:'facej',subject:'head',label:'Face I',file:'maverick-head.spz',group:0}),
  Object.freeze({slug:'ball',subject:'ball',label:'Soccer ball',file:'soccer-ball.spz',group:11}),
  Object.freeze({slug:'gira',subject:'can',label:'Gira can',file:'gira-can.spz',group:12}),
  Object.freeze({slug:'guinness',placeholderFor:'gira',subject:'can',label:'Guinness',file:'gira-can.spz',group:12}),
  Object.freeze({slug:'gansett',placeholderFor:'gira',subject:'can',label:'Gansett',file:'gira-can.spz',group:12}),
  Object.freeze({slug:'cheese',subject:'cheese',label:'Cheese',file:'cheese-v4.spz',group:13}),
  Object.freeze({slug:'sponge',subject:'sponge',label:'SpongeBob',file:'sponge-v13.spz',group:14})
]);
export function selectSoloRoute(path) {
  const match=/^\/splat\/([a-z]+)(?:\/index\.html|\/)?$/.exec(path);
  return match?soloRoutes.find(r=>r.slug===match[1])??null:null;
}
export function soloFiles(route,manifest) {
  const files=manifest.files.filter(f=>f.group===route.group&&f.file===route.file);
  if(files.length!==1)throw Error('Configured solo scan unavailable: '+route.label);
  return files.map(f=>route.group===0?{...f,head:true}:f);
}
export function soloTestSteps(route,category,choose) {
  return choose(category,route.subject).filter(step=>
    step.scene==='head'&&!step.passage&&!step.layerAudit&&
    (route.group===0?!step.object:step.object===route.subject+'-portrait')
  );
}
export function soloObjectOptions(route,o) {
  if(!route)return o;
  if(route.group===0)return {...o,auto:false,allowed:false,forced:null,plan:null};
  // A single continuously held prop, including any manual/free-run state.
  // Object-shape abstraction can recede to this same intact scan, never another asset.
  return {...o,headShape:o.inspect||o.reduced?o.headShape:0,slotId:route.slug,auto:false,allowed:true,forced:route.subject+'-portrait',progress:.5,prime:true,pose:o.pose||{offset:[0,0,0]}};
}
export function soloObjectFrame(route,frame,o) {
  if(!route||!route.group||o.inspect||o.reduced)return frame;
  const p=o.plan?.family==='cloud'?o.plan.progress:0;
  const manual=Number.isFinite(o.dissolve)?Math.max(0,Math.min(1,o.dissolve)):0;
  const entry=Number.isFinite(o.entryProgress)?Math.max(0,Math.min(1,o.entryProgress)):1;
  const cloud=Math.max(manual,Math.sin(Math.PI*p)**2*.87,(1-entry*entry*(3-2*entry))*.82);
  return {...frame,slots:frame.slots.map(s=>s.group===route.group&&s.opacity>0?{...s,cloud}:s)};
}
