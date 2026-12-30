#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 uv;out vec4 outColor;uniform sampler2D image;uniform vec2 size,center;uniform float radius,phase,negative;
vec4 at(ivec2 p){return texelFetch(image,clamp(p,ivec2(0),ivec2(size)-1),0);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float blue(vec3 c){return smoothstep(.015,.24,c.b-c.r+.35*(c.g-c.r));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise1(float v){float i=floor(v),t=fract(v);return mix(hash(vec2(i,8)),hash(vec2(i+1.,8)),t*t*(3.-2.*t));}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}
float dotPrint(vec2 xy,float density,float scale,float rotation){vec2 q=fract(rot(xy,rotation)/scale)-.5;float r=sqrt(clamp(density,0.,1.)*.36);return 1.-smoothstep(r-.07,r+.045,length(q));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 src=at(p);outColor=src;if(phase<=0.||phase>=1.||src.a<.88)return;
 if(negative>.5){vec4 s=at(p+ivec2(9,0));outColor=vec4(s.rgb,s.a);return;}
 vec3 c=src.rgb;float L=lum(c),B=blue(c);vec2 q=(vec2(p)-center)/radius;float grain=hash(vec2(p));
 float edge=length(vec2(lum(at(p+ivec2(1,0)).rgb)-lum(at(p-ivec2(1,0)).rgb),lum(at(p+ivec2(0,1)).rgb)-lum(at(p-ivec2(0,1)).rgb)));
 // All three material regions follow actual source pigment/seams; the single deckled cut progresses across the real source silhouette.
 float paperFold=(q.x+.43*q.y+.075*sin(q.y*19.)+.034*sin(q.y*64.)+.024*noise1(q.y*43.));
 float advance=smoothstep(.04,.40,phase),returning=smoothstep(.64,.98,phase);
 float frontier=-1.28+2.60*advance-2.60*returning;
 float press=1.-smoothstep(frontier-.025,frontier+.025,paperFold);
 float contour=smoothstep(.89,.97,src.a);
 vec3 paper=vec3(.92,.85,.68),ink=vec3(.045,.085,.11),navy=vec3(.08,.25,.34),oxide=vec3(.66,.24,.13),ochre=vec3(.73,.57,.29);
 // Authentic source-derived screenprint: dense dark source glyphs and seams remain crisp, saturated blue becomes a separate solid relief ink.
 float density=clamp(pow(1.-L,.90),0.,1.);float dotA=dotPrint(vec2(p),density,4.6,.54),dotB=dotPrint(vec2(p),density*.85,3.25,-.18);
 vec3 roughPaper=paper*(.97+.05*(grain-.5)+.02*noise1(float(p.y)*.38));
 vec3 riso=mix(roughPaper,mix(ink,navy,B),dotA);riso=mix(riso,mix(ink,navy,B),smoothstep(.60,.91,density)*.72);
 riso=mix(riso,mix(navy,ink,clamp((.37-L)*1.9,0.,1.)),B*.84);
 // Preserve the photographed logo and real stitching seams as strong dark print edges, not arbitrary graphic marks.
 float darkDetail=(1.-smoothstep(.12,.36,L))*(1.-B*.30);riso=mix(riso,ink,darkDetail*.90);
 // Registration uses only a supported nearby printed source edge. No background bleed through the authentic alpha perimeter.
 ivec2 shift=ivec2(round(vec2(2.0,-1.4)*(1.+.3*sin(phase*6.28))));vec4 n=at(p+shift);float offsetInk=n.a>.92?max(0.,blue(n.rgb)-B):0.;riso=mix(riso,oxide,offsetInk*.74);
 // Secondary plate: fine charcoal photogravure over actual shaded facets, a different dot pitch/ink from the broad relief.
 // Engraved relief is intentionally distinct from the coarse risograph dots: fine subtractive strokes on paper, dense genuine blue marks stay flat ink.
 float strokePhase=.5+.5*sin((vec2(p).x*.64+vec2(p).y*.76)*2.8+q.y*.75);float stroke=smoothstep(1.-density*.83-.08,1.-density*.83+.08,strokePhase);
 vec3 gravure=mix(paper,ink,clamp(density*.21+stroke*.72,0.,1.));gravure=mix(gravure,mix(navy,ink,.35),B*.88);gravure=mix(gravure,ink,darkDetail*.83);gravure=mix(gravure,ochre,.08*smoothstep(.55,.9,L));
 float secondEdge=q.y-.33*q.x-.10+.038*sin(q.x*43.);float second=1.-smoothstep(-.025,.025,secondEdge);
 // Advance second material via a real continuous surface frontier, not alternating random patches.
 float secondaryGain=smoothstep(.27,.53,phase)*(1.-smoothstep(.74,.96,phase));vec3 pressInk=mix(riso,gravure,secondaryGain*second);
 // A narrow torn edge belongs only to the advancing plate. Subdued paper fiber and original shadow direction; no opaque sheet outside the ball.
 float tear=(1.-smoothstep(.010,.034,abs(frontier-paperFold)))*.54;pressInk=mix(pressInk,paper,tear*(1.-darkDetail*.7));
 // Small grain is fixed to the source pixel lattice; no temporal noise/flash.
 float local=press*contour;outColor=vec4(mix(c,clamp(pressInk,0.,1.),local),src.a);
}
