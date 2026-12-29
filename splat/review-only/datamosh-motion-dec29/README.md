# Predictive datamosh: small-motion confidence study
Source and actual software GLES3 evidence only. No live runtime/control/route changes, music, camera or network. This is an original visual emulation of inter-frame macroblock prediction, not a real compressed-media bitstream.

Reference direction, as recorded in the existing crosswalk: Glassface (muted playback, motion smear while core persists, timing unobserved); Nino Filiu/Supermosh (32s prior sample, motion-dependent corrupted history, gesture wipe, stable areas linger). No new reel access or soundtrack. Keegan rejected the visual authenticity of existing datamosh. Exact existing guided ID48 codec shader, not the separately existing FX17 dense field, uses reach=8 and a 5x5 search with 8-pixel displacement increments; low-confidence vectors suppress to zero but still allow stale same-position memory in selected blocks. Existing owner/reseed guard remains required. No new claim about other FX.

## Original bounded study
- Exact current shader source Git blob 86f8fa33d86a67ee94f59383e89b68fc2dd7867f. `fineFlowBody` preserves a coarse search, then adds a 5x5 refinement around zero and around the coarse winner, 2-pixel steps at reach=8; 75 candidate positions max versus 25. Existing field dimensions ceil(w/16) x ceil(h/16), RGBA8. This is precise measured frame motion rather than random displacement; runtime cost must be measured.
- Predictor retains hard old-memory blocks, protected center, deterministic refresh and integer displacement. A freshly verified reliable zero vector remains meaningful, while unknown motion refreshes to current instead of assuming same-position persistence. A prior *raw measured* vector can survive a weak current estimate for one preceding frame only if a new 5-sample current/preceding unprocessed-source comparison improves over zero and satisfies stricter residual threshold, previous confidence, and whole-block bounds. No recursively carried repaired vector, invented random motion, or stale cross-owner field. Clean keyframes refresh regardless of previous data.
- The diagnostic mode is software-only; no public debug flag. An extra previous raw field target is low resolution, not another full-size frame history allocation. Existing previous source and two memory targets remain conceptually separate. This is not integrated and does not grant eligibility.

## Reproduction and direct comparison
Run from repository root (Python 3, NumPy and Mesa EGL/GLES3, optional Pillow):
```sh
python splat/review-only/datamosh-motion-dec29/verify.py comparison.png
```
24 original synthetic moving textured frames at 192x128, actual 12x8 RGBA8 field and reach=8; 44 actual baseline/candidate flow draws and separate real codec/display/diagnostic draws. Both baseline and candidate use identical previous raw frames, age, sample filtering and source input. CPU readback/reupload is only an isolated evidence transport, never the proposed runtime. Field tests compare actual backward motion to independent known 2px displacement; predictor tests independently compare output to exact prior memory at integer coordinates (max channel difference 1 byte). Actual software renderer llvmpipe GLES 3.2, GL error zero.

- Reliable exact (-2,0) moving block vectors: **0/488 existing, 488/488 candidate** in this intentionally controlled textured source.
- 137,216 actual accepted pixels matched prior memory at the independently computed integer displaced coordinate; 70,698 changed measured-motion pixels; 14,080 qualified zero-motion predict pixels. 1,536 actual source-verified preceding-frame vector rescues.
- Low-confidence changing flat patch stale pixels: **13,720 existing, 0 candidate** across the sequence. Candidate unknown regions exact current.
- Isolated forced weak-current field test: 5,632 accepted previous-vector rescue pixels with actual matching moving raw source; absent previous field and abrupt unmatched source return exact current. Three clean keyframes including an explicit reset control.
- `comparison.png` is actual software output showing current source, exact existing codec and proposed predictor left/right in each row. Current blue profile retains transported orange texture in crisp blocks; unlike existing coarse trial, the candidate keeps moving silhouette and refreshes the flat color patch. Frame 0 and 12 clean reset. Visually inspected. Synthetic geometry and texture are not real-scene aesthetic or user acceptance.

GLSL SHA256:
- Exact flowFS a0ab0a82a9143940ebd8f49a290294c300c81a67dea58cd5b90837b0b5740bbb
- Exact codecStudyFS 4507aa9dab64e15d2277e5005027df4b1c75a084555d5ae0161d9d069986bc4e
- Fine flow b770ff427a65158a60c5bd6531163e65a33d0fac4ecdc5ea9453ec02d69cb78d
- Confidence predictor ef8cb325292d8ae5b6d9fb3a0d4f332a262b55260258f497cd51cb5b806fa41d

## Real integration HOLD
Native moving-camera evidence and exact renderer ownership unavailable. Preserve existing codec owner stamps and fail-closed reset on scene/step/source/track/worker/target generation, actual context/GL errors, resize, discontinuity and pending sort. Add a separate prior raw field ping-pong/immutable handoff only after actual successful GL completion in the same render owner; not a debug URL or previous output's vector. No concurrent FX17/48 or other history ownership. Keep actual original source and exact fallback, current 30s native frame pacing, existing GPU budget and 3x block estimation cost measured on working native backend, compare real scan at clean/peak/motion/intra/reset with current ID48 and user feedback. Normal and canonical routes unchanged; an isolated guided opt-in only after real renderer proof, source/cache manifest and archive synchronized. No publication or native claim from these tests.
