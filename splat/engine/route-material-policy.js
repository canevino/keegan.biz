// Private opt-in V39 direct passage material study, geometry owner remains the real route.
export function routeMaterialSelection(params,location,unlocked,solo){
 const route=params.get('testCase'),roles=params.get('routeMaterialRoles');
 if(!params.has('routeMaterialStudy'))return null;
 if(unlocked!==true||solo||location.pathname!=='/splat/review-next1/'||params.getAll('test').length!==1||params.getAll('roomCandidate').length!==1||params.get('roomCandidate')!=='v39'||params.getAll('testCase').length!==1||!['pupil-window','window-pupil'].includes(route)||params.getAll('routeMaterialStudy').length!==1||params.get('routeMaterialStudy')!=='1'||params.getAll('routeMaterialRoles').length>1||(roles!==null&&!['6','8'].includes(roles))||params.getAll('face').length>1||(params.has('face')&&params.get('face')!=='j')||params.getAll('budget').length!==1||!['700000','1200000'].includes(params.get('budget'))||Array.from(params.keys()).some(k=>!['test','testCase','roomCandidate','budget','face','routeMaterialStudy','routeMaterialRoles'].includes(k)))return null;
 return Object.freeze({key:route,variant:route==='pupil-window'?'window':'windowReverse',roles:roles==='8'?8:6});
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function createRouteMaterialPhases(){
 let owner=null,stages=null;
 function prepare(p){owner=p.plan;const rows=[];let start=0,stage=owner.sample(0).stage;
  for(let t=.25;t<=owner.duration+.25;t+=.25){const end=Math.min(t,owner.duration),s=owner.sample(end).stage;if(s!==stage){let lo=Math.max(start,end-.25),hi=end;for(let j=0;j<15;j++){const m=(lo+hi)/2;if(owner.sample(m).stage===stage)lo=m;else hi=m;}rows.push({stage,start,end:hi});start=hi;stage=s;}if(end>=owner.duration)break;}
  rows.push({stage,start,end:owner.duration});stages=rows.map((r,i)=>{const v=owner.sample((r.start+r.end)/2).values,subject=v[3]>=.65&&v[1]<.65?'head':'room';return Object.freeze({...r,subject,mode:subject==='head'&&(i%2===0)?46:44});});}
 return {reset(){owner=stages=null;},plan(p){if(!p?.plan||!p.frame||!Number.isFinite(p.age)||p.age<0||!['window','windowReverse'].includes(p.variant))return null;if(owner!==p.plan)prepare(p);const r=stages.find(x=>x.stage===p.frame.stage&&p.age>=x.start-.0001&&p.age<=x.end+.0001);if(!r)return null;const edge=Math.min(2.5,(r.end-r.start)/3),amount=smooth((p.age-r.start)/Math.max(.1,edge))*smooth((r.end-p.age)/Math.max(.1,edge))*(r.mode===46?.52:.74);
 return Object.freeze({...r,amount,age:Math.min(36,p.age-r.start)});}};
}
