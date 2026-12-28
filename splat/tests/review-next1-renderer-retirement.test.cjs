const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../review-next1-music.js'),'utf8');
function exact(re){const m=s.match(re);assert.ok(m,`Missing source anchor ${re}`);return m[0];}
const u=exact(/^function updateLocal\(\).*$/m),h=exact(/^function haltForRenderer\(\).*$/m),e=exact(/^audio\.addEventListener\('pause'.*$/m),r=exact(/^function rendererReady\(\).*$/m);
const f=new Function('u','h','e','r','n','idx','input','initialPaused',`const nodes=new Map(),btns=Array.from({length:n},()=>({disabled:false,setAttribute(k,v){this[k]=v}}));function $(id){if(!nodes.has(id))nodes.set(id,{disabled:false,querySelectorAll:()=>btns});return nodes.get(id);}let rendererRetired=false,rendererAvailable=true,index=idx,files=Array.from({length:n},(_,i)=>({name:i+'.wav'})),captureEpoch=0,pendingCapture=null,analysisCancel=null,track=null,inputStream=null;const rendererControls=['tabAudio','deviceAudio','micAudio','audioFile'],handlers={},queue=[];const audio={paused:initialPaused,ended:false,addEventListener:(n,h)=>handlers[n]=h,pause(){if(!this.paused){this.paused=true;queue.push(()=>handlers.pause());}}};function emitTrack(){}function stopStream(){}function resetMeters(){}function suspendMedia(){}function load(){};const api=eval(u+'\\n'+h+'\\n'+e+'\\n'+r+'\\n;({updateLocal,haltForRenderer,rendererReady})');api.rendererReady();api.updateLocal();const snapshot=()=>[rendererAvailable,rendererRetired,...rendererControls.map(x=>$(x).disabled),$('previous').disabled,$('next').disabled,$('clearAudio').disabled,...btns.map(b=>[b.disabled,b['aria-current']])];const before=snapshot();api.haltForRenderer();const immediate=snapshot();api.rendererReady();const afterReady=snapshot();queue.forEach(q=>q());const afterPause=snapshot();api.updateLocal();return {before,immediate,afterReady,afterPause,refreshed:snapshot(),queued:queue.length}`);
let scenarios=0,checks=0;const check=x=>{checks++;assert.ok(x)};
for(let n=0;n<9;n++)for(let idx=-1;idx<n;idx++)for(const paused of [false,true])for(const input of ['files','mic','device','tab']){
 const a=f(u,h,e,r,n,idx,input,paused);scenarios++;
 check(a.before[0]===true&&a.before[1]===false&&a.before.slice(2,6).every(x=>!x));
 check(a.before[6]===(idx<=0)&&a.before[7]===(idx<0||idx>=n-1));
 check(a.before[8]===(idx<0)&&a.before.slice(9).every((b,i)=>!b[0]&&b[1]===String(i===idx)));
 for(const stage of ['immediate','afterReady','afterPause','refreshed']){const b=a[stage];check(b[0]===false&&b[1]===true&&b.slice(2,8).every(Boolean));check(b[8]===a.before[8]);check(b.slice(9).every((x,i)=>x[0]&&x[1]===String(i===idx)));}
 check(a.queued===Number(!paused));
}
console.log(`PASS: ${checks} checks across ${scenarios} scenarios (mocked renderer retirement, immediate and delayed pause).`);
