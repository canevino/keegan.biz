/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function makeCandidate(source){
 const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Source anchor changed: '+a.slice(0,90));return s.replace(a,b)};
 const a=source.indexOf('const asciiReplaceFS=header+'),b=source.indexOf('// Block matching:',a);
 if(a<0||b<a)throw Error('Source shader missing');
 const legacy=source.slice(a,b);
 let tone=once(legacy,'const asciiReplaceFS','const asciiToneFS');
 tone=once(tone,'uniform float asciiAmount,cellPx;','uniform float asciiAmount,cellPx;uniform float glyphCoverage[16];');
 tone=once(tone,` float coverage=clamp(alpha/9.,0.,1.);
 vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):vec3(0.);
 float density=clamp(lum(ink)*sqrt(coverage),0.,1.);
 int id=int(floor(density*15.+.5));`,` // Use the covered source ink, not darkness times darkness. A fine silhouette may escape the 3x3 sample grid.
 vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):clamp(original/max(support,.0001),0.,1.);
 float peak=max(ink.r,max(ink.g,ink.b));
 vec3 hue=peak>.0001?ink/peak:vec3(0.);
 float maxInk=0.;
 for(int i=0;i<16;i++)maxInk=max(maxInk,glyphCoverage[i]);
 float target=peak*maxInk,best=2.;
 int id=0;
 for(int i=0;i<16;i++){float e=abs(glyphCoverage[i]-target);if(e<best){best=e;id=i;}}`);
 tone=once(tone,'vec3 glyph=ink*letter*coverage*clamp(support/.12,0.,1.);','vec3 glyph=hue*letter*clamp(support/.12,0.,1.);');
 tone=once(tone,'float glyphCoverage=letter*coverage*clamp(support/.12,0.,1.);','float actualCoverage=letter*clamp(support/.12,0.,1.);');
 tone=once(tone,'mix(source.a,glyphCoverage,a)','mix(source.a,actualCoverage,a)');
 let s=once(source,legacy,legacy+tone);
 s=once(s,'// Independent image-processing passes.','import {measureAsciiAtlasCoverage} from "./ascii-tone-calibration.mjs";\n// Independent image-processing passes.');
 s=once(s,'return {glyphs:tex,glyphSdf:sd};','return {glyphs:tex,glyphSdf:sd,asciiCoverage:measureAsciiAtlasCoverage(pixels,c.width,c.height)};');
 s=once(s,'const {glyphs,glyphSdf}=atlas(gl)','const {glyphs,glyphSdf,asciiCoverage}=atlas(gl)');
 s=once(s,"if(k==='fx[0]')gl.uniform1fv(l,v);","if(k==='fx[0]'||k==='glyphCoverage[0]')gl.uniform1fv(l,v);");
 s=once(s,'let asciiStudyFailed=false;','let asciiStudyFailed=false,asciiToneFailed=false;');
 const anchor=" if(!programs.asciiStudy){try{programs.asciiStudy=link(vs,asciiReplaceFS);}";
 s=once(s,anchor,` const calibrated=asciiCoverage?.[row];
 if(calibrated&&!asciiToneFailed){
  if(!programs.asciiTone){try{programs.asciiTone=link(vs,asciiToneFS);}catch(error){asciiToneFailed=true;console.warn('Calibrated ASCII unavailable; using original',error);}}
  if(!asciiToneFailed){run('asciiTone',tex,null,[w,h],{asciiAmount:Math.min(1,amount),cellPx:Math.max(8,Math.min(18,h/48)),glyphRow:row,previewBg:bg,'glyphCoverage[0]':calibrated},{glyphs,coverageTex:coverage});return true;}
 }
`+anchor);
 return s;
}
