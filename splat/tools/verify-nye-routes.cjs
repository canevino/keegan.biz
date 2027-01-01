// SPDX-License-Identifier: AGPL-3.0-only
// Run with a local server at the repository root and Playwright installed.
// Synthetic time and the silent audio response only apply to this browser test.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:4391/splat/');
const wait=60000;

async function check(browser,{nye,safe,live=false}){
 const url=new URL(nye?'/splat/nye':'/splat',base);
 if(safe)url.searchParams.set('safe','1');
 url.searchParams.set('renderLoad','reduced');
 const page=await browser.newPage({timezoneId:'UTC',viewport:{width:safe?390:840,height:600}});
 page.setDefaultTimeout(wait);
 const errors=[],requests=new Set();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>requests.add(new URL(r.url()).pathname));
 page.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,180))});
 page.on('response',r=>{if(r.status()>=400&&!r.url().includes('__clock_probe_'))errors.push(r.status()+' '+r.url())});
 // The regular route runs right across midnight. Manual NYE runs are
 // outside the reservation. For automatic entry, begin during the countdown.
 const epoch=Date.parse(nye?(live?'2026-12-31T23:59:12Z':'2026-12-31T18:00:00Z'):'2026-12-31T23:59:56Z');
 const start=Date.now();
 await page.addInitScript(offset=>{
  const now=Date.now;
  Date.now=()=>now()+offset;
 },epoch-start);
 await page.route('**/__clock_probe_*',r=>r.fulfill({status:404,headers:{age:'0',date:new Date(epoch+Date.now()-start).toUTCString()}}));
 await page.route('**/festival/midnight.mp3',r=>r.fulfill({status:204}));
 try{
  console.log('Testing',url.href,live?'automatic':'');
  await page.goto(url.href);
  const path=nye?'/splat/nye/':'/splat/';
  assert.equal(new URL(page.url()).pathname,path);
  assert.equal(await page.evaluate(()=>new URL('.',document.baseURI).href),base.href);
  if(safe){
   await page.waitForSelector('#view[data-compatible-material]');
   const full=new URL(await page.locator('#compatibleControls a').getAttribute('href'));
   assert.equal(full.pathname,path);
   assert.equal(full.searchParams.has('safe'),false);
  }else{
   await page.waitForSelector('#musicPanel:not([hidden]) #watchOnly');
   await page.waitForSelector('#audioFile:enabled',{state:'attached'});
   assert(requests.has('/splat/festival/materials.mjs'));
   assert(await page.locator('#deviceAudio').isEnabled());
   const hrefs=await page.locator('a[href*="safe=1"]').evaluateAll(links=>links.map(a=>new URL(a.href).pathname));
   assert.deepEqual(hrefs,[path,path]);
   if(!nye||live){
    await page.locator('#watchOnly').click();
    await page.waitForSelector('#playToggle:enabled');
    await page.waitForSelector('#loading',{state:'hidden'});
   }
  }
  if(nye){
   assert(requests.has('/splat/festival/player.mjs'));
   const button=page.locator('#rehearse');
   if(!live){
    await button.click();
    await page.waitForSelector('#skipToYear');
    await page.waitForSelector('#stage canvas[data-phase]');
    await page.locator('#skipToYear').click();
    await page.waitForSelector('#stage canvas[data-phase="year"]');
   }else{
    await page.waitForSelector('#stage canvas[data-phase="countdown"]');
    assert(await page.locator('#skipToYear').isHidden());
    await page.waitForSelector('#stage canvas[data-phase="year"]');
   }
   assert([...requests].some(p=>p.startsWith('/splat/__clock_probe_')));
   assert(await page.locator('body.festival-playing').count());
   await page.locator('#festivalExit').click();
   assert.equal(await page.locator('body.festival-playing').count(),0);
   assert(await button.isEnabled());
  }else{
   // Also cross the boundary with the renderer ready, even on slow GPUs.
   await page.evaluate(()=>{
    const t=performance.now(),midnight=Date.parse('2027-01-01T00:00:00Z');
    Date.now=()=>midnight-2500+Math.floor(performance.now()-t);
   });
   await page.waitForFunction(()=>Date.now()>Date.parse('2027-01-01T00:00:01Z'));
   assert.equal(await page.locator('#festivalControls,#nyeTiming,#rehearse,body.festival-playing').count(),0);
   assert.deepEqual([...requests].filter(p=>/clock_probe_|nye-clock-test|festival\/(player\.mjs|midnight\.mp3|sequence\.mjs)/.test(p)),[]);
  }
  assert.deepEqual([...requests].filter(p=>p.startsWith('/splat/nye/')&&p!=='/splat/nye/'),[]);
  assert.deepEqual(errors,[]);
  console.log('Passed',path,safe?'lightweight':'full',nye?(live?'countdown and midnight':'manual show and exit'):'uninterrupted through midnight');
 }catch(e){
  console.error(errors,await page.evaluate(()=>[document.body.innerText.slice(0,450),document.querySelector('#nyeTiming')?.textContent,document.querySelector('#loadText')?.textContent]));
  throw e;
 }finally{await page.close()}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']});
 try{
  for(const safe of [false,true]){
   await check(browser,{nye:false,safe});
   await check(browser,{nye:true,safe});
  }
  for(const safe of [false,true])await check(browser,{nye:true,safe,live:true});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
