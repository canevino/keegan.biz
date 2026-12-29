# Coherent two-material print study
Source/software review only. Original procedural treatment, no existing Splat renderer import, asset, audio, route, normal behavior, publication or native acceptance. Keegan's mixed-media appearance feedback is addressed through one specific source weakness; this does not claim every mixed-media effect has the same problem.

Reference direction from the existing recorded visual crosswalk: Raphaël Cousin (9s sampled ~50 frames, sparse dots/silver/cobalt/other materials, priority art direction); Studio AAA (24s sampled, tone→different marks); Toyn Wase (sampled charcoal lines and restrained red accent); Graice Kay (30s sampled analog edges/stipple/print). No new reel access, audio or third-party plugin copying.

## Specific baseline weakness
Exact current guided print-plate shader `printPlateFS` in `splat/engine/review-next1-ui2-effects-measured1.js`, Git blob 86f8fa33d86a67ee94f59383e89b68fc2dd7867f. Its secondary cobalt accent is chosen by cell saturation, tone and random coarse spatial hash; the source's broad red material can be nearly lost while unrelated isolated colored marks become cobalt. Cell-averaged reconstructed pigment can also fill a narrow genuine dark detail. The actual original shader is retained unmodified; this comparison does not indict other mixed-media modules.

## One dominant plate, one localized secondary material
- Dominant neutral silver print reconstructed from source tone, real coverage, dots/hatching and limited solid highlights. Fixed cells and marks, slight density evolution, not random flicker or a translucent RGB overlay. Black negative space and per-pixel source-dark threshold preserved.
- A single red dry-brush material *replaces* the print locally where current unprocessed source pigment is red and at least a majority of nine nearby actual source samples support the coherent region. The source gradient guides fine split-bristle marks. No random color islands, blanket tint, invented region or arbitrary colored screen overlay. Small isolated source flecks remain neutral. Single-source, screen-space only; no purported UV or surface tracking.
- No new texture history or offscreen targets in this proposed shader; actual GPU cost must still be assessed, especially the coverage/source samplers, current source/coverage association and native scene render.

## Actual software comparison
From repository root using Python 3, NumPy, Mesa EGL/GLES3 and optional Pillow:
```sh
python splat/review-only/coherent-mixed-dec29/verify.py comparison.png
```
Actual existing and candidate GLSL compiled/renders on Mesa llvmpipe GLES3.2. Three generated 384x256 profile scenes: ages 8 and 18, then source translated 6px/age20. Same original geometry/color inputs and true supplied coverage; no real scan or photo. Baseline/candidate both full amount, exact repeat and amount-zero recovery checks, GL error0.
- All 67,101 exterior and 320 deliberately narrow actual dark-detail pixels exact each candidate frame. Existing print plate fills 128/128/123 of those dark pixels; candidate 0.
- Existing off-collar chromatic pixels 52/51/49; candidate 0. Candidate confined chromatic red accent 1,015/1,015/1,038 pixels in the source collar. Negative-space marks 8,638/8,654/8,695, readable material marks 18,742/18,679/18,604, changed source interior 28,790 per frame. 1,629 actual changed pixels across ten seconds with source frozen, no rest of scene drift claimed.
- `comparison.png` is the actual software output (source left, existing center, proposed right). Visually inspected: the red collar is legible as one restrained secondary medium, silver profile retains a strong outline and narrow dark marks, unrelated colored flecks no longer form cobalt accents. This is synthetic geometry evidence and subjective visual review, not Keegan's real scan or approval.
- Exact baseline GLSL SHA256 dfb7066f40387938df4182c66d51769d6e4e360763e7a1ecb5ef20b1fed8b183; candidate a1a5790bed624b637c8fc36935ea4fb7636fef594d8506bd58b2d47c984e3f85.

## Integration HOLD
Current actual second target alpha proves total scene coverage, not independent per-subject coverage in mixed room/head/props. Verify single-source ownership and current same-frame typed renderer/sorter receipt, source and actual coverage attachments, lost context and fallback, no foreign or stale target, and actual native GPU costs before adding to any isolated opt-in guided ID. Existing real portrait/can/room material acceptance remains outstanding. Native view A/B baseline/peak/recovery on one real scan, including real color behavior and clean negative space. No live route or cache/source archive change until verified and synchronized with authorization. No automatic enrollment.
