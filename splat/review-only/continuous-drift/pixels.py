# SPDX-License-Identifier: AGPL-3.0-only
# Pixel isolation: identical texture, t, lighting, seed and other uniforms.
import os,ctypes as C,ctypes.util,json,subprocess
import numpy as np
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
shaders=json.loads(subprocess.check_output(['node','--input-type=module','-e',
 "import {postVS,postFS} from '../../engine/review-next1-shaders.js';console.log(JSON.stringify([postVS,postFS]))"]))
traces=json.loads(subprocess.check_output(['node','trace.mjs']))
def run():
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
 W,H=64,48; HW,HH=W//2,H//2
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
 vs=compile_shader(0x8B31,shaders[0].encode())
 def make_program(name):
  fs=compile_shader(0x8B30,shaders[1].encode())
  prog=bind(GL,'glCreateProgram',U)();att=bind(GL,'glAttachShader',None,U,U);att(prog,vs);att(prog,fs);bind(GL,'glLinkProgram',None,U)(prog)
  ok=I();bind(GL,'glGetProgramiv',None,U,U,C.POINTER(I))(prog,0x8B82,C.byref(ok));assert ok.value
  return prog
 prog=make_program('postFS')
 use=bind(GL,'glUseProgram',None,U);viewport=bind(GL,'glViewport',None,I,I,I,I)
 genVAO=bind(GL,'glGenVertexArrays',None,I,C.POINTER(U));vao=U();genVAO(1,C.byref(vao));bind(GL,'glBindVertexArray',None,U)(vao)
 getloc=bind(GL,'glGetUniformLocation',I,U,C.c_char_p);u1i=bind(GL,'glUniform1i',None,I,I);u1f=bind(GL,'glUniform1f',None,I,F);u2f=bind(GL,'glUniform2f',None,I,F,F)
 print(renderer,version)
 use(prog);viewport(0,0,W,H)
 tex=U();bind(GL,'glGenTextures',None,I,C.POINTER(U))(1,C.byref(tex))
 bind(GL,'glBindTexture',None,U,U)(0x0DE1,tex.value)
 for k in (0x2800,0x2801):bind(GL,'glTexParameteri',None,U,U,I)(0x0DE1,k,0x2601)
 y,x=np.mgrid[:H,:W]
 pixels=np.stack([20+x*3,210-y*4,30+((x//5+y//7)%2)*170,255+0*x],axis=-1).astype(np.uint8)
 bind(GL,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,pixels.ctypes.data_as(P))
 for k,v in [(b't',11.),(b'aspect',W/H),(b'enabled',1.),(b'foldZoom',1.)]:u1f(getloc(prog,k),v)
 u2f(getloc(prog,b'pixel'),1/W,1/H)
 u2f(getloc(prog,b'viewport'),W,H)
 for k in [b'tintA',b'tintB',b'tintC']:bind(GL,'glUniform3f',None,I,F,F,F)(getloc(prog,k),.65,.45,.85)
 draw=bind(GL,'glDrawArrays',None,U,I,I);read=bind(GL,'glReadPixels',None,I,I,I,I,U,U,P)
 loc=getloc(prog,b'colorDrift');assert loc>=0
 cache={}
 def render(value):
  key=float(np.float32(value))
  if key not in cache:
   u1f(loc,key);draw(4,0,3)
   out=np.empty_like(pixels);read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P))
   assert error()==0 and out[:,:,:3].std()>10
   cache[key]=out
  return cache[key]
 base=render(.0108)
 for trace in traces:
  prev=base;eligible=hits=run=worst=0
  for ok,value in trace['rows']:
   cur=render(value)
   if ok:
    eligible+=1
    if np.any(cur[:,:,:3]!=prev[:,:,:3],axis=2).mean()>=.01:
     hits+=1;run=0
    else:run+=.25;worst=max(worst,run)
   else:assert np.array_equal(cur,base);run=0
   prev=cur
  print(trace['mode'],hits,eligible,round(hits/eligible,4),worst)
  assert eligible>0 and hits/eligible>=.95 and worst<=2
 print(len(cache),'unique shader draws, GL clean')
run()
