"""Head intake validation: local user-supplied originals only. Candidate source, native HOLD."""
import sys,json,hashlib,struct,gzip,math,pathlib,io
MAX=0xffffff; CAP=256<<20; BASE={'v33':3091447,'v39':3180090}
OLD='9aa8033da41495076553a4509978b34fb6641838d52987c66db360cc8c6cbdaf'
def ck(t,m):
 if not t: raise ValueError(m)
def sha(b): return hashlib.sha256(b).hexdigest()
def read(p):
 p=pathlib.Path(p); ck(p.is_file() and 0<p.stat().st_size<=CAP,'file unavailable/oversize'); return p.read_bytes()
def vector(v,n): return isinstance(v,list) and len(v)==n and all(type(x) in (float,int) and math.isfinite(x) for x in v)
def spz(b):
 with gzip.GzipFile(fileobj=io.BytesIO(b)) as f:
  h=f.read(16); ck(len(h)==16,'SPZ short header'); magic,version,n,d,frac,flags,res=struct.unpack('<IIIBBBB',h)
  ck(magic==0x5053474e and version==2 and 0<n<=MAX and d<4 and 0<=frac<=23,'unsupported SPZ header'); stride=(0,9,24,45)[d]; size=n*(19+stride); ck(size<=CAP,'SPZ decompression cap'); raw=f.read(size+1); ck(len(raw)==size and not f.read(1),'SPZ exact length/CRC')
 mn=[math.inf]*3; mx=[-math.inf]*3; den=2**frac
 for i in range(n):
  for j in range(3):
   k=i*9+j*3; x=int.from_bytes(raw[k:k+3],'little',signed=True)/den; mn[j]=min(mn[j],x);mx[j]=max(mx[j],x)
 ck(all(b>a for a,b in zip(mn,mx)),'degenerate bounds')
 # Quantized smallest-three quaternion representation: report overflow, not fabricated covariance.
 a=n*16; q=raw[a:a+3*n]
 bad=sum(sum((v/127.5-1)**2 for v in q[i:i+3])>1.025 for i in range(0,len(q),3))
 ck(bad==0,'quaternion quantization overflow')
 return {'count':n,'degree':d,'fractionBits':frac,'flags':flags,'reserved':res,'min':mn,'max':mx,'decodedBytes':16+size,'zeroAlpha':raw[9*n:10*n].count(0),'quatOverflow':bad}
def ply(b):
 ck(b.startswith(b'ply\n') and b'end_header\n' in b,'not supported binary PLY'); h,r=b.split(b'end_header\n',1); l=h.decode('ascii').splitlines(); ck('format binary_little_endian 1.0' in l,'PLY encoding'); e=[x for x in l if x.startswith('element ')]; ck(len(e)==1 and e[0].split()[:2]==['element','vertex'],'PLY vertex layout'); n=int(e[0].split()[2]); expected=['x','y','z','nx','ny','nz']+[f'f_dc_{i}' for i in range(3)]+[f'f_rest_{i}' for i in range(45)]+['opacity']+[f'scale_{i}' for i in range(3)]+[f'rot_{i}' for i in range(4)]; props=[x.split() for x in l if x.startswith('property ')]; ck([p[2] for p in props if len(p)==3 and p[1] in ('float','float32')]==expected and len(props)==62,'PLY property order'); ck(0<n<=MAX and len(r)==248*n,'PLY count/length'); ck(all(math.isfinite(v[0]) for v in struct.iter_unpack('<f',r)),'PLY nonfinite'); return n
def transform(t):
 ck(type(t) is dict and type(t.get('scale')) in (int,float) and math.isfinite(t['scale']) and t['scale']>0 and vector(t.get('center'),3) and vector(t.get('destination'),3),'bad transform'); R=t.get('rotation'); ck(isinstance(R,list) and len(R)==3 and all(vector(row,3) for row in R),'bad rotation'); ck(all(abs(sum(R[i][k]*R[j][k] for k in range(3))-(i==j))<1e-6 for i in range(3) for j in range(3)),'nonorthonormal rotation'); det=sum(R[0][i]*(R[1][(i+1)%3]*R[2][(i+2)%3]-R[1][(i+2)%3]*R[2][(i+1)%3]) for i in range(3)); ck(abs(det-1)<1e-6,'mirrored rotation')
def calibrate(c):
 ck(type(c) is dict and vector(c.get('aim'),3),'aim')
 for k,n,d in [('regions',9,4),('pupils',2,3),('ears',2,3)]: ck(type(c.get(k)) is list and len(c[k])==n and all(vector(v,d) for v in c[k]),'calibration '+k)
 ck(all(v[3]>0 for v in c['regions']),'region radius'); ck(c['pupils'][0][0]<c['pupils'][1][0] and c['ears'][0][0]<c['ears'][1][0],'left/right landmarks')
 return dict(c,eyeX=[v[0] for v in c['pupils']],eyeY=sum(v[1] for v in c['pupils'])/2,eyeZ=sum(v[2] for v in c['pupils'])/2,earX=[v[0] for v in c['ears']],earY=sum(v[1] for v in c['ears'])/2,earZ=sum(v[2] for v in c['ears'])/2)
def run(config,qual):
 ck(set(config)=={'i','j','k'},'need exactly three assigned faces'); out={}; fingerprints={k:set() for k in ('original','spz','normal')}
 for id in ('i','j','k'):
  x=config[id]; original,geometry,normal=[read(x[k]) for k in ('original','spz','normal')]; hashes=dict(zip(fingerprints,map(sha,(original,geometry,normal))))
  for k,v in hashes.items(): ck(v not in fingerprints[k] and v!=OLD,'duplicate/placeholder '+k+' '+id); fingerprints[k].add(v)
  obs=spz(geometry); n=obs['count']; ck(len(normal)==2*n,'normal count'); ck(len(set(normal))>1,'degenerate normal file'); ck((ply(original) if original.startswith(b'ply\n') else spz(original)['count'])==n,'original count'); totals={k:v+2*n for k,v in BASE.items()}; ck(max(totals.values())<=MAX,'packed total overflow')
  entry={'observed':{**obs,'originalSHA256':hashes['original'],'spzSHA256':hashes['spz'],'normalSHA256':hashes['normal'],'normalBytes':len(normal),'geometryBytes':len(geometry),'totals':totals},'status':'OBSERVED ONLY'}
  if qual:
   for k in fingerprints: ck(x[k+'SHA256']==hashes[k],'assigned '+id+' '+k+' hash changed')
   ck(x['count']==n,'assigned count'); ck(x['normalSourceSHA256']==hashes['spz'],'normal source binding');ck(x.get('reviewed') is True,'owner/calibration review missing'); deriv=x.get('normalDerivation',{}); ck(deriv.get('inputSHA256')==hashes['spz'] and deriv.get('outputSHA256')==hashes['normal'] and deriv.get('count')==n and isinstance(deriv.get('scriptSHA256'),str) and len(deriv['scriptSHA256'])==64 and all(c in '0123456789abcdef' for c in deriv['scriptSHA256']) and vector(deriv.get('reference'),3),'independent normal derivation receipt missing'); transform(x['transform']); c=calibrate(x['calibration']); f='head-'+id+'.spz'; nf='head-'+id+'-normals.bin'; mf='head-'+id+'-manifest.json'; row={'file':f,'count':n,'bytes':len(geometry),'sha256':hashes['spz'],'group':0,'head':True,'additive':False,'windowBacking':False,'layers':[],'normal':{'file':nf,'bytes':len(normal),'sha256':hashes['normal'],'sourceSHA256':hashes['spz']}}; manifest={'version':'B-intake','files':[{k:row[k] for k in ('file','group','count','bytes','sha256','normal')}],'source':pathlib.Path(x['original']).name,'source_sha256':hashes['original'],'transform':x['transform']}; ms=json.dumps(manifest,indent=2)+'\n'; entry.update(status='CANDIDATE ONLY; native HOLD',manifestName=mf,manifestText=ms,manifestPin={'bytes':len(ms.encode()),'sha256':sha(ms.encode())},row=row,face={'id':id,'label':'FACE '+id.upper(),'manifest':mf,**c})
  out[id]=entry
 return out
if __name__=='__main__':
 ck(len(sys.argv)==3 and sys.argv[1] in ('--inspect','--qualify'),'usage: head-intake.py --inspect|--qualify assignment.json'); print(json.dumps(run(json.loads(pathlib.Path(sys.argv[2]).read_text()),sys.argv[1]=='--qualify'),indent=2))
