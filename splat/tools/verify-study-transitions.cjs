/* SPDX-License-Identifier: AGPL-3.0-only */
// Serve the repo and pass the local /splat/ URL. No camera or user audio.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:640,height:420}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,200))});
  const url=new URL('study-check',process.argv[2]).href;
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><div id="stage"></div>'}));
  await page.goto(url);
  const rows=await page.evaluate(async()=>{
   const {createMaterials}=await import('./festival/materials.mjs');
   const {createStudyTreatmentSelector}=await import('./engine/composition.js');
   const manager=createMaterials(),treatments=createStudyTreatmentSelector(),rows=[];
   const source=document.createElement('canvas'),g=source.getContext('2d');
   source.width=640;source.height=420;g.fillStyle='#304059';g.fillRect(0,0,640,420);
   const layer=document.querySelector('#stage canvas');
   for(let i=0;i<200&&!manager.objects.length;i++)await new Promise(r=>setTimeout(r,25));
   for(const material of manager.objects){
    const plan={material,id:rows.length+1,side:1,studySky:0,age:.2,length:32,progress:.2/32,entry:.6,pressure:.5};
    plan.studyTreatment=treatments.select(material,plan);
    let receipt;
    for(let i=0;i<400&&!receipt;i++){
     receipt=manager.show(plan,source);if(!receipt)await new Promise(r=>setTimeout(r,25));
    }
    if(!receipt)throw Error('Load failed '+material);
    const samples=[];
    for(const age of [.35,1.7,3.6,9,11.5,17,22,26.5,30.3,31.95]){
     plan.progress=(plan.age=age)/32;
     if(age===11.5){plan.age=9.15;manager.hold(plan);plan.age=age;}
     const r=manager.show(plan,source);
     if(!r||!layer.width||layer.style.display!=='block')throw Error('Lost '+material+' at '+age);
     const bytes=layer.getContext('2d').getImageData(0,0,640,420).data;
     let alpha=0,bright=0;for(let j=0;j<bytes.length;j+=4){
      alpha+=bytes[j+3];if(Math.max(bytes[j],bytes[j+1],bytes[j+2])>48)bright++;
     }
     samples.push([alpha/(255*640*420),bright]);
    }
    manager.retire(plan);
    if(manager.show(plan,source)||manager.coverage)throw Error('Retired study reappeared');
    rows.push({material,samples});
   }
   return rows;
  });
  assert.equal(rows.length,19);assert.deepEqual(errors,[]);
  for(const {material,samples:s} of rows){
   console.log(material,s.map(([a,n])=>a===1?n:a.toFixed(3)).join(' '));
   assert(s[0][0]<.02&&s[0][0]<s[1][0]&&s[1][0]<s[2][0]&&s[2][0]===1);
   assert(s.slice(2,-2).every(([a,n])=>a===1&&n>80));
   assert(s.at(-1)[0]<.01&&s.at(-1)[0]<s.at(-2)[0]&&s.at(-2)[0]<1);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
