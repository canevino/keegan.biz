/* Review-only worker preflight; no production imports. */
const cleanObjectRegistrations=Object.freeze({
 11:{name:'soccer-ball.spz',count:198265},
 12:{name:'gira-can.spz',count:134403},
 13:{name:'cheese-v4.spz',count:62082},
 14:{name:'sponge-v13.spz',count:71038},
 15:{name:'gansett-v10.spz',count:110790,pin:'36805b20e160'},
 16:{name:'guinness-v02.spz',count:74582,pin:'b68003750930'}
});
function preflightUniqueFiles(files){
 if(!Array.isArray(files)||!files.length)throw Error('No geometry files');
 const groups=new Set(),names=new Set();
 let total=0;
 for(const f of files){
  if(!f||typeof f.file!=='string'||!Number.isInteger(f.group)||f.group<0||f.group>16||f.group===10||!Number.isSafeInteger(f.count)||f.count<=0)throw Error('Invalid geometry entry');
  const [path,q='']=f.file.split('?'),name=path.split('/').pop();
  if(!/^[A-Za-z0-9_-]+\.spz$/.test(name)||names.has(name))throw Error('Duplicate or invalid geometry file');
  names.add(name);
  if(f.group>=11){
   const spec=cleanObjectRegistrations[f.group];
   if(!spec||groups.has(f.group)||name!==spec.name||f.count!==spec.count||f.head||f.additive||f.windowBacking||f.normalFile||f.layers?.length)throw Error('Wrong object file/flags/count/group: '+name);
   if(spec.pin&&q!=='v='+spec.pin)throw Error('Clean can cache identity mismatch');
   groups.add(f.group);
  }else if(Object.values(cleanObjectRegistrations).some(spec=>spec.name===name))throw Error('Object masquerading as room or head');
  total+=f.count*(f.head?2:1);
  if(!Number.isSafeInteger(total)||total>=0x1000000)throw Error('Point index exceeds 24-bit address range');
 }
 if(groups.has(15)!==groups.has(16))throw Error('Incomplete clean-can pair');
 if(groups.has(15)&&![11,12,13,14].every(g=>groups.has(g)))throw Error('Integrated object set incomplete');
 return {groups,total};
}
function preflightUniqueSort(m,loaded){
 if(!loaded||!Number.isSafeInteger(m.budget)||m.budget<0||m.budget>loaded.total)throw Error('Invalid sort budget or geometry not loaded');
 const slots=new Set();
 for(const s of m.objects||[]){
  if(!Number.isFinite(s.opacity)||s.opacity<0||s.opacity>1)throw Error('Invalid object opacity');
  if(s.opacity<=.002)continue;
  if(!Number.isInteger(s.slot)||s.slot<9||s.slot>12||slots.has(s.slot)||!loaded.groups.has(s.group))throw Error('Unknown or duplicate active object slot/group');
  slots.add(s.slot);
 }
}
