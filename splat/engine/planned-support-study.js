/* Private option: deterministic compatible optical support for the actual master plan. No geometry owner changes. */
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const temporal=new Set([12,16,17]),striking=new Set(['ensemble','celestial','spatial','cloud','peel','geometry','optics','object','subject']);
const hash=(a)=>{let x=2166136261;for(const c of String(a))x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0;};
export function createPlannedSupportStudy({profiles,compatibility,registry,baseTargets}){let owner=null,priorFamily=null,planId=null,lease=null;
 function reset(){owner=priorFamily=planId=lease=null;}
 function update(plan,{seed=0,gate=1,strength=1,story={},visible=null,sourceOwner='fixture'}={}){
  const out=new Float32Array(43);if(owner!==sourceOwner){reset();owner=sourceOwner;}if(!plan||!Number.isFinite(gate)||gate<=0)return out;
  const mood=plan.scoreMood??'steady',eligible=(registry.effects[mood]||registry.effects.steady).filter(k=>!temporal.has(k)&&profiles[k]);if(!eligible.length)return out;
  const explicit=plan.family==='optics'?plan.variant:plan.family==='object'&&plan.variant==='portrait'?plan.effect:-1;
  if(planId!==plan.id){const key=hash(seed+':'+plan.id+':'+(plan.scoreTheme??''));const order=eligible.slice().sort((a,b)=>hash(key+':'+a)-hash(key+':'+b));const lead=eligible.includes(explicit)?explicit:order[0];const support=order.find(k=>k!==lead&&profiles[k].family!==profiles[lead].family&&compatibility(k,[lead])>=.70)??-1;lease={lead,support,recover:plan.family==='portrait'&&striking.has(priorFamily)};planId=plan.id;priorFamily=plan.family;}
  if(!lease)return out;
  // Give clean recovery an actual quiet interval before any subordinate optical envelope.
  if(lease.recover&&plan.age<5)return out;
  const a=clamp(plan.dominance)*clamp(strength)*clamp(gate),base=baseTargets(plan,profiles,strength,gate),k=lease.lead;
  const gain=mood==='quiet'?.40:mood==='peak'?.73:.56;
  const recovery=lease.recover?clamp((plan.age-5)/4):1;
  out[k]=Math.max(base[k]||0,a*profiles[k].max*gain*recovery*(.86+.14*clamp(story.energy)));
  if(lease.support>=0){const j=lease.support;out[j]=Math.min(out[k]*.38,profiles[j].max*a*.30*recovery);}
  for(let k=0;k<43;k++)if(out[k]&&visible?.some((v,j)=>j!==k&&v>.08&&compatibility(k,[j])<.70))out[k]=0;return out;
 }
 return {update,reset};}
