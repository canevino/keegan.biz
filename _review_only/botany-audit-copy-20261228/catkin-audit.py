import ctypes as C,ctypes.util,json,subprocess,re
from svgpathtools import parse_path
from lxml import etree as E
from pathlib import Path
lib=C.CDLL(ctypes.util.find_library('geos_c'))
P=C.c_void_p;D=C.c_double
def bind(n,args,out):
 f=getattr(lib,n);f.argtypes=args;f.restype=out;return f
init=bind('GEOS_init_r',[],P);ctx=init()
create=bind('GEOSWKTReader_create_r',[P],P);reader=create(ctx)
read=bind('GEOSWKTReader_read_r',[P,P,C.c_char_p],P)
buffer=bind('GEOSBuffer_r',[P,P,D,C.c_int],P)
distance=bind('GEOSDistance_r',[P,P,P,C.POINTER(D)],C.c_int)
destroy=bind('GEOSGeom_destroy_r',[P,P],None)
def geom(e,fill):
 path=parse_path(e.get('d'));pts=[]
 for seg in path:pts.extend(seg.point(i/32) for i in range(33))
 if fill and pts[-1]!=pts[0]:pts.append(pts[0])
 q=', '.join(f'{p.real:.6f} {p.imag:.6f}' for p in pts)
 wkt=('POLYGON (('+q+'))' if fill else 'LINESTRING ('+q+')').encode()
 g=read(ctx,reader,wkt);assert g
 b=buffer(ctx,g,float(e.get('stroke-width','0'))/2,12);destroy(ctx,g);assert b
 return b
def gap(a,b):
 v=D();assert distance(ctx,a,b,C.byref(v));return v.value
def inspect(svg):
 root=E.fromstring(svg.encode());heads=root.xpath('//*[@class="growth-organ" and @data-life="hazel" and @data-final-stage="catkin"]');catkins=0;direct=0;maxgap=0;detached=0;worst=[]
 for k,h in enumerate(heads):
  # Actual final organ: two groups of one stroked rachis and five bracts.
  paths=h.xpath('.//*[@class="life-final"]/*[local-name()="path"]')
  if not paths:continue
  if len(paths)<12:raise ValueError(len(paths))
  for j in (0,6):
   catkins+=1;g=[geom(e,i!=0) for i,e in enumerate(paths[j:j+6])]
   try:
    gaps=[gap(g[0],p) for p in g[1:]];direct+=sum(v>.015 for v in gaps);maxgap=max(maxgap,*gaps)
    seen={0}
    while True:
     new=seen|{i for i in range(6) if any(gap(g[i],g[k])<=.015 for k in seen)}
     if new==seen:break
     seen=new
    if len(seen)<6:detached+=6-len(seen);worst.append((k,j,gaps,list(seen)))
   finally:
    for p in g:destroy(ctx,p)
 return dict(heads=len(heads),catkins=catkins,bracts=catkins*5,offRachis=direct,maxGap=maxgap,disconnected=detached,worst=worst)
settings=json.load(open('settings.json'))['hazel'];rows={}
for name,season,seed in [('hazel-spring','spring',settings['seed']),('hazel-winter','winter',settings['seed']),('hazel-spring-alt','spring',20261104),('hazel-winter-alt','winter',20261104)]:
 s=dict(settings,season=season,seed=seed)
 j=json.loads(subprocess.check_output(['node','render-custom.cjs','baseline',json.dumps(s)]));d=inspect(j['svg']);print(name,d,flush=True);rows[name]=d
Path('catkin-audit.json').write_text(json.dumps(rows,indent=2))
