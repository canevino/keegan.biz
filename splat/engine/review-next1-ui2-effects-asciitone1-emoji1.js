import {createJerseyRenderer} from './jersey-render.js?v=r5-5451504bf16b';
/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
import {measureAsciiAtlasCoverage} from "./review-next1-ascii-tone-calibration.js?v=asciitone1";
// Independent image-processing passes. No dependencies beyond WebGL2.
const header=`#version 300 es
precision highp float; precision highp int;
in vec2 uv;out vec4 outColor;
uniform sampler2D image;uniform vec2 size;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 bound(vec2 p){return clamp(p,.5/size,1.-.5/size);}
vec3 sampleAt(vec2 p){return texture(image,bound(p)).rgb;}
`;
const densityStudyFS=header+`
uniform sampler2D coverageTex;uniform float densityAmount,densityAge;
// A projection of visible composited optical opacity, not a geometric depth buffer.
// Alpha=1-product(1-a_i), so -log(1-alpha) is effective optical thickness,
// truncated by the RGBA8 target. Saturated pixels cannot reveal hidden surfaces.
float opacityAt(vec2 p){return texture(coverageTex,bound(p)).a;}
float thickness(vec2 p){return -log(max(1.-opacityAt(p),1./255.));}
float detailAt(vec2 p){float a=opacityAt(p);return a>.015?lum(sampleAt(p))/max(a,.06):0.;}
void main(){
 vec3 src=texture(image,uv).rgb;float amount=clamp(densityAmount,0.,1.);
 if(amount<=0.){outColor=vec4(src,1.);return;}
 float a=opacityAt(uv);
 if(a<=0.){outColor=vec4(mix(src,vec3(0.),amount),1.);return;}
 vec2 d=vec2(clamp(size.y/520.,1.,3.))/size;
 float t=thickness(uv),density=clamp(t/5.5451774,0.,1.);
 float ridge=length(vec2(thickness(uv+d*vec2(1.,0.))-thickness(uv-d*vec2(1.,0.)),
                          thickness(uv+d*vec2(0.,1.))-thickness(uv-d*vec2(0.,1.))));
 float thinFeature=smoothstep(.035,.55,ridge)*.35;
 float sourceDetail=clamp(detailAt(uv),0.,1.);
 float contrast=abs(detailAt(uv+d*vec2(1.,0.))-detailAt(uv-d*vec2(1.,0.)))+
                abs(detailAt(uv+d*vec2(0.,1.))-detailAt(uv-d*vec2(0.,1.)));
 float scanCenter=.50+.46*sin(densityAge*.38-1.57);
 float pulse=exp(-pow((uv.y-scanCenter)/.065,2.));
 vec3 radiograph=mix(vec3(.10,.34,.88),vec3(.83,.94,1.),smoothstep(.10,.90,density));
 float level=.16+.58*sqrt(density)+.16*sourceDetail+.15*pulse;
 radiograph=radiograph*level+vec3(.26,.56,.95)*(thinFeature+.18*smoothstep(.04,.45,contrast));
 radiograph*=smoothstep(.006,.11,a);
 outColor=vec4(mix(src,clamp(radiograph,0.,1.),amount),1.);
}
`;
const erosionStudyFS=header+`
uniform sampler2D coverageTex;uniform float erosionAmount,erosionAge;
// Source-aware projected material replacement. The etch field is deterministic
// screen space on a fixed view, not UV tracking or a physical corrosion sim.
float alphaAt(vec2 p){return texture(coverageTex,bound(p)).a;}
float toneAt(vec2 p){return clamp(lum(sampleAt(p))/max(.08,alphaAt(p)),0.,1.);}
float noiseE(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
void main(){
 vec3 src=texture(image,uv).rgb;float amount=clamp(erosionAmount,0.,1.);
 if(amount<=0.){outColor=vec4(src,1.);return;}
 float a=alphaAt(uv);
 if(a<=0.){outColor=vec4(mix(src,vec3(0.),amount),1.);return;}
 vec2 px=gl_FragCoord.xy*520./size.y;
 vec2 d=vec2(max(1.,size.y/520.))/size;
 float tone=toneAt(uv);
 vec2 gradient=vec2(toneAt(uv+vec2(d.x,0.))-toneAt(uv-vec2(d.x,0.)),
                    toneAt(uv+vec2(0.,d.y))-toneAt(uv-vec2(0.,d.y)));
 float edge=clamp(length(gradient)*1.5,0.,1.);
 // Apparent surface relief is estimated from actual source tone gradients, not true normals.
 vec3 relief=normalize(vec3(-2.6*gradient,1.));
 vec3 halfVector=normalize(vec3(-.37,.51,1.));
 float specular=pow(max(0.,dot(relief,halfVector)),13.);
 float metal=.07+.48*pow(tone,.72)+.32*specular+.14*edge;
 float grain=noiseE(px*vec2(.11,1.75));
 float facet=pow(noiseE(px*.72),8.);
 float glint=facet*(.25+.75*tone)*(.72+.28*sin(erosionAge*.7));
 vec3 steel=mix(vec3(.11,.15,.19),vec3(.90,.94,.98),clamp(metal+.11*(grain-.5)+.30*glint+.16*edge,0.,1.));
 float attack=smoothstep(6.,22.,erosionAge)*(1.-smoothstep(25.,32.,erosionAge));
 // Organic islands form by multiscale noise. Weaker coverage and dark
 // source tone become more susceptible; the same field advances/recedes.
 float field=.50*noiseE(px*.034)+.30*noiseE(px*.095+31.)+.20*noiseE(px*.25+64.);
 float vulnerability=.073*(1.-tone)+.07*(1.-a);
 float border=.88-.33*attack-vulnerability;
 float oxide=smoothstep(border-.13,border+.025,field)*attack;
 float pits=smoothstep(border+.075,border+.14,field)*attack;
 float etchedRim=smoothstep(border+.025,border+.07,field)*(1.-smoothstep(border+.08,border+.13,field))*attack;
 float tiny=noiseE(px*vec2(.75,.95));
 vec3 patina=mix(vec3(.055,.12,.08),vec3(.35,.66,.13),smoothstep(.30,.85,tiny)*(.45+.55*tone));
 vec3 result=mix(steel,patina,oxide*.78);
 result=mix(result,vec3(.006,.014,.012),pits);
 result+=vec3(.38,.64,.19)*etchedRim*(.65+.35*glint);
 result*=smoothstep(.006,.12,a);
 outColor=vec4(mix(src,clamp(result,0.,1.),amount),1.);
}
`;
// Source-aware ragged ink cutout. True coverage, never luminance-key.
// Guided reconstructed print plate: stable source-tone cells, no scan under the open paper.
// Guided calligraphic material: tapered, growing branch networks within true source alpha.
const branchStudyFS=header+`
uniform sampler2D coverageTex;
uniform float branchAmount,branchAge;
float spine(float lane,float y,float pitch){
 float phase=hash(vec2(lane,13.7))*6.283185;
 return (lane+.5)*pitch+pitch*(.10*sin(y*.039+phase)+.075*sin(y*.087-phase*.72));
}
float distSeg(vec2 p,vec2 a,vec2 b,out float t){
 vec2 ab=b-a;t=clamp(dot(p-a,ab)/max(dot(ab,ab),.001),0.,1.);
 return length(p-mix(a,b,t));
}
float stroke(vec2 p,vec2 a,vec2 b,float w0,float w1,float ageT){
 float t;float d=distSeg(p,a,b,t),width=mix(w0,w1,t);
 return (1.-smoothstep(max(0.,width-.45),width+.52,d))*smoothstep(t-.08,t+.025,ageT);
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float support=texelFetch(coverageTex,px,0).a,amount=clamp(branchAmount,0.,1.);
 if(amount<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-amount),1.);return;}
 vec2 p=gl_FragCoord.xy;
 float pitch=clamp(size.y/17.,16.,36.),lane=floor(p.x/pitch);
 float y=p.y,age=max(0.,branchAge-4.),growth=clamp(age/15.,0.,1.);
 vec3 local=clamp(original/max(support,.003),0.,1.);
 float tone=lum(local),detail=smoothstep(.008,.048,tone);
 float width=mix(.58,1.9,sqrt(tone))*pitch/23.;
 float branches=0.,accent=0.;
 // Three neighbouring lanes keep curved stems and side branches continuous at boundaries.
 for(int j=-1;j<=1;j++){
  float n=lane+float(j),r=hash(vec2(n,29.));
  float period=pitch*(1.02+.48*r),offset=hash(vec2(n,8.))*period;
  float stemX=spine(n,y,pitch);
  float laneGrowth=clamp(growth*1.22-r*.13,0.,1.);
  float yGate=smoothstep(y/size.y-.065,y/size.y+.02,laneGrowth);
  float stem=(1.-smoothstep(max(0.,width-.45),width+.52,abs(p.x-stemX)))*yGate;
  branches=max(branches,stem);
  float row=floor((y+offset)/period);
  for(int k=-1;k<=0;k++){
   float q=row+float(k),y0=q*period-offset,r0=hash(vec2(n,q+19.)),sgn=mod(q+floor(r*7.),2.)<1.?-1.:1.;
   vec2 root=vec2(spine(n,y0,pitch),y0);
   float reach=pitch*(.31+.32*r0),rise=period*(.56+.27*hash(vec2(q,n+51.)));
   vec2 elbow=root+vec2(sgn*reach*.59,rise*.44),tip=root+vec2(sgn*reach,rise);
   float branchGrow=clamp((laneGrowth*size.y-y0)/max(rise,1.),0.,1.);
   float b1=stroke(p,root,elbow,width*.79,width*.53,branchGrow*2.);
   float b2=stroke(p,elbow,tip,width*.53,.18,clamp(branchGrow*2.-1.,0.,1.));
   vec2 fork=mix(root,elbow,.76),twig=fork+vec2(-sgn*reach*.25,rise*.44);
   float b3=stroke(p,fork,twig,width*.42,.12,clamp(branchGrow*1.6-.25,0.,1.));
   float b=max(max(b1,b2),b3);
   branches=max(branches,b);
   accent=max(accent,b2*smoothstep(.71,.96,r0));
  }
 }
 // Source reconstructed as dry silver/umber strokes; open gaps carry no original scan.
 float density=smoothstep(.028,.58,tone);
 vec3 ink=mix(vec3(.67,.72,.74),vec3(1.,.67,.34),accent*.9);
 ink*=mix(.27,1.,density);
 float paperGrain=.82+.18*hash(floor(p));
 vec3 result=ink*branches*detail*support*paperGrain;
 outColor=vec4(mix(original,result,amount),1.);
}`;
// Guided hex tunnel: a perspective-like radial glyph lattice samples current source alpha and tone.
const hexTunnelStudyFS=header+`
uniform sampler2D glyphs,coverageTex;
uniform float hexTunnelAmount,hexTunnelAge;
const float TAU=6.28318530718;
const float SQ3=1.73205080757;
vec2 hexCenter(vec2 p){
 vec2 grid=vec2(1.,SQ3);
 vec2 a=round(p/grid)*grid,b=round((p-grid*.5)/grid)*grid+grid*.5;
 return dot(p-a,p-a)<dot(p-b,p-b)?a:b;
}
float hexDistance(vec2 p){p=abs(p);return max(p.x,dot(p,vec2(.5,.8660254)));}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);
 vec3 original=texelFetch(image,px,0).rgb;
 float support=texelFetch(coverageTex,px,0).a,amount=clamp(hexTunnelAmount,0.,1.);
 if(amount<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-amount),1.);return;}
 vec2 p=(uv-.5)*vec2(size.x/size.y,1.);
 float r=length(p),angle=r>.001?atan(p.y,p.x):0.;
 float age=clamp(hexTunnelAge,0.,40.),scroll=age*.82;
 // Log-radius maps moving rows into expanding rings. U-period 24 wraps exactly at the seam.
 float depth=-log(max(.022,r))/.22;
 vec2 q=vec2((angle/TAU+.5)*24.,depth+scroll);
 vec2 c=hexCenter(q),f=q-c;
 float cellAngle=(c.x/24.-.5)*TAU;
 float cellR=exp(-(c.y-scroll)*.22);
 vec2 center=.5+vec2(cos(cellAngle),sin(cellAngle))*cellR*vec2(size.y/size.x,1.);
 // Distortion only affects cell sampling and shape, never where the source exists.
 vec3 sum=vec3(0.);float cov=0.;
 for(int i=0;i<5;i++){
  vec2 d=i==0?vec2(0.):i==1?vec2(-.11,0.):i==2?vec2(.11,0.):i==3?vec2(0.,-.11):vec2(0.,.11);
  float da=d.x*TAU/24.,dr=exp(-d.y*.22);
  vec2 k=.5+vec2(cos(cellAngle+da),sin(cellAngle+da))*cellR*dr*vec2(size.y/size.x,1.);
  if(any(lessThan(k,vec2(0.)))||any(greaterThan(k,vec2(1.))))continue;
  k=bound(k);vec4 hit=texture(coverageTex,k);sum+=hit.rgb;cov+=hit.a;
 }
 vec3 src=cov>.001?clamp(sum/cov,0.,1.):vec3(0.);
 float density=smoothstep(.022,.84,lum(src))*sqrt(clamp(cov*.2,0.,1.));
 // Three interleaving bands give a succession of depth cues with original source density.
 float ring=mod(floor(c.y/SQ3)*2.+step(.5,fract(c.y/SQ3)),3.);
 float row=ring<.5?0.:ring<1.5?6.:4.;
 float label=floor(clamp(sqrt(density)*15.+.5,0.,15.));
 vec2 markLocal=vec2(f.x, -f.y)*1.06+.5;
 float hex=hexDistance(f*1.04);
 float glyph=texture(glyphs,(vec2(label,row)+clamp(markLocal,vec2(.015),vec2(.985)))/vec2(20.,8.)).a;
 float inside=1.-smoothstep(.43,.48,hex);
 float border=(smoothstep(.40,.44,hex)-smoothstep(.46,.49,hex))*smoothstep(.10,.32,density);
 float centerGate=smoothstep(.026,.080,r),show=smoothstep(.004,.085,density);
 float localTone=lum(clamp(texelFetch(coverageTex,px,0).rgb/max(support,.003),0.,1.));
 float detail=smoothstep(.004,.032,localTone);
 vec3 ink=ring<.5?vec3(.66,.82,1.):ring<1.5?vec3(.17,.41,1.):vec3(.70,.95,.20);
 ink*=mix(.4,1.,density)*(.60+.40*smoothstep(.05,.47,r));
 float mask=max(glyph*inside,border*.38)*show;
 vec3 result=ink*mask*support*detail*centerGate;
 outColor=vec4(mix(original,result,amount),1.);
}`;
const printPlateFS=header+`
uniform sampler2D coverageTex;
uniform float inkAmount,inkAge;
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float support=texelFetch(coverageTex,px,0).a,amount=clamp(inkAmount,0.,1.);
 if(amount<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-amount),1.);return;}
 float pitch=clamp(size.y/96.,4.,9.);vec2 q=gl_FragCoord.xy/pitch;
 vec2 cell=floor(q),f=fract(q)-.5,center=(cell+.5)*pitch/size;
 vec3 sum=vec3(0.);float a=0.;
 for(int i=0;i<5;i++){
  vec2 o=i==0?vec2(0.):i==1?vec2(-.28,0.):i==2?vec2(.28,0.):i==3?vec2(0.,-.28):vec2(0.,.28);
  vec2 p=bound(center+o*pitch/size);sum+=texture(image,p).rgb;a+=texture(coverageTex,p).a;
 }
 vec3 source=a>.001?clamp(sum/a,0.,1.):vec3(0.);
 float tone=lum(source),coverage=clamp(a*.2,0.,1.);
 float threshold=.12+.018*sin(inkAge*.55+cell.y*.10);
 float density=sqrt(smoothstep(threshold,.74,tone))*sqrt(coverage);
 float h=hash(cell),angle=.67+(h-.5)*.20;
 vec2 r=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*f;
 float dist=abs(r.y+.04*sin(r.x*7.+h*6.28));
 float dotMark=1.-smoothstep(.10+.17*density,.15+.17*density,length(f));
 float lineMark=1.-smoothstep(.025+.30*density,.065+.30*density,dist);
 float mark=mix(dotMark,lineMark,smoothstep(.16,.45,density));
 mark=mix(mark,1.,smoothstep(.68,.94,density))*smoothstep(.02,.10,density);
 float sat=(max(source.r,max(source.g,source.b))-min(source.r,min(source.g,source.b)))/max(.01,max(source.r,max(source.g,source.b)));
 float accent=smoothstep(.28,.62,sat)*smoothstep(.17,.29,tone)*(1.-smoothstep(.48,.67,tone))*smoothstep(.39,.74,hash(floor(cell/vec2(9.,7.))));
 vec3 pigment=mix(vec3(.85,.89,.91),vec3(.16,.35,1.),accent*.90);
 // Stable charcoal-to-silver density; no random per-frame pixel grain or tan outline.
 pigment*=mix(.40,1.,smoothstep(.12,.80,tone))*(.93+.07*hash(cell+vec2(81.,13.)));
 vec3 result=pigment*mark*support*smoothstep(.03,.18,coverage);
 outColor=vec4(mix(original,result,amount),1.);
}`;
const inkCutoutFS=header+`
uniform sampler2D coverageTex;
uniform float inkAmount,inkAge;
float occ(vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return 0.;return texture(coverageTex,bound(p)).a;}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float inkTone(vec2 p){float a=occ(p);return a>.035?lum(clamp(texture(image,bound(p)).rgb/a,0.,1.)):0.;}
vec3 paperTint(vec2 p){float fiber=grain(p/vec2(2.,11.)),tooth=grain(p/vec2(3.,3.));return clamp(vec3(.92,.895,.81)+vec3(.047*(fiber-.5)+.025*(tooth-.5)),0.,1.);}
float maskAt(vec2 p){return smoothstep(.035,.25,occ(p));}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;float a=texelFetch(coverageTex,px,0).a,amount=clamp(inkAmount,0.,1.);
 if(amount<=0.){outColor=vec4(original,1.);return;}
 vec2 p=gl_FragCoord.xy;float t=clamp(inkAge,0.,36.),scale=clamp(size.y/650.,.65,1.6);
 // Separate displaced silhouette stencils; stable coarse irregularity.
 vec2 rough=vec2(grain(p/13.+vec2(13.,7.)),grain(p/17.+vec2(32.,3.)))-.5;
 vec2 tear=(rough*5.+vec2(sin(p.y*.08),cos(p.x*.073)))*scale;
 vec2 drift=vec2(.85*sin(t*.19),.65*cos(t*.14))*scale;
 float back=maskAt((p-vec2(5.,-3.)*scale-tear*.7-drift)/size);
 float paper=maskAt((p+vec2(2.8,2.)*scale+tear+drift)/size);
 float cover=smoothstep(.025,.28,a);
 if(max(cover,max(back,paper))<=0.){outColor=vec4(original,1.);return;}
 vec3 src=clamp(original/max(a,.003),0.,1.);float l=lum(src);vec3 sheet=paperTint(p),col=original;
 col=mix(col,vec3(.075,.21,.40),back*.88);col=mix(col,sheet,paper*.94);
 // Solid ink beside selective rotated screen tones.
 vec3 q=clamp(floor(src*5.+.5)/5.,0.,1.);vec3 ink=mix(vec3(.045,.042,.038),q,.69);
 float pitch=clamp(size.y/108.,4.2,9.);mat2 rot=mat2(.9063,.4226,-.4226,.9063);
 vec2 grid=rot*p/pitch,tile=floor(grid)+.5;vec2 samplePx=transpose(rot)*tile*pitch;
 float cellA=occ(samplePx/size);float dotTone=cellA>.035?inkTone(samplePx/size):l;
 float dotRadius=.08+.40*sqrt(clamp(1.-dotTone,0.,1.));float dotMask=1.-smoothstep(dotRadius-.065,dotRadius+.065,length(fract(grid)-.5));
 // Broader source-tone neighborhoods form cut-paper islands rather than a viewport split.
 vec2 span=vec2(size.y*.045)/size;
 vec2 offsets[4]=vec2[4](vec2(span.x,0.),vec2(-span.x,0.),vec2(0.,span.y),vec2(0.,-span.y));
 float totalTone=l*2.,totalWeight=2.;
 for(int i=0;i<4;i++){vec2 qUV=uv+offsets[i];float w=maskAt(qUV);totalTone+=inkTone(qUV)*w;totalWeight+=w;}
 float localTone=totalTone/totalWeight;
 vec2 field=p/max(size.y,1.)+vec2(.006*sin(t*.09),.006*cos(t*.08));
 float island=grain(field*7.+vec2(12.,38.))*.68+grain(field*13.+vec2(31.,8.))*.32;
 float cut=localTone*.65+island*.35;
 float screenRegion=smoothstep(.34,.39,cut)*(1.-smoothstep(.58,.66,cut))*smoothstep(.42,.59,island)*smoothstep(.10,.24,l)*(1.-smoothstep(.84,.98,l));
 vec3 screenInk=mix(sheet,mix(vec3(.055,.085,.12),ink,.46),dotMask);vec3 printed=mix(ink,screenInk,screenRegion*.91);
 // Thin paper fragments follow selected tonal island boundaries, not a fixed vertical strip.
 float strip=1.-smoothstep(.007,.022,abs(cut-.57));
 float paperOcclusion=strip*smoothstep(.62,.75,island)*smoothstep(.34,.54,l);
 printed=mix(printed,sheet*.91,paperOcclusion*.80);
 vec2 d=vec2(scale*1.7)/size;
 float edge=smoothstep(.06,.63,a-min(min(occ(uv+vec2(d.x,0.)),occ(uv-vec2(d.x,0.))),min(occ(uv+vec2(0.,d.y)),occ(uv-vec2(0.,d.y)))));
 printed=mix(printed,vec3(.08,.065,.055),edge*.58);col=mix(col,printed,cover*.94);
 outColor=vec4(mix(original,clamp(col,0.,1.),amount),1.);
}`;
// Original Donetsk-inspired embroidery reconstruction (not a reproduction of any chart).
// Fixed screen-space counted cells, source tone and silhouette; X crossed by an upright +.
const donetskStudyFS=header+`
uniform sampler2D coverageTex;
uniform float stitchAmount,stitchAge;
float yarnDistance(vec2 p,vec2 axis,float halfLength) {
 return length(p-axis*clamp(dot(p,axis),-halfLength,halfLength));
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float a=clamp(stitchAmount,0.,1.),support=texelFetch(coverageTex,px,0).a;
 if(a<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-a),1.);return;}
 float pitch=clamp(size.y/80.,5.,10.);
 vec2 q=gl_FragCoord.xy/pitch,cell=floor(q),local=fract(q)-.5;
 vec3 sum=vec3(0.);float alpha=0.;
 for(int i=0;i<5;i++){
  vec2 o=i==0?vec2(0.):i==1?vec2(-.27,0.):i==2?vec2(.27,0.):i==3?vec2(0.,-.27):vec2(0.,.27);
  vec2 p=bound((cell+.5+o)*pitch/size);
  sum+=texture(image,p).rgb;alpha+=texture(coverageTex,p).a;
 }
 float coverage=clamp(alpha*.2,0.,1.);
 vec3 source=alpha>.001?clamp(sum/alpha,0.,1.):vec3(0.);
 float tone=lum(source),detail=lum(clamp(original/max(support,.003),0.,1.));
 // Independent repeating stepped flower shapes; offset bands, original petal arrangement.
 float row=floor(cell.y/13.);vec2 m=vec2(mod(cell.x+6.*mod(row,2.),12.)-5.5,mod(cell.y,13.)-6.);
 vec2 d=abs(m);float roseDist=max(d.x,d.y)+.45*min(d.x,d.y);
 bool flower=roseDist<4.85,core=roseDist<1.4;
 bool petal=flower&&!core&&(roseDist>3.15||abs(d.x-d.y)<1.1);
 bool stem=m.y<-3.&&abs(m.x)<1.2;
 bool leaf=m.y<-3.&&m.y>-6.&&abs(d.x-2.)<.6;
 float h=hash(cell),wave=.5+.5*sin(6.2831853*stitchAge/8.+cell.x*.10+cell.y*.15);
 vec3 dark=vec3(.18,.035,.046),crimson=vec3(.82,.055,.095),pale=vec3(.96,.88,.73),foliage=vec3(.15,.25,.16);
 vec3 pigment=flower?(core?dark:mix(crimson,vec3(.96,.20,.24),petal?.35:.08)):stem||leaf?foliage:pale;
 float brightness=smoothstep(.035,.88,tone);
 pigment*=mix(.22,1.,brightness)*(.89+.11*wave);
 // Distinct diagonal threads with an upright cross on top, each rendered as rounded yarn.
 vec2 p=local+.022*vec2(sin(h*6.28),cos(h*6.28));
 float d1=yarnDistance(p,vec2(.70710678,.70710678),.53),d2=yarnDistance(p,vec2(.70710678,-.70710678),.53);
 float d3=yarnDistance(p,vec2(1.,0.),.42),d4=yarnDistance(p,vec2(0.,1.),.42);
 float width=.065+.012*brightness,aa=clamp(.48/pitch,.045,.096);
 float a1=1.-smoothstep(width-aa*.4,width+aa,d1),a2=1.-smoothstep(width-aa*.4,width+aa,d2);
 float a3=1.-smoothstep(width*.78-aa*.35,width*.78+aa,d3),a4=1.-smoothstep(width*.78-aa*.35,width*.78+aa,d4);
 float thread=max(max(a1,a2),max(a3,a4));
 float relief=max(max(a1*.72,a2*.85),max(a3*.97,a4));
 float darkDetail=smoothstep(.003,.048,detail);
 // No image underneath the gaps. Very subdued linen only inside source silhouette.
 vec3 ground=vec3(.11,.087,.068)*brightness*(.86+.14*h);
 vec3 yarn=pigment*(.69+.31*relief);
 vec3 sewn=mix(ground,yarn,thread)*support*smoothstep(.01,.18,coverage)*darkDetail;
 outColor=vec4(mix(original,sewn,a),1.);
}`;
// Guided source reconstruction: directional charcoal fibers on black, with selective red.
// Source gradient drives tangent. Fixed stroke seeds, tapered lengths and split bristles,
// not pixel grain, noisy edge overlay, or purported object-space tracking.
const charcoalStudyFS=header+`
uniform sampler2D coverageTex;
uniform float charcoalAmount,charcoalAge;
float sourceTone(vec2 pixel){
 vec2 p=bound(pixel/size);float a=texture(coverageTex,p).a;
 vec3 c=a>.015?clamp(texture(image,p).rgb/max(a,.003),0.,1.):vec3(0.);
 float selective=smoothstep(.12,.40,c.r-max(c.g,c.b));
 return mix(lum(c),max(lum(c),c.r*.72),selective);
}
vec2 strokeTangent(vec2 cp,float stepPx,float seed){
 vec2 gradient=vec2(sourceTone(cp+vec2(stepPx,0.))-sourceTone(cp-vec2(stepPx,0.)),sourceTone(cp+vec2(0.,stepPx))-sourceTone(cp-vec2(0.,stepPx)));
 vec2 fallback=normalize(vec2(.82,.57+.37*(seed-.5)));
 float strength=length(gradient);vec2 t=strength>.008?vec2(-gradient.y,gradient.x)/strength:fallback;
 if(dot(t,fallback)<0.)t=-t;
 return normalize(mix(fallback,t,smoothstep(.005,.080,strength)));
}
float bristles(vec2 p,float seed,float width,float len,float phase){
 float bend=.18*sin(p.x*.45+seed*6.283);
 float t=abs(p.x)/len;
 float shape=1.-smoothstep(.66,1.03,t);
 float n=hash(vec2(floor(p.x*1.25),floor(seed*117.)));
 float dry=smoothstep(.13,.51,n+.26*shape);
 float center=p.y-bend;
 float main=(1.-smoothstep(width*.24,width+.50,abs(center)))*shape;
 float a=(1.-smoothstep(.04,.66,abs(center-width*1.7)))*shape*dry*.74;
 float b=(1.-smoothstep(.04,.64,abs(center+width*1.5)))*shape*smoothstep(.22,.72,n)*.57;
 return max(main,max(a,b))*(.88+.12*sin(phase+seed*6.283));
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float a=clamp(charcoalAmount,0.,1.),support=texelFetch(coverageTex,px,0).a;
 if(a<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-a),1.);return;}
 vec3 source=clamp(original/max(support,.003),0.,1.);
 float detail=lum(source),phase=charcoalAge*.785398;
 float pitch=clamp(size.y/48.,6.5,15.);
 vec2 p=gl_FragCoord.xy,base=floor(p/pitch);
 float fibers=0.,charcoal=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 cell=base+vec2(float(x),float(y));float seed=hash(cell+vec2(53.,87.));
  vec2 cp=(cell+.5+vec2(hash(cell+vec2(5.,37.))-.5,hash(cell+vec2(91.,17.))-.5)*.72)*pitch;
  float tone=sourceTone(cp),value=smoothstep(.025,.72,tone);
  vec2 t=strokeTangent(cp,pitch*.70,seed),d=p-cp;
  vec2 local=vec2(dot(d,t),dot(d,vec2(-t.y,t.x)));
  float lengthPx=pitch*(.53+.47*seed)*mix(.70,1.05,value);
  float width=clamp(pitch*.10,.60,1.45)*mix(.68,1.22,value);
  float stroke=bristles(local,seed,width,lengthPx,phase)*smoothstep(.02,.36,value);
  // Finer faint trailing strokes form an anisotropic, torn pigment bed.
  float wisps=bristles(vec2(local.x+pitch*.25,local.y+pitch*.22),fract(seed+.61),width*.48,lengthPx*.77,phase)*smoothstep(.03,.38,value)*.45;
  fibers=max(fibers,max(stroke,wisps));charcoal=max(charcoal,stroke*value);
 }
 float red=smoothstep(.12,.40,source.r-max(source.g,source.b))*smoothstep(.035,.16,detail);
 float tonal=sqrt(smoothstep(.015,.78,mix(detail,max(detail,source.r*.72),red)));
 vec3 pigment=mix(vec3(.83,.81,.77),vec3(.87,.08,.10),red*.97);
 // True source tone survives; inter-stroke gaps remain almost black, no scan texture.
 vec3 result=pigment*clamp(fibers*(.50+.46*tonal)+charcoal*.15,0.,1.)*tonal*support;
 result*=smoothstep(.003,.060,detail);
 outColor=vec4(mix(original,result,a),1.);
}`;
// Three independently animated synthetic spectral sheets projected over true source coverage.
// Synthetic ray-plane depth only: this is not actual scene depth or per-Gaussian tracking.
const spectralStudyFS=header+`
uniform sampler2D coverageTex;
uniform float spectralAmount;
uniform vec3 sheetPhase,sheetGain;
vec4 projectSheet(vec2 p,float phase,int i,float gain,out float depth){
 float lane=float(i);
 // Each plane has its own rotating normal, center, movement and radial lobe field.
 float azimuth=phase*.24+lane*2.0943951;
 vec2 axis=vec2(cos(azimuth),sin(azimuth)),ortho=vec2(-axis.y,axis.x);
 vec2 origin=vec2(.070*cos(phase*.67+lane),.080*sin(phase*.63+lane*1.4));
 vec2 q=p-origin;
 float slope=.57*sin(phase*.73+lane*1.6)+.16;
 depth=.34*cos(phase*.87+lane*2.25)+dot(q,axis)*slope;
 vec2 local=vec2(dot(q,axis)*sqrt(1.+slope*slope),dot(q,ortho));
 float theta=atan(local.y,local.x+1.e-5),r=length(local);
 // Three, four and five-lobed radial envelopes move independently.
 float petal=pow(abs(cos((2.+lane*.5)*theta+phase*.29)),1.55);
 float radius=(.43+.48*petal)*(.91+.09*sin(phase*.91+lane));
 float cavity=smoothstep(.11,.24,r);
 float edge=1.-smoothstep(radius-.02,radius+.045,r);
 float bands=smoothstep(.02,.46,sin(29.*r-3.*theta+phase*1.2+lane));
 float veins=.35+.65*smoothstep(.10,.67,abs(sin(4.*theta+phase*.55)));
 float density=clamp(cavity*edge*(.17+.83*petal)*(.25+.75*bands)*veins,0.,1.);
 // Dense sheet edges absorb behind them; brighter broad petals are translucent.
 float op=clamp(sqrt(density)*.96*gain,0.,.96);
 vec3 color=i==0?vec3(1.,.015,.20):i==1?vec3(.05,.99,.27):vec3(.065,.28,1.);
 return vec4(color*(.58+.42*sqrt(density)),op);
}
void swapSheet(inout vec4 a,inout vec4 b,inout float da,inout float db){
 if(da>db){vec4 q=a;a=b;b=q;float z=da;da=db;db=z;}
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float support=texelFetch(coverageTex,px,0).a,amount=clamp(spectralAmount,0.,1.);
 if(amount<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-amount),1.);return;}
 vec2 p=(gl_FragCoord.xy-size*.5)/(min(size.x,size.y)*.48);
 vec3 source=clamp(original/max(support,.003),0.,1.);float detail=lum(source);
 float d0,d1,d2;vec4 s0=projectSheet(p,sheetPhase.x,0,sheetGain.x,d0),s1=projectSheet(p,sheetPhase.y,1,sheetGain.y,d1),s2=projectSheet(p,sheetPhase.z,2,sheetGain.z,d2);
 // Ray intersections sorted front to back. Alpha compositing is not additive RGB.
 swapSheet(s0,s1,d0,d1);swapSheet(s1,s2,d1,d2);swapSheet(s0,s1,d0,d1);
 vec3 result=s0.rgb*s0.a+s1.rgb*s1.a*(1.-s0.a)+s2.rgb*s2.a*(1.-s0.a)*(1.-s1.a);
 float cavity=smoothstep(.16,.27,length(p));
 float tonal=sqrt(smoothstep(.015,.86,detail))*smoothstep(.002,.04,detail);
 result*=support*tonal*cavity;
 outColor=vec4(mix(original,result,amount),1.);
}`;
// Guided film-plane exposure comparison; optical edge leak with source-aware halation.
// This is a procedural film-density approximation, not an imported film scan.
const filmLeakStudyFS=header+`
uniform sampler2D coverageTex;
uniform float leakAmount,leakAge,leakSide;
float brightSource(vec2 p){
 vec2 q=bound(p);vec4 s=texture(image,q);float a=texture(coverageTex,q).a;
 float level=lum(clamp(s.rgb/max(a,.003),0.,1.));
 return a*smoothstep(.48,.88,level);
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 source=texelFetch(image,px,0).rgb;
 float amount=clamp(leakAmount,0.,1.);
 float age=clamp(leakAge,0.,36.),edge=leakSide<0.?uv.x:1.-uv.x;
 // Hard guarantee for the protected interior and the entire opposite edge.
 if(amount<=0.||edge>=.34){outColor=vec4(source,1.);return;}
 float limiter=1.-smoothstep(.20,.34,edge);
 float sweep=.44+.25*sin(age*.19+(leakSide<0.?-.3:1.9));
 float span=.19+.06*sin(age*.13+1.8);
 float yDistance=uv.y-sweep;
 float beam=exp(-.54*pow(yDistance/span,2.));
 float edgeBody=exp(-edge*10.8),edgeCore=exp(-edge*43.);
 // Analog pressure and vertical emulsion-fiber streaks stay coherent during the sweep.
 float stripe=.80+.20*sin(edge*146.+.52*sin(uv.y*18.+age*.22));
 float fiber=.88+.12*sin(edge*503.+sin(uv.y*51.)*.31);
 float dose=limiter*beam*(edgeBody*.66*stripe*fiber+edgeCore*1.02);
 // A compact red fringe caused by neighboring bright covered samples, not tinting the scene.
 float radiusPx=clamp(size.y*.014,2.5,12.),nearBright=0.;
 vec2 radius=vec2(radiusPx)/size;
 for(int i=0;i<8;i++){
  float theta=float(i)*.785398163;
  nearBright+=brightSource(uv+vec2(cos(theta),sin(theta))*radius);
 }
 nearBright*=.125;
 float own=brightSource(uv);
 float halation=max(0.,nearBright-own*.64)*limiter*beam*.72;
 // Narrow, partial-length hairlines at the active film edge; fixed lateral locations.
 float scratch=0.;
 for(int i=0;i<3;i++){
  float lane=float(i),xx=.023+.036*lane+.0023*sin(uv.y*14.+lane*2.);
  float line=1.-smoothstep(.28,.85,abs(edge-xx)*size.x);
  float mid=.22+.25*lane+.07*sin(age*.11+lane),segment=1.-smoothstep(.09,.19,abs(uv.y-mid));
  float interruption=.60+.40*sin(uv.y*96.+lane*6.);
  scratch=max(scratch,line*segment*interruption*(.12+.12*beam));
 }
 scratch*=limiter;
 // More red in broad leakage, amber warmth only in the hottest perimeter.
 vec3 broad=vec3(1.38,.038,.012)*dose;
 vec3 hot=vec3(.30,.41,.075)*edgeCore*beam*limiter;
 vec3 halo=vec3(.92,.052,.014)*halation;
 vec3 pin=vec3(.64,.37,.19)*scratch;
 vec3 fog=1.-exp(-(broad+hot+halo+pin)*amount);
 // Exposure adds to linear light with a saturating response; zero exposure is exact.
 vec3 linear=pow(clamp(source,0.,1.),vec3(2.2));
 vec3 exposed=linear+(1.-linear)*clamp(fog,0.,1.);
 outColor=vec4(pow(clamp(exposed,0.,1.),vec3(1./2.2)),1.);
}`;
// Falling glyph reconstruction: source sampled at moving screen-space cells, clipped by current true coverage.
const glyphRainFS=header+`
uniform sampler2D glyphs,coverageTex;
uniform float rainAmount,rainAge,cellPx;
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float a=clamp(rainAmount,0.,1.),support=texelFetch(coverageTex,px,0).a;
 if(a<=0.){outColor=vec4(original,1.);return;}
 if(support<=0.){outColor=vec4(original*(1.-a),1.);return;}
 vec2 grid=max(vec2(1.),floor(size/vec2(cellPx*.58,cellPx))),base=uv*grid;
 float col=floor(base.x),age=clamp(rainAge,0.,56.);
 float speed=.65+1.2*hash(vec2(col,23.)),shift=age*speed;
 // UV increases upward: positive phase advances characters down the display.
 vec2 moved=base+vec2(0.,shift),ij=floor(moved),f=fract(moved);
 vec3 sum=vec3(0.);float alpha=0.;
 for(int y=0;y<3;y++)for(int x=0;x<3;x++){
  vec2 p=bound((ij-vec2(0.,shift)+(vec2(float(x),float(y))+.5)/3.)/grid);
  sum+=texture(image,p).rgb;alpha+=texture(coverageTex,p).a;
 }
 float coverage=clamp(alpha/9.,0.,1.);
 vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):vec3(0.);
 float density=clamp(lum(ink)*sqrt(coverage),0.,1.);
 int id=int(floor(density*15.+.5));
 float style=clamp((age-5.)/5.,0.,7.),row=floor(style),next=min(7.,row+1.);
 float transition=smoothstep(.80,1.,fract(style));
 vec2 local=clamp(vec2(f.x,1.-f.y),vec2(.0125),vec2(.9875));
 float g0=texture(glyphs,(vec2(float(id),row)+local)/vec2(20.,8.)).a;
 float g1=texture(glyphs,(vec2(float(id),next)+local)/vec2(20.,8.)).a;
 float letter=mix(g0,g1,transition);
 // Protect actual dark source detail without using luminance as silhouette occupancy.
 float detail=lum(clamp(original/max(support,.003),0.,1.));
 float inkDetail=smoothstep(.002,.025,detail);
 vec3 glyph=ink*letter*coverage*clamp(support/.12,0.,1.)*inkDetail;
 outColor=vec4(mix(original,glyph,a),1.);
}`;
const asciiReplaceFS=header+`
uniform sampler2D glyphs,coverageTex;
uniform float asciiAmount,cellPx;uniform int glyphRow;uniform float emojiOriginal;uniform vec3 previewBg;
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);
 vec4 source=texelFetch(image,px,0);vec3 original=source.rgb;
 float a=clamp(asciiAmount,0.,1.);bool colored=max(previewBg.r,max(previewBg.g,previewBg.b))>0.;
 if(a<=0.){outColor=vec4(colored?original+previewBg*(1.-source.a):original,1.);return;}
 float support=texelFetch(coverageTex,px,0).a;
 if(support<=0.){outColor=vec4(colored?clamp(original*(1.-a)+previewBg*(1.-source.a*(1.-a)),0.,1.):original*(1.-a),1.);return;}
 vec2 grid=max(vec2(1.),floor(size/vec2(cellPx*.58,cellPx))),ij=floor(uv*grid),f=fract(uv*grid);
 vec3 sum=vec3(0.);float alpha=0.;
 for(int y=0;y<3;y++)for(int x=0;x<3;x++){
  vec2 p=bound((ij+(vec2(float(x),float(y))+.5)/3.)/grid);
  sum+=texture(image,p).rgb;
  alpha+=texture(coverageTex,p).a;
 }
 float coverage=clamp(alpha/9.,0.,1.);
 vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):vec3(0.);
 float density=clamp(lum(ink)*sqrt(coverage),0.,1.);
 int id=int(floor(density*15.+.5));
 vec2 local=clamp(vec2(f.x,1.-f.y),vec2(.0125),vec2(.9875));
 vec4 icon=texture(glyphs,(vec2(float(id),float(glyphRow))+local)/vec2(20.,8.));float letter=icon.a;
 vec3 glyph=mix(ink,icon.rgb,step(.5,emojiOriginal))*letter*coverage*clamp(support/.025,0.,1.);
 if(!colored){outColor=vec4(mix(original,glyph,a),1.);return;}
 float glyphCoverage=letter*coverage*clamp(support/.025,0.,1.);
 vec3 result=mix(original,glyph,a)+previewBg*(1.-mix(source.a,glyphCoverage,a));
 outColor=vec4(clamp(result,0.,1.),1.);
}`;

const asciiToneFS=header+`
uniform sampler2D glyphs,coverageTex;
uniform float asciiAmount,cellPx;uniform float glyphCoverage[16];uniform int glyphRow;uniform float emojiOriginal;uniform vec3 previewBg;
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);
 vec4 source=texelFetch(image,px,0);vec3 original=source.rgb;
 float a=clamp(asciiAmount,0.,1.);bool colored=max(previewBg.r,max(previewBg.g,previewBg.b))>0.;
 if(a<=0.){outColor=vec4(colored?original+previewBg*(1.-source.a):original,1.);return;}
 float support=texelFetch(coverageTex,px,0).a;
 if(support<=0.){outColor=vec4(colored?clamp(original*(1.-a)+previewBg*(1.-source.a*(1.-a)),0.,1.):original*(1.-a),1.);return;}
 vec2 grid=max(vec2(1.),floor(size/vec2(cellPx*.58,cellPx))),ij=floor(uv*grid),f=fract(uv*grid);
 vec3 sum=vec3(0.);float alpha=0.;
 for(int y=0;y<3;y++)for(int x=0;x<3;x++){
  vec2 p=bound((ij+(vec2(float(x),float(y))+.5)/3.)/grid);
  sum+=texture(image,p).rgb;
  alpha+=texture(coverageTex,p).a;
 }
 // Use the covered source ink, not darkness times darkness. A fine silhouette may escape the 3x3 sample grid.
 vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):clamp(original/max(support,.0001),0.,1.);
 float peak=max(ink.r,max(ink.g,ink.b));
 vec3 hue=peak>.0001?ink/peak:vec3(0.);
 float maxInk=0.;
 for(int i=0;i<16;i++)maxInk=max(maxInk,glyphCoverage[i]);
 float target=peak*maxInk,best=2.;
 int id=0;
 for(int i=0;i<16;i++){float e=abs(glyphCoverage[i]-target);if(e<best){best=e;id=i;}}
 vec2 local=clamp(vec2(f.x,1.-f.y),vec2(.0125),vec2(.9875));
 vec4 icon=texture(glyphs,(vec2(float(id),float(glyphRow))+local)/vec2(20.,8.));float letter=icon.a;
 vec3 glyph=mix(hue,icon.rgb,step(.5,emojiOriginal))*letter*clamp(support/.025,0.,1.);
 if(!colored){outColor=vec4(mix(original,glyph,a),1.);return;}
 float actualCoverage=letter*clamp(support/.025,0.,1.);
 vec3 result=mix(original,glyph,a)+previewBg*(1.-mix(source.a,actualCoverage,a));
 outColor=vec4(clamp(result,0.,1.),1.);
}`;

// Block matching: search backwards in the preceding unprocessed image. The field
// is stored in a small texture, then used to carry corrupted imagery forward.
const flowFS=header+`
uniform sampler2D previous;uniform vec2 fieldSize;uniform float reach;
void main(){vec2 center=(floor(uv*fieldSize)+.5)/fieldSize;vec2 best=vec2(0.);float cost=1e9;float zeroCost=0.;float textureEnergy=0.;float centerLum=lum(sampleAt(center));
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 d=vec2(float(x),float(y))*reach/size;float err=0.;
 for(int j=0;j<5;j++){vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);off/=size;float a=lum(sampleAt(center+off));float b=lum(texture(previous,bound(center+off+d)).rgb);err+=abs(a-b);if(x==0&&y==0){zeroCost+=abs(a-b);textureEnergy+=abs(a-centerLum);}}
 err+=.018*length(vec2(float(x),float(y)));if(err<cost){cost=err;best=d;}}
 float confidence=smoothstep(.015,.15,textureEnergy)*clamp(1.-cost*.8,0.,1.);float improvement=max(0.,zeroCost-cost);if(length(best)>0.)confidence*=smoothstep(.012,.12,improvement);outColor=vec4(best*size/(4.*reach)+.5,confidence,1.);}
`;
const denseFS=header+`
uniform sampler2D previous,coarse;uniform float reach;
float prevLum(vec2 p){return lum(texture(previous,bound(p)).rgb);}
void main(){vec3 seed=texture(coarse,uv).rgb;vec2 d=(seed.xy-.5)*4.*reach/size;vec2 px=1./size;float quality=0.;
 for(int it=0;it<3;it++){float xx=0.,xy=0.,yy=0.,xt=0.,yt=0.,err=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 p=uv+vec2(float(i),float(j))*px*2.;vec2 q=p+d;float gx=(prevLum(q+vec2(px.x,0.))-prevLum(q-vec2(px.x,0.)))*.5;float gy=(prevLum(q+vec2(0.,px.y))-prevLum(q-vec2(0.,px.y)))*.5;float delta=lum(sampleAt(p))-prevLum(q);xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;xt+=gx*delta;yt+=gy*delta;err+=abs(delta);}float det=(xx+.012)*(yy+.012)-xy*xy;vec2 stepV=vec2((yy+.012)*xt-xy*yt,(xx+.012)*yt-xy*xt)/max(det,1e-6);d+=clamp(stepV,vec2(-2.),vec2(2.))*px;d=clamp(d,-2.*reach*px,2.*reach*px);quality=clamp(1.-err/9.*3.,0.,1.)*smoothstep(.0001,.007,xx+yy);}
 quality*=mix(.45,1.,seed.z);d*=smoothstep(.04,.28,quality);outColor=vec4(clamp(d*size/(4.*reach)+.5,0.,1.),quality,1.);}
`;
const driftFieldFS=header+`
uniform sampler2D previousFlow;uniform float hasPrior,frameStep;
void main(){
 vec3 current=texture(image,uv).rgb,older=texture(previousFlow,uv).rgb;
 float confidence=older.z*pow(.968,max(.2,frameStep))*hasPrior;
 // P-frame repetition: retain an earlier measured vector when the current
 // correspondence fails. It expires; this is intentional stale data, not
 // a claim that the earlier displacement matches the new image.
 vec2 a=current.xy-.5,b=older.xy-.5;
 bool inconsistent=confidence>.18&&current.z<.60&&length(b)>.012&&(dot(a,b)<0.||length(a)>3.*length(b));
 bool useCurrent=current.z>.13 && (length(a)>.012||confidence<.12)&&!inconsistent;
 outColor=vec4(useCurrent?current:vec3(older.xy,confidence),1.);
}
`;
const driftMoshFS=header+`
uniform sampler2D memory,flow,previous,previousFlow;uniform float amount,hold,smear,decay,reach,seed,age,historyLimit,fade,frameStep,gopLength;
uniform vec2 fieldSize;uniform float previousFlowReady;
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-(c.r+c.b)*.5);}
vec3 rgb(vec3 c){return vec3(c.x+.5*c.y-.5*c.z,c.x+.5*c.z,c.x-.5*c.y-.5*c.z);}
bool inFrame(vec2 p){return all(greaterThanEqual(p,vec2(.5)/size))&&all(lessThanEqual(p,1.-vec2(.5)/size));}
vec3 clipRGB(vec3 c){return clamp(rgb(c),0.,1.);}
void main(){
 vec2 pix=gl_FragCoord.xy;
 vec3 fresh=sampleAt(uv);
 float strength=clamp(amount*fade,0.,1.),phase=mod(max(age,0.),gopLength),gop=floor(max(age,0.)/gopLength);
 // An actual I-picture, or a completed fade, recovers the exact current source.
 if(strength<=.001||phase<.16){outColor=vec4(fresh,1.);return;}
 vec3 raw=texture(flow,uv).rgb,stale=texture(previousFlow,uv).rgb;
 vec2 v=(raw.xy-.5)*4.*reach,held=(stale.xy-.5)*4.*reach;
 float rawConf=raw.z,staleConf=stale.z*previousFlowReady;
 bool rawMoves=rawConf>.105&&length(v)>.30;
 bool canRepeat=staleConf>.075&&length(held)>.32;
 vec2 measured=rawMoves?v:vec2(0.);
 // A low-confidence cut may reuse a previously measured P-vector. Motion
 // vectors stay in source pixel units and are never inferred from the art.
 vec2 cellCenter=(floor(uv*fieldSize)+.5)/fieldSize;float localResidual=length(sampleAt(cellCenter)-texture(previous,cellCenter).rgb);
 bool repeated=canRepeat&&(localResidual>.13||!rawMoves);
 vec2 direction=repeated?held:(rawMoves?v:vec2(0.));
 bool horizontal=abs(direction.x)>=abs(direction.y);
 vec2 axis=horizontal?vec2(1.,0.):vec2(0.,1.);
 float longitudinal=dot(pix,axis),transverse=dot(pix,axis.yx);
 float laneWidth=2.+5.*hash(vec2(floor(transverse/24.),gop+seed));
 float lane=floor(transverse/laneWidth),spanLen=max(54.,dot(size,axis)*.65),offset=39.*hash(vec2(lane,gop));
 float span=floor((longitudinal+offset)/spanLen);
 // Repeated P-slices use an actual measured vector selected along the same
 // ribbon. This keeps contiguous luma pixels coherent rather than changing
 // displacement on every adjacent dense-field pixel.
 vec2 origin=axis*((span+.5)*spanLen-offset)+axis.yx*((lane+.5)*laneWidth);
 float score=-1.;
 for(int i=-2;i<=2;i++){
  vec2 probe=bound((origin+axis*(float(i)*spanLen*.19))/size);
  vec3 r=texture(flow,probe).rgb,h=texture(previousFlow,probe).rgb;
  vec3 m=repeated?h:r;
  vec2 q=(m.xy-.5)*4.*reach;
  bool compatible=length(q)>.32&&(abs(q.x)>=abs(q.y))==horizontal&&(length(direction)<.32||dot(direction,q)>0.);
  float confidence=m.z*(repeated?previousFlowReady:1.);
  if(compatible&&confidence>.12&&confidence>score){score=confidence;v=q;}
 }
 if(score>0.)direction=v;
 float speed=length(direction);
 // Slice-correlated error concealment rather than randomly missing square blocks.
 float rank=hash(vec2(lane,span+floor(seed)*.37+gop*11.));
 float activity=max(smoothstep(.15,1.2,speed),smoothstep(.06,.28,localResidual));
 float carry=clamp(strength*(.67+.30*hold)*mix(.30,1.,activity),0.,min(.98,historyLimit+.04));
 // Deliberate P-frame repetition accumulates a directional streak through
 // the corrupted decoder history. Repetition amount is fixed per slice/GOP.
 float repeats=1.+floor((1.+3.*smear)*strength*mix(.52,1.20,hash(vec2(lane,gop+7.))));
 vec2 d=round(direction*repeats);
 // Integer pixel prediction, with chroma on an older even-addressed sample.
 vec2 q=uv+d/size;
 if(!inFrame(q)||rank>=carry||(!rawMoves&&!canRepeat&&localResidual<.018)){outColor=vec4(fresh,1.);return;}
 // One contiguous slice is refreshed at a time; keyframes are the real reset.
 float laneRefresh=mod(abs(lane+5.*span),23.);
 if(laneRefresh==mod(floor(phase*5.),23.)&&decay>.02){outColor=vec4(fresh,1.);return;}
 vec3 old=yc(texelFetch(memory,ivec2(q*size),0).rgb);
 vec2 chromaPix=floor((pix+d*mix(1.,1.16,strength))*.5)*2.+.5;
 vec2 qc=clamp(chromaPix/size,vec2(.5)/size,1.-vec2(.5)/size);
 vec3 chroma=yc(texelFetch(memory,ivec2(qc*size),0).rgb);
 // Packet loss is correlated along a strip, not every decoded pixel.
 bool chromaPacketLost=hash(vec2(lane+31.,span+gop))<.34*strength;
 if(chromaPacketLost)old.yz=chroma.yz;
 vec2 rawQ=clamp(uv+round(measured)/size,vec2(.5)/size,1.-vec2(.5)/size);
 vec3 residual=yc(fresh)-yc(texture(previous,rawQ).rgb);
 // P-picture residuals belong to the clean preceding image, not to the
 // intentionally damaged reference. Mismatch creates luma and chroma drift.
 float quantY=mix(.012,.075,strength),quantC=mix(.025,.18,strength);
 vec3 quant=vec3(quantY,quantC,quantC);
 vec3 residualQ=round(residual/quant)*quant;
 float sliceGain=hash(vec2(lane+13.,span+gop));
 float freshY=yc(fresh).x;
 // Suppress a P residual on a dropped-I cut or repeated-vector slice rather
 // than burn an outline into the decoder memory on every iteration.
 // Repeated P-pictures commonly lose all residual data. Only intact
 // residual packets may update the decoded color, preserving coherent
 // stale image texture on the remaining strips.
 bool residualIntact=hash(vec2(lane+73.,span+gop*3.))<mix(.90,.22,strength);
 float residualGain=(residualIntact?1.:0.)*(1.-.72*strength)*(1.-smoothstep(.04,.20,localResidual))*mix(.72,1.,sliceGain);
 vec3 adj=clamp(residualQ*residualGain,vec3(-.027,-.045,-.045),vec3(.040,.045,.045));
 vec3 decoded=old+adj;
 // Empty reference support is an intra-refresh decision: use the true new
 // source intact, instead of dimming it or fabricating a dark replacement.
 if(freshY>.10&&(old.x<.064||decoded.x<freshY*.49)){outColor=vec4(fresh,1.);return;}
 // A moving old strip may extend over the now-empty source. Repeating an
 // unreceived P residual transports that old pigment instead of erasing it.
 if(freshY<.08&&old.x>.10)decoded=old;
 outColor=vec4(clipRGB(decoded),1.);
}
`;

// Display-only optical layer for the authenticated directional comparison.
// Decoder memory remains the original accepted RGB and motion vectors.
const codecDitherFS=header+`
uniform float amount;
float rank4(ivec2 p){int rank=0;for(int i=0;i<2;i++){int x=(p.x>>i)&1,y=(p.y>>i)&1;rank=rank*4+((x^y)*2+y);}return (float(rank)+.5)/16.;}
void main(){
 vec4 a=texture(image,bound(uv));float strength=clamp(amount,0.,1.);
 // Hard preserve black canvas and decoded-alpha support. No new pigment beyond
 // existing decoded ribbons; old reference trails remain intentional.
 if(strength<=.001||a.a<=0.||max(a.r,max(a.g,a.b))<=.001){outColor=a;return;}
 float levels=12.,d=rank4(ivec2(floor(gl_FragCoord.xy/2.)));
 vec3 ink=clamp(floor(a.rgb*(levels-1.)+d)/(levels-1.),0.,1.);
 outColor=vec4(mix(a.rgb,ink,strength),a.a);
}
`;
const hardMoshFS=header+`
uniform sampler2D memory,flow,previous;uniform float amount,hold,smear,decay,reach,seed,age,historyLimit,fade,frameStep;uniform vec2 fieldSize;
void main(){
 vec2 block=floor(uv*fieldSize),center=(block+.5)/fieldSize;
 vec3 mv=texture(flow,center).rgb;vec2 motion=round((mv.xy-.5)*4.*reach*smoothstep(.05,.30,mv.z));
 // Equal unprocessed source blocks have no measured displacement. Keep stale memory in place, but never regenerate motion after a complete fresh refresh.
 vec2 quarter=.25/fieldSize;float residual=0.;
 for(int iy=-1;iy<=1;iy++) for(int ix=-1;ix<=1;ix++){
  vec2 sampleUV=bound(center+vec2(float(ix),float(iy))*quarter);
  ivec2 samplePixel=clamp(ivec2(sampleUV*size),ivec2(0),ivec2(size)-ivec2(1));
  residual=max(residual,length(texelFetch(image,samplePixel,0).rgb-texelFetch(previous,samplePixel,0).rgb));
 }
 if(residual<=.001)motion=vec2(0.);
 ivec2 p=ivec2(gl_FragCoord.xy),q=p+ivec2(motion);
 bool valid=all(greaterThanEqual(q,ivec2(0)))&&all(lessThan(q,ivec2(size)));
 vec3 fresh=sampleAt(uv);float phase=mod(max(age,0.),4.5),gop=floor(max(age,0.)/4.5);
 float selected=min(historyLimit,clamp(amount*fade,0.,1.)*(.65+.35*hold));
 float rank=hash(floor(block*.5)+vec2(floor(seed),gop));
 int refreshLane=(int(block.x)+3*int(block.y))&7;
 bool refresh=phase<.15||refreshLane==int(floor(phase*(1.+3.*decay)))%8;
 bool retain=rank<selected&&!refresh&&valid;
 vec3 old=retain?texelFetch(memory,q,0).rgb:fresh;
 if(retain&&lum(old)<=.055&&lum(fresh)>.10)retain=false;
 outColor=vec4(retain?old:fresh,1.);
}
`;
const moshFS=header+`
uniform sampler2D memory,flow;uniform float amount,hold,smear,decay,reach,seed,age,historyLimit,fade,frameStep;uniform vec2 fieldSize;
void main(){vec2 block=floor(uv*fieldSize);vec3 mv=texture(flow,uv).rgb;vec2 d=(mv.xy-.5)*4.*reach/size;
 vec3 fresh=sampleAt(uv);float gate=hash(block+floor(seed));float selected=1.-smoothstep(amount*1.15,amount*1.15+.20,gate);float motion=clamp(length(d*size)/max(reach,1.),0.,1.);
 vec2 blockMotion=(texture(flow,(block+.5)/fieldSize).xy-.5)*4.*reach/size;
 vec2 q=uv+mix(blockMotion,d,mv.z*.85)*smoothstep(.015,.30,mv.z)*(1.+smear*1.4);vec3 old=texture(memory,bound(q)).rgb;
 float retention=pow(mix(.94,.998,hold)*(1.-decay*.045),frameStep);retention*=mix(.72,1.,mv.z);retention*=mix(.95,1.,motion);float refresh=smoothstep(.985,1.,hash(block+vec2(floor(age*.35),seed)))*.8;
 float weight=selected*retention*(1.-refresh)*fade;weight=min(weight,historyLimit);if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))weight=0.;outColor=vec4(mix(fresh,old,weight),1.);}
`;
// Deliberately lossy macroblock prediction: hard stale blocks, bounded integer displacements, cyclic intra refresh.
const codecStudyFS=header+`
uniform sampler2D memory,flow;uniform float amount,age,reach;uniform vec2 fieldSize;
void main(){
 vec2 block=floor(uv*fieldSize),center=(block+.5)/fieldSize;
 vec3 fresh=sampleAt(uv),mv=texture(flow,center).rgb;
 // Actual preceding-source block motion, quantized to full pixels. No fabricated RGB displacement.
 vec2 d=round((mv.xy-.5)*4.*reach)*step(.08,mv.z);
 vec2 q=uv+d/size;
 float core=length((center-vec2(.5,.5))/vec2(.19,.26));
 bool refresh=mod(block.x+3.*block.y,8.)==mod(floor(age*2.),8.);
 bool valid=all(greaterThanEqual(q,.5/size))&&all(lessThanEqual(q,1.-.5/size));
 bool predict=core>1.&&hash(block+vec2(19.,7.))<.84&&!refresh&&valid;
 // A predicted block is entirely old at peak, not translucent fresh/old overlay.
 vec3 predicted=predict?texture(memory,bound(q)).rgb:fresh;
 outColor=vec4(mix(fresh,predicted,clamp(amount,0.,1.)),1.);
}`;
// Sort contiguous eligible pixels inside bounded runs. Actual discrete samples,
// no randomly offset neighbours and no translucent overlay. At half resolution.
const sortFS=header+`
uniform float amount,threshold,seed;uniform int vertical,order,metric,runLength;
float keyAt(ivec2 pos){vec3 c=texelFetch(image,clamp(pos,ivec2(0),ivec2(size)-1),0).rgb;if(metric==1)return max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));if(metric==2){vec3 d=texelFetch(image,clamp(pos+ivec2(1,0),ivec2(0),ivec2(size)-1),0).rgb;vec3 e=texelFetch(image,clamp(pos+ivec2(0,1),ivec2(0),ivec2(size)-1),0).rgb;return clamp(mix(abs(lum(c)-lum(d)),abs(lum(c)-lum(e)),vertical==1?.78:.22)*8.,0.,1.);}return lum(c);}
vec4 encodeIndex(int n){return vec4(float(n&255)/255.,float((n>>8)&255)/255.,0.,1.);}
void main(){ivec2 pos=ivec2(gl_FragCoord.xy),axis=vertical==1?ivec2(0,1):ivec2(1,0);int n=vertical==1?pos.y:pos.x;int crossAxis=vertical==1?pos.x:pos.y;int shift=int(hash(vec2(float(crossAxis/3),seed))*float(runLength));int local=(n+shift)%runLength;int maxN=vertical==1?int(size.y):int(size.x);ivec2 base=pos-axis*local;
 float lo=threshold*.72*(1.-amount*.65);float hi=1.-(1.-threshold)*.21*(1.-amount);float k=keyAt(pos);if(k<lo||k>hi){outColor=encodeIndex(n);return;}
 int first=local,last=local;for(int j=1;j<128;j++){if(local-j<0||n-j<0)break;float v=keyAt(pos-axis*j);if(v<lo||v>hi)break;first=local-j;}for(int j=1;j<128;j++){if(local+j>=runLength||n+j>=maxN)break;float v=keyAt(pos+axis*j);if(v<lo||v>hi)break;last=local+j;}
 int count=last-first+1;if(count<2){outColor=encodeIndex(n);return;}float keys[128];int indices[128];bool desc=order==1||(order==2&&((crossAxis/4)%2==0));for(int i=0;i<128;i++){indices[i]=i;keys[i]=i<count?(desc?-keyAt(base+axis*(first+i)):keyAt(base+axis*(first+i))):2.;}
 // Bitonic sorting network. Stable tie-break prevents grain flicker.
 int networkSize=2;for(int j=0;j<6;j++){if(networkSize<count)networkSize*=2;}for(int level=2;level<=128;level*=2){if(level>networkSize)break;for(int stride=level/2;stride>0;stride/=2){for(int i=0;i<128;i++){if(i>=networkSize)break;int j=i^stride;if(j>i){bool up=(i&level)==0;bool gt=keys[i]>keys[j]||(keys[i]==keys[j]&&indices[i]>indices[j]);if(gt==up){float v=keys[i];keys[i]=keys[j];keys[j]=v;int idx=indices[i];indices[i]=indices[j];indices[j]=idx;}}}}}
 outColor=encodeIndex(n-local+first+indices[local-first]);}
`;
const autoSortFS=sortFS.replaceAll("128","32");
const sortApplyFS=header+`
uniform sampler2D mapping;uniform vec2 mapSize;uniform int vertical;uniform float amount;
void main(){ivec2 cell=clamp(ivec2(floor(uv*mapSize)),ivec2(0),ivec2(mapSize)-1);vec2 code=texelFetch(mapping,cell,0).rg;int src=int(round(code.r*255.))+256*int(round(code.g*255.));float n=vertical==1?float(cell.y):float(cell.x);vec2 axis=vertical==1?vec2(0.,1.):vec2(1.,0.);vec2 p=uv+axis*(float(src)-n)/mapSize;outColor=vec4(mix(sampleAt(uv),sampleAt(p),amount),1.);}
`;
const blendFS=header+`uniform sampler2D other;uniform float amount;void main(){outColor=vec4(mix(sampleAt(uv),texture(other,uv).rgb,amount),1.);}`;
const blurFS=header+`
uniform vec2 direction;uniform float radius;
void main(){vec2 d=direction*radius/size;vec3 c=sampleAt(uv)*.227027;c+=(sampleAt(uv+d*1.384615)+sampleAt(uv-d*1.384615))*.316216;c+=(sampleAt(uv+d*3.230769)+sampleAt(uv-d*3.230769))*.070270;outColor=vec4(c,1.);}
`;
const finishFS=header+`
uniform sampler2D glyphs,glyphSdf,blurred,glyphMemory,blueNoise,glyphRawCoverage,glyphRawSource;uniform float glyphEdgeCoverageStudy;uniform float fx[43];uniform float compressionPrintStudy;uniform float seed,time,glyphSize,edgeMode,blurReady,memoryReady;uniform int glyphRow,ditherMode;uniform vec2 glyphOrigin;uniform float glyphSpread,glyphPaper,glyphMorph,emojiRecolored;uniform vec3 paletteA,paletteB,paletteC;
float bayer(ivec2 p,int n){int rank=0;for(int i=0;i<3;i++){if((1<<i)>=n)break;int x=(p.x>>i)&1,y=(p.y>>i)&1;rank=rank*4+((x^y)*2+y);}return (float(rank)+.5)/float(n*n);}
vec3 quant(vec3 c,float levels,float t){return clamp(floor(c*(levels-1.)+t)/(levels-1.),0.,1.);}
vec3 source(vec2 p){return sampleAt(p);}
void main(){vec2 p=uv,px=1./size;
 float block=1.+pow(fx[4],1.65)*55.;float w0=floor(block),w1=w0+1.;vec2 p0=(floor(uv*size/w0)*w0+w0*.5)/size,p1=(floor(uv*size/w1)*w1+w1*.5)/size;
 vec3 c=fx[4]>.001?mix(source(p0),source(p1),smoothstep(0.,1.,fract(block))):source(p);float l=lum(c);
 if(fx[41]>.001){vec2 d=(p-.5)*fx[41]*.065;c=vec3(source(p+d).r,c.g,source(p-d).b);}
 if(fx[42]>.001){vec2 d=normalize(vec2(cos(seed*.18),sin(seed*.18)))*fx[42]*.022;vec3 sm=vec3(0.);for(int i=-4;i<=4;i++)sm+=source(p+d*float(i)/4.);c=mix(c,sm/9.,fx[42]);}
 if(fx[32]>.001){vec3 trail=source(p-vec2(.018*fx[32],0.));c=mix(c,vec3(trail.r,c.g,trail.b),fx[32]*.65);}
 if(fx[29]>.001&&blurReady>.5){vec3 bloom=texture(blurred,p).rgb;c+=max(bloom-vec3(.10),vec3(0.))*fx[29]*.8;}
 if(fx[30]+fx[31]+fx[35]>.001){vec3 a=source(p+vec2(px.x,0.)),b=source(p-vec2(px.x,0.)),d=source(p+vec2(0.,px.y)),e=source(p-vec2(0.,px.y));vec3 lap=4.*c-a-b-d-e;float edge=clamp(length(vec2(lum(a-b),lum(d-e)))*2.8,0.,1.);c+=lap*fx[31]*.9;c=mix(c,c*.3+paletteB*edge*.9,fx[30]);float support=smoothstep(.002,.045,max(max(max(c.r,c.g),c.b),max(max(lum(a),lum(b)),max(lum(d),lum(e)))));c=mix(c,vec3(.48+lum(a-b+d-e)*2.)*support,fx[35]);}
 l=lum(c);if(fx[39]>.001)c=mix(c,mix(paletteA*.12,paletteC,smoothstep(.02,.85,l))*smoothstep(.001,.045,max(c.r,max(c.g,c.b))),fx[39]);if(fx[38]>.001){float support=smoothstep(.002,.07,max(c.r,max(c.g,c.b)));vec3 reversed=mix(c,1.-c,smoothstep(vec3(.16),vec3(.43),c));c=mix(c,reversed*support,fx[38]);}
 if(fx[25]>.001){if(compressionPrintStudy>.5){float a=clamp(fx[25]/.88,0.,1.),levels=mix(36.,5.,pow(a,.70)),y=lum(c),lo=floor(levels),hi=lo+1.;float yq=mix(floor(y*(lo-1.)+.5)/(lo-1.),floor(y*(hi-1.)+.5)/(hi-1.),fract(levels));vec3 poster=clamp(c*yq/max(.008,y),0.,1.);c=mix(c,poster,smoothstep(0.,.20,fx[25]));}else{float levels=max(2.,mix(128.,3.,pow(fx[25],.55)));c=mix(c,mix(quant(c,floor(levels),.5),quant(c,floor(levels)+1.,.5),fract(levels)),smoothstep(0.,.28,fx[25]));}}
 if(fx[11]>.001){float ll=lum(c);float local=(lum(source(p+vec2(.025,0.)))+lum(source(p-vec2(.025,0.)))+lum(source(p+vec2(0.,.025)))+lum(source(p-vec2(0.,.025))))*.25;float support=smoothstep(.008,.05,max(c.r,max(c.g,c.b)));float th=clamp(local*mix(.68,.94,fx[11]),.025,.38);float cut=smoothstep(th-.012,th+.012,ll);c=mix(c,mix(vec3(0.),vec3(.90),cut)*support,smoothstep(.01,.80,fx[11]));}
 if(fx[7]>.001||fx[28]>.001){float amt=max(fx[7],fx[28]);float levels=max(2.,mix(64.,2.,pow(amt,.65)));float spacing=1.+floor(hash(vec2(seed,28.))*3.);ivec2 cell=ivec2(floor(p*size/spacing));float d=ditherMode==-1?texelFetch(blueNoise,ivec2(cell.x&63,cell.y&63),0).r:ditherMode==0?hash(vec2(cell)):bayer(cell,max(2,ditherMode));if(fx[28]>.001)d=mix(d,hash(vec2(cell)+floor(seed)),smoothstep(-.08,.08,fx[28]-fx[7]));c=mix(c,mix(quant(c,floor(levels),d),quant(c,floor(levels)+1.,d),fract(levels)),smoothstep(0.,.28,amt));}
 if(fx[27]>.001){mat2 rot=mat2(.866,.5,-.5,.866);float pitch=8.+4.*hash(vec2(seed,27.));vec2 q=rot*(p*size)/pitch;vec2 center=transpose(rot)*(floor(q)+.5)*pitch/size;vec3 sampleColor=source(center);float tone=clamp(lum(sampleColor),0.,1.);float radius=sqrt(tone)*.70;float ink=(1.-smoothstep(radius-.045,radius+.045,length(fract(q)-.5)))*smoothstep(.001,.025,max(sampleColor.r,max(sampleColor.g,sampleColor.b)));vec3 paper=vec3(0.),pigment=mix(paletteA*max(.14,tone),sampleColor,.65);c=mix(c,mix(paper,pigment,ink),smoothstep(.0,.36,fx[27]));}
 if(fx[33]>.001)c*=1.-fx[33]*.32*(.5+.5*cos(p.y*size.y*3.14159265));
 // Full-frame glyph reconstruction from the composed, warped image, not the original scene.
 if(fx[8]>.001){float cellH=mix(4.,48.,glyphSize);vec2 grid=max(vec2(1.),floor(size/vec2(cellH*.58,cellH)));vec2 ij=floor(uv*grid),f=fract(uv*grid);vec2 center=(ij+.5)/grid;vec3 ink=memoryReady>.5?texture(glyphMemory,center).rgb:source(center);float v=pow(clamp(lum(ink)*1.15,0.,1.),.68);float level=v*15.;int id=int(clamp(floor(level+.5),0.,15.));float turn=0.;if(edgeMode>.5&&glyphRow!=7){vec2 d=.48/grid;float gx=lum(texture(glyphMemory,center+vec2(1./grid.x,0.)).rgb)-lum(texture(glyphMemory,center-vec2(1./grid.x,0.)).rgb);float gy=lum(texture(glyphMemory,center+vec2(0.,1./grid.y)).rgb)-lum(texture(glyphMemory,center-vec2(0.,1./grid.y)).rgb);if(length(vec2(gx,gy))>.32){if(glyphRow==2)turn=.14*clamp(gx-gy,-1.,1.);else id=abs(gx)>abs(gy)*1.7?17:abs(gy)>abs(gx)*1.7?16:gx*gy>0.?18:19;}}
 vec2 warp=vec2(sin(center.y*9.+time*.13),sin(center.x*7.-time*.11))*.025*fx[8];vec2 tilePos=vec2(f.x,1.-f.y)-.5;tilePos=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*tilePos;vec2 local=clamp(tilePos+.5+warp,vec2(.025),vec2(.975));vec2 coord=(vec2(float(id),float(glyphRow))+local)/vec2(20.,8.);vec4 glyph=texture(glyphs,coord);if(glyphRow!=7){float field=texture(glyphSdf,coord).r;if(glyphMorph>=0.&&id<16){float rank=clamp(level+glyphMorph,0.,15.);float lo=floor(rank),hi=min(15.,lo+1.);vec2 a=(vec2(lo,float(glyphRow))+local)/vec2(20.,8.),b=(vec2(hi,float(glyphRow))+local)/vec2(20.,8.);field=mix(texture(glyphSdf,a).r,texture(glyphSdf,b).r,smoothstep(0.,1.,fract(rank)));}float feather=clamp(fwidth(field)*.55,.018,.09);glyph.a=smoothstep(.5-feather,.5+feather,field);}vec3 bg=vec3(0.);float inkLum=lum(ink);vec3 paletteInk=mix(mix(paletteA,paletteB,smoothstep(.10,.55,inkLum)),paletteC,smoothstep(.45,.92,inkLum));float inkMax=max(.001,max(ink.r,max(ink.g,ink.b)));vec3 sourceHue=ink/inkMax;float saturation=(inkMax-min(ink.r,min(ink.g,ink.b)))/inkMax;vec3 chromatic=mix(paletteInk/max(.001,max(paletteInk.r,max(paletteInk.g,paletteInk.b))),sourceHue,smoothstep(.06,.45,saturation)*.88);float chromaLum=lum(chromatic);chromatic=clamp(vec3(chromaLum)+(chromatic-vec3(chromaLum))*1.18,0.,1.);vec3 textColor=chromatic*mix(.38,1.,v);if(glyphRow==7&&emojiRecolored<.5)textColor=glyph.rgb*mix(.65,1.,v);if(glyphPaper>2.5){bg=vec3(.98);textColor=mix(vec3(.035),paletteA*.24,v);}else if(glyphPaper>1.5){float field=.5+.5*sin(center.y*5.+center.x*3.+time*.12);bg=vec3(smoothstep(.15,.85,field));textColor=mix(1.-bg,paletteC,.25)*mix(.50,1.,v);}else if(glyphPaper>.5){bg=vec3(.06);textColor=mix(textColor,paletteC,.25);}vec3 art=mix(bg,textColor,glyph.a*smoothstep(.001,.025,inkMax));float dist=length((center-glyphOrigin)*vec2(size.x/size.y,1.));float farthest=length(max(glyphOrigin,1.-glyphOrigin)*vec2(size.x/size.y,1.));float radius=glyphSpread*(farthest+.20);float order=clamp(.12+.60*dist/max(.01,farthest)+.18*hash(ij+floor(seed))+.10*(1.-v),0.,1.);float gate=smoothstep(order-.18,order+.12,glyphSpread)*smoothstep(.018,.38,fx[8])*smoothstep(.001,.025,inkMax);if(glyphMorph>=0.&&glyphRow!=7&&id<16)gate*=.83*smoothstep(.002,.035,max(c.r,max(c.g,c.b)));c=mix(c,art,gate);
 // Source-bound soft silhouette: use original coverage, never dithered luminance as occupancy.
 if(glyphEdgeCoverageStudy>.5){
   float rawA=texelFetch(glyphRawCoverage,ivec2(gl_FragCoord.xy),0).a;
   if(rawA>0.&&rawA<.12){
     float cellSupport=0.;vec3 sourceSum=vec3(0.);
     // Same chart cell is sampled regardless of the current pixel location.
     for(int yy=-1;yy<=1;yy++)for(int xx=-1;xx<=1;xx++){
       vec2 sp=bound(center+vec2(float(xx),float(yy))*.37/grid);
       cellSupport+=texture(glyphRawCoverage,sp).a/9.;
       sourceSum+=texture(glyphRawSource,sp).rgb/9.;
     }
     if(cellSupport>.005){
       vec3 coveredInk=clamp(sourceSum/max(.005,cellSupport),0.,1.);
       float coveredTone=pow(clamp(lum(coveredInk)*1.15,0.,1.),.68);
       int coveredID=int(clamp(floor(coveredTone*15.+.5),1.,15.));
       vec2 coveredCoord=(vec2(float(coveredID),float(glyphRow))+local)/vec2(20.,8.);
       vec4 supportedGlyph=texture(glyphs,coveredCoord);
       float mark=supportedGlyph.a;
       if(glyphRow!=7){
         // Keep actual atlas edge contrast; this is the same discrete tile, not noise or a rim.
         float field=texture(glyphSdf,coveredCoord).r;
         mark=smoothstep(.46,.54,field);
       }
       vec3 markColor=glyphRow==7?supportedGlyph.rgb:coveredInk;
       float admit=smoothstep(.005,.025,cellSupport);
       float edgeInk=clamp(rawA/.032,0.,1.)*(1.-smoothstep(.075,.12,rawA))*admit;
       float reveal=smoothstep(order-.18,order+.12,glyphSpread)*smoothstep(.018,.38,fx[8]);
       vec3 supportedMark=markColor*mark*edgeInk*reveal*.82;
       c=max(c,supportedMark);
     }
   }
 }
 }
outColor=vec4(clamp(c,0.,1.),1.);}
`;
const copyFS=header+`uniform float beatSaturation,beatIllumination;void main(){vec4 c=texture(image,uv);c.rgb=mix(vec3(lum(c.rgb)),c.rgb,1.+.65*beatSaturation)*(1.+.22*beatIllumination);outColor=c;}`;

const memoryFS=header+`uniform sampler2D previous;uniform float amount;uniform vec2 cellStep;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=sampleAt(uv+vec2(float(x),float(y))*cellStep*.30);c/=9.;outColor=vec4(amount>=.999?c:mix(texture(previous,uv).rgb,c,amount),1.);}`;
// True sequential error diffusion, intentionally optional: only small buffers are read back.
export function diffuseRGBA(bytes,w,h,levels,kind,scratch){
 const kernels={fs:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]],atkinson:[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]],sierra:[[1,0,.5],[-1,1,.25],[0,1,.25]]};const k=kernels[kind]||kernels.fs;
 const f=scratch?.values||new Float32Array(w*h*3);for(let i=0;i<w*h;i++)for(let c=0;c<3;c++)f[i*3+c]=bytes[i*4+c]/255;const out=scratch?.output||new Uint8Array(bytes.length);
 // Readback is bottom-up. Process rows top to bottom, alternating direction.
 for(let y=h-1;y>=0;y--){const dir=(h-1-y)%2===0?1:-1;for(let u=0;u<w;u++){const x=dir===1?u:w-1-u,i=y*w+x;for(let c=0;c<3;c++){const v=Math.max(0,Math.min(1,f[i*3+c])),q=Math.round(v*(levels-1))/(levels-1);out[i*4+c]=Math.round(q*255);const e=v-q;for(const [dx,dy,weight] of k){const nx=x+dx*dir,ny=y-dy;if(nx>=0&&nx<w&&ny>=0&&ny<h)f[(ny*w+nx)*3+c]+=e*weight;}}out[i*4+3]=255;}}
 return out;
}
function makeNoise(gl){const n=64,N=n*n,dist=new Float32Array(N).fill(1e9),used=new Uint8Array(N),out=new Uint8Array(N);let pick=1217;for(let rank=0;rank<N;rank++){used[pick]=1;out[pick]=Math.floor(rank*256/N);const px=pick%n,py=Math.floor(pick/n);let best=-1,idx=0;for(let j=0;j<N;j++){if(used[j])continue;let dx=Math.abs(j%n-px),dy=Math.abs(Math.floor(j/n)-py);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);dist[j]=Math.min(dist[j],dx*dx+dy*dy);const v=dist[j]+((j*2654435761>>>0)%997)*.0005;if(v>best){best=v;idx=j;}}pick=idx;}const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,out);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);return t;}
const charsets=[['ascii',' .,:;!ilI?+=xXoO0123456789#%@MW&'],['latin',' .abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'],['ukrainian',' .абвгґдеєжзиіїйклмнопрстуфхцчшщьюяАБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'],['greek',' .αβγδεζηθικλμνξοπρστυφχψωΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'],['blocks',' ░▒▓▏▎▍▌▋▊▉█▀▄▖▗▘▙▚▛▜▝▞▟'],['braille',' '+Array.from({length:255},(_,i)=>String.fromCodePoint(0x2801+i)).join('')],['symbols',' .·∴∵∷×÷±⊕⊗∩∪∫∑∂∇∎⌘⌗◇◆□■△▲▽▼'],['emoji',' ⚪⚫🔹🔸⭐🌙🌞🌿🍃🌸🍄🐚🦋🪲🌀🌊🔥💎💀👁️🪐🌍']];
// The existing atlas owns the stable row order. New source reconstruction uses its raw alpha, not old overlay.
const asciiStudyLabels=Object.freeze({ascii:'ASCII characters',latin:'Latin letters',ukrainian:'Ukrainian letters',greek:'Greek letters',blocks:'Blocks',braille:'Braille',symbols:'Technical symbols',emoji:'Emoji / icons (recolored)'});
export const asciiStudyStyles=Object.freeze([...charsets.map(([id],row)=>Object.freeze({id,row,label:asciiStudyLabels[id]})),Object.freeze({id:"emoji-original",row:7,label:"Emoji / icons (original colors)"})]);
export function asciiStudyStyleRow(id){return asciiStudyStyles.find(s=>s.id===id)?.row??-1;}
function atlas(gl){const tile=40,c=document.createElement('canvas'),tmp=document.createElement('canvas');c.width=20*tile;c.height=8*tile;tmp.width=tmp.height=tile;const ctx=c.getContext('2d'),t=tmp.getContext('2d',{willReadFrequently:true});const measure=g=>{t.clearRect(0,0,tile,tile);t.font='36px monospace';t.textAlign='center';t.textBaseline='middle';t.fillStyle='white';t.fillText(g,tile/2,tile/2+1,tile-1);const a=t.getImageData(0,0,tile,tile).data;let density=0;for(let j=3;j<a.length;j+=4)density+=a[j];return density;};charsets.forEach(([name,chars],row)=>{const candidates=(name==='emoji'?chars.replace(/\uFE0F/g,''):chars);const ranked=Array.from(new Set(Array.from(candidates))).map(g=>({g,d:measure(g)})).sort((a,b)=>a.d-b.d);const selected=Array.from({length:16},(_,i)=>ranked[Math.round(i*(ranked.length-1)/15)].g);selected.push('─','│','╱','╲');selected.forEach((g,i)=>{measure(g);ctx.drawImage(tmp,i*tile,row*tile);});});const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const pixels=ctx.getImageData(0,0,c.width,c.height).data,sdf=new Uint8Array(c.width*c.height);for(let row=0;row<8;row++)for(let col=0;col<20;col++){const mask=new Uint8Array(tile*tile);for(let y=0;y<tile;y++)for(let x=0;x<tile;x++)mask[y*tile+x]=pixels[((row*tile+y)*c.width+col*tile+x)*4+3]>=128?1:0;const distance=to=>{let d=Float32Array.from(mask,v=>v===to?0:1e3);for(const dir of [1,-1])for(let k=0;k<tile*tile;k++){const i=dir===1?k:tile*tile-1-k,x=i%tile,y=Math.floor(i/tile);for(const [dx,dy,weight] of [[-dir,0,1],[0,-dir,1],[-dir,-dir,1.414],[dir,-dir,1.414]]){const u=x+dx,v=y+dy;if(u>=0&&u<tile&&v>=0&&v<tile)d[i]=Math.min(d[i],d[v*tile+u]+weight);}}return d;};const inside=distance(1),outside=distance(0);for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){const i=y*tile+x;sdf[(row*tile+y)*c.width+col*tile+x]=Math.round(255*Math.max(0,Math.min(1,.5+(outside[i]-inside[i])/16)));}}
 const sd=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sd);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,c.width,c.height,0,gl.RED,gl.UNSIGNED_BYTE,sdf);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);return {glyphs:tex,glyphSdf:sd,asciiCoverage:measureAsciiAtlasCoverage(pixels,c.width,c.height)};}
const roomFS=header+`
uniform sampler2D room;uniform float beatSaturation,beatIllumination;uniform float anchor,bend,stain,repeatAmt,time,glyphSpread,glyphStrength,glyphSize,halftoneStrength;uniform vec2 glyphOrigin;uniform vec3 paletteA,paletteB,paletteC;
vec3 baseAt(vec2 q){return texture(room,bound(q)).rgb;}
void main(){vec2 px=1./size;vec3 src=baseAt(uv),processed=sampleAt(uv);float l=lum(src);float edge=clamp((abs(lum(baseAt(uv+vec2(px.x*2.,0.)))-lum(baseAt(uv-vec2(px.x*2.,0.))))+abs(lum(baseAt(uv+vec2(0.,px.y*2.)))-lum(baseAt(uv-vec2(0.,px.y*2.)))))*4.,0.,1.);
 float patchMask=.5+.5*sin(uv.x*8.0+uv.y*5.0+time*.065+2.*sin(uv.y*5.0-time*.04));float islands=smoothstep(.22,.78,patchMask);vec3 c=src; 
 vec3 ink=mix(paletteA,paletteB,patchMask);vec3 graded=mix(c,c*(.55+ink*1.35),stain*.60);graded+=edge*ink*.12*stain;
 float cellH=mix(4.,48.,glyphSize);vec2 grid=max(vec2(1.),floor(size/vec2(cellH*.58,cellH)));vec2 center=(floor(uv*grid)+.5)/grid;float dist=length((center-glyphOrigin)*vec2(size.x/size.y,1.));float farthest=length(max(glyphOrigin,1.-glyphOrigin)*vec2(size.x/size.y,1.));float radius=glyphSpread*(farthest+.20);float glyphGate=smoothstep(.02,.90,glyphSpread)*smoothstep(.018,.38,glyphStrength);float keep=clamp(anchor*(.36+.32*islands+.26*edge),0.,.88)*(1.-max(glyphGate,smoothstep(0.,.36,halftoneStrength)));vec3 result=mix(processed,graded,keep);result=mix(vec3(lum(result)),result,1.+.65*beatSaturation)*(1.+.22*beatIllumination);outColor=vec4(result,1.);}
`;
export function createEffects(gl,link,vs,vao, $,hardMosh=false,driftMosh=false){const jersey=createJerseyRenderer(gl,link,vs,vao);let jerseyFailed=false;const programs=Object.fromEntries(Object.entries({flow:flowFS,dense:denseFS,mosh:hardMosh?hardMoshFS:moshFS,sort:sortFS,autoSort:autoSortFS,sortApply:sortApplyFS,blend:blendFS,blur:blurFS,finish:finishFS,copy:copyFS,memory:memoryFS,room:roomFS}).map(([k,v])=>[k,link(vs,v)]));const {glyphs,glyphSdf,asciiCoverage}=atlas(gl),blueNoise=makeNoise(gl);let w=1,h=1,buf={},valid=false,mi=0,lastSection=-1,lastRenderClock=null,moshAge=0,ordinaryMoshOwnerToken=null,gi=0,glyphValid=false,glyphGrid="",lastGlyphTime=0,glyphSpread=0,glyphOrigin=[.5,.5],glyphActive=false,glyphPaper=0;const loc=new Map();const U=(p,k)=>{let m=loc.get(p);if(!m){m=new Map();loc.set(p,m);}if(!m.has(k))m.set(k,gl.getUniformLocation(p,k));return m.get(k);};function target(w,h,nearest=false){let tex=gl.createTexture(),fb;try{if(!tex)throw Error('texture');gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,nearest?gl.NEAREST:gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);fb=gl.createFramebuffer();if(!fb)throw Error('framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Effect framebuffer incomplete');return {tex,fb,w,h};}catch(e){if(!gl.isContextLost()){if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);}throw e;}}
 function resize(W,H){resetDrift();jersey.reset();jerseyFailed=false;codecReset();const old=buf;buf={};for(const a of Object.values(old)){gl.deleteTexture(a.tex);gl.deleteFramebuffer(a.fb);}w=W;h=H;const sw=Math.max(1,Math.round(w*.5)),sh=Math.max(1,Math.round(h*.5)),sortScale=Math.min(.5,480/w,320/h),sortW=Math.max(1,Math.round(w*sortScale)),sortH=Math.max(1,Math.round(h*sortScale));const allocated=[],allocate=(...args)=>{const a=target(...args);allocated.push(a);return a;};try{buf={previous:allocate(w,h),m0:allocate(w,h),m1:allocate(w,h),flow:allocate(Math.max(1,Math.ceil(w/16)),Math.max(1,Math.ceil(h/16))),dense:allocate(Math.max(1,Math.ceil(w/4)),Math.max(1,Math.ceil(h/4))),small:allocate(sortW,sortH,true),sorted:allocate(sortW,sortH,true),autoSmall:allocate(Math.max(1,Math.round(sortW*.60)),Math.max(1,Math.round(sortH*.60)),true),autoSorted:allocate(Math.max(1,Math.round(sortW*.60)),Math.max(1,Math.round(sortH*.60)),true),sortedFull:allocate(w,h),autoBlurA:allocate(sw,sh),autoBlurB:allocate(sw,sh),blurMix:allocate(w,h),finish:allocate(w,h),finalStage:allocate(w,h),roomComposite:allocate(w,h),diffusion:allocate(Math.max(1,Math.round(w*Math.min(1,320/w,240/h))),Math.max(1,Math.round(h*Math.min(1,320/w,240/h))),true)};glyphValid=false;glyphGrid="";valid=false;mi=0;}catch(e){buf={};glyphValid=false;glyphGrid="";valid=false;mi=0;if(!gl.isContextLost())for(const a of allocated){gl.deleteTexture(a.tex);gl.deleteFramebuffer(a.fb);}throw e;}finally{if(!gl.isContextLost())gl.bindFramebuffer(gl.FRAMEBUFFER,null);}}
 let driftReady=false,driftIndex=0;
 function resetDrift(){driftReady=false;driftIndex=0;}
 function driftField(raw,frameStep){
  if(!driftMosh)return raw.tex;
  if(!buf.drift0||buf.drift0.w!==raw.w||buf.drift0.h!==raw.h){
   for(const k of ['drift0','drift1']){if(buf[k]){gl.deleteTexture(buf[k].tex);gl.deleteFramebuffer(buf[k].fb);delete buf[k];}}
   buf.drift0=target(raw.w,raw.h);buf.drift1=target(raw.w,raw.h);resetDrift();
  }
  programs.driftField??=link(vs,driftFieldFS);
  const src=buf['drift'+driftIndex],dst=buf['drift'+(1-driftIndex)];
  run('driftField',raw.tex,dst,[w,h],{hasPrior:driftReady?1:0,frameStep},{previousFlow:driftReady?src.tex:raw.tex});
  driftReady=true;driftIndex=1-driftIndex;return dst.tex;
 }
 function run(name,tex,out,sz,values={},textures={}){const p=programs[name];if(name==='copy')values={beatSaturation:0,beatIllumination:0,...values};gl.bindFramebuffer(gl.FRAMEBUFFER,out?.fb||null);gl.viewport(0,0,out?.w||w,out?.h||h);gl.useProgram(p);gl.bindVertexArray(vao);let unit=5;for(const [k,t] of Object.entries({image:tex,...textures})){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(p,k),unit++);}gl.uniform2f(U(p,'size'),...sz);for(const [k,v] of Object.entries(values)){let l=U(p,k);if(k==='fx[0]'||k==='glyphCoverage[0]')gl.uniform1fv(l,v);else if(Array.isArray(v)){if(v.length===2)gl.uniform2fv(l,v);else gl.uniform3fv(l,v);}else if(['vertical','order','metric','runLength','glyphRow','ditherMode','keyframe','diagnostic','previousFlowReady'].includes(k)&&!(driftMosh&&k==='previousFlowReady'))gl.uniform1i(l,v);else gl.uniform1f(l,v);}gl.drawArrays(gl.TRIANGLES,0,3);}
let asciiStudyFailed=false,asciiToneFailed=false;
function asciiStudyAvailable(){return !asciiStudyFailed;}
function renderAsciiStudy(tex,coverage,amount,style='ascii',previewBg=[0,0,0],gauge=1){
 const row=asciiStudyStyleRow(style);if(asciiStudyFailed||row<0||!Number.isFinite(amount)||amount<=0||!tex||!coverage||!glyphs||gl.isContextLost())return false;
 const cellPx=Math.max(6,Math.min(24,Math.max(8,Math.min(18,h/48))*(Number.isFinite(gauge)?Math.max(.8,Math.min(1.35,gauge)):1)));
 const bg=Array.isArray(previewBg)&&previewBg.length===3&&previewBg.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?previewBg:[0,0,0];
 const calibrated=asciiCoverage?.[row];
 if(gl.isContextLost())return false;
 if(calibrated&&!asciiToneFailed){
  if(!tex||!coverage)return false;
  try{
   if(!programs.asciiTone)programs.asciiTone=link(vs,asciiToneFS);
   run('asciiTone',tex,null,[w,h],{asciiAmount:Math.min(1,amount),cellPx,glyphRow:row,previewBg:bg,emojiOriginal:style==="emoji-original"?1:0,'glyphCoverage[0]':calibrated},{glyphs,coverageTex:coverage});
   if(gl.isContextLost())return false;
   if(gl.getError()!==gl.NO_ERROR)throw Error('Calibrated ASCII draw failed');
   return true;
  }catch(error){asciiToneFailed=true;console.warn('Calibrated ASCII unavailable; using original',error);if(gl.isContextLost())return false;}
 }
 try{
  if(gl.isContextLost())return false;
  if(!programs.asciiStudy)programs.asciiStudy=link(vs,asciiReplaceFS);
  run('asciiStudy',tex,null,[w,h],{asciiAmount:Math.min(1,amount),cellPx,glyphRow:row,previewBg:bg,emojiOriginal:style==="emoji-original"?1:0},{glyphs,coverageTex:coverage});
  if(gl.isContextLost())return false;
  if(gl.getError()!==gl.NO_ERROR)throw Error('ASCII draw failed');
  return true;
 }catch(error){asciiStudyFailed=true;console.warn('ASCII shader unavailable',error);return false;}
}
let inkCutoutFailed=false;
let printPlateFailed=false;
// Mixed media ID46 (ink and print plate) retired. Original shader remains in Git history.
function inkCutoutAvailable(){return false;}
function renderInkCutout(){return false;}
let donetskStudyFailed=false;
function donetskStudyAvailable(){return !donetskStudyFailed;}
function renderDonetskStudy(tex,coverage,amount,age){
 if(donetskStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age))return false;
 if(!programs.donetskStudy){try{programs.donetskStudy=link(vs,donetskStudyFS);}catch(error){donetskStudyFailed=true;console.warn('Donetsk embroidery unavailable',error);return false;}}
 run('donetskStudy',tex,null,[w,h],{stitchAmount:Math.min(1,amount),stitchAge:Math.max(0,Math.min(36,age))},{coverageTex:coverage});
 return true;
}
let charcoalStudyFailed=false;
function charcoalStudyAvailable(){return !charcoalStudyFailed;}
function renderCharcoalStudy(tex,coverage,amount,age){
 if(charcoalStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age))return false;
 if(!programs.charcoalStudy){try{programs.charcoalStudy=link(vs,charcoalStudyFS);}catch(error){charcoalStudyFailed=true;console.warn('Charcoal study unavailable',error);return false;}}
 run('charcoalStudy',tex,null,[w,h],{charcoalAmount:Math.min(1,amount),charcoalAge:Math.max(0,Math.min(36,age))},{coverageTex:coverage});
 return true;
}
let spectralStudyFailed=false;
function spectralStudyAvailable(){return !spectralStudyFailed;}
function renderSpectralStudy(tex,coverage,amount,age,phases){
 if(spectralStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||!Array.isArray(phases)||phases.length!==3||!phases.every(Number.isFinite))return false;
 if(!programs.spectralStudy){try{programs.spectralStudy=link(vs,spectralStudyFS);}catch(error){spectralStudyFailed=true;console.warn('Spectral sheets unavailable',error);return false;}}
 run('spectralStudy',tex,null,[w,h],{spectralAmount:Math.min(1,amount),sheetPhase:phases,sheetGain:[1,1,1]},{coverageTex:coverage});
 return true;
}
let filmLeakStudyFailed=false;
function filmLeakStudyAvailable(){return !filmLeakStudyFailed;}
function renderFilmLeakStudy(tex,coverage,amount,age,side){
 if(filmLeakStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||![-1,1].includes(side))return false;
 if(!programs.filmLeakStudy){try{programs.filmLeakStudy=link(vs,filmLeakStudyFS);}catch(error){filmLeakStudyFailed=true;console.warn('Film edge study unavailable',error);return false;}}
 run('filmLeakStudy',tex,null,[w,h],{leakAmount:Math.min(1,amount),leakAge:Math.max(0,Math.min(36,age)),leakSide:side},{coverageTex:coverage});
 return true;
}
let glyphRainFailed=false;
function glyphRainAvailable(){return !glyphRainFailed;}
function renderGlyphRain(tex,coverage,amount,age){
 if(glyphRainFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age))return false;
 if(!programs.glyphRain){try{programs.glyphRain=link(vs,glyphRainFS);}catch(error){glyphRainFailed=true;console.warn('Glyph rain shader unavailable',error);return false;}}
 run('glyphRain',tex,null,[w,h],{rainAmount:Math.min(1,amount),rainAge:Math.max(0,Math.min(56,age)),cellPx:Math.max(8,Math.min(18,h/48))},{glyphs,coverageTex:coverage});
 return true;
}
let densityStudyFailed=false;
 function densityStudyAvailable(){return !densityStudyFailed;}
 function renderDensityStudy(tex,coverage,amount,age){
  if(densityStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||!coverage)return false;
  if(!programs.densityStudy){try{programs.densityStudy=link(vs,densityStudyFS);}catch(error){densityStudyFailed=true;console.warn('Optical density unavailable',error);return false;}}
  run('densityStudy',tex,null,[w,h],{densityAmount:Math.min(1,amount),densityAge:Math.max(0,Math.min(36,age))},{coverageTex:coverage});
  return true;
 }
 let branchStudyFailed=false;
function branchStudyAvailable(){return !branchStudyFailed;}
function renderBranchStudy(tex,coverage,amount,age){
 if(branchStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||!coverage||!tex)return false;
 if(!programs.branchStudy){try{programs.branchStudy=link(vs,branchStudyFS);}catch(error){branchStudyFailed=true;console.warn('Branch study unavailable',error);return false;}}
 run('branchStudy',tex,null,[w,h],{branchAmount:Math.min(1,amount),branchAge:Math.max(0,Math.min(40,age))},{coverageTex:coverage});
 return true;
}
let erosionStudyFailed=false;
 function erosionStudyAvailable(){return !erosionStudyFailed;}
 function renderErosionStudy(tex,coverage,amount,age){
  if(erosionStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||!coverage)return false;
  if(!programs.erosionStudy){try{programs.erosionStudy=link(vs,erosionStudyFS);}catch(error){erosionStudyFailed=true;console.warn('Metal / acid etch unavailable',error);return false;}}
  run('erosionStudy',tex,null,[w,h],{erosionAmount:Math.min(1,amount),erosionAge:Math.max(0,Math.min(36,age))},{coverageTex:coverage});
  return true;
 }
 let hexTunnelStudyFailed=false;
function hexTunnelStudyAvailable(){return !hexTunnelStudyFailed;}
function renderHexTunnelStudy(tex,coverage,amount,age){
 if(hexTunnelStudyFailed||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||!coverage||!tex)return false;
 if(!programs.hexTunnelStudy){try{programs.hexTunnelStudy=link(vs,hexTunnelStudyFS);}catch(error){hexTunnelStudyFailed=true;console.warn('Hex glyph tunnel unavailable',error);return false;}}
 run('hexTunnelStudy',tex,null,[w,h],{hexTunnelAmount:Math.min(1,amount),hexTunnelAge:Math.max(0,Math.min(40,age))},{glyphs,coverageTex:coverage});
 return true;
}
function rawLease(gl) {
  let pending=null, epoch=0, last=-1, sort=null, disposed=false;
  function invalidate(){
    const p=pending;
    pending=null;
    epoch++;
    if(p && !gl.isContextLost()) gl.deleteSync(p.sync);
  }
  function check(){
    if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('raw GL fault');
  }
  function enter(ticket){
    if(disposed || !ticket || !Number.isSafeInteger(ticket.frame) || ticket.frame<=last)
      return false;
    last=ticket.frame;
    if(ticket.eligible!==true || typeof ticket.sortPending!=='boolean' ||
       !Number.isSafeInteger(ticket.sortEpoch) || ticket.sortEpoch<0 ||
       (sort!==null && ticket.sortEpoch<sort)) return false;
    if(sort!==ticket.sortEpoch){invalidate();sort=ticket.sortEpoch;}
    return true;
  }
  function prior(owner,clock){
    check();
    const p=pending;
    if(!p || p.epoch!==epoch || p.frame>=last || p.clock!==clock ||
       p.sort!==sort || !owner.every((v,i)=>Object.is(v,p.owner[i]))) return null;
    const status=gl.clientWaitSync(p.sync,0,0);
    const same=pending===p && p.epoch===epoch && !disposed;
    check();
    if(!same) return null;
    if(status===gl.TIMEOUT_EXPIRED) return false;
    invalidate();
    check();
    if(status!==gl.ALREADY_SIGNALED && status!==gl.CONDITION_SATISFIED)
      throw Error('raw fence failed');
    return p.field;
  }
  function submit(owner,clock,field){
    check();
    if(pending || disposed) throw Error('invalid raw submission');
    const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!sync) throw Error('missing raw fence');
    pending={sync,field,clock,frame:last,sort,epoch,owner:owner.slice()};
    gl.flush();
    check();
  }
  return {enter,prior,submit,invalidate,dispose(){disposed=true;invalidate();}};
}
const lease=rawLease(gl);let needsPrior=false,lastSort=null;let codecFailed=false,codecActive=false,codecIndex=0,codecClock=null,codecAge=-1,codecOwner=null;
function codecReset(){resetDrift();lease.invalidate();needsPrior=false;codecActive=false;codecIndex=0;codecClock=null;codecAge=-1;codecOwner=null;}
function codecAvailable(){return !codecFailed;}

function renderCodecStudy(tex,amount,age,clock,owner,ticket,displayDither=false){
 if(!lease.enter(ticket)){codecReset();return false;}
  const owned=Array.isArray(owner)&&owner.length===9&&!!owner[0]&&!!owner[1]&&Number.isSafeInteger(owner[2])&&owner[2]>=0&&!!owner[3]&&typeof owner[4]==='string'&&owner[4].length>0&&!!tex&&owner[5]===tex&&typeof owner[6]==='string'&&/^\d+:\d+$/.test(owner[6])&&typeof owner[7]==='string'&&owner[7].length>0&&(owner[8]===null||Number.isSafeInteger(owner[8]));
 if(codecFailed||!owned||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age)||age<0||!Number.isFinite(clock)){codecReset();return false;}

 const delta=codecClock===null?Infinity:clock-codecClock;
 const sameOwner=codecActive&&codecOwner&&lastSort===ticket.sortEpoch&&owner.every((v,i)=>Object.is(v,codecOwner[i]));const duplicate=!!sameOwner&&delta===0&&age===codecAge;const cut=!sameOwner||delta<=0||delta>.25||age<codecAge||age-codecAge>.25;
 try{
  if(gl.isContextLost())throw Error('lost');if(duplicate){if(gl.getError()!==gl.NO_ERROR)throw Error('draw failed');return 'history-hold';}const prior=cut?null:lease.prior(owner,codecClock);if(prior===false)return 'history-hold';
  // A seed has no raw field. A history draw must have a completed one.
  const seed=cut || (needsPrior&&!prior) || lastSort!==ticket.sortEpoch;
  if(seed){
   codecReset();
   for(const dst of [buf.m0,buf.m1,buf.previous,null])run('copy',tex,dst,[w,h]);
  }else{
   programs.fine??=link(vs,header+"\nuniform sampler2D previous;uniform vec2 fieldSize;uniform float reach;\nfloat localCost(vec2 center,vec2 d){\n float err=0.;\n for(int j=0;j<5;j++){\n  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  vec2 p=center+off/size;\n  err+=abs(lum(sampleAt(p))-lum(texture(previous,bound(p+d/size)).rgb));\n }\n return err+.018*length(d)/max(reach,1.);\n}\nvoid main(){\n vec2 center=(floor(uv*fieldSize)+.5)/fieldSize,best=vec2(0.);\n float zeroCost=localCost(center,best),cost=zeroCost,energy=0.;\n float centerLum=lum(sampleAt(center));\n for(int j=1;j<5;j++){\n  vec2 off=j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  energy+=abs(lum(sampleAt(center+off/size))-centerLum);\n }\n for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){\n  vec2 d=vec2(float(x),float(y))*reach;\n  float e=localCost(center,d);if(e<cost){cost=e;best=d;}\n }\n // Bounded second search around both zero and coarse winner.\n // At reach=8, capture 2px motion without pretending a coarse 8px hop.\n vec2 coarse=best;float stepPx=max(1.,reach*.25);\n for(int k=0;k<2;k++)for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){\n  vec2 d=(k==0?vec2(0.):coarse)+vec2(float(x),float(y))*stepPx;\n  d=clamp(d,vec2(-2.*reach),vec2(2.*reach));\n  float e=localCost(center,d);if(e<cost){cost=e;best=d;}\n }\n float confidence=smoothstep(.015,.15,energy)*clamp(1.-cost*.8,0.,1.);\n if(length(best)>0.)confidence*=smoothstep(.012,.12,max(0.,zeroCost-cost));\n outColor=vec4(best/(4.*reach)+.5,confidence,1.);\n}\n");
   programs.predict??=link(vs,driftMosh?driftMoshFS:header+(hardMosh?"\nuniform sampler2D memory,flow,previous,previousFlow;\nuniform float amount,age,reach;\nuniform vec2 fieldSize;\nuniform int keyframe,previousFlowReady,diagnostic;\nfloat residualAt(vec2 p,vec2 d){\n float e=0.;\n for(int j=0;j<5;j++){\n  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  vec2 loc=p+off/size;\n  e+=abs(lum(sampleAt(loc))-lum(texture(previous,bound(loc+d/size)).rgb));\n }\n return e/5.;\n}\nbool validBlock(vec2 center,vec2 d){\n vec2 halfBlock=.5/fieldSize;\n return all(greaterThanEqual(center-halfBlock+d/size,vec2(0.)))&&all(lessThanEqual(center+halfBlock+d/size,vec2(1.)));\n}\n\nuint blockRank(ivec2 b,uint gop){\n // Stable uint arithmetic, no time-varying per-pixel noise.\n uint x=uint(b.x/2)*73856093u ^ uint(b.y/2)*19349663u ^ gop*83492791u;\n x^=x>>16u;x*=2246822519u;x^=x>>13u;x*=3266489917u;x^=x>>16u;\n return x&255u;\n}\nbool lostBlock(ivec2 b,float strength,float t,int state){\n // First 250 ms of each six-second GOP is an unconditionally fresh frame.\n // Whole 2x2 macroblock clusters retain loss throughout the GOP.\n uint gop=uint(floor(max(t,0.)/6.));\n float phase=mod(max(t,0.),6.);\n if(phase<.25||state==0||strength<=0.)return false;\n uint threshold=uint(floor(clamp(strength,0.,1.)*218.));\n // One striped recovery lane every half second, staggered across clusters.\n int lane=(b.x+3*b.y)&7;\n return blockRank(b,gop)<threshold&&lane!=int(floor(phase*2.))%8;\n}\nvoid main(){\n vec2 block=floor(uv*fieldSize),center=(block+.5)/fieldSize;\n vec3 fresh=sampleAt(uv);int state=0;vec2 d=vec2(0.);\n vec3 mv=texture(flow,center).rgb;\n vec2 cur=round((mv.xy-.5)*4.*reach);\n float zeroError=residualAt(center,vec2(0.));\n float curError=residualAt(center,cur);\n bool moving=length(cur)>0.;\n bool reliable=mv.z>=.12&&curError<.075&&(!moving||zeroError-curError>.018)&&validBlock(center,cur);\n if(reliable){state=moving?2:1;d=cur;}\n // A one-frame prior measured vector can be rescued only by a new,\n // independent match against the current and preceding *unprocessed* source.\n // No previous repaired vector is carried and no zero-motion assumption.\n if(!reliable&&previousFlowReady==1){\n  vec3 past=texture(previousFlow,center).rgb;\n  vec2 prior=round((past.xy-.5)*4.*reach);\n  float oldError=residualAt(center,prior);\n  if(past.z>=.20&&length(prior)>0.&&oldError<.04&&zeroError-oldError>.035&&validBlock(center,prior)){\n   state=3;d=prior;\n  }\n }\n ivec2 pixel=ivec2(gl_FragCoord.xy),b=ivec2(block);\n ivec2 q=pixel+ivec2(d);\n bool valid=all(greaterThanEqual(q,ivec2(0)))&&all(lessThan(q,ivec2(size)));\n // At a strong intentional predictive loss, an unmatched high-residual block may retain its last decoded samples (concealment, not a claimed measured motion vector).\n bool conceal=state==0&&amount>.78&&zeroError>.14&&curError>.10&&lum(texture(memory,bound(center)).rgb)>.055&&validBlock(center,vec2(0.))&&lostBlock(b,amount*.70,age,1);\n bool predict=keyframe==0&&(lostBlock(b,amount,age,state)||conceal)&&valid;\n // Foreground guard at the actual decoded pixel, not just the block center.\n if(predict && lum(fresh)>.10 && lum(texelFetch(memory,q,0).rgb)<=.055)predict=false;\n if(diagnostic==1){outColor=vec4(float(predict?state:0)/3.,(d.x+2.*reach)/(4.*reach),(d.y+2.*reach)/(4.*reach),1.);return;}\n // Integer displaced decoded history, no fresh/old translucency or RGB smear.\n outColor=vec4(predict?texelFetch(memory,q,0).rgb:fresh,1.);\n}":"\nuniform sampler2D memory,flow,previous,previousFlow;\nuniform float amount,age,reach;\nuniform vec2 fieldSize;\nuniform int keyframe,previousFlowReady,diagnostic;\nfloat residualAt(vec2 p,vec2 d){\n float e=0.;\n for(int j=0;j<5;j++){\n  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  vec2 loc=p+off/size;\n  e+=abs(lum(sampleAt(loc))-lum(texture(previous,bound(loc+d/size)).rgb));\n }\n return e/5.;\n}\nbool validBlock(vec2 center,vec2 d){\n vec2 halfBlock=.5/fieldSize;\n return all(greaterThanEqual(center-halfBlock+d/size,vec2(0.)))&&all(lessThanEqual(center+halfBlock+d/size,vec2(1.)));\n}\n\nuint blockRank(ivec2 b,uint gop){\n // Stable uint arithmetic, no time-varying per-pixel noise.\n uint x=uint(b.x/2)*73856093u ^ uint(b.y/2)*19349663u ^ gop*83492791u;\n x^=x>>16u;x*=2246822519u;x^=x>>13u;x*=3266489917u;x^=x>>16u;\n return x&255u;\n}\nbool lostBlock(ivec2 b,float strength,float t,int state){\n // First 250 ms of each six-second GOP is an unconditionally fresh frame.\n // Whole 2x2 macroblock clusters retain loss throughout the GOP.\n uint gop=uint(floor(max(t,0.)/6.));\n float phase=mod(max(t,0.),6.);\n if(phase<.25||state==0||strength<=0.)return false;\n uint threshold=uint(floor(clamp(strength,0.,1.)*218.));\n // One striped recovery lane every half second, staggered across clusters.\n int lane=(b.x+3*b.y)&7;\n return blockRank(b,gop)<threshold&&lane!=int(floor(phase*2.))%8;\n}\nvoid main(){\n vec2 block=floor(uv*fieldSize),center=(block+.5)/fieldSize;\n vec3 fresh=sampleAt(uv);int state=0;vec2 d=vec2(0.);\n vec3 mv=texture(flow,center).rgb;\n vec2 cur=round((mv.xy-.5)*4.*reach);\n float zeroError=residualAt(center,vec2(0.));\n float curError=residualAt(center,cur);\n bool moving=length(cur)>0.;\n bool reliable=mv.z>=.12&&curError<.075&&(!moving||zeroError-curError>.018)&&validBlock(center,cur);\n if(reliable){state=moving?2:1;d=cur;}\n // A one-frame prior measured vector can be rescued only by a new,\n // independent match against the current and preceding *unprocessed* source.\n // No previous repaired vector is carried and no zero-motion assumption.\n if(!reliable&&previousFlowReady==1){\n  vec3 past=texture(previousFlow,center).rgb;\n  vec2 prior=round((past.xy-.5)*4.*reach);\n  float oldError=residualAt(center,prior);\n  if(past.z>=.20&&length(prior)>0.&&oldError<.04&&zeroError-oldError>.035&&validBlock(center,prior)){\n   state=3;d=prior;\n  }\n }\n ivec2 pixel=ivec2(gl_FragCoord.xy),b=ivec2(block);\n ivec2 q=pixel+ivec2(d);\n bool valid=all(greaterThanEqual(q,ivec2(0)))&&all(lessThan(q,ivec2(size)));\n bool predict=keyframe==0&&lostBlock(b,amount,age,state)&&valid;\n if(diagnostic==1){outColor=vec4(float(predict?state:0)/3.,(d.x+2.*reach)/(4.*reach),(d.y+2.*reach)/(4.*reach),1.);return;}\n // Integer displaced decoded history, no fresh/old translucency or RGB smear.\n outColor=vec4(predict?texelFetch(memory,q,0).rgb:fresh,1.);\n}"));
   const field=prior===buf.flow?(buf.rawB??=target(buf.flow.w,buf.flow.h)):buf.flow;
   const prev=buf['m'+codecIndex],next=buf['m'+(1-codecIndex)];
   const params={fieldSize:[field.w,field.h],reach:8};
   run('fine',tex,field,[w,h],params,{previous:buf.previous.tex});
   const driftPrior=driftMosh?driftField(field,Math.max(.2,Math.min(3,delta*30))):null;
   run('predict',tex,next,[w,h],{...params,amount:Math.min(1,amount),age,
     previousFlowReady:driftMosh?1:(prior?1:0),keyframe:0,diagnostic:0,...(driftMosh?{hold:.95,smear:.86,decay:.30,seed:19,historyLimit:.97,fade:1,frameStep:Math.max(.2,Math.min(3,delta*30)),gopLength:6}:{} )},
     {memory:prev.tex,flow:field.tex,previous:buf.previous.tex,previousFlow:driftPrior??prior?.tex??field.tex});
   run('copy',tex,buf.previous,[w,h]);
   // The opt-in display pass never writes into decoder history or the raw
   // prior frame; I-frame recovery and zero amount retain exact source.
   const phase=((age%6)+6)%6,layer=driftMosh&&displayDither===true?.82*Math.min(1,amount)*Math.max(0,Math.min(1,(phase-.16)/.5)):0;
   if(layer>.001){programs.codecDither??=link(vs,codecDitherFS);run('codecDither',next.tex,null,[w,h],{amount:layer});}
   else run('copy',next.tex,null,[w,h]);
   lease.submit(owner,clock,field);
   codecIndex=1-codecIndex;
  }
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('draw failed');
  codecOwner=owner.slice();codecClock=clock;codecAge=age;codecActive=true;
  lastSort=ticket.sortEpoch;needsPrior=!seed;
  return seed?'seed':'history-pass';
 }catch(error){codecFailed=true;codecReset();valid=false;moshAge=0;return false;}
}
function disposeMotion(){
 lease.dispose();codecReset();codecFailed=true;
 if(!gl.isContextLost()){
  if(buf.rawB){gl.deleteTexture(buf.rawB.tex);gl.deleteFramebuffer(buf.rawB.fb);}
  if(driftMosh){for(const k of ['drift0','drift1'])if(buf[k]){gl.deleteTexture(buf[k].tex);gl.deleteFramebuffer(buf[k].fb);delete buf[k];}if(programs.driftField){loc.delete(programs.driftField);gl.deleteProgram(programs.driftField);delete programs.driftField;}}
  for(const k of ['fine','predict','codecDither'])if(programs[k]){loc.delete(programs[k]);gl.deleteProgram(programs[k]);delete programs[k];}
 }
 delete buf.rawB;
}
 const value=id=>Number($(id).value)/100;const blur=(tex,r,manual)=>{const a=manual?(buf.blurA??=target(w,h)):buf.autoBlurA,b=manual?(buf.blurB??=target(w,h)):buf.autoBlurB;run('blur',tex,a,[w,h],{direction:[1,0],radius:r});run('blur',a.tex,b,[a.w,a.h],{direction:[0,1],radius:r*a.h/h});return b.tex;};
 function render(tex,fx,ctx){if(codecActive){codecReset();valid=false;moshAge=0;}const clock=Number.isFinite(ctx.renderClock)?ctx.renderClock:ctx.time;const delta=lastRenderClock===null?1/30:clock-lastRenderClock;lastRenderClock=clock;if(!ctx.history||delta<0||delta>.25){valid=false;glyphValid=false;moshAge=0;}if(delta<0||delta>.25||!(ctx.glyphContinuity??ctx.history)){glyphActive=false;glyphSpread=0;glyphValid=false;}let src=tex;const anchor=Math.max(0,Math.min(1,ctx.anchor||0)),anchored=anchor>.002&&!!ctx.room&&!ctx.manual;const destination=buf.roomComposite;const m=fx[17];if(m>.025){if(hardMosh){if(!Number.isSafeInteger(ctx.moshOwner)||ctx.moshOwner!==ordinaryMoshOwnerToken){valid=false;moshAge=0;}ordinaryMoshOwnerToken=Number.isSafeInteger(ctx.moshOwner)?ctx.moshOwner:null;}const prev=buf['m'+mi],next=buf['m'+(1-mi)],reach=1+value('moshSmear')*14;if(!valid||!ctx.history){moshAge=0;run('copy',src,prev,[w,h]);run('copy',src,next,[w,h]);}else{run('flow',src,buf.flow,[w,h],{fieldSize:[buf.flow.w,buf.flow.h],reach},{previous:buf.previous.tex});run('dense',src,buf.dense,[w,h],{reach},{previous:buf.previous.tex,coarse:buf.flow.tex});run('mosh',src,next,[w,h],{fieldSize:[buf.flow.w,buf.flow.h],reach,amount:m,hold:value('moshHold'),smear:value('moshSmear'),decay:value('moshDecay'),seed:ctx.seed,age:moshAge,frameStep:Math.max(.2,Math.min(3,delta*30)),historyLimit:ctx.manual?.975:.90,fade:ctx.manual?1:Math.max(0,Math.min(1,(m-.025)/.19))},hardMosh?{memory:prev.tex,flow:buf.dense.tex,previous:buf.previous.tex}:{memory:prev.tex,flow:buf.dense.tex});}run('copy',src,buf.previous,[w,h]);mi=1-mi;src=next.tex;valid=true;moshAge+=Math.max(0,Math.min(.25,delta));lastSection=ctx.section;}else{valid=false;moshAge=0;ordinaryMoshOwnerToken=null;}
 if(fx[18]>.025){const small=ctx.manual?buf.small:buf.autoSmall,sorted=ctx.manual?buf.sorted:buf.autoSorted;run('copy',src,small,[w,h]);const ax=$('sortAxis').value,vertical=ax==='v'||ax==='auto'&&Math.floor(ctx.seed)%2===0?1:0,ord=$('sortOrder').value,metric=$('sortMetric').value;const maxRun=ctx.manual?128:32;const runLength=Math.max(2,Math.min(maxRun,Math.round(2+(maxRun-2)*value('sortLength')*(ctx.manual?Math.sqrt(fx[18]):.8))));run(ctx.manual?'sort':'autoSort',small.tex,sorted,[small.w,small.h],{amount:fx[18],threshold:value('sortThreshold'),seed:Math.floor(ctx.seed),vertical,order:ord==='desc'?1:ord==='alternate'?2:ord==='asc'?0:Math.floor(ctx.seed)%3,metric:metric==='sat'?1:metric==='edge'?2:0,runLength});run('sortApply',src,buf.sortedFull,[w,h],{vertical,mapSize:[sorted.w,sorted.h],amount:ctx.manual?1:Math.min(1,Math.max(0,(fx[18]-.025)/.40))},{mapping:sorted.tex});src=buf.sortedFull.tex;}
 const blurStrength=ctx.manual?fx[26]:Math.max(0,(fx[26]-.012)/.988),bloom=ctx.manual?fx[29]:Math.max(0,(fx[29]-.012)/.988),after=$('blurOrder').value==='after';let blurTex=src;if(blurStrength>.002||bloom>.002){const r=(.5+value('blurRadius')*15)*Math.max(blurStrength,bloom);blurTex=blur(src,r,ctx.manual);if(!after&&blurStrength>.002){run('blend',src,buf.blurMix,[w,h],{amount:blurStrength},{other:blurTex});src=buf.blurMix.tex;}}
 const morphStudy=Number.isFinite(ctx.glyphMorph)&&ctx.glyphMorph>=0;const selected=morphStudy?'ukrainian':ctx.printStudy?'symbols':$('glyphSet').value,glyphRow=selected==='auto'?Math.floor(ctx.seed*1.7)%charsets.length:Math.max(0,charsets.findIndex(x=>x[0]===(selected==='emoji-recolored'?'emoji':selected)));const dm=$('ditherMode').value,ditherMode=dm==='auto'?[2,4,8,0,-1][Math.floor(ctx.seed)%5]:dm==='blue'?-1:dm==='noise'?0:Number(dm);const diffuse=ctx.manual&&['fs','atkinson','sierra'].includes(dm)&&fx[7]>.001;
 const hasGlyph=fx[8]>.001,afterBlur=after&&blurStrength>.002,baseFx=new Float32Array(fx);baseFx[8]=0;if(diffuse)baseFx[7]=0;
 const finish={ 'fx[0]':baseFx,compressionPrintStudy:ctx.compressionPrintStudy===true?1:0,seed:ctx.seed,time:ctx.time,glyphSize:value('glyphSize'),edgeMode:$('glyphEdge').checked?1:0,glyphRow,emojiRecolored:selected==='emoji-recolored'?1:0,ditherMode:Number.isFinite(ditherMode)?ditherMode:4,blurReady:bloom>.002?1:0,memoryReady:0,glyphMorph:morphStudy?Math.min(1,ctx.glyphMorph):-1,paletteA:ctx.colors[0],paletteB:ctx.colors[1],paletteC:ctx.colors[2]};const common={glyphs,glyphSdf,blurred:blurTex,glyphMemory:src,blueNoise,glyphRawCoverage:ctx.glyphRawCoverage||tex,glyphRawSource:ctx.glyphRawSource||tex};run('finish',src,hasGlyph||afterBlur||diffuse?buf.finish:destination,[w,h],finish,common);src=hasGlyph||afterBlur||diffuse?buf.finish.tex:destination.tex;
 if(diffuse){const d=buf.diffusion;run('copy',src,d,[w,h]);d.scratch??={bytes:new Uint8Array(d.w*d.h*4),values:new Float32Array(d.w*d.h*3),output:new Uint8Array(d.w*d.h*4)};const bytes=d.scratch.bytes;gl.bindFramebuffer(gl.FRAMEBUFFER,d.fb);gl.readPixels(0,0,d.w,d.h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);const levels=Math.max(2,Math.round(2+18*(1-fx[7])));const result=diffuseRGBA(bytes,d.w,d.h,levels,dm,d.scratch);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,d.w,d.h,gl.RGBA,gl.UNSIGNED_BYTE,result);src=d.tex;}
 if(hasGlyph){const cell=4+44*value('glyphSize'),gw=Math.max(1,Math.floor(w/(cell*.58))),gh=Math.max(1,Math.floor(h/cell)),key=gw+':'+gh;if(glyphGrid!==key){for(const k of ['glyph0','glyph1'])if(buf[k]){gl.deleteTexture(buf[k].tex);gl.deleteFramebuffer(buf[k].fb);}buf.glyph0=target(gw,gh);buf.glyph1=target(gw,gh);glyphGrid=key;glyphValid=false;gi=0;}const old=buf['glyph'+gi],next=buf['glyph'+(1-gi)],memory=value('glyphMemory');const clock=Number.isFinite(ctx.clock)?ctx.clock:ctx.time;const dt=glyphActive?Math.max(0,Math.min(.5,clock-lastGlyphTime)):0;lastGlyphTime=clock;if(!glyphActive){glyphOrigin=(ctx.printStudy||morphStudy)?[.5,.5]:[.16+.68*Math.random(),.16+.68*Math.random()];glyphSpread=0;glyphPaper=0;glyphActive=true;}glyphSpread=Math.min(1,glyphSpread+dt/4.4);run('memory',src,next,[w,h],{cellStep:[1/gw,1/gh],amount:!glyphValid||memory===0?1:1-Math.exp(-dt/(.05+memory*.26))},{previous:glyphValid?old.tex:src});gi=1-gi;glyphValid=true;const only=new Float32Array(43);only[8]=fx[8];run('finish',src,afterBlur?buf.finalStage:destination,[w,h],{...finish,'fx[0]':only,memoryReady:1,glyphSpread,glyphOrigin,glyphPaper:(ctx.printStudy||morphStudy)?0:Number($('glyphPaper').value)||0,glyphEdgeCoverageStudy:ctx.glyphRawCoverage&&ctx.glyphEdgeCoverageStudy===true?1:0},{...common,glyphMemory:next.tex});src=afterBlur?buf.finalStage.tex:destination.tex;}else{glyphValid=false;glyphActive=false;glyphSpread=0;if(diffuse&&!afterBlur){run('copy',src,destination,[w,h]);src=destination.tex;}}
 if(afterBlur){const b=blur(src,(.5+value('blurRadius')*15)*blurStrength,ctx.manual);run('blend',src,destination,[w,h],{amount:blurStrength},{other:b});src=destination.tex;}if(anchored)run('room',src,null,[w,h],{anchor,bend:ctx.roomArt[0],stain:ctx.roomArt[1],repeatAmt:ctx.roomArt[2],time:ctx.time,glyphSpread,glyphOrigin,glyphSize:value('glyphSize'),glyphStrength:fx[8],halftoneStrength:fx[27],paletteA:ctx.colors[0],paletteB:ctx.colors[1],paletteC:ctx.colors[2],beatSaturation:ctx.beatSaturation||0,beatIllumination:ctx.beatIllumination||0},{room:ctx.room});else run('copy',src,null,[w,h],{beatSaturation:ctx.beatSaturation||0,beatIllumination:ctx.beatIllumination||0});gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);}
 return {disposeMotion,disposeJersey:()=>jersey.dispose(),resize,render,jerseyAvailable:()=>!jerseyFailed,renderJerseyStudy(tex,amount,kind,bg,fine=false,roleCount=6,measured=null){if(jerseyFailed||!(amount>.001))return false;const ok=jersey.render(tex,w,h,amount,kind,bg,fine,roleCount,measured);if(!ok)jerseyFailed=true;return ok;},renderAsciiStudy,asciiStudyAvailable,renderInkCutout,inkCutoutAvailable,renderGlyphRain,glyphRainAvailable,renderCodecStudy,codecAvailable,renderDonetskStudy,donetskStudyAvailable,renderDensityStudy,densityStudyAvailable,renderBranchStudy,branchStudyAvailable,renderFilmLeakStudy,filmLeakStudyAvailable,renderErosionStudy,erosionStudyAvailable,renderHexTunnelStudy,hexTunnelStudyAvailable,renderCharcoalStudy,charcoalStudyAvailable,renderSpectralStudy,spectralStudyAvailable,reset(){codecReset();valid=false;glyphValid=false;glyphActive=false;glyphSpread=0;lastRenderClock=null;moshAge=0;ordinaryMoshOwnerToken=null;}};
}
