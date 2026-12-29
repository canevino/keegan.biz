# Serpent leading-head orientation (detached review)

Source base ee51fb61f0e86c44902de47916bf603bac5f8d6d. No renderer imports, runtime migration, main publication, archive or native claim.

## Exact direction

- Canonical/palette review scenes import `review-next1-knit1-mix.js`, Git blob d4496cf0a7b1ced1d8012cbeabff239ce0c2fb11. L114–119 both snake and serpentStudy share S-curve offsets; slots alternate positive/negative `along=side*k`. Automatic normal snake shares the same curve in scene-mix.js f58dca5a1843f46b30533c5ea6f8b9c7bc80b2ee L108–112. Middle primary is the curve's along=0 knot.
- Model nose/front is **negative local Y**: face-library calibrated aim [-.035,-.46,.06], pupils y=-.590/- .612, face regions near y=-.60, back positive Y. Existing `headRotation` applies identically to every copy. No per-copy yaw/rotation in current ensemble output.
- The traveling wave is sin(along*.79+u*.20); phase speed along is -.20/.79 (toward decreasing along); take that end as the leading direction. Sign mirrors X only. The tangent from actual smoothed neighboring offsets toward decreasing along is therefore the defensible nose direction. It is not an imaginary world-axis assumption. In zero-time pause, preserve the exact orientation; no random headings.
- The helper constructs proper orthonormal world frames with local -Y facing the tangent, local Z as close to vertical as possible. Central difference interior, one-sided endpoints; only active slots; no geometry/role/treatment mutations. Primary orientation plus eight copy slots, null when evidence is insufficient. Other arrangements return null and keep original orientation.
- This is an interpretation of the requested orientation, not proven visual acceptance. If Keegan wants the entire formation placed longitudinally in the original face's depth axis instead, that would be a *different rigid rotation of the arrangement* and should be resolved from visual review, not silently combined.

## Integration gate — cannot be fixed only in ensemble director

Existing renderer position (review-next1-shaders.js 6a0637bf393072e4bcc6ef0e2ab79009ba5fa287 L53–55 and L91) uses same headRotation for all head slots; covariance axes L103, filament tangent L106, SH inverse direction L55, surface normal L110 also rely on it. Worker sorter.js 74301fd46d329a8765e672216e05a34638f82689 L2, L12 and L30 uses the *same* shared rotation for depth/culling. Pile L36 is separate and must not be touched. Review load-worker imports sorter directly; normal route likewise. A shader-only yaw tweak would mis-sort geometry, alter lighting consistency and invite GPU regression.

One integration owner should:
1. Serialize per-slot orientation targets only for snake/serpentStudy, including primary slot 0. Use existing subject pose as fallback; use a single continuous bounded short-arc quaternion transition on enter/exit, not matrix interpolation, lerp of Euler angles or orientation snapping when a slot first fades. Hold last finite orientation while active pose becomes degenerate/unready, fade back to current shared rotation once it retires; no position/curvature/opacity changes. Retain same pose snapshots used for accepted sort request and render.
2. Add matching packed orientation field (nine normalized quaternions or matrices subject to real uniform budget) to accepted worker request and GLSL upload. Apply the **same effective rotation** everywhere positions, covariance axes, inverse SH direction, filament tangent and normals are transformed. Use unchanged global headRotation when inactive, for piles, and all unrelated arrangements. Preserve per-copy slot encoding/identity. Do not guess a new geometry group or modify asset orientation.
3. Camera remains untouched first; verify current serpent framing with rotated nose and actual accepted pose. Native sort receipt and GPU frame parity essential. Inspect front/three-quarter views at both signs, identity release and reduced/pause. Use known normal/review route separately, keep Windows shader budget gates. Native tests required before any merge.

## Tests

145,914 deterministic checks PASS in V8 against actual scene-mix.js and review-next1-knit1-mix.js fetched by Git blobs above. Across 50s directed wave runs, both signs, room/non-room, small/large scale and 4/6/8 copies: actual offsets and all roles/treatments unchanged; projected nose aligns exactly with each nondegenerate leading tangent; unit orthogonal axes with determinant+1; positive vertical up; mirrored forward direction, repeat/zero-time determinism, degenerate no-rotation, unrelated arrangement no-op.

To reproduce against exact locally checked sources, import verifySerpentHeading from serpent-heading.mjs. Create factories by reading those two source files as text, removing their single activeFace import and export keywords, then `new Function('activeFace',text+';return createHeadEnsemble')({label:'FACE J'})`. Pass review and normal factory to helper. Confirm Git blobs beforehand. This is source math verification, not native shader/sorter correctness.
