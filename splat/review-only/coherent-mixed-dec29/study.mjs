/* Original visual-only source study; no live import, native authorization or audio. */
export const coherentMixedBody=`
uniform sampler2D coverageTex;
uniform float inkAmount,inkAge;
float occ(vec2 p){return texture(coverageTex,bound(p)).a;}
vec3 rawAt(vec2 p){float a=occ(p);return a>.025?clamp(texture(image,bound(p)).rgb/max(a,.025),0.,1.):vec3(0.);}
float toneAt(vec2 p){return lum(rawAt(p));}
float redAt(vec2 p){vec3 c=rawAt(p);return smoothstep(.12,.32,c.r-max(c.g,c.b))*smoothstep(.08,.17,lum(c))*smoothstep(.25,.85,occ(p));}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float amount=clamp(inkAmount,0.,1.),a=texelFetch(coverageTex,px,0).a;
 if(amount<=0.||a<=.005){outColor=vec4(original,1.);return;}
 float actual=lum(clamp(original/max(a,.025),0.,1.));
 // Preserve real dark lines, pupils, inscriptions and other local details.
 if(actual<.018){outColor=vec4(original,1.);return;}
 float pitch=clamp(size.y/68.,4.,8.);
 vec2 cell=floor(gl_FragCoord.xy/pitch),f=fract(gl_FragCoord.xy/pitch)-.5,center=(cell+.5)*pitch/size;
 float tone=0.,support=0.;
 for(int j=0;j<5;j++){
  vec2 d=j==0?vec2(0.):j==1?vec2(-.28,0.):j==2?vec2(.28,0.):j==3?vec2(0.,-.28):vec2(0.,.28);
  vec2 p=center+d*pitch/size;float q=occ(p);tone+=toneAt(p)*q;support+=q;
 }
 tone/=max(support,.025);support*=.2;
 float redMean=0.;
 // Majority of actual nearby source pigment, rather than random color islands.
 float radius=pitch*1.8;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)redMean+=redAt(uv+vec2(float(x),float(y))*radius/size);
 redMean/=9.;
 float accent=smoothstep(.54,.80,redMean)*smoothstep(.25,.80,redAt(uv));
 float density=sqrt(smoothstep(.045,.86,tone))*sqrt(support);
 float h=hash(cell+vec2(37.,93.));
 float pulse=.018*sin(inkAge*.35+cell.y*.13);
 float angle=.64+.10*(h-.5);
 vec2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*f;
 float dotMark=1.-smoothstep(.085+.20*density,.13+.20*density,length(f));
 float lineMark=1.-smoothstep(.035+.27*density+pulse,.075+.27*density+pulse,abs(rot.y));
 float printMark=mix(dotMark,lineMark,smoothstep(.24,.50,density));
 printMark=mix(printMark,1.,smoothstep(.76,.96,density))*smoothstep(.03,.11,density);
 float grain=.89+.11*hash(gl_FragCoord.xy+vec2(23.,71.));
 vec3 printInk=vec3(.89,.90,.88)*mix(.38,1.,smoothstep(.06,.81,tone))*printMark*grain;
 // A single secondary material, locally replacing the print plate: red dry
 // brush strands oriented toward source tone contours, not laid over RGB.
 vec2 grad=vec2(toneAt(center+vec2(pitch,0.)/size)-toneAt(center-vec2(pitch,0.)/size),
                toneAt(center+vec2(0.,pitch)/size)-toneAt(center-vec2(0.,pitch)/size));
 vec2 t=length(grad)>.025?normalize(vec2(-grad.y,grad.x)):normalize(vec2(.91,.41));
 if(t.x<0.)t=-t;
 vec2 q=vec2(dot(f,t),dot(f,vec2(-t.y,t.x)));
 float bend=.035*sin(q.x*6.+h*6.28);
 float taper=1.-smoothstep(.28,.72,abs(q.x));
 float w=.06+.14*density;
 float fiber=1.-smoothstep(w,w+.06,abs(q.y-bend));
 float split=1.-smoothstep(.015,.075,abs(q.y-bend-w*1.65));
 float dry=smoothstep(.12,.58,hash(vec2(floor(q.x*19.),cell.x+13.*cell.y)));
 float redMark=max(fiber,split*.65*dry)*taper;
 redMark=max(redMark,.18*lineMark*density);
 vec3 dryInk=vec3(.93,.12,.13)*redMark*mix(.50,1.,smoothstep(.08,.60,tone))*grain;
 vec3 rendered=mix(printInk,dryInk,accent)*a*smoothstep(.03,.20,support)*smoothstep(.018,.07,actual);
 outColor=vec4(mix(original,rendered,amount),1.);
}`;
