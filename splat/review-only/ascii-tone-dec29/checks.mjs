/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runChecks(api,make,source){
 const {measureAsciiAtlasCoverage:measure,selectCalibratedGlyph:select,validRow,reconstructInk}=api;
 let checked=0;const check=(x,m)=>{checked++;if(!x)throw Error(m||'Check failed');};
 // Draw eight deterministic synthetic font-row opacity fixtures, including irregular/nonlinear density steps.
 const w=800,h=320,rgba=new Uint8ClampedArray(w*h*4);
 for(let row=0;row<8;row++)for(let i=0;i<16;i++){
  const fraction=(.22+row*.06)*Math.pow(i/15,.75+row*.15),n=Math.round(fraction*1600);
  for(let p=0;p<n;p++)rgba[((row*40+Math.floor(p/40))*w+i*40+p%40)*4+3]=255;
 }
 const rows=measure(rgba,w,h);check(rows.length===8);check(rows.every(validRow));
 check(measure(rgba,799,h)===null);check(measure([],w,h)===null);check(measure(rgba.subarray(1),w,h)===null);
 const invalid=new Uint8Array(rgba.length);check(measure(invalid,w,h).every(x=>x===null));
 let oldError=0,newError=0,better=0,probes=0;
 for(const row of rows){
  const max=Math.max(...row);let prev=-1;
  for(let j=0;j<=1000;j++){
   const peak=j/1000,id=select(row,peak),target=peak*max;
   const old=row[Math.round(peak*15)]*peak;
   const current=row[id],e=Math.abs(current-target),legacy=Math.abs(old-target);
   oldError+=legacy;newError+=e;better+=e<legacy-1e-7?1:0;probes++;
   check(id>=0&&id<16);check(e<=Math.min(...row.map(v=>Math.abs(v-target)))+1e-6,'nearest density');
   check(current>=prev-1e-6,'nonmonotonic tone');prev=current;
  }
  check(select(row,0)===0);check(select(row,1)===15);
 }
 check(newError<oldError*.25,'no meaningful calibrated tone improvement');
 for(const bad of [NaN,Infinity,-1,1.5,null,'0.5'])check(select(rows[0],bad)===-1);
 check(select(new Float32Array(16).fill(.5),.3)===-1);
 check(select([0,1],.5)===-1);check(select(null,.5)===-1);
 // Hue and partial-volume handling. Fine thin edge otherwise missed by cell samples.
 for(const f of [.001,.03,.1,.5,1])for(const c of [[.18,.12,.03],[0,.16,.62],[.8,.8,.8],[0,0,0]]){
  const edge=reconstructInk([0,0,0],0,c.map(v=>v*f),f);
  if(f>.0001)check(edge.color.every((v,i)=>Math.abs(v-c[i])<1e-9));
  check(edge.hue.every(v=>v>=0&&v<=1));
  const full=reconstructInk(c.map(v=>v*4),4,c,f);check(full.color.every((v,i)=>Math.abs(v-c[i])<1e-9));
 }
 check(reconstructInk([10,1,1],2,[0,0,0],0)===null);
 check(reconstructInk([0,0,0],NaN,[0,0,0],0)===null);
 const candidate=make(source),before=source.slice(source.indexOf('const asciiReplaceFS='),source.indexOf('// Block matching:'));
 check(candidate.includes(before),'legacy shader altered');
 check(candidate.includes("const asciiToneFS=header+"));
 check(candidate.includes("'glyphCoverage[0]':calibrated"));
 const originalTail=source.slice(source.indexOf('let inkCutoutFailed'));
 check(candidate.endsWith(originalTail),'other renderers changed');
 let threw=false;try{make(source.replace('uniform float asciiAmount,cellPx;','uniform float newAmount,cellPx;'));}catch{threw=true;}check(threw,'changed anchor not rejected');
 // Exercise actual patched renderAsciiStudy handler, real style row ids are extracted; GL compile and draw are modeled.
 const handler=candidate.slice(candidate.indexOf('let asciiStudyFailed=false'),candidate.indexOf('let inkCutoutFailed'));
 const ids=['ascii','latin','ukrainian','greek','blocks','braille','symbols','emoji'];
 check(source.includes("const charsets=[['ascii'"));check(ids.every(id=>source.includes("['"+id+"'")));
 const instantiate=(coverage,failTone=false,failLegacy=false)=>new Function('asciiCoverage','ids','failTone','failLegacy',`
   const programs={},events=[],vs={},glyphs={},w=960,h=720,asciiToneFS='tone',asciiReplaceFS='legacy';
   const console={warn:()=>events.push(['warn'])},asciiStudyStyleRow=id=>ids.indexOf(id);
   const link=(v,f)=>{events.push(['compile',f]);if(f==='tone'&&failTone||f==='legacy'&&failLegacy)throw Error('fixture');return f;};
   const run=(name,tex,out,size,values,textures)=>events.push(['draw',name,values,textures]);
   ${handler}
   return {renderAsciiStudy,asciiStudyAvailable,events};
 `)(coverage,ids,failTone,failLegacy);
 const a=instantiate(rows);
 for(let i=0;i<8;i++){const tex={},mask={};check(a.renderAsciiStudy(tex,mask,.8,ids[i],[.1,.5,.2]));const draw=a.events.at(-1);check(draw[1]==='asciiTone'&&draw[2].glyphRow===i&&draw[2]['glyphCoverage[0]']===rows[i]&&draw[3].coverageTex===mask,'bad dispatch');}
 check(a.events.filter(e=>e[0]==='compile').length===1);
 check(!a.renderAsciiStudy({}, {}, NaN));check(!a.renderAsciiStudy({}, {},1,'bogus'));
 const missing=instantiate(rows.map((r,i)=>i===4?null:r));check(missing.renderAsciiStudy({}, {},1,'blocks'));check(missing.events.at(-1)[1]==='asciiStudy');
 check(missing.renderAsciiStudy({}, {},1,'ascii'));check(missing.events.at(-1)[1]==='asciiTone');
 const fallback=instantiate(rows,true);check(fallback.renderAsciiStudy({}, {},1,'ascii'));check(fallback.events.at(-1)[1]==='asciiStudy');
 check(fallback.renderAsciiStudy({}, {},1,'latin'));check(fallback.events.filter(e=>e[0]==='compile'&&e[1]==='tone').length===1);
 const broken=instantiate(rows,true,true);check(!broken.renderAsciiStudy({}, {},1,'ascii'));check(!broken.asciiStudyAvailable());
 return {checked,probes,better,legacyMeanError:oldError/probes,calibratedMeanError:newError/probes,relativeReduction:1-newError/oldError};
}
