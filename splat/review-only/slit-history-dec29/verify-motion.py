# Source-only temporal slit-scan ring, software EGL/GLES3 proof.
# Run from repository root: python splat/review-only/slit-history-dec29/verify.py
import os,ctypes as C,ctypes.util,hashlib,re,json,sys,subprocess,base64
import numpy as np
from pathlib import Path
def shader_source(base,study,name):
 h=re.search(r'const header=`(.*?)`;',base,re.S).group(1)
 b=re.search(r'export const '+name+r'=`(.*?)`;',study,re.S).group(1)
 return (h+b).encode()
def run(base,study,output=None):
 os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
 os.environ['EGL_PLATFORM']='surfaceless'
 EGL=C.CDLL(ctypes.util.find_library('EGL'));GL=C.CDLL(ctypes.util.find_library('GLESv2'))
 P=C.c_void_p;I=C.c_int;U=C.c_uint;F=C.c_float
 def bind(lib,n,r,*a):
  x=getattr(lib,n);x.restype=r;x.argtypes=a;return x
 display=bind(EGL,'eglGetDisplay',P,P)(None);assert display
 major=I();minor=I();assert bind(EGL,'eglInitialize',U,P,C.POINTER(I),C.POINTER(I))(display,C.byref(major),C.byref(minor))
 assert bind(EGL,'eglBindAPI',U,U)(0x30A0)
 attrs=(I*15)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038,0,0)
 config=P();count=I();assert bind(EGL,'eglChooseConfig',U,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I))(display,attrs,C.byref(config),1,C.byref(count)) and count.value
 W,H=192,128; HW,HH=W//2,H//2
 surf=bind(EGL,'eglCreatePbufferSurface',P,P,P,C.POINTER(I))(display,config,(I*5)(0x3057,W,0x3056,H,0x3038))
 ctx=bind(EGL,'eglCreateContext',P,P,P,P,C.POINTER(I))(display,config,None,(I*3)(0x3098,3,0x3038))
 assert ctx and surf and bind(EGL,'eglMakeCurrent',U,P,P,P,P)(display,surf,surf,ctx)
 get=bind(GL,'glGetString',C.c_char_p,U);renderer=get(0x1F01).decode();version=get(0x1F02).decode();assert 'llvmpipe' in renderer.lower() or 'soft' in renderer.lower(),renderer
 error=bind(GL,'glGetError',U)
 create=bind(GL,'glCreateShader',U,U);source=bind(GL,'glShaderSource',None,U,I,C.POINTER(C.c_char_p),C.POINTER(I));compile_=bind(GL,'glCompileShader',None,U);status=bind(GL,'glGetShaderiv',None,U,U,C.POINTER(I));log=bind(GL,'glGetShaderInfoLog',None,U,I,C.POINTER(I),C.c_char_p)
 def compile_shader(t,src):
  sh=create(t);ptr=C.c_char_p(src);source(sh,1,C.byref(ptr),None);compile_(sh);ok=I();status(sh,0x8B81,C.byref(ok))
  if not ok.value:
   buf=C.create_string_buffer(8192);log(sh,len(buf),None,buf);raise AssertionError(buf.value.decode())
  return sh
 vs=compile_shader(0x8B31,b'#version 300 es\nout vec2 uv;void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); uv=q;gl_Position=vec4(q*2.-1.,0.,1.);}')
 def make_program(name):
  fs=compile_shader(0x8B30,shader_source(base,study,name))
  prog=bind(GL,'glCreateProgram',U)();att=bind(GL,'glAttachShader',None,U,U);att(prog,vs);att(prog,fs);bind(GL,'glLinkProgram',None,U)(prog)
  ok=I();bind(GL,'glGetProgramiv',None,U,U,C.POINTER(I))(prog,0x8B82,C.byref(ok));assert ok.value
  return prog
 capture=make_program('slitCaptureBody');display_prog=make_program('slitDisplayBody')
 use=bind(GL,'glUseProgram',None,U);viewport=bind(GL,'glViewport',None,I,I,I,I)
 genVAO=bind(GL,'glGenVertexArrays',None,I,C.POINTER(U));vao=U();genVAO(1,C.byref(vao));bind(GL,'glBindVertexArray',None,U)(vao)
 getloc=bind(GL,'glGetUniformLocation',I,U,C.c_char_p);u1i=bind(GL,'glUniform1i',None,I,I);u1f=bind(GL,'glUniform1f',None,I,F);u2f=bind(GL,'glUniform2f',None,I,F,F)
 uiv=bind(GL,'glUniform1iv',None,I,I,C.POINTER(I));ufv=bind(GL,'glUniform1fv',None,I,I,C.POINTER(F))
 gen=bind(GL,'glGenTextures',None,I,C.POINTER(U));active=bind(GL,'glActiveTexture',None,U);bt=bind(GL,'glBindTexture',None,U,U);param=bind(GL,'glTexParameteri',None,U,U,I);image=bind(GL,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)
 image3=bind(GL,'glTexImage3D',None,U,I,I,I,I,I,I,U,U,P)
 for prog in (capture,display_prog):
  use(prog);u2f(getloc(prog,b'size'),W,H);u1i(getloc(prog,b'image'),0);u1i(getloc(prog,b'coverageTex'),1)
 use(display_prog);u1i(getloc(display_prog,b'slitHistory'),2)
 tex=[]
 for unit,target in [(0,0x0DE1),(1,0x0DE1),(2,0x8C1A)]:
  t=U();gen(1,C.byref(t));tex.append(t);active(0x84C0+unit);bt(target,t.value)
  for k,v in [(0x2800,0x2600),(0x2801,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:param(target,k,v)
 image3(0x8C1A,0,0x8058,HW,HH,8,0,0x1908,0x1401,None)
 genfb=bind(GL,'glGenFramebuffers',None,I,C.POINTER(U));fb=U();genfb(1,C.byref(fb));bindfb=bind(GL,'glBindFramebuffer',None,U,U);attachlayer=bind(GL,'glFramebufferTextureLayer',None,U,U,U,I,I);fbcheck=bind(GL,'glCheckFramebufferStatus',U,U)
 draw=bind(GL,'glDrawArrays',None,U,I,I);read=bind(GL,'glReadPixels',None,I,I,I,I,U,U,P)
 bind(GL,'glDisable',None,U)(0x0BD0)

 # Independent synthetic motion: profile-like mask with a shifting geometric
 # signal. Actual current frame/coverage uploaded at each sample; no video/audio.
 y,x=np.mgrid[0:H,0:W]
 # Two-pixel source cells make the capture sampling unambiguous at texel ties.
 sx=(x//2)*2+1;sy=(y//2)*2+1
 def source_frame(t,epoch):
  shift=10*np.sin(t*1.7)
  x,y=sx,sy
  body=((x-(96+shift))/64)**2+((y-64)/48)**2<=1
  nose=(x>=140+shift)&(x<=160+shift)&(abs(y-65)<(160+shift-x)*.4)
  support=body|nose
  dark=((x-(114+shift))**2+(y-76)**2)<18
  hole=(x>=28)&(x<44)&(y>=85)&(y<98)&(int(t*8)%2==0)
  support &= ~hole
  rgb=np.stack([70+np.mod(x*2+t*31+epoch*47,155),
    55+np.mod(y*2+t*39+epoch*89,170),
    65+np.mod((x+y)*1.4-t*27+epoch*19,160)],axis=-1).astype(np.uint8)
  rgb[~support]=0;rgb[dark&support]=0
  img=np.zeros((H,W,4),np.uint8);img[:,:,:3]=rgb;img[:,:,3]=support*255
  cov=np.zeros_like(img);cov[:,:,3]=img[:,:,3]
  return img,cov
 def upload(img,coverage):
  for unit,arr in [(0,img),(1,coverage)]:
   active(0x84C0+unit);bt(0x0DE1,tex[unit].value);image(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,arr.ctypes.data_as(P))
 # The exact existing JS controller produces this deterministic schedule oracle.
 # This is not a runtime capture acknowledgment: GLES draws below must separately
 # pass, otherwise the harness aborts before any following display proof.
 # Explicit reset at 18s, gap at 24s, and fresh private epoch.
 code=study+'''
 const ctl=createSlitHistoryController(), rows=[];
 let owner={},epoch=0;ctl.begin(owner);
 for(let n=0;n<864;n++){
   let t=n/24, disrupted=n===432||n===576;
   if(disrupted&&n===432){ctl.reset();owner={};epoch++;ctl.begin(owner);}
   let receipt={owner,seq:n,time:t,verified:true,discontinuity:n===576};
   const g=ctl.offer(receipt); let layer=-1;
   if(g.kind==='capture'){layer=g.ticket.layer; if(!ctl.commit(g.ticket,true))throw Error("capture ticket");}
   if(g.kind==='hold'&&n!==576)throw Error("unplanned hold");
   rows.push({n,t,epoch,layer,plan:ctl.plan(owner),amount:slitEnvelope(t),hold:g.kind==='hold'});
   if(g.kind==='hold'){owner={};epoch++;ctl.begin(owner);}
 }
 console.log(JSON.stringify(rows));
 '''
 plan=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],text=True))
 assert len(plan)==864 and sum(r['hold'] for r in plan)==1
 saved={};shots=[];captures=0;changed=0;exact_pixels=0;recovered=0;fallback=0
 for r in plan:
  n,t,epoch=r['n'],r['t'],r['epoch']
  img,cov=source_frame(t,epoch);upload(img,cov)
  if n in [432,576,577]:saved.clear()
  if r['layer']>=0:
   layer=r['layer'];use(capture);viewport(0,0,HW,HH);bindfb(0x8D40,fb.value)
   attachlayer(0x8D40,0x8CE0,tex[2].value,0,layer);assert fbcheck(0x8D40)==0x8CD5
   draw(0x0004,0,3);assert error()==0
   # Nearest sampling from the actual generated input, with no display feedback.
   saved[layer]=img[1::2,1::2].copy();captures+=1
  if n not in [0,72,192,240,320,431,432,433,456,575,576,577,600,624,792,863]:continue
  p=r['plan'];direction=int(n>=432)
  if p:
   assert all(layer in saved for layer in p['layers']), (n,p)
  layers=(p['layers'] if p else [])+[0]*8;ages=(p['ages'] if p else [])+[0.]*8
  count=p['count'] if p else 0
  bindfb(0x8D40,0);viewport(0,0,W,H);use(display_prog)
  u1i(getloc(display_prog,b'slitCount'),count);u1i(getloc(display_prog,b'slitDirection'),direction)
  u1f(getloc(display_prog,b'slitAmount'),r['amount'])
  uiv(getloc(display_prog,b'slitLayer[0]'),8,(I*8)(*layers[:8]));ufv(getloc(display_prog,b'slitAge[0]'),8,(F*8)(*ages[:8]))
  draw(0x0004,0,3);out=np.zeros_like(img);read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0
  exterior=cov[:,:,3]==0;dark=(np.max(img[:,:,:3],axis=-1)==0)&~exterior
  assert np.array_equal(out[exterior|dark,:3],img[exterior|dark,:3])
  axis=(y+.5)/H if direction else (x+.5)/W
  center=abs(axis-.5)<.1;assert np.array_equal(out[center,:3],img[center,:3])
  if r['amount']==0 or count<2:
   assert np.array_equal(out[:,:,:3],img[:,:,:3]),n
   if r['amount']==0:recovered+=1
   else:fallback+=1
  else:
   # Full-effect, full-feather strips compared to independently chosen
   # actual past source pixels (not a readback of display).
   if abs(r['amount']-1)<1e-9:
    coord=axis*12;bands=np.floor(coord);frac=coord-bands
    valid=~(exterior|dark|center)&(np.minimum(frac,1-frac)>=.085)
    for s in range(12):
     target=.12+.70*s/11
     choices=[(abs(a-target),i) for i,a in enumerate(ages[:count]) if .02<=a<=1 and abs(a-target)<.105]
     if not choices:continue
     i=min(choices)[1];old=saved[layers[i]][y//2,x//2]
     cover=valid&(bands==s)&(old[:,:,3]>0)
     assert np.max(np.abs(out[cover,:3].astype(int)-old[cover,:3].astype(int)),initial=0)<=1, (n,s)
     exact_pixels+=int(cover.sum())
     hole_here=valid&(bands==s)&(old[:,:,3]==0)
     assert np.array_equal(out[hole_here,:3],img[hole_here,:3]),(n,s,'hole')
   changed+=int(np.count_nonzero(np.any(out[:,:,:3]!=img[:,:,:3],axis=-1)))
  if n in [0,240,431,432,456,576,600,863]:
   shots.append((n,np.concatenate((img[:,:,:3],out[:,:,:3]),axis=1)[::-1]))
 assert captures<=288 and captures>=280,(captures,)
 assert exact_pixels>30000 and changed>30000 and fallback>=3 and recovered>=3
 if output:
  from PIL import Image,ImageDraw
  rows=[]
  for n,shot in shots:
   panel=Image.new('RGB',(W*2,H+23),(236,231,215));panel.paste(Image.fromarray(shot),(0,23))
   ImageDraw.Draw(panel).text((6,5),f'{n/24:.2f}s | current / slit result',fill=(17,17,15))
   rows.append(panel)
  sheet=Image.new('RGB',(W*4,(H+23)*4),(236,231,215))
  for i,row in enumerate(rows):sheet.paste(row,((i%2)*W*2,(i//2)*(H+23)))
  if output=='-':
   import io
   buf=io.BytesIO();sheet.save(buf,format='PNG');print('PNG:'+base64.b64encode(buf.getvalue()).decode())
  else:sheet.save(output)
 print(json.dumps({'renderer':renderer,'version':version,'source_frames':len(plan),'gpu_capture_draws':captures,
 'display_readbacks':16,'exact_full_feather_temporal_pixels':exact_pixels,'changed_pixels_total':changed,
 'exact_recovery_frames':recovered,'exact_empty_reset_fallback_frames':fallback,'context_error':False,
 'native':False,'synthetic':True,'capture_sha256':hashlib.sha256(shader_source(base,study,'slitCaptureBody')).hexdigest(),
 'display_sha256':hashlib.sha256(shader_source(base,study,'slitDisplayBody')).hexdigest()}))
if __name__=='__main__':
 base=Path('splat/engine/review-next1-ui2-effects-measured1.js').read_bytes()
 assert hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f'
 run(base.decode(),Path('splat/review-only/slit-history-dec29/slit-study.mjs').read_text(),sys.argv[1] if len(sys.argv)>1 else None)
