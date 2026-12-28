import json,subprocess,re,hashlib
import numpy as np
from lxml import etree as E
from pathlib import Path
def path_points(path):
 tokens=re.findall(r'[MLQZ]|[-+]?(?:\d*\.\d+|\d+)',path)
 i=0;points=[];last=None
 while i<len(tokens):
  kind=tokens[i];i+=1
  if kind in' ML':
   p=np.array([float(tokens[i]),float(tokens[i+1])]);i+=2;points.append(p);last=p
  elif kind=='Q':
   cp=np.array([float(tokens[i]),float(tokens[i+1])]);end=np.array([float(tokens[i+2]),float(tokens[i+3])]);i+=4
   for t in np.linspace(0,1,11)[1:]:points.append((1-t)**2*last+2*t*(1-t)*cp+t*t*end)
   last=end
  elif kind=='Z':points.append(points[0]);last=points[0]
  else:raise ValueError((kind,path[:80]))
 return np.array(points)
def matrix(s):
 T=np.eye(3)
 for k,a in re.findall(r'([a-zA-Z]+)\(([^)]*)\)',s or ''):
  v=[float(x) for x in a.replace(',',' ').split()]
  if k=='translate':N=np.array([[1,0,v[0]],[0,1,v[1] if len(v)>1 else 0],[0,0,1]])
  elif k=='rotate':
   f=np.deg2rad(v[0]);N=np.array([[np.cos(f),-np.sin(f),0],[np.sin(f),np.cos(f),0],[0,0,1]])
  elif k=='scale':N=np.diag([v[0],v[1] if len(v)>1 else v[0],1])
  elif k=='matrix':N=np.array([[v[0],v[2],v[4]],[v[1],v[3],v[5]],[0,0,1]])
  else:raise ValueError(k)
  T=T@N
 return T
def posed(e):
 T=np.eye(3)
 for a in list(e.iterancestors())[::-1]+[e]:T=T@matrix(a.get('transform'))
 x=path_points(e.get('d'));return (np.c_[x,np.ones(len(x))]@T.T)[:,:2]
def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def side(a,b):
 d=a[1:,None]-a[:-1,None];q=b[None,:]-a[:-1,None];e=cross(d,q)
 return e[:,:-1]*e[:,1:]<-1e-4
def hits(a,b):return int(np.sum(side(a,b)&side(b,a).T))
def render(f,n):return json.loads(subprocess.check_output(['node','render.cjs',f,n]))
def inspect(j):
 root=E.fromstring(j['svg'].encode())
 plants=root.xpath('//*[@class="growth-plant" and @data-plant="fern"]')
 axes=[posed(p.xpath('.//*[@class="growth-primary"]/*[local-name()="path"]')[0]) for p in plants]
 blades=0;pinnules=0;midCross=0;outlineCross=0;maxattach=0;metaError=0;intersections=0
 for k,plant in enumerate(plants):
  axis=axes[k]
  # Growth metadata should follow the actual painted rachis rather than rest space.
  data=plant.xpath('.//*[@class="growth-primary"]')[0].get('data-growpath')
  meta=path_points(data)
  metaError=max(metaError,np.linalg.norm(meta[:,None]-axis[None,:],axis=2).min(axis=0).max())
  for q in plant.xpath('.//*[@class="growth-leaf"]'):
   paths=q.xpath('.//*[local-name()="path"]')
   mid=posed(paths[0]);blades+=1;pinnules+=len(paths)-1
   p=mid[0]
   d=axis[1:]-axis[:-1];t=np.clip(np.sum((p-axis[:-1])*d,axis=1)/np.maximum(np.sum(d*d,axis=1),1e-9),0,1);maxattach=max(maxattach,float(np.linalg.norm(axis[:-1]+t[:,None]*d-p,axis=1).min()))
   for foreign in axes[:k]+axes[k+1:]:
    midCross+=hits(mid,foreign)
    for leaf in paths[1:]:outlineCross+=hits(posed(leaf),foreign)
  for other in axes[:k]:intersections+=hits(axis[2:],other[2:])
 return dict(blades=blades,pinnules=pinnules,midCross=midCross,outlineCross=outlineCross,maxattach=round(maxattach,5),metaError=round(float(metaError),5),axisCross=intersections,axisHash=hashlib.sha256(b''.join(a.tobytes() for a in axes)).hexdigest(),zones=j['diagnostics']['zones'])
if __name__=='__main__':
 rows={}
 for n in ['fern','fern0','fern2','fern100']:
  b,c=(render(f,n) for f in ['baseline','candidate-strict']);assert b['axes']==c['axes'];r1,r2=inspect(b),inspect(c);assert r1['axisHash']==r2['axisHash'];assert r1['zones']==r2['zones'];rows[n]=(r1,r2);print(n,r1,r2,flush=True)
 Path('fern-evidence.json').write_text(json.dumps(rows,indent=2))
