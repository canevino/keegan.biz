# Source-only original directional cell study, software EGL/GLES3 proof.
# Run from repository root: python splat/review-only/directional-cells-dec29/verify.py
import os,ctypes as C,ctypes.util,hashlib,re,json,sys
import numpy as np
from pathlib import Path
def shader_source(base,study):
 h=re.search(r'const header=`(.*?)`;',base,re.S).group(1)
 b=re.search(r'export const directionalCellStudyBody=`(.*?)`;',study,re.S).group(1)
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
 W,H=192,128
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
 fs=compile_shader(0x8B30,shader_source(base,study))
 program=bind(GL,'glCreateProgram',U)();attach=bind(GL,'glAttachShader',None,U,U);attach(program,vs);attach(program,fs);bind(GL,'glLinkProgram',None,U)(program)
 ok=I();bind(GL,'glGetProgramiv',None,U,U,C.POINTER(I))(program,0x8B82,C.byref(ok));assert ok.value
 bind(GL,'glUseProgram',None,U)(program);bind(GL,'glViewport',None,I,I,I,I)(0,0,W,H)
 genVAO=bind(GL,'glGenVertexArrays',None,I,C.POINTER(U));vao=U();genVAO(1,C.byref(vao));bind(GL,'glBindVertexArray',None,U)(vao)
 y,x=np.mgrid[0:H,0:W];support=((x>=12)&(x<W-12)&(y>=12)&(y<H-12));support&=~(((x-128)**2+(y-99)**2)<7**2)
 cov=np.zeros((H,W,4),np.uint8);cov[support,3]=255
 tone=np.where(x<60,0.30,np.where(x<132,0.47+0.19*np.sin((x-60)*np.pi/20),0.85))
 rgb=np.stack([tone,tone*.9,tone*.8],axis=-1);rgb*=support[...,None];img=np.empty((H,W,4),np.uint8);img[:,:,:3]=np.round(rgb*255);img[:,:,3]=cov[:,:,3]
 # A black mark embedded in a bright occupied cell must not be filled by neighboring tones.
 dark=(x>=148)&(x<153)&(y>=48)&(y<72);img[dark,:3]=0
 getloc=bind(GL,'glGetUniformLocation',I,U,C.c_char_p);u1i=bind(GL,'glUniform1i',None,I,I);u1f=bind(GL,'glUniform1f',None,I,F);u2f=bind(GL,'glUniform2f',None,I,F,F)
 u2f(getloc(program,b'size'),W,H)
 gen=bind(GL,'glGenTextures',None,I,C.POINTER(U));active=bind(GL,'glActiveTexture',None,U);bt=bind(GL,'glBindTexture',None,U,U);param=bind(GL,'glTexParameteri',None,U,U,I);image=bind(GL,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)
 for unit,name,arr in [(0,b'image',img),(1,b'coverageTex',cov)]:
  tex=U();gen(1,C.byref(tex));active(0x84C0+unit);bt(0x0DE1,tex.value)
  for k,v in [(0x2800,0x2600),(0x2801,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
  image(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,arr.ctypes.data_as(P));u1i(getloc(program,name),unit)
 draw=bind(GL,'glDrawArrays',None,U,I,I);read=bind(GL,'glReadPixels',None,I,I,I,I,U,U,P)
 bind(GL,'glDisable',None,U)(0x0BD0) # deterministic RGBA8, no dithering
 def render(amount,age,cell=10):
  for key,val in [(b'cellAmount',amount),(b'cellAge',age),(b'cellPx',cell)]:u1f(getloc(program,key),val)
  draw(0x0004,0,3);out=np.zeros((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0;return out
 baseline=render(0,0);peak=render(1,12);repeat=render(1,12);later=render(1,20);recover=render(0,36);half=render(.5,12)
 assert np.array_equal(baseline[:,:,:3],img[:,:,:3]) and np.array_equal(recover,baseline)
 assert np.array_equal(peak,repeat);assert np.max(peak[~support,:3])==0
 assert np.max(peak[dark,:3])==0
 # Check foreground gaps plus separate tonal bands; avoid claiming physical tracking.
 filled=np.max(peak[:,:,:3],axis=2)>12
 masks=[support&(x<60),support&(x>=60)&(x<132),support&(x>=132)]
 counts=[int(np.count_nonzero(filled&m)) for m in masks];area=[int(np.count_nonzero(m)) for m in masks]
 assert all(0<n<a*.8 for n,a in zip(counts,area)),(counts,area)
 changed=int(np.count_nonzero(np.any(peak!=later,axis=2)&support));assert changed>300
 err=np.abs(half[:,:,:3].astype(int)-np.round((baseline[:,:,:3].astype(float)+peak[:,:,:3].astype(float))*.5).astype(int))
 assert err.max()<=1,err.max()
 # Landmark dark and exterior do not flicker at other phases; exact clear and recovery.
 assert np.max(later[dark,:3])==0 and np.max(later[~support,:3])==0
 print(json.dumps({'renderer':renderer,'version':version,'pixels':W*H,'foreground':int(support.sum()),'foreground_mark_pixels_by_band':counts,'band_area':area,'black_exterior_exact':int((~support).sum()),'dark_details_exact':int(dark.sum()),'phase_changed_pixels':changed,'repeat_exact':True,'recovery_exact':True,'half_max_lsb':int(err.max()),'shader_sha256':hashlib.sha256(shader_source(base,study)).hexdigest()}))
if __name__=='__main__':
 base=Path('splat/engine/review-next1-ui2-effects-measured1.js').read_bytes()
 assert hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f'
 run(base.decode(),Path('splat/review-only/directional-cells-dec29/mark-study.mjs').read_text())
