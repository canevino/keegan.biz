/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runIntegratedAsciiChecks(effect,api){
 const ids=['ascii','latin','ukrainian','greek','blocks','braille','symbols','emoji'],rows=Array.from({length:8},(_,r)=>Float32Array.from({length:16},(_,i)=>i===0?0:(i/15)**(1+r/10)*.65));
 let checks=0;const check=(x,m='assertion')=>{checks++;if(!x)throw Error(m);};
 check(rows.every(api.validRow));
 check(!api.validRow(Float32Array.from({length:16},(_,i)=>.001+i*.04)),'nonblank ramp accepted');
 check(rows.every(r=>r[0]===0),'fixture must have exact blank');
 const r0=effect.indexOf('function run(name'),r1=effect.indexOf('let asciiStudyFailed',r0),h1=effect.indexOf('let inkCutoutFailed',r1);
 if(r0<0||r1<r0||h1<r1)throw Error('Effect entry not present');
 const extracted=effect.slice(r0,h1);
 const make=(options={})=>new Function('ids','asciiCoverage','options',`
   const programs={},events=[],vs={},glyphs={glyphs:true},w=960,h=720,vao={},asciiToneFS='tone',asciiReplaceFS='legacy';
   let current=null,lost=!!options.lost,error=0;
   const console={warn:()=>events.push(['warn'])};
   const U=(p,k)=>k,asciiStudyStyleRow=id=>ids.indexOf(id);
   const link=(v,f)=>{events.push(['compile',f]);if(f==='tone'&&options.compileFailure||f==='legacy'&&options.legacyFailure)throw Error('compile fixture');return f;};
   const gl={NO_ERROR:0,FRAMEBUFFER:1,TEXTURE0:10,TEXTURE_2D:2,TRIANGLES:4,
    isContextLost:()=>lost,getError:()=>{const x=error;error=0;return x;},
    bindFramebuffer:()=>{},viewport:()=>{},useProgram:p=>{current=p;events.push(['program',p]);},bindVertexArray:()=>{},activeTexture:()=>{},bindTexture:(type,tex)=>events.push(['tex',current,tex]),
    uniform1i:(k,v)=>events.push(['1i',current,k,v]),uniform1fv:(k,v)=>events.push(['1fv',current,k,v]),uniform2fv:(k,v)=>events.push(['2fv',current,k,v]),uniform3fv:(k,v)=>events.push(['3fv',current,k,v]),uniform2f:(k,...v)=>events.push(['2f',current,k,v]),uniform1f:(k,v)=>events.push(['1f',current,k,v]),
    drawArrays:()=>{events.push(['draw',current]);if(current==='tone'&&options.drawThrows)throw Error('draw fixture');if(current==='tone'&&options.drawError)error=1282;if(current==='tone'&&options.loseDuringDraw)lost=true;}
   };
   ${extracted}
   return {events,renderAsciiStudy,asciiStudyAvailable};
 `)(ids,options.coverage??rows,options);
 const a=make(),source={},mask={},bg=[.1,.4,.7];
 for(let i=0;i<8;i++){
  const start=a.events.length;check(a.renderAsciiStudy(source,mask,.8,ids[i],bg));const e=a.events.slice(start);
  check(e.some(x=>x[0]==='1fv'&&x[1]==='tone'&&x[2]==='glyphCoverage[0]'&&x[3]===rows[i]),'missing actual uniform1fv dispatch');
  check(e.some(x=>x[0]==='1i'&&x[2]==='glyphRow'&&x[3]===i),'wrong style');
  check(e.some(x=>x[0]==='3fv'&&x[2]==='previewBg'&&x[3]===bg),'wrong background');
  check(e.some(x=>x[0]==='tex'&&x[2]===source)&&e.some(x=>x[0]==='tex'&&x[2]===mask),'wrong source textures');
  check(e.filter(x=>x[0]==='draw').length===1&&e.at(-1)[1]==='tone','new effect not dispatched');
 }
 check(a.events.filter(e=>e[0]==='compile').length===1);
 for(const bad of [NaN,-1,Infinity,0])check(!a.renderAsciiStudy(source,mask,bad,'ascii'));
 check(!a.renderAsciiStudy(source,mask,1,'missing'));check(!a.renderAsciiStudy(null,mask,1,'ascii'));check(!a.renderAsciiStudy(source,null,1,'ascii'));
 const b=make({coverage:rows.map((v,i)=>i===4?null:v)});check(b.renderAsciiStudy(source,mask,1,'blocks'));check(b.events.at(-1)[1]==='legacy');check(b.renderAsciiStudy(source,mask,1,'ascii'));check(b.events.at(-1)[1]==='tone');
 for(const failure of ['compileFailure','drawThrows','drawError']){
  const f=make({[failure]:true});check(f.renderAsciiStudy(source,mask,1,'ascii'));check(f.events.at(-1)[1]==='legacy');check(f.events.filter(e=>e[0]==='draw'&&e[1]==='legacy').length===1);
  check(f.renderAsciiStudy(source,mask,1,'latin'));check(f.events.filter(e=>e[0]==='compile'&&e[1]==='tone').length===1);check(f.asciiStudyAvailable());
 }
 const lost=make({lost:true});check(!lost.renderAsciiStudy(source,mask,1));check(!lost.events.some(e=>e[0]==='draw'));
 const during=make({loseDuringDraw:true});check(!during.renderAsciiStudy(source,mask,1));check(!during.events.some(e=>e[0]==='draw'&&e[1]==='legacy'));check(!during.renderAsciiStudy(source,mask,1));
 const both=make({compileFailure:true,legacyFailure:true});check(!both.renderAsciiStudy(source,mask,1));check(!both.asciiStudyAvailable());check(!both.events.some(e=>e[0]==='draw'));
 return {checks,styles:ids.length,fallbackScenarios:6,proof:'actual run/renderAsciiStudy JS mocked GL; not real shaders'};
}
