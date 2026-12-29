/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runGuidedSelectionChecks(registry,helper,legacyCreateVisualTest) {
  const {guidedEffectKey:key,planGuidedSubjectChange:plan}=helper;
  let checks=0,transitions=0,wrongLegacy=0,kept=0,neutral=0;
  const check=(value,message='assertion')=>{checks++;if(!value)throw Error(message);};
  const subjects=Object.entries(registry);
  check(subjects.length===12,'expect 12 Advanced subjects at pinned base');
  for(const [subject,rows] of subjects) {
    const keys=rows.map(key);
    check(keys.every(Boolean),'missing identity: '+subject);
    check(new Set(keys).size===keys.length,'duplicate identity: '+subject);
    for(let k=0;k<43;k++)check(keys.includes('fx:'+k),'ordinary effect missing: '+subject+' '+k);
  }
  for(const [from,source] of subjects)for(const [to,target] of subjects) {
    if(from===to)continue;
    for(let i=0;i<source.length;i++) {
      const before=source[i],identity=key(before);
      // This mirrors the exact old onchange handler: recreate target and seek old numeric index.
      const legacy=legacyCreateVisualTest(target,{autoAdvance:false});
      if(i>0)legacy.seek(i);
      const old=legacy.update(0).step;
      const observed=plan(before,target),matching=target.filter(row=>key(row)===identity);
      transitions++;if(key(old)!==identity)wrongLegacy++;
      check(matching.length<=1,'target duplicate');
      if(matching.length===1) {
        kept++;
        check(observed.category==='effects'&&observed.key===identity&&observed.reason===null,'failed preserve');
        check(key(target[observed.index])===identity,'wrong destination effect');
      }else{
        neutral++;
        check(observed.category==='preview'&&observed.index===0&&observed.key===null&&observed.reason==='effect-not-available','wrong neutral route');
      }
    }
  }
  check(transitions===8437&&wrongLegacy===373&&neutral===373&&kept===8064,'pinned reproduction counts');
  // Specific examples from the current catalogue, not invented registry stubs.
  const h=registry.head,r=registry.room,can=registry.can;
  const find=(rows,name)=>rows.find(x=>x.name===name);
  for(const title of ['ASCII reconstruction','Tracked facial landmarks','Tracked facial lettering','Datamosh / predictive macroblock loss']) {
    const src=find(h,title);check(!!src,title);check(plan(src,r).category==='preview',title+' unexpectedly supported');
  }
  const plate=find(h,'Silver / cobalt print plate'),cutout=find(h,'Ragged ink / paper cutout');
  check(key(plate)!==key(cutout),'print plate conflated with cutout');
  check(key(find(h,'Tracked facial landmarks'))!==key(find(h,'Tracked facial lettering')),'labels conflated');
  const parent=find(h,'datamosh'),combo=find(h,'Datamosh / RGB / fragments');
  check(key(parent)!==key(combo),'combo conflated with parent');
  const reordered=can.slice().reverse(),redirect=plan(combo,reordered);
  check(redirect.category==='effects'&&key(reordered[redirect.index])===key(combo),'reordered registry changed effect');
  const dup=plan(combo,[...can,combo]);check(dup.category==='preview'&&dup.reason==='ambiguous-effect','duplicate not rejected');
  const alias={...combo,scene:'head',name:'Gansett / '+combo.name,slotId:'gansett',simpleObject:true};
  check(key(alias)===key(combo),'alias presentation mutated identity');
  for(const invalid of [null,[],{}, {fx:-1},{fx:43},{fx:NaN},{fx:2,stitchEffect:43},
    {fx:2,unknownFutureFlag:true},{fx:2,fxCombo:[]},{fx:2,fxCombo:[[4,2]]},
    {fx:2,fxCombo:[[2,.5]]},{fx:2,fxCombo:[[4,.5],[4,.4]]},{fx:2,fxCombo:[[4,NaN]]},
    {asciiStudy:45,landmarkLabels:true},{stitchEffect:45},{inkCutoutStudy:46,printPlate:'yes'},
    {printPlate:true}]) {
    check(key(invalid)===null,'invalid key accepted');
    check(plan(invalid,h).category==='preview','invalid previous effect launched');
  }
  for(const invalidTarget of [null,{},'room'])check(plan(combo,invalidTarget).category==='preview','invalid target launched');
  check(plan(combo,[]).reason==='effect-not-available','empty target not rejected');
  return {checks,transitions,wrongLegacy,kept,neutral,subjects:subjects.length,
    guidedRows:Object.values(registry).reduce((n,a)=>n+a.length,0)};
}
