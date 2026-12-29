/* Review only: not imported by any live route. */
export const CAN_GROUPS=Object.freeze({gira:12,gansett:15,guinness:16});
export const CLEAN_CANS=Object.freeze([
 Object.freeze({file:'gansett-v10.spz',count:110790,bytes:1974470,sha256:'36805b20e160eb4bb4e47eacf02dbd3821636bdd042ebabc58c4af5ec4719f2b',group:15,sourceGroup:12}),
 Object.freeze({file:'guinness-v02.spz',count:74582,bytes:1309072,sha256:'b68003750930151d1d63ae70d3f1b9afafb1fa9966f09216b02e0e60d73076a1',group:16,sourceGroup:12})
]);
export function registerCleanCans(base,manifests){
 if(!Array.isArray(base?.files)||!Array.isArray(manifests)||manifests.length!==2)throw Error('Missing object manifests');
 const expected=['soccer-ball.spz','gira-can.spz','cheese-v4.spz','sponge-v13.spz'];
 if(base.files.length!==4||!expected.every((file,i)=>base.files.filter(f=>f.file===file&&f.group===11+i).length===1))throw Error('Unexpected original object identities');
 const files=base.files.slice();
 for(const spec of CLEAN_CANS){
  const matches=manifests.filter(m=>m?.files?.length===1&&m.files[0]?.file===spec.file);
  if(matches.length!==1)throw Error('Missing or duplicate clean can: '+spec.file);
  const f=matches[0].files[0];
  if(f.group!==spec.sourceGroup||f.count!==spec.count||f.bytes!==spec.bytes||f.sha256!==spec.sha256)throw Error('Clean can provenance mismatch: '+spec.file);
  files.push({...f,group:spec.group});
 }
 if(new Set(files.map(f=>f.group)).size!==6||new Set(files.map(f=>f.file)).size!==6)throw Error('Conflicting object group or file');
 return {...base,files};
}
export function runRegistrationChecks(base,manifests){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=x=>JSON.parse(JSON.stringify(x));
 const before=JSON.stringify([base,manifests]);let checks=0;
 const ok=condition=>{if(!condition)throw Error('Failed registration assertion '+checks);checks++;};
 const result=registerCleanCans(base,manifests);
 ok(result.files.length===6);ok(same(result.files.slice(0,4),base.files));ok(JSON.stringify([base,manifests])===before);
 ok(result.files.reduce((n,f)=>n+f.count,0)===651160);
 for(const spec of CLEAN_CANS){const x=result.files.find(f=>f.file===spec.file);ok(x.group===spec.group);ok(x.count===spec.count);ok(x.sha256===spec.sha256);ok(((x.group|256|512|1024|2048)&255)===x.group);}
 const rejected=(run)=>{try{run();}catch(_){checks++;return;}throw Error('Unexpectedly accepted invalid registration');};
 rejected(()=>registerCleanCans(base,manifests.slice(0,1)));rejected(()=>registerCleanCans(base,[manifests[0],manifests[0]]));
 for(const field of ['group','count','bytes','sha256','file']){const m=clone(manifests);m[0].files[0][field]='invalid';rejected(()=>registerCleanCans(base,m));}
 {const b=clone(base);b.files[1].group=15;rejected(()=>registerCleanCans(b,manifests));}
 {const b=clone(base);b.files.push(b.files[0]);rejected(()=>registerCleanCans(b,manifests));}
 return {checks,groups:result.files.map(f=>f.group),count:result.files.reduce((n,f)=>n+f.count,0)};
}