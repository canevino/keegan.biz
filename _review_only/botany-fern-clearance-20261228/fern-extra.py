import importlib.util,json,subprocess
from pathlib import Path
spec=importlib.util.spec_from_file_location('geom','fern-geometry.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
base=json.loads(Path('settings.json').read_text())
cases={}
for season in ['spring','summer','autumn','winter']:
 for name in ['fern','fern0']:cases[name+'-'+season]=dict(base[name],season=season)
for val in [0,100]:
 cases['foliage-'+str(val)]=dict(base['fern0'],foliage=val)
 cases['detail-'+str(val)]=dict(base['fern0'],detail=val)
 cases['conform-'+str(val)]=dict(base['fern0'],conform=val)
evidence={}
for name,s in cases.items():
 def render(file):return json.loads(subprocess.check_output(['node','render-custom.cjs',file,json.dumps(s)]))
 a,b=render('baseline'),render('candidate-strict');assert a['axes']==b['axes'] and a['sockets']==b['sockets'] and a['diagnostics']==b['diagnostics'],name
 x,y=g.inspect(a),g.inspect(b);assert x['axisHash']==y['axisHash'];assert y['blades']<=x['blades'];assert y['pinnules']<=x['pinnules'];assert y['midCross']<=x['midCross'] and y['outlineCross']<=x['outlineCross'],(name,x,y)
 evidence[name]=(x,y)
 print(name,'pinnae',x['blades'],y['blades'],'mid',x['midCross'],y['midCross'],'outline',x['outlineCross'],y['outlineCross'],flush=True)
Path('fern-extra-evidence.json').write_text(json.dumps(evidence,indent=2))
