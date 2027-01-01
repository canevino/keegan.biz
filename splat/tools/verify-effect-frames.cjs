/* SPDX-License-Identifier: AGPL-3.0-only */
// Run against a local server. Render each post-processing pass on the same
// room scan. Allow history to accumulate for glyphs and motion estimation.
const {chromium}=require('playwright'),fs=require('node:fs');
// Let the production director nominate effects without a forced ID. Use a
// moving crop of the current room as a reproducible optical flow input.
// Freeze the camera and advance the post clock in 200 ms steps. Compare a
// completed hold with the same frame minus its lead, retaining all supports.
function autoCheck(){
 if(window.ran||!frameCurrent()||sortedSubjects.roomBase<10000||!feature)return;
 window.ran=true;
 try{
  const pal=paletteNow(phase,Number($('color').value)/100);
  const w=cv.width,h=cv.height,ref=gl.createTexture(),fb=gl.createFramebuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget.fb);
  gl.bindTexture(gl.TEXTURE_2D,ref);gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,w,h,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ref,0);
  const read=()=>{
   const a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
   const err=gl.getError();if(err)throw Error('WebGL error '+err);
   return a;
  };
  let stamp=performance.now();
  const results=[],seen=new Set();window.samples=[];
  for(let n=0;n<4600&&seen.size<43;n++){
   glitchFrame(.2,null);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sceneTarget.fb);
   const dx=Math.round(8*Math.sin(n*.27));
   gl.blitFramebuffer(10+dx,0,w-10+dx,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   stamp+=200;audibleFrame={...audibleFrame,time:stamp*.001};
   post(stamp,pal);observeFeature();
   const d=repertoire.diagnostics(),k=d.lead;
   if(d.visible<4||seen.has(k))continue;
   seen.add(k);
   const a=read(),level=fxWeights[k],image=window.saveSamples?cv.toDataURL():null;
   // Ablation only after the rendered hold, never to nominate an effect.
   fxWeights[k]=0;post(stamp,pal);fxWeights[k]=level;
   const b=read();let diff=0,lit=0;
   for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>3)diff++;
    if(a[i]+a[i+1]+a[i+2]>15)lit++;
   }
   const name=effectProfiles[k].name,row=[k,name,diff,level.toFixed(3),lit,n/5];
   results.push(row);console.log('CASE',...row);
   if(window.saveSamples)window.samples.push({name,image,reference:cv.toDataURL(),diff,total:w*h});
  }
  gl.deleteFramebuffer(fb);gl.deleteTexture(ref);window.results=results;
 }catch(e){window.checkError=e.stack;console.error(e.stack);}
}

const auto=process.argv.includes('--auto');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']});
try{
const page=await browser.newPage({viewport:process.env.SAMPLE_FILE?{width:920,height:600}:{width:490,height:340}});
page.on('pageerror',e=>console.log('Error',e.message));page.on('console',m=>{if(m.text().startsWith('CASE')||m.type()==='error'&&!m.text().includes('404'))console.log(m.text().slice(0,300))});
await page.route('**/engine/scene.js?*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require('path').join(__dirname,'../engine/scene.js'),'utf8')
 .replace("publicCloudOpening=true;cloudFirstStarted=true;",'introActive=false;introTime=INTRO_END;openingAge=55;sceneMixer.adopt("room",layouts.room,"auto");sceneState=sceneMixer.update(0);sceneKind="room";sceneMix=sceneState.values;repairSmooth=1;roomArrivalHold=22;')
 .replace('if(introActive)introPresented=true;drawCount++;',auto?'('+autoCheck.toString()+')();if(introActive)introPresented=true;drawCount++;':'if(introActive)introPresented=true;drawCount++;')
 .replace(auto?'// no forced effects':'isolateSubjects(pal);post(now,pal);',`isolateSubjects(pal);post(now,pal);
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
if(auto&&process.env.SAMPLE_FILE)await page.addInitScript(()=>{window.saveSamples=true});
await page.goto(new URL('?renderLoad=reduced',process.argv[2]).href);await page.locator('#watchOnly').click({timeout:50000});
await page.waitForFunction(()=>!!window.results||!!window.checkError,null,{timeout:auto?600000:180000});
const check=await page.evaluate(()=>({error:window.checkError,n:window.results?.length,first:window.results?.slice(0,2).map(r=>r[0])}));
if(check.error||check.n!==43||auto&&check.first.join(',')!=='18,17')throw Error(JSON.stringify(check));
if(auto&&process.env.SAMPLE_FILE)fs.writeFileSync(process.env.SAMPLE_FILE,JSON.stringify(await page.evaluate(()=>window.samples)));
const failed=await page.evaluate(()=>window.results.filter(row=>row[2]===0||row[4]===0));
if(failed.length)throw Error('No visible output for '+JSON.stringify(failed));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
