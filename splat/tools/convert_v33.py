# Splat visualizer source conversion; AGPL-3.0-only.
# Usage: python tools/convert_v33.py OUTPUT_ASSETS PART1.zip PART2.zip PART3.zip
# Requires NumPy. Retains every PLY point; uses the existing degree-1 SPZ representation.
import zipfile,re,struct,gzip,hashlib,json,pathlib,sys,numpy as np
if len(sys.argv)!=5:raise SystemExit('Usage: convert_v33.py OUTPUT_ASSETS PART1.zip PART2.zip PART3.zip')
root=pathlib.Path(sys.argv[1]);root.mkdir(parents=True,exist_ok=True)
old=json.loads((root/'manifest.json').read_text()) if (root/'manifest.json').exists() else {'files':[]}
lights=[f for f in old['files'] if 6<=f['group']<=9 and (root/f['file']).exists()]
parts=sys.argv[2:];sources=[];out=[];global_bounds=[[],[]]
for part,zipname in enumerate(parts,1):
 groups={0:[],1:[],2:[],3:[]}
 with zipfile.ZipFile(zipname) as z:
  for name in sorted(z.namelist()):
   if not name.endswith('.ply'):continue
   b=z.read(name); hdr,raw=b.split(b'end_header\n',1); fields=re.findall(rb'property float (\S+)',hdr); n=int(re.search(rb'element vertex (\d+)',hdr)[1]); a=np.frombuffer(raw,dtype='<f4').reshape(n,len(fields)); assert np.isfinite(a).all(),name
   group=3 if name.startswith('Scene/Additive - ') else 1 if name.startswith('Scene/Exterior - ') else 2 if name.startswith('Scene/Recovered - ') else 0
   pos=a[:,:3]; xyz=np.rint(pos*4096).astype(np.int32); assert np.abs(xyz).max()<8388608
   xyz=(xyz[:,:,None]>>np.array([0,8,16],dtype=np.int32)).astype(np.uint8)
   def q(x):return np.rint(x).clip(0,255).astype(np.uint8)
   op=q(255/(1+np.exp(-np.clip(a[:,54],-80,80)))); color=q((.5+.15*a[:,6:9])*255);scale=q((a[:,55:58]+10)*16);rot=a[:,58:62].copy();rot/=np.maximum(np.linalg.norm(rot,axis=1,keepdims=True),1e-8);rot*=np.where(rot[:,:1]<0,-1,1);rotation=q((rot[:,1:]+1)*127.5)
   sh=q(a[:,9:54].reshape(n,3,15)[:,:,:3].transpose(0,2,1)*128+128)
   groups[group].append((xyz,op,color,scale,rotation,sh));sources.append({'source':name,'part':part,'group':group,'count':n,'sha256':hashlib.sha256(b).hexdigest()});global_bounds[0].append(pos.min(0));global_bounds[1].append(pos.max(0))
 for group,rows in groups.items():
  if not rows:continue
  n=sum(len(r[0]) for r in rows); name=f'v33-part-{part}-{group}.spz';p=root/name
  with gzip.open(p,'wb',compresslevel=5) as f:
   f.write(struct.pack('<IIIBBBB',0x5053474e,2,n,1,12,0,0));
   for j in range(6):
    for r in rows:f.write(r[j].tobytes())
  out.append(dict(file=name,group=group,count=n,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
  print(name,n,flush=True)
print('bounds',np.min(global_bounds[0],0),np.max(global_bounds[1],0),flush=True)
(root/'manifest.json').write_text(json.dumps({'version':'81.10','coordinates':'Blender XYZ, Z up','files':out+lights,'source_layers':sources},indent=2)+'\n')
print('total',sum(s['count'] for s in sources),len(sources),flush=True)
