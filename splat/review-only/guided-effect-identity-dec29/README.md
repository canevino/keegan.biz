# Advanced Testing: retain the selected guided effect when changing subject (review only)

This is **not live** and not a replacement release or corresponding-source bundle. It does not read prompts/passwords, render, request audio, or claim native visual acceptance.

Base: `0a92b15801e77711f3970d5d0d104a9779ae81ba` (current main at qualification). The source blobs are pinned in `run-checks.mjs`. Existing live runtime files, manifests, caches, assets and archives are untouched.

## Reproduced behavior

The current Advanced Testing guided Effects onchange handler carries `testRun.index` to the new subject, then calls `seekTest(keep)`. `createVisualTest.seek()` clamps it to the new list size. But head has 69 effects and Room, portrait, interior have 54. Face I/K and can/ball/cheese/SpongeBob subjects have 67. Choosing e.g. tracked facial lettering on FACE J, then Room, silently runs Knit reconstruction instead. ASCII reconstruction on a head disappears in Room but also silently lands on Knit. These are unintended effects, not a renderer defect or a failed scan.

Exact source registry: 12 subjects / 767 listed rows, every ordinary effect (43) present for each. All 8,437 directed subject-switch choices tested with actual legacy runner; 373 wrong-effect transitions; the candidate retains the 8,064 supported choices and returns neutral Preview for 373 unsupported choices. There were 25,532 assertions including duplicate, invalid and reordered records, alias presentation, combo strengths/order, print-plate and landmark-label identity. Tests are source-level only.

## Candidate

`selection.mjs` derives an explicit effect key from the requested effect, variant flags and ordered combination mix (never name or row index). Unknown or duplicate identities fail closed. The returned decision is either a unique guided Effects row or neutral Preview. Unsupported choices never silently substitute a different treatment.

Run `node splat/review-only/guided-effect-identity-dec29/run-checks.mjs` from the exact base (the runner verifies pinned source Git blob hashes). If source changed, requalify rather than treating old evidence as current.

## Proposed integration owner handoff

Apply only to Advanced ordinary guided Effects subject-change; do not alter room studies, solo route policy, simple/automatic mode, renderer, shaders, scenes, assets, media or password handling. The import should use the future exact cache token and package/manifest/source inventory of the integration owner's merged candidate, not an ad hoc public link. A minimal handler replacement (pending integration qualification):

```js
$('testSubject').onchange=()=>{
  if(simpleTestMode){startSimpleEffect(rememberedSimpleEffect);return;}
  if($('testSequence').value!=='effects'||roomStudy||solo){startTestSequence();return;}
  const previous=testSteps[testRun?.index??Number($('testStep').value)];
  const destination=$('testSubject').value;
  const choice=planGuidedSubjectChange(previous,selectScopedTests('effects',destination));
  if(choice.category==='preview'){
    $('testSequence').value='preview';
    populateTestSubjects();startTestSequence();
    notice('That effect is not available for this subject. Showing Preview.');
    return;
  }
  startTestSequence();
  if(choice.index>0)seekTest(choice.index);
};
```

For integration, revalidate that subject options remain selected after switching to Preview, step entries are exact, and an existing supported effect starts only at the intended semantic target. In native Testing: select guided effects, select *Tracked facial lettering* on FACE J, change to Room; expect no effect with explicit Preview and explanation. Repeat head ASCII -> Room (Preview) and datamosh/RGB/fragments -> Ball (preserved). Also verify simple mode, Watch, normal route, aliases and full-screen unchanged. Do not bypass the native Testing password, use a local or operator-approved authenticated route, and do not present this source proof as rendered acceptance. Because native acceptance and release packaging are still open, this branch must not be merged directly without integration review.
