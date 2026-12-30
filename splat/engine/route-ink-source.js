const header=`#version 300 es
precision highp float; precision highp int;
in vec2 uv;out vec4 outColor;
uniform sampler2D image;uniform vec2 size;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 bound(vec2 p){return clamp(p,.5/size,1.-.5/size);}
vec3 sampleAt(vec2 p){return texture(image,bound(p)).rgb;}
`;
export const inkCutoutFS=header+`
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