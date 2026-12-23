# SPDX-License-Identifier: AGPL-3.0-only
# Full-point conversion of the supplied cleaned Gaussian scans to normalized SPZ v2.
import gzip,struct,sys,pathlib,re,hashlib,json,numpy as np
from scipy.spatial.transform import Rotation
# Dedicated V13 single scan, source +Y up, front azimuth +150 degrees.
src=sys.argv[1]
assets=pathlib.Path(sys.argv[2])
if hashlib.sha256(pathlib.Path(src).read_bytes()).hexdigest()!='454ae5fde0722c0cb2e1903c981f685f5cba1f32bae23e67700b52a1c458c960':
 raise ValueError('Expected original V13 scan')
kind='sponge-v13'
group=14
files=[]
R=Rotation.from_euler('x',90,degrees=True).as_matrix() @ Rotation.from_euler('y',60,degrees=True).as_matrix()
if (assets/(kind+'.spz')).exists(): raise FileExistsError(kind)
source=pathlib.Path(src);b=source.read_bytes();hdr,raw=b.split(b'end_header\n',1);n=int(re.search(rb'element vertex (\d+)',hdr)[1]);a=np.frombuffer(raw,dtype='<f4').reshape(n,62);assert np.isfinite(a).all()
p=a[:,:3]@R.T;lo,hi=np.quantile(p,[.001,.999],axis=0);center=(lo+hi)/2;factor=1./max(hi-lo);pos=(p-center)*factor
q=lambda x:np.rint(x).clip(0,255).astype(np.uint8)
xyz=np.rint(pos*4096).astype(np.int32);xyz=(xyz[:,:,None]>>np.array([0,8,16],dtype=np.int32)).astype(np.uint8)
op=q(255/(1+np.exp(-np.clip(a[:,54],-80,80))));color=q((.5+.15*a[:,6:9])*255);scale=q((a[:,55:58]+np.log(factor)+10)*16)
rot=a[:,58:62].copy();rot/=np.maximum(np.linalg.norm(rot,axis=1,keepdims=True),1e-8);rot[np.linalg.norm(rot,axis=1)<.5]=[1,0,0,0];rot=(Rotation.from_matrix(R)*Rotation.from_quat(rot[:,[1,2,3,0]])).as_quat();rot*=np.where(rot[:,3:]<0,-1,1);rotation=q((rot[:,:3]+1)*127.5)
B=np.array([[0,-1,0],[0,0,1],[-1,0,0]],float);sh0=a[:,9:54].reshape(n,3,15)[:,:,:3];sh=q((sh0@B@R.T@B.T).transpose(0,2,1)*128+128)
f=assets/(kind+'.spz');f.write_bytes(gzip.compress(struct.pack('<IIIBBBB',0x5053474e,2,n,1,12,0,0)+b''.join(x.tobytes() for x in [xyz,op,color,scale,rotation,sh]),compresslevel=6,mtime=0));files.append(dict(file=f.name,group=group,count=n,bytes=f.stat().st_size,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),source=source.name,source_sha256=hashlib.sha256(b).hexdigest(),transform=dict(rotation=R.tolist(),center=center.tolist(),scale=factor),bounds=[pos.min(0).tolist(),pos.max(0).tolist()]));print(kind,n,files[-1]['bounds'])
print(json.dumps(files[0]))
