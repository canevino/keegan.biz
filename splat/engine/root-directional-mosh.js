/* Exact accepted S20 Advanced drift shader, isolated root test adapter. */
const header=`#version 300 es
precision highp float; precision highp int;
in vec2 uv;out vec4 outColor;
uniform sampler2D image;uniform vec2 size;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 bound(vec2 p){return clamp(p,.5/size,1.-.5/size);}
vec3 sampleAt(vec2 p){return texture(image,bound(p)).rgb;}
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
const fineFS=header+"\nuniform sampler2D previous;uniform vec2 fieldSize;uniform float reach;\nfloat localCost(vec2 center,vec2 d){\n float err=0.;\n for(int j=0;j<5;j++){\n  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  vec2 p=center+off/size;\n  err+=abs(lum(sampleAt(p))-lum(texture(previous,bound(p+d/size)).rgb));\n }\n return err+.018*length(d)/max(reach,1.);\n}\nvoid main(){\n vec2 center=(floor(uv*fieldSize)+.5)/fieldSize,best=vec2(0.);\n float zeroCost=localCost(center,best),cost=zeroCost,energy=0.;\n float centerLum=lum(sampleAt(center));\n for(int j=1;j<5;j++){\n  vec2 off=j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);\n  energy+=abs(lum(sampleAt(center+off/size))-centerLum);\n }\n for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){\n  vec2 d=vec2(float(x),float(y))*reach;\n  float e=localCost(center,d);if(e<cost){cost=e;best=d;}\n }\n // Bounded second search around both zero and coarse winner.\n // At reach=8, capture 2px motion without pretending a coarse 8px hop.\n vec2 coarse=best;float stepPx=max(1.,reach*.25);\n for(int k=0;k<2;k++)for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){\n  vec2 d=(k==0?vec2(0.):coarse)+vec2(float(x),float(y))*stepPx;\n  d=clamp(d,vec2(-2.*reach),vec2(2.*reach));\n  float e=localCost(center,d);if(e<cost){cost=e;best=d;}\n }\n float confidence=smoothstep(.015,.15,energy)*clamp(1.-cost*.8,0.,1.);\n if(length(best)>0.)confidence*=smoothstep(.012,.12,max(0.,zeroCost-cost));\n outColor=vec4(best/(4.*reach)+.5,confidence,1.);\n}\n";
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

// Deliberately separate optional provider, no clock, RAF, global state or effect
// imports. The host must provide the *current presented* source ticket/owner.
export function createRootDirectionalMosh(gl,link,vs,vao){
 const copyFS=header+`void main(){outColor=vec4(sampleAt(uv),1.);}`;
 const pro={copy:link(vs,copyFS),fine:link(vs,fineFS),predict:link(vs,driftMoshFS),driftField:link(vs,driftFieldFS),codecDither:link(vs,codecDitherFS)};
 const lease=rawLease(gl);let w=0,h=0,buf={},codecClock=null,codecAge=-1,codecOwner=null,codecIndex=0,lastSort=null,needsPrior=false,codecActive=false,driftReady=false,driftIndex=0,failed=false;const loc=new Map();
 function check(){if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('directional GL fault');}
 function target(W,H){let tex=gl.createTexture(),fb=null;try{gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete');check();return {tex,fb,w:W,h:H};}catch(e){if(!gl.isContextLost()){if(tex)gl.deleteTexture(tex);if(fb)gl.deleteFramebuffer(fb)}throw e}}
 function reset(){lease.invalidate();codecClock=null;codecAge=-1;codecOwner=null;codecIndex=0;lastSort=null;needsPrior=false;codecActive=false;driftReady=false;driftIndex=0;}
 function release(){if(!gl.isContextLost())for(const a of Object.values(buf)){gl.deleteTexture(a.tex);gl.deleteFramebuffer(a.fb)}buf={};w=h=0;}
 function resize(W,H){reset();release();if(!Number.isInteger(W)||!Number.isInteger(H)||W<1||H<1)throw Error('size');w=W;h=H;try{const fw=Math.max(1,Math.ceil(w/16)),fh=Math.max(1,Math.ceil(h/16));for(const k of ['previous','m0','m1','display'])buf[k]=target(w,h);for(const k of ['flow','rawB','drift0','drift1'])buf[k]=target(fw,fh);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}catch(e){release();failed=true;throw e;}}
 function run(name,tex,out,values={},textures={}){const p=pro[name];gl.bindFramebuffer(gl.FRAMEBUFFER,out?.fb||null);gl.viewport(0,0,out?.w||w,out?.h||h);gl.useProgram(p);gl.bindVertexArray(vao);let m=loc.get(p);if(!m){m=new Map();loc.set(p,m)}const U=k=>{if(!m.has(k))m.set(k,gl.getUniformLocation(p,k));return m.get(k)};let unit=5;for(const [k,t] of Object.entries({image:tex,...textures})){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(k),unit++);}gl.uniform2f(U('size'),w,h);for(const [k,v] of Object.entries(values)){if(Array.isArray(v))gl.uniform2fv(U(k),v);else gl.uniform1f(U(k),v);}gl.drawArrays(gl.TRIANGLES,0,3);check();}
 function driftField(raw,frameStep){const src=buf['drift'+driftIndex],dst=buf['drift'+(1-driftIndex)];run('driftField',raw.tex,dst,{hasPrior:driftReady?1:0,frameStep},{previousFlow:driftReady?src.tex:raw.tex});driftReady=true;driftIndex=1-driftIndex;return dst.tex;}
 function render(tex,amount,age,clock,owner,ticket,displayDither=false){
  if(amount<=.001){reset();return {status:'off',texture:tex};}
  if(failed||!buf.display||ticket?.sortPending!==false||!lease.enter(ticket)){reset();return false;}
  const owned=Array.isArray(owner)&&owner.length===9&&!!owner[0]&&!!owner[1]&&Number.isSafeInteger(owner[2])&&owner[2]>=0&&!!owner[3]&&typeof owner[4]==='string'&&owner[4].length>0&&!!tex&&owner[5]===tex&&typeof owner[6]==='string'&&/^\d+:\d+$/.test(owner[6])&&typeof owner[7]==='string'&&owner[7].length>0&&(owner[8]===null||Number.isSafeInteger(owner[8]));
  if(!owned||!Number.isFinite(amount)||!Number.isFinite(age)||age<0||!Number.isFinite(clock)){reset();return false;}
  const delta=codecClock===null?Infinity:clock-codecClock,sameOwner=codecActive&&codecOwner&&lastSort===ticket.sortEpoch&&owner.every((v,i)=>Object.is(v,codecOwner[i]));
  const duplicate=!!sameOwner&&delta===0&&age===codecAge,cut=!sameOwner||delta<=0||delta>.25||age<codecAge||age-codecAge>.25;
  try{check();if(duplicate)return {status:'history-hold',texture:buf.display.tex};const prior=cut?null:lease.prior(owner,codecClock);if(prior===false)return {status:'history-hold',texture:buf.display.tex};const seed=cut||(needsPrior&&!prior)||lastSort!==ticket.sortEpoch;
   if(seed){reset();for(const dst of [buf.m0,buf.m1,buf.previous,buf.display])run('copy',tex,dst);}
   else {const field=prior===buf.flow?buf.rawB:buf.flow,prev=buf['m'+codecIndex],next=buf['m'+(1-codecIndex)],params={fieldSize:[field.w,field.h],reach:8};run('fine',tex,field,params,{previous:buf.previous.tex});const driftPrior=driftField(field,Math.max(.2,Math.min(3,delta*30)));run('predict',tex,next,{...params,amount:Math.min(1,amount),age,previousFlowReady:1,hold:.95,smear:.86,decay:.30,seed:19,historyLimit:.97,fade:1,frameStep:Math.max(.2,Math.min(3,delta*30)),gopLength:6},{memory:prev.tex,flow:field.tex,previous:buf.previous.tex,previousFlow:driftPrior});run('copy',tex,buf.previous);const phase=((age%6)+6)%6,layer=displayDither===true?.82*Math.min(1,amount)*Math.max(0,Math.min(1,(phase-.16)/.5)):0;if(layer>.001)run('codecDither',next.tex,buf.display,{amount:layer});else run('copy',next.tex,buf.display);lease.submit(owner,clock,field);codecIndex=1-codecIndex;}
   check();codecOwner=owner.slice();codecClock=clock;codecAge=age;codecActive=true;lastSort=ticket.sortEpoch;needsPrior=!seed;return {status:seed?'seed':'history-pass',texture:buf.display.tex};
  }catch(e){failed=true;reset();return false;}finally{if(!gl.isContextLost()){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);}}
 }
 return {resize,render,reset,available:()=>!failed,present(tex){run('copy',tex,null);},dispose(){lease.dispose();release();if(!gl.isContextLost())for(const p of Object.values(pro))gl.deleteProgram(p);failed=true;}};
}
