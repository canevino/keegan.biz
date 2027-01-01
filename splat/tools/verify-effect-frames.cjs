/* SPDX-License-Identifier: AGPL-3.0-only */
// Run against a local server. Render each post-processing pass on the same
// room scan. Allow history to accumulate for glyphs and motion estimation.
const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']});
try{
const page=await browser.newPage({viewport:{width:490,height:340}});
page.on('pageerror',e=>console.log('Error',e.message));page.on('console',m=>{if(m.text().startsWith('CASE')||m.type()==='error'&&!m.text().includes('404'))console.log(m.text().slice(0,300))});
await page.route('**/engine/scene.js?*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require('path').join(__dirname,'../engine/scene.js'),'utf8')
 .replace("publicCloudOpening=true;cloudFirstStarted=true;",'introActive=false;introTime=INTRO_END;openingAge=55;sceneMixer.adopt("room",layouts.room,"auto");sceneState=sceneMixer.update(0);sceneKind="room";sceneMix=sceneState.values;repairSmooth=1;roomArrivalHold=22;')
 .replace('isolateSubjects(pal);post(now,pal);',`isolateSubjects(pal);post(now,pal);
 if(!window.ran&&sortedSubjects.roomBase>10000){
  window.ran=true;const results=[];gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  let stamp=now;function pixels(i){fxWeights.fill(0);if(i>=0)fxWeights[i]=effectProfiles[i].max;
   if(i===8||i===17){
    for(let n=0;n<26;n++){
     if(i===17)fxWeights[1]=.65*(1-n/26);
     post(stamp+=190,pal);
    }
    fxWeights[1]=0;
   }
   post(stamp+=33,pal);const a=new Uint8Array(cv.width*cv.height*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
   const e=gl.getError();if(e!==0)throw Error('effect '+i+' error '+e);
   return a;
  }
  const ref=pixels(-1);
  for(let i=0;i<43;i++){
   pixels(-1);const a=pixels(i);let sum=0,count=0,lit=0;
   for(let j=0;j<a.length;j+=4){const d=Math.abs(a[j]-ref[j])+Math.abs(a[j+1]-ref[j+1])+Math.abs(a[j+2]-ref[j+2]);if(d>3)count++;sum+=d;if(a[j]+a[j+1]+a[j+2]>15)lit++;}
   const row=[i,effectProfiles[i].name,count,(sum/a.length).toFixed(3),lit];results.push(row);console.log('CASE',...row);
  }
  window.results=results;pixels(-1);
 }`)
}));
await page.goto(new URL('?renderLoad=reduced',process.argv[2]).href);await page.locator('#watchOnly').click({timeout:50000});
await page.waitForFunction(()=>window.results?.length===43,null,{timeout:180000});
const failed=await page.evaluate(()=>window.results.filter(row=>row[2]===0||row[4]===0));
if(failed.length)throw Error('No visible output for '+JSON.stringify(failed));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
