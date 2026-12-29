# Source-only temporal slit-scan ring, software EGL/GLES3 proof.
# Run from repository root: python splat/review-only/slit-history-dec29/verify.py
import os,ctypes as C,ctypes.util,hashlib,re,json,sys
import numpy as np
from pathlib import Path
def shader_source(base,study,name):
 h=re.search(r'const header=`(.*?)`;',base,re.S).group(1)
 b=re.search(r'export const '+name+r'=`(.*?)`;',study,re.S).group(1)
 return (h+b).encode()
def run(base,study):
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
 y,x=np.mgrid[0:H,0:W];support=(x>=12)&(x<W-12)&(y>=12)&(y<H-12)
 dark=(x>=128)&(x<136)&(y>=52)&(y<72)
 hole=(x>=28)&(x<48)&(y>=82)&(y<98)
 cov=np.zeros((H,W,4),np.uint8);cov[support,3]=255
 oldcov=cov.copy();oldcov[hole,3]=0
 def upload(img,coverage):
  for unit,arr in [(0,img),(1,coverage)]:
   active(0x84C0+unit);bt(0x0DE1,tex[unit].value);image(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,arr.ctypes.data_as(P))
 def frame(color,coverage):
  img=np.zeros((H,W,4),np.uint8);img[:,:,:3]=np.array(color,np.uint8)[None,None,:]*(coverage[:,:,3:4]>0);img[:,:,3]=coverage[:,:,3];return img
 colors=[(35+20*k,190-13*k,55+12*k) for k in range(8)]
 captured=0
 use(capture);viewport(0,0,HW,HH);bindfb(0x8D40,fb.value)
 for k,color in enumerate(colors):
  img=frame(color,oldcov);upload(img,oldcov)
  attachlayer(0x8D40,0x8CE0,tex[2].value,0,k);assert fbcheck(0x8D40)==0x8CD5
  draw(0x0004,0,3);out=np.zeros((HH,HW,4),np.uint8);read(0,0,HW,HH,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0
  # Nearest center samples: exact flat color and alpha interior; actual alpha hole and exterior.
  assert np.array_equal(out[20,40,:3],np.array(color,np.uint8))
  assert out[20,40,3]==255 and out[43,17,3]==0 and out[0,0,3]==0
  captured+=HW*HH
 bindfb(0x8D40,0);viewport(0,0,W,H);use(display_prog)
 img=frame((220,200,180),cov);img[dark,:3]=0;upload(img,cov)
 layers=[5,3,1,7,2,6,0,4];ages=[0.,.125,.25,.375,.5,.625,.75,.875]
 def render(amount,direction=0,count=8):
  u1i(getloc(display_prog,b'slitCount'),count);u1i(getloc(display_prog,b'slitDirection'),direction)
  u1f(getloc(display_prog,b'slitAmount'),amount);uiv(getloc(display_prog,b'slitLayer[0]'),8,(I*8)(*layers));ufv(getloc(display_prog,b'slitAge[0]'),8,(F*8)(*ages))
  draw(0x0004,0,3);out=np.zeros((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0;return out
 baseline=render(0);peak=render(1);repeat=render(1);horizontal=render(1,1);recover=render(0);empty=render(1,count=1)
 assert np.array_equal(baseline[:,:,:3],img[:,:,:3]) and np.array_equal(recover,baseline) and np.array_equal(empty,baseline)
 assert np.array_equal(peak,repeat) and np.max(peak[~support,:3])==0 and np.max(peak[dark,:3])==0
 assert np.array_equal(peak[hole],baseline[hole])
 def expected(direction,output):
  axis=(y+.5)/H if direction else (x+.5)/W
  coord=axis*12;band=np.floor(coord);f=coord-band
  coverage=support&~dark&~hole&(np.abs(axis-.5)>=.10)&(np.minimum(f,1-f)>=.085)
  hits=0;layers_seen=set()
  for s in range(12):
   target=.12+.70*s/11;best=-1;delta=.105
   for i,a in enumerate(ages):
    if a<.02 or a>1:continue
    d=abs(a-target)
    if d<delta:best=i;delta=d
   if best<0:continue
   selected=coverage&(band==s)
   # Test only full-feather pixels safely away from the center boundary and mask edge.
   if selected.any():
    assert np.all(output[selected,:3]==np.array(colors[layers[best]],np.uint8)),(direction,s,layers[best],output[selected,:3][:5])
    hits+=int(selected.sum());layers_seen.add(layers[best])
  center=support&(np.abs(axis-.5)<.10)
  assert np.array_equal(output[center],baseline[center])
  return hits,len(layers_seen),int(center.sum())
 a=expected(0,peak);b=expected(1,horizontal);assert a[0]>5000 and b[0]>5000 and a[1]>=5 and b[1]>=5
 assert not np.array_equal(peak,horizontal)
 print(json.dumps({'renderer':renderer,'version':version,'full_pixels':W*H,'array_layers':8,'captured_history_pixels':captured,'vertical_exact_temporal_pixels':a[0],'horizontal_exact_temporal_pixels':b[0],'vertical_distinct_layers':a[1],'horizontal_distinct_layers':b[1],'center_preserved':[a[2],b[2]],'exterior_exact':int((~support).sum()),'dark_details_exact':int(dark.sum()),'historical_hole_fallback_exact':int(hole.sum()),'repeat_zero_recovery_exact':True,'empty_ring_fallback_exact':True,'capture_sha256':hashlib.sha256(shader_source(base,study,'slitCaptureBody')).hexdigest(),'display_sha256':hashlib.sha256(shader_source(base,study,'slitDisplayBody')).hexdigest()}))
if __name__=='__main__':
 base=Path('splat/engine/review-next1-ui2-effects-measured1.js').read_bytes()
 assert hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f'
 run(base.decode(),Path('splat/review-only/slit-history-dec29/slit-study.mjs').read_text())
