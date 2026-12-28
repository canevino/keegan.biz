import subprocess,json,re,math
from lxml import etree
import numpy as np
from pathlib import Path
def matrix(t):
 out=np.eye(3)
 for typ,params in re.findall(r'([\w]+)\(([^)]*)\)',t or ''):
  p=list(map(float,params.replace(',',' ').split()))
  v=np.eye(3)
  if typ=='translate':v[0,2]=p[0];v[1,2]=p[1] if len(p)>1 else 0
  elif typ=='rotate':
   r=math.radians(p[0]);c,s=math.cos(r),math.sin(r);v=np.array([[c,-s,0],[s,c,0],[0,0,1]])
   if len(p)==3:
    x,y=p[1:];v[0,2]=x-c*x+s*y;v[1,2]=y-s*x-c*y
  elif typ=='scale':v[0,0]=p[0];v[1,1]=p[1] if len(p)>1 else p[0]
  elif typ=='matrix':v=np.array([[p[0],p[2],p[4]],[p[1],p[3],p[5]],[0,0,1]])
  else:raise ValueError((typ,params))
  out=out@v
 return out
def read(el):
 t=np.eye(3)
 for ancestor in list(el.iterancestors())[::-1]+[el]:t=t@matrix(ancestor.get('transform'))
 pts=np.array([list(map(float,s.split())) for s in el.get('data-growpath')[1:].split('L')])
 return (np.c_[pts,np.ones(len(pts))]@t.T)[:,:2]
def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def side(a,b):
 d=a[1:,None]-a[:-1,None];q=b[None,:]-a[:-1,None];e=cross(d,q)
 return e[:,:-1]*e[:,1:]<-1e-4
def inspect(file,name):
 z=json.loads(subprocess.check_output(['node','render.cjs',file,name]))
 root=etree.fromstring(z.pop('svg').encode())
 paths=[];attachments=[]
 for g in root.xpath('//*[@class="growth-primary" or @class="growth-shoot"]'):
  path=read(g);sh=g.get('class')=='growth-shoot'
  if sh:
   parent=next((a for a in g.iterancestors() if a.get('class')=='growth-shoot'),None)
   if parent is None:parent=next(a for a in g.iterancestors() if a.get('class')=='growth-plant').xpath('.//*[@class="growth-primary"]')[0]
   attachments.append(np.linalg.norm(read(parent)-path[0],axis=1).min())
  paths.append((sh,path))
 crosses=primary=0
 for k,(a,A) in enumerate(paths):
  for b,B in paths[:k]:
   # same interior-tail policy as archived browser test
   count=int(np.sum(side(A[2:],B[2:])&side(B[2:],A[2:]).T))
   crosses+=count;primary+=count if not a and not b else 0
 z.update(cross=crosses,primary=primary,shoots=sum(a for a,_ in paths),leaves=len(root.xpath('//*[@class="growth-leaf"]')),maxAttach=max(attachments,default=0));return z
rows={}
for f in ('baseline','candidate-strict'):
 rows[f]={}
 for name in json.loads(Path('settings.json').read_text()):
  r=inspect(f,name);rows[f][name]=r;print(f,name,r['cross'],r['primary'],r['shoots'],r['leaves'],r['diagnostics']['zones'],r['maxAttach'],flush=True)
assert all(rows['baseline'][n]['axes']==rows['candidate-strict'][n]['axes'] for n in rows['baseline'])
print('primary axes exact all cases')
print('crossings',sum(r['cross'] for r in rows['baseline'].values()),'->',sum(r['cross'] for r in rows['candidate-strict'].values()))
Path('geometry-full.json').write_text(json.dumps(rows))
