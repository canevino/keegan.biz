/* SPDX-License-Identifier: AGPL-3.0-only */
// Serve the repository and run node splat/tools/verify-device-audio.cjs http://localhost:3000/splat/
// Actual Web Audio, timers, analysis workers and controls. Synthetic capture and sink selection.
// Use --renderer for a full WebGL run. No microphone, display or physical output is accessed.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2],renderer=process.argv.includes('--renderer'),duration=Number(process.env.LOOKAHEAD||15);
async function test(){
 const args=process.env.EGL_PLATFORM==='surfaceless'?['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader'];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:[...args,'--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:760,height:560}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.text().includes('Audio analysis recovery'))errors.push(m.text())});
  if(!renderer)await page.route('**/launch.mjs*',r=>r.fulfill({contentType:'text/javascript',body:'roomMusic.rendererReady();document.getElementById("musicPanel").hidden=false;'}));
  await page.addInitScript(()=>{
   const media=navigator.mediaDevices;
   const devices=[
    {kind:'audioinput',label:'BlackHole 2ch',deviceId:'cable',groupId:'a'},
    {kind:'audiooutput',label:'BlackHole 2ch',deviceId:'other',groupId:'a'},
    {kind:'audiooutput',label:'Headphones',deviceId:'phones',groupId:'b'}
   ];
   const test=window.probe={mode:'replay',devices,paths:[],sources:[]};
   let sink='';
   Object.defineProperty(AudioContext.prototype,'sinkId',{get:()=>sink});
   AudioContext.prototype.setSinkId=async function(id){test.sink=sink=id};
   media.enumerateDevices=async()=>devices;
   function source(settings){
    const ctx=test.ctx??=new AudioContext(),dest=ctx.createMediaStreamDestination();
    const merger=ctx.createChannelMerger(2);
    for(const [channel,hz] of [100,960].entries()){
     const osc=ctx.createOscillator(),gain=ctx.createGain();
     osc.frequency.value=hz;osc.connect(gain);gain.connect(merger,0,channel);
     for(let i=0;i<240;i++){
      const t=ctx.currentTime+i*.5;
      gain.gain.setValueAtTime(.25,t);gain.gain.linearRampToValueAtTime(.015,t+.12);
     }
     osc.start();test.sources.push(osc);
    }
    merger.connect(dest);test.stream=dest.stream;
    const track=dest.stream.getAudioTracks()[0];
    track.getSettings=()=>settings;
    return dest.stream;
   }
   media.getUserMedia=async opts=>source({deviceId:opts.audio.deviceId?.exact||'mic'});
   media.getDisplayMedia=async opts=>{
    test.options=opts;
    if(test.mode==='deny')throw new DOMException('denied','NotAllowedError');
    const stream=test.mode==='empty'?new MediaStream():source(test.mode==='safe'?{suppressLocalAudioPlayback:true,restrictOwnAudio:true}:{});
    const video=document.createElement('canvas').captureStream(1).getVideoTracks()[0];
    video.getSettings=()=>({displaySurface:test.mode==='tab'?'browser':'monitor'});
    stream.addTrack(video);test.stream=stream;return stream;
   };
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(dest,...rest){
    if(this instanceof DelayNode&&dest instanceof GainNode&&dest.gain.value>0){
     test.paths.push({allEnded:test.stream.getTracks().every(t=>t.readyState==='ended'),sink});
     const split=this.context.createChannelSplitter(2);
     connect.call(this,split);
     test.stereo=[0,1].map(i=>{const a=this.context.createAnalyser();split.connect(a,i);return a;});
    }
    return connect.call(this,dest,...rest);
   };
  });
  await page.goto(url);
  await page.waitForFunction(()=>!document.getElementById('deviceAudio').disabled,null,{timeout:60000});
  const click=id=>page.locator('#'+id).click(),mode=name=>page.evaluate(n=>probe.mode=n,name);
  const read=()=>page.evaluate(()=>({
   source:roomMusic.source,state:roomMusic.buffer.state,delay:roomMusic.lookahead,remaining:roomMusic.buffer.remaining,
   policy:roomMusic.analysis.capturePolicy,engine:roomMusic.analysis.engine,upcoming:roomMusic.forecast.map(f=>f.offset),
   clock:roomMusic.eventClock,transport:roomMusic.visualTransport(),model:document.getElementById('modelSummary').textContent,status:document.getElementById('liveStatus').innerText,
   paths:probe.paths,sink:probe.sink,ended:probe.stream?.getTracks().every(t=>t.readyState==='ended'),
   stereo:probe.stereo?.map(a=>{const data=new Float32Array(1024);a.getFloatFrequencyData(data);return data.indexOf(Math.max(...data))})
  }));
  const until=state=>page.waitForFunction(s=>roomMusic.buffer.state===s,state,{timeout:duration*1000+20000});
  await page.locator('#bufferDuration').selectOption(String(duration));
  if(!process.argv.includes('--models'))await page.locator('#modelAnalysis').uncheck();
  if(!renderer){
   await mode('deny');await click('deviceAudio');assert.match((await read()).status,/denied/);
   await mode('empty');await click('deviceAudio');assert.ok((await read()).ended);assert.match((await read()).status,/No system audio/);
   await mode('replay');await page.locator('#bufferAudio').uncheck();await click('deviceAudio');await until('live');
   assert.equal((await read()).delay,0);await click('stopInput');await page.locator('#bufferAudio').check();
   await mode('tab');await click('tabAudio');await until('live');assert.equal((await read()).policy.route,'live');await click('stopInput');
   await click('micAudio');await until('live');assert.equal((await read()).policy.route,'live');await click('stopInput');
  }
  await mode('replay');await click('deviceAudio');await until('filling');
  const filling=await read();assert.equal(filling.source,'idle');assert.equal(filling.policy.route,'replay');
  assert.equal(filling.delay,duration);assert.equal(filling.paths.length,0);
  await until('ready');assert.equal((await read()).paths.length,0);
  await click('playBuffer');await until('playing');
  await page.waitForFunction(()=>roomMusic.forecast.length>0&&roomMusic.sample().some(v=>v>0),null,{timeout:10000});
  const playing=await read();console.log('Replay',playing.status,playing.upcoming,playing.stereo,playing.model);
  assert.ok(playing.remaining<=duration);
  assert.ok(Math.abs(playing.clock-playing.transport.time)<.1);
  assert.equal(playing.ended,true);assert.equal(playing.paths.length,1);assert.ok(playing.paths[0].allEnded);
  assert.equal(playing.transport.source,'device');assert.ok(playing.stereo[0]>0&&playing.stereo[1]>playing.stereo[0]);
  if(renderer){
   await page.waitForFunction(()=>document.getElementById('loading').hidden&&!document.getElementById('playToggle').disabled);
   await page.keyboard.press('Escape');
   await page.locator('#musicPanel').waitFor({state:'hidden'});
   // The renderer skips performance reports after large frame gaps.
   // Check actual canvas pixels even on software GL.
   await page.waitForFunction(()=>{
    const view=document.getElementById('view'),sample=document.createElement('canvas');
    sample.width=64;sample.height=36;
    const g=sample.getContext('2d');g.drawImage(view,0,0,64,36);
    return g.getImageData(0,0,64,36).data.some((v,i)=>i%4!==3&&v>5);
   },null,{polling:500,timeout:60000});
   assert.equal((await read()).source,'device');
   console.log('Visible scene with device audio');
   const pause=page.locator('#playToggle');
   await pause.press('Space');assert.equal(await pause.getAttribute('aria-pressed'),'false');
   await pause.press('Space');assert.equal(await pause.getAttribute('aria-pressed'),'true');
  }
  await until('idle');assert.equal((await read()).source,'idle');
  if(renderer){
   // A finite replay ending must not strand the viewer on its last image.
   await page.waitForTimeout(800);
   assert.equal(await page.locator('#playToggle').isEnabled(),true);
   assert.equal(await page.locator('#sourceGate').isVisible(),false);
   const before=await page.locator('#view').evaluate(c=>c.toDataURL());
   await page.waitForFunction(before=>document.getElementById('view').toDataURL()!==before,before,{timeout:20000,polling:500});
   console.log('Visuals advanced after replay ended');
  }
  if(!renderer){
   await mode('safe');await click('deviceAudio');await until('filling');
   assert.equal((await read()).policy.route,'buffer');await click('stopInput');assert.ok((await read()).ended);
   await click('deviceSetup > summary');await click('findDevices');
   await page.selectOption('#deviceInput','cable');await page.selectOption('#deviceOutput','phones');
   await click('startDevice');await until('filling');
   const cable=await read();assert.ok(cable.policy.isolated);assert.equal(cable.sink,'phones');
   await until('playing');await page.waitForFunction(()=>roomMusic.forecast.length>0);
   const continuous=await read();console.log('Continuous',continuous.status,continuous.upcoming,continuous.sink);
   assert.equal(continuous.source,'device');assert.equal(continuous.ended,false);
   await page.evaluate(()=>{probe.devices.pop();navigator.mediaDevices.dispatchEvent(new Event('devicechange'));});
   await until('idle');assert.equal((await read()).sink,'');assert.ok((await read()).ended);
  }
  assert.deepEqual(errors,[]);console.log('Device audio browser checks passed');
 }finally{await browser.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
