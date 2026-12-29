# Source-only coherent mixed media, software EGL/GLES3 proof.
# Run from repository root: python splat/review-only/coherent-mixed-dec29/verify.py
import os,ctypes as C,ctypes.util,hashlib,re,json,sys,base64
import numpy as np
from pathlib import Path
def shader_source(base,study,name):
 h=re.search(r'const header=`(.*?)`;',base,re.S).group(1)
 b=(re.search(r'const '+name+r'=header\+`(.*?)`;',base,re.S) if name=='printPlateFS' else re.search(r'export const '+name+r'=`(.*?)`;',study,re.S)).group(1)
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
 W,H=384,256; HW,HH=W//2,H//2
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

 baseline=make_program('printPlateFS');candidate=make_program('coherentMixedBody')
 use=bind(GL,'glUseProgram',None,U);viewport=bind(GL,'glViewport',None,I,I,I,I)
 genVAO=bind(GL,'glGenVertexArrays',None,I,C.POINTER(U));vao=U();genVAO(1,C.byref(vao));bind(GL,'glBindVertexArray',None,U)(vao)
 loc=bind(GL,'glGetUniformLocation',I,U,C.c_char_p);u1i=bind(GL,'glUniform1i',None,I,I);u1f=bind(GL,'glUniform1f',None,I,F);u2f=bind(GL,'glUniform2f',None,I,F,F)
 gen=bind(GL,'glGenTextures',None,I,C.POINTER(U));active=bind(GL,'glActiveTexture',None,U);bt=bind(GL,'glBindTexture',None,U,U);param=bind(GL,'glTexParameteri',None,U,U,I);image=bind(GL,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)
 tex=[]
 for unit in range(2):
  t=U();gen(1,C.byref(t));tex.append(t);active(0x84C0+unit);bt(0x0DE1,t.value)
  for k,v in [(0x2800,0x2601),(0x2801,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 def upload(unit,arr):
  active(0x84C0+unit);bt(0x0DE1,tex[unit].value)
  image(0x0DE1,0,0x8058,W,H,0,0x1908,0x1401,arr.ctypes.data_as(P))
 for prog in (baseline,candidate):
  use(prog);u2f(loc(prog,b'size'),W,H);u1i(loc(prog,b'image'),0);u1i(loc(prog,b'coverageTex'),1)
 draw=bind(GL,'glDrawArrays',None,U,I,I);read=bind(GL,'glReadPixels',None,I,I,I,I,U,U,P)
 bind(GL,'glDisable',None,U)(0x0BD0)
 def render(prog,img,cov,age,amount):
  upload(0,img);upload(1,cov);use(prog);viewport(0,0,W,H)
  u1f(loc(prog,b'inkAge'),age);u1f(loc(prog,b'inkAmount'),amount);draw(0x0004,0,3)
  out=np.zeros_like(img);read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0
  return out
 y,xx=np.mgrid[0:H,0:W]
 def smooth(a,b,v):
  z=np.clip((v-a)/(b-a),0,1);return z*z*(3-2*z)
 def source(shift):
  x=xx-shift
  # Original test geometry: a single side-profile figure with gray relief,
  # narrow dark face details, a broad red collar and isolated red flecks.
  r=np.sqrt(((x-177)/94)**2+((y-144)/91)**2)
  head=1-smooth(.975,1.015,r)
  neck=(1-smooth(38,42,abs(x-169)))*(smooth(14,18,y))*(1-smooth(92,96,y))
  nose=smooth(236,241,x)*(1-smooth(283,288,x))*(1-smooth(0,3,abs(y-149)-(288-x)*.40))
  mask=np.maximum(np.maximum(head,neck),nose)
  light=np.clip(.27+.55*(1-r**2)+.21*(x-177)/94+.09*(y-144)/91,0,1)
  cheek=.14*np.exp(-(((x-222)/22)**2+((y-132)/26)**2))
  eyeSocket=.22*np.exp(-(((x-230)/17)**2+((y-168)/11)**2))
  earShade=.25*np.exp(-(((x-140)/12)**2+((y-146)/17)**2))
  light=np.clip(light+cheek-eyeSocket-earShade,.055,.98)
  rgb=np.stack((light*.97,light,light*1.02),axis=-1)
  # Source red accent is deliberately coherent; scattered red/blue specks
  # should not become independent material islands.
  collar=(y<91+(x-169)*.10)&(y>43+(x-169)*.10)&(abs(x-169)<52)&(mask>.50)
  fold=.65+.28*np.sin((x+y*.8)*.13)
  rgb[collar]=np.stack((.78*fold+.08,.065+.035*fold,.095+.03*fold),axis=-1)[collar]
  for sx,sy,rad,col in [(128,184,3,(.92,.09,.13)),(177,194,4,(.86,.07,.10)),(203,125,3,(.87,.08,.09)),(113,127,4,(.15,.40,.94)),(197,205,3,(.10,.33,.92))]:
   mark=(x-sx)**2+(y-sy)**2<rad**2;rgb[mark]=col
  # Thin black pupils and eyebrow/mouth/brow marks smaller than print cells.
  pupil=((x-232)/6)**2+((y-164)/3)**2<1
  brow=(x>210)&(x<244)&(abs(y-176+0.0028*(x-226)**2)<1.2)
  mouth=(x>239)&(x<265)&(abs(y-114-.08*(x-250))<1.1)&(mask>.80)
  ear=((x-140)/7)**2+((y-146)/11)**2<1
  ear &= ((x-140)/4.3)**2+((y-146)/7.5)**2>1
  dark=(pupil|brow|mouth|ear)&(mask>.95);rgb[dark]=0
  img=np.zeros((H,W,4),np.uint8);cov=np.zeros_like(img)
  img[:,:,:3]=np.rint(np.clip(rgb,0,1)*mask[:,:,None]*255).astype(np.uint8);cov[:,:,3]=np.rint(mask*255).astype(np.uint8);img[:,:,3]=cov[:,:,3]
  return img,cov,collar,dark
 def chromatic(a):
  return (a[:,:,:3].max(2).astype(int)-a[:,:,:3].min(2).astype(int))>42
 def region(a,b):return int(np.count_nonzero(a&b))
 shots=[];result=[]
 for shift,age in [(0,8),(0,18),(6,20)]:
  img,cov,collar,dark=source(shift)
  ref=render(baseline,img,cov,age,1);out=render(candidate,img,cov,age,1)
  clean=render(candidate,img,cov,age,0)
  assert np.array_equal(clean[:,:,:3],img[:,:,:3])
  outside=cov[:,:,3]==0;assert np.array_equal(out[outside,:3],img[outside,:3]) 
  assert np.array_equal(out[dark,:3],img[dark,:3])
  baseOutside=region(chromatic(ref),~collar);newOutside=region(chromatic(out),~collar)
  accent=region(chromatic(out),collar)
  # Dominant plate remains monochrome; actual localized red mark support.
  assert newOutside==0 and baseOutside>20 and accent>150,(baseOutside,newOutside,accent)
  assert np.all(out[chromatic(out),0].astype(int)>out[chromatic(out),2].astype(int)+25)
  visible=(cov[:,:,3]>240)&~dark
  clear=visible&(np.max(out[:,:,:3],axis=-1)<10)
  marks=visible&(np.max(out[:,:,:3],axis=-1)>45)
  assert clear.sum()>2000 and marks.sum()>4000
  darkLeak=region(np.max(ref[:,:,:3],axis=-1)>3,dark)
  assert darkLeak>50
  actualChanged=region(np.any(out[:,:,:3]!=img[:,:,:3],axis=-1),visible)
  result.append({'shift':shift,'age':age,'outside_pixels_exact':int(outside.sum()),'dark_detail_pixels_exact':int(dark.sum()),
   'baseline_dark_pixels_filled':darkLeak,'baseline_chromatic_outside_collar':baseOutside,'candidate_chromatic_outside_collar':newOutside,
   'candidate_collar_chromatic_pixels':accent,'print_negative_space_pixels':int(clear.sum()),'readable_material_mark_pixels':int(marks.sum()),'changed_interior_pixels':actualChanged})
  if shift==0 and age==8:first=out.copy()
  if shift==0 and age==18:
   changed=np.any(out[:,:,:3]!=first[:,:,:3],axis=-1)
   evolution=int(changed.sum());assert evolution>100 and evolution<visible.sum()*.5,evolution
  shots.append((shift,age,np.concatenate((img[:,:,:3],ref[:,:,:3],out[:,:,:3]),axis=1)[::-1]))
  repeat=render(candidate,img,cov,age,1);assert np.array_equal(out,repeat)
  recovery=render(candidate,img,cov,age,0);assert np.array_equal(recovery[:,:,:3],clean[:,:,:3])
 if output:
  from PIL import Image,ImageDraw
  sheet=Image.new('RGB',(W*3,(H+21)*len(shots)),(236,231,215))
  for i,(shift,age,shot) in enumerate(shots):
   ImageDraw.Draw(sheet).text((5,i*(H+21)+3),f'Age {age}, shift {shift}px | source / existing print plate / coherent two-material study',fill=(17,17,15))
   sheet.paste(Image.fromarray(shot),(0,i*(H+21)+21))
  if output=='-':
   import io
   b=io.BytesIO();sheet.save(b,format='PNG');print('PNG:'+base64.b64encode(b.getvalue()).decode())
  else:sheet.save(output)
 print(json.dumps({'renderer':renderer,'version':version,'width':W,'height':H,'frames':result,'slow_evolution_changed_pixels':evolution,
 'repeat_and_recovery_exact':True,'gl_error':0,'native':False,
 'sha256':{n:hashlib.sha256(shader_source(base,study,n)).hexdigest() for n in ['printPlateFS','coherentMixedBody']}}))
if __name__=='__main__':
 base=Path('splat/engine/review-next1-ui2-effects-measured1.js').read_bytes()
 assert hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f'
 run(base.decode(),Path('splat/review-only/coherent-mixed-dec29/study.mjs').read_text(),sys.argv[1] if len(sys.argv)>1 else None)
