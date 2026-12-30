#!/usr/bin/env python3
"""Splat release staging. Never modifies checkout, Git refs or server.
cache: S0 -> patch files outside repo; package: S -> metadata R files;
verify-r: immutable S/R verification stdout; selftest: pure fixtures.
"""
import argparse, hashlib, io, json, posixpath, re, subprocess, zipfile
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit
EPOCH_RE=re.compile(r'r5-[0-9a-f]{12}')
LOCAL=re.compile(r"""(['"])([./A-Za-z0-9_-]+\.(?:js|mjs|css)(?:\?v=[A-Za-z0-9_.-]+)?)\1""")
ROUTES={
 'root':('build-manifest.json','build-evidence.js','engine/scene.js',('', 'ball/','cheese/','facej/','gira/','sponge/')),
 'advanced':('review-next1-build-manifest.json','review-next1-build-evidence.js','engine/review-next1-scene.js',tuple('review-next1/'+q for q in ('','ball/','cheese/','facei/','facej/','facek/','gansett/','gira/','guinness/','sponge/'))),
 'palette':('review-next1-build-manifest-palette1.json','review-next1-build-evidence-palette1.js','engine/review-next1-scene-palette1.js',('review-next1/palette/',)),
 'review7':('review7-build-manifest.json','review7-build-evidence.js','engine/review7-scene.js',tuple('review7/'+q for q in ('','ball/','cheese/','facei/','facej/','facek/','gansett/','gira/','guinness/','sponge/'))),
 'gansett':('review-gansett-v10-build-manifest.json','review-gansett-v10-build-evidence.js','engine/review-gansett-v10-scene.js',('review-next1/gansett-v10/',)),
 'guinness':('review-guinness-v02-build-manifest.json','review-guinness-v02-build-evidence.js','engine/review-guinness-v02-scene.js',('review-next1/guinness-v02/',)),
}
NOTICE=('source.html','review-next1-source.html','review-next1-source-palette1.html','review7-source.html')
PRIOR='splat-source-combined-curated1.zip'
MAX_FILE=32*1024*1024; MAX_TOTAL=128*1024*1024
def ck(cond,msg):
 if not cond: raise ValueError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
def jbytes(obj): return (json.dumps(obj,sort_keys=True,indent=2,ensure_ascii=False)+'\n').encode()
def safe(name):
 ck(isinstance(name,str) and name and '\\' not in name and '\0' not in name and not name.startswith('/') and all(p not in ('','.','..') for p in name.split('/')) and not any(c in name for c in ':?#'),'Unsafe path '+str(name))
 return name
def authored(name):
 safe(name)
 if name!='r1-worker.js' and not name.startswith(('engine/','tools/r1/','tools/r2/','tools/r3/','tools/r4/','tools/r5/','tests/')): return False
 return PurePosixPath(name).suffix in ('.js','.mjs','.cjs','.html','.css','.py','.txt','.json','.md','.sh','.yml','.yaml')
def runtime(name):
 return not name.startswith(('assets/','models/','vendor/','tools/','tests/')) and PurePosixPath(name).suffix in ('.js','.mjs','.html','.css')
class Repo:
 def __init__(self,root):
  self.root=Path(root).resolve()
  ck(self.git('rev-parse','--show-toplevel').decode().strip()==str(self.root),'Use checkout root')
 def git(self,*args): return subprocess.check_output(['git','-C',str(self.root),*args],stderr=subprocess.PIPE,env={**__import__('os').environ,'GIT_NO_LAZY_FETCH':'1','GIT_OPTIONAL_LOCKS':'0'})
 def commit(self,s):
  ck(re.fullmatch(r'[0-9a-f]{40}',s or ''),'Full immutable commit required')
  ck(self.git('rev-parse',s+'^{commit}').decode().strip()==s,'Commit mismatch')
  return s
 def names(self,s): return [safe(p.decode().removeprefix('splat/')) for p in self.git('ls-tree','-rz','--name-only',s,'splat').split(b'\0') if p]
 def get(self,s,n): return self.git('show',s+':splat/'+safe(n))
 def diff(self,a,b,kind=None):
  cmd=['diff','--name-only','-z']
  if kind:cmd+=['--diff-filter='+kind]
  return [safe(p.decode().removeprefix('splat/')) for p in self.git(*cmd,a,b,'--','splat').split(b'\0') if p]
 def parent(self,s): return self.git('rev-parse',s+'^').decode().strip()
def local_target(caller,url):
 u=urlsplit(url); ck(not u.scheme and not u.netloc and not u.fragment,'External/fragment URL')
 p=u.path
 if p.startswith('/'): ck(p.startswith('/splat/'),'Unexpected absolute URL');p=p[len('/splat/'):]
 elif p.startswith('.'):p=posixpath.normpath(posixpath.join(posixpath.dirname(caller),p))
 return safe(p)
def edges(files,known):
 out=[]
 for caller,s in files.items():
  for m in LOCAL.finditer(s):
   url=m.group(2)
   target=local_target('index.html' if caller.endswith('.html') and '<base href="/splat/">' in s else caller,url)
   if target in known:out.append((caller,target,url,m.start(2),m.end(2)))
 return out
def one(s,pat,repl):
 s,n=re.subn(pat,repl,s)
 ck(n==1,'Expected exactly one anchor: '+pat+'; got '+str(n))
 return s
def cache_plan(files,changed,epoch):
 ck(EPOCH_RE.fullmatch(epoch),'Bad epoch')
 known=set(files);seed=set(changed)&known;seed.update(v[1] for v in ROUTES.values());ck(seed<=known,'Missing evidence file')
 ed=edges(files,known);closure=set(seed)
 while True:
  n=closure|{a for a,b,*_ in ed if b in closure}
  if n==closure:break
  closure=n
 out={};bump=[e for e in ed if e[1] in closure]
 for p,s in files.items():
  old=s
  for _,target,url,a,b in sorted((e for e in bump if e[0]==p),key=lambda e:e[3],reverse=True):
   ck(s[a:b]==url,'URL offset failure');s=s[:a]+url.split('?')[0]+'?v='+epoch+s[b:]
  if p.endswith('.html'):
   for n in (*NOTICE,'privacy.html','review-next1-privacy.html','review7-privacy.html'):
    s=re.sub(r'(?<=href=")'+re.escape(n)+r'(?:\?v=[A-Za-z0-9_.-]+)?(?=")',n+'?v='+epoch,s)
  if s!=old:out[p]=s
 for route,(mf,ev,sc,dirs) in ROUTES.items():
  build=epoch+'-'+route
  oldtag=re.search(r"splatBuildEvidence\?\.scene\?\.\('([^']+)'",out.get(sc,files[sc]));ck(oldtag,'Missing scene build anchor '+sc)
  s=one(out.get(sc,files[sc]),r"(splatBuildEvidence\?\.scene\?\.\(')[^']+(')",lambda m:m[1]+build+m[2])
  out[sc]=s.replace("build:'"+oldtag[1]+"'","build:'"+build+"'")
  out[ev]=one(out.get(ev,files[ev]),r"(const build=')[^']+(')",lambda m:m[1]+build+m[2])
 for caller,target,url,*_ in bump:ck(url.split('?')[0]+'?v='+epoch in out.get(caller,files[caller]),'Stale edge '+caller+' '+url)
 return {p:s.encode() for p,s in out.items()},closure,bump
def zip_names(blob):
 with zipfile.ZipFile(io.BytesIO(blob)) as z:
  info=z.infolist();ck(len(info)<=1000 and sum(x.file_size for x in info)<=MAX_TOTAL,'Archive bounds');names=set()
  for x in info:
   n=safe(x.filename);ck(n not in names and not x.is_dir() and x.file_size<=MAX_FILE and (x.external_attr>>16)&0o170000!=0o120000,'Unsafe/duplicate member '+n);names.add(n)
  return names
def build_archive(prior,names,get,source,epoch):
 prior_names=zip_names(prior);ck(len(prior_names)==213,'Expected pinned historical 213-member archive')
 added=set(names);ck(all(authored(n) for n in added),'Unapproved new source member');names=(prior_names|added)-{'README-SOURCE.txt','SOURCE-MANIFEST.json'}
 payload={}
 for n in sorted(names):
  ck(PurePosixPath(n).suffix.lower() not in ('.spz','.bin','.ply','.wav','.mp3','.wasm','.zip','.gz','.onnx','.tflite'),'Unexpected binary member '+n)
  data=get(n);ck(len(data)<=MAX_FILE,'File too large '+n);payload[n]=data
 payload['README-SOURCE.txt']=(f'Splat corresponding software source\nImmutable source commit S={source}\nCache epoch {epoch}\nSource: https://github.com/canevino/keegan.biz/tree/{source}/splat\nRelease metadata is generated separately against S. Any earlier manifests/notices inside this S snapshot are historical. Essentia licenses, build instructions, linked source tarballs and checksums remain in vendor/essentia/source and the published source notice. Scans, recorded audio, binary assets and pretrained weights are not in this archive.\n').encode()
 member={n:{'bytes':len(d),'sha256':sha(d)} for n,d in sorted(payload.items())}
 payload['SOURCE-MANIFEST.json']=jbytes({'sourceCommit':source,'cacheEpoch':epoch,'members':member})
 ck(sum(map(len,payload.values()))<=MAX_TOTAL,'Total source bounds');out=io.BytesIO()
 with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for n,d in sorted(payload.items()):
   i=zipfile.ZipInfo(n,(1980,1,1,0,0,0));i.create_system=3;i.external_attr=0o100644<<16;i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,d,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
 blob=out.getvalue();verify_archive(blob,payload);return blob,member
def verify_archive(blob,payload):
 ck(zip_names(blob)==set(payload),'ZIP member inventory mismatch')
 with zipfile.ZipFile(io.BytesIO(blob)) as z:
  ck(z.testzip() is None,'ZIP CRC failure')
  for n,d in payload.items():ck(z.getinfo(n).file_size==len(d) and sha(z.read(n))==sha(d),'ZIP member bytes mismatch '+n)
def notice(text,source,epoch,archive):
 paragraph=f'<p><strong>Current review candidate corresponding source.</strong> <a href="{archive}?v={epoch}">Download source archive</a>. Exact source commit <a href="https://github.com/canevino/keegan.biz/tree/{source}/splat">{source}</a>. Earlier links below are historical references, not the current build. Native/browser acceptance and publication are separate from this source receipt.</p>'
 ck(text.count('</h1>')==1,'Source notice heading mismatch')
 return text.replace('</h1>','</h1>'+paragraph).encode()
def route_graph(files,dirs):
 known=set(files);ed=edges(files,known);entries={d+'index.html' for d in dirs};ck(entries<=known,'Missing route entry')
 reach=set(entries);urls=set(entries)
 while True:
  n=set(reach)
  for a,b,url,*_ in ed:
   if a in reach:
    n.add(b);u=urlsplit(url);urls.add(b+('?'+u.query if u.query else ''))
  if n==reach:break
  reach=n
 return urls
def manifest_plan(old,files,metadata,get,route,source,epoch,archive,closure):
 mf,ev,sc,dirs=ROUTES[route];graph=route_graph(files,dirs);urls=set(graph)
 for row in old['probe']:
  # path is sometimes an alias. URL identifies actual served bytes.
  target=local_target('index.html',row['url']);u=urlsplit(row['url'])
  urls.add(target+('?v='+epoch if target in closure and target.endswith(('.js','.mjs','.css')) else ('?'+u.query if u.query else '')))
 for n in NOTICE:
  if n in metadata and any(n==local_target('index.html',r['url']) for r in old['probe']):urls.add(n+'?v='+epoch)
 # R1 manifest URLs are constructed from actual SHA prefix.
 if route in ('root','advanced','palette'):
  for p in ('assets/manifest.json','assets/head-manifest.json','assets/object-manifest.json')+(('assets/manifest-room-v39-main.json',) if route=='advanced' else ()):
   urls.add(p+'?v='+sha(get(p))[:12])
 probe=[]
 for url in sorted(urls):
  p=local_target('index.html',url);ck(p not in {v[0] for v in ROUTES.values()} and p!=archive,'Circular probe metadata')
  data=metadata[p] if p in metadata else get(p)
  probe.append({'path':p,'url':url,'sha256':sha(data),'scope':'static-route-graph' if url in graph else 'reference'})
 build=epoch+'-'+route
 ck("const build='"+build+"'" in files[ev] and "splatBuildEvidence?.scene?.('"+build+"'" in files[sc],'Runtime build label mismatch '+route)
 old={**old,'build':build,'sourceCommit':source,'cacheEpoch':epoch,'routeBuild':route,'sourceArchive':archive,'probe':probe,'executionStatus':'HOLD: subsequent response probes cannot establish bytes already executing'}
 return jbytes(old),len(graph),len(probe)
def source_files(repo,commit):
 return {n:repo.get(commit,n).decode('utf-8') for n in repo.names(commit) if runtime(n)}
def cache_stage(repo,base,s0):
 epoch='r5-'+s0[:12];files=source_files(repo,s0);changed=repo.diff(base,s0);out,closure,bump=cache_plan(files,changed,epoch)
 return out,closure,{'S0':s0,'cacheEpoch':epoch,'patched':len(out),'closure':len(closure),'urls':len(bump),'files':{n:sha(d) for n,d in sorted(out.items())}}
def package_stage(repo,base,s0,source):
 out,closure,c=cache_stage(repo,base,s0);epoch=c['cacheEpoch']
 ck(set(repo.diff(s0,source))==set(out),'S must contain only verified cache patch after S0')
 for n,d in out.items():ck(repo.get(source,n)==d,'S cache byte mismatch '+n)
 ck(not any(p.startswith('assets/') for p in repo.diff(base,source)),'Asset changes require separate inventory qualification')
 files=source_files(repo,source);get=lambda n:repo.get(source,n)
 additions=repo.diff(base,source,'A');ck(all(authored(n) for n in additions),'Unexpected added source path')
 archive='splat-source-'+epoch+'.zip';prior=get(PRIOR);ck(len(prior)==1635745 and sha(prior)=='48eb770b277f0433d142d0a98dcb955e3015cd79a5a31df3897461d48c53cfcd','Prior archive pin differs');blob,members=build_archive(prior,additions,get,source,epoch)
 metadata={n:notice(get(n).decode('utf-8'),source,epoch,archive) for n in NOTICE};manifest_counts={}
 for route,(mf,*_) in ROUTES.items():
  data,g,p=manifest_plan(json.loads(get(mf)),files,metadata,get,route,source,epoch,archive,closure)
  metadata[mf]=data;manifest_counts[route]={'graphURLs':g,'probeURLs':p}
 metadata[archive]=blob
 receipt={'S0':s0,'S':source,'R':None,'cacheEpoch':epoch,'status':'STAGED ONLY; no native or publication proof','archive':{'file':archive,'bytes':len(blob),'sha256':sha(blob),'members':len(members)+1},'manifestCounts':manifest_counts,'metadata':{n:{'bytes':len(d),'sha256':sha(d)} for n,d in sorted(metadata.items())}}
 return metadata,receipt
def emit(repo,directory,files,receipt):
 if directory:
  dst=Path(directory).resolve();ck(dst!=repo.root and repo.root not in dst.parents and not dst.exists(),'Output must be new and outside checkout');dst.mkdir(parents=True)
  for n,d in files.items():
   path=dst/'splat'/safe(n);path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(d)
  (dst/'receipt.json').write_bytes(jbytes(receipt))
 print(json.dumps(receipt,indent=2))
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('mode',choices=['cache','package','verify-r','selftest']);p.add_argument('--repo');p.add_argument('--base');p.add_argument('--s0');p.add_argument('--source');p.add_argument('--release');p.add_argument('--out');a=p.parse_args()
 if a.mode=='selftest':return selftest()
 repo=Repo(a.repo);base,s0=repo.commit(a.base),repo.commit(a.s0)
 if a.mode=='cache':
  files,_,receipt=cache_stage(repo,base,s0);emit(repo,a.out,files,receipt);return
 source=repo.commit(a.source);ck(repo.parent(source)==s0,'Expected S to be direct cache child of S0');files,receipt=package_stage(repo,base,s0,source)
 if a.mode=='package':emit(repo,a.out,files,receipt);return
 release=repo.commit(a.release);ck(repo.parent(release)==source,'R must be metadata-only child of S');ck(set(repo.diff(source,release))==set(files),'R metadata inventory differs')
 for n,d in files.items():ck(repo.get(release,n)==d,'R metadata mismatch '+n)
 receipt['R']=release;receipt['status']='SOURCE/METADATA BYTE MATCH ONLY; fresh browser, audio, visual, native and publication gates separate';ck(not a.out,'verify-r writes no files');print(json.dumps(receipt,indent=2))
def selftest():
 ok=0
 for n in ['/x','../x','x/../a','x\\z','x//z','x?y','x:foo']:
  try:safe(n)
  except ValueError:ok+=1
 ck(ok==7,'path negatives');prior=io.BytesIO()
 with zipfile.ZipFile(prior,'w') as z:
  for i in range(213):z.writestr(f'engine/f{i}.js',str(i))
 get=lambda n:n.encode();a,m=build_archive(prior.getvalue(),['engine/new.js'],get,'a'*40,'r5-'+'a'*12);b,_=build_archive(prior.getvalue(),['engine/new.js'],get,'a'*40,'r5-'+'a'*12)
 ck(a==b and len(zip_names(a))==216,'archive deterministic');failed=False
 try:build_archive(prior.getvalue(),['assets/private.mp3'],get,'a'*40,'r5-'+'a'*12)
 except ValueError:failed=True
 ck(failed,'asset negative');ck(local_target('engine/scene.js','./sorter.js?v=x')=='engine/sorter.js' and local_target('engine/scene.js','worker.js?v=x')=='worker.js','URL mapping')
 print(json.dumps({'pathNegatives':ok,'archiveMembers':len(zip_names(a)),'archiveRepeatSHA':sha(a),'assetNegative':'PASS','resolve':'PASS'}))
if __name__=='__main__':main()
