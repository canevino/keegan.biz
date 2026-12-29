# Curated testing pass (review only)

Parent 83ab1a92e369145a63d6df2e9624be70e949afc1; canonical scene d0aa3af20eb4fd9377e8c9c8d3cd170348eff2b9, palette scene e44d22c77d364e63442375ee982b39f6aeb9241c. Requested one test that runs representative work automatically while Keegan takes notes. Proposed future URL (not live): https://keegan.biz/splat/?test&testCase=curated. Existing unlock still required; press Play. No automatic local audio selection, no audio upload or external media. Current first combined candidate remains separate; rebase only after exact source fingerprint and anchor verification. This branch has no runtime edits and no new manifest/archive/build claim.

19 chapters, **711 nominal seconds (11m51s)**. Readiness and crossing recovery holds or deliberate pauses add wall time; no auto-skip past a missing object/blocked scene. The test can be paused, chapter replayed, skipped, or moved backward. Pausing holds the chapter clock, but existing renderer may clear an effect while paused (not changed). Notes stored only in the current page session, one editable field per chapter and copyable report. Do not reload/leave the curated panel before copying notes. No automatic scoring or sending. All chapters are matched using full exact registry row content, not mutable numeric indices. Isolated object marker comes from the real existing helper; emoji row is selected only during its exact registered reconstruction chapter. Standalone clean scans for Guinness/Gansett, alternate crossing directions/opening, all eight glyph sets, individual effects, complete 180s planned score and user-initiated audio are separate tests. No inferred crossing effect combination added. The user requested natural stacked crossings, but existing Glyphs / dither combination is standalone and safe to test; camera/transition composition needs its own native gate.

| # | Chapter | Seconds | What to inspect |
|---|---|---:|---|
| 1 | Clean face | 30 | Recognizable face, correct orientation and no residual effect. |
| 2 | Soccer ball | 30 | Correct isolated ball, no face showing through. |
| 3 | Gira can | 30 | Correct isolated can, stable silhouette, note transparent gaps. |
| 4 | SpongeBob | 30 | Correct scan, stable identity, no face. |
| 5 | Stitch | 32 | Stitches follow actual face, not a translucent overlay; recovery. |
| 6 | ASCII | 32 | Readable object-derived glyph density; dark and bright areas remain recognizable. |
| 7 | Emoji / icons | 32 | Icons reconstruct the object; no face substitution. |
| 8 | Dithering | 22 | Clear tone structure, coherent grain, no washout. |
| 9 | Combined glyphs + dither | 28 | Both effects complement each other; readable composition. |
| 10 | Predictive datamosh | 36 | Stale moving rectangular blocks and clean recovery. Current version; correction separate. |
| 11 | Mixed-media ink | 36 | Bounded irregular contours; object still readable. |
| 12 | Geometry / peel | 30 | Coherent geometry, clean reconstruction. |
| 13 | Particles / recovery | 28 | Dispersal and complete return to recognizable face. |
| 14 | Eye → window → room | 110 | Continuous crossing, no distracting camera moves; stable destination. |
| 15 | Room practical lighting | 25 | Local light reads naturally; avoid indiscriminate global wash. |
| 16 | Room window lighting | 25 | Clear change in direction, contrast and atmosphere. |
| 17 | Room layer support | 60 | Stable geometry and lights; no unexpected missing room pieces. |
| 18 | Automatic director | 65 | Observe transitions, balanced effects and natural timing. |
| 19 | Clean recovery | 30 | Correct face and clean output after all preceding chapters. |

## Reproduce
`node splat/review-only/curated-test-dec29/test.mjs` at this commit (Node with source files, no network). Adapter reads exact original canonical/palette blobs; disabled returns original. It inserts one module import (file to be installed in engine only upon later integration), scope guard after existing post-unlock startup, a curated local panel and lifecycle hooks, no shader or effect alteration. Tests ran using actual pinned registry, createVisualTest implementation and mocked host control callbacks: 333 plan/clock/negative checks; 25 controls/notes/exit checks; 24 source and syntax checks across both variants. 19 steps progressed sequentially including hold at crossing, explicit play/pause, replay/skip, no auto wrap, final recovery and local notes. Source-level only; no test on native Mac/Windows/browser. The existing actual shader/renderer and clean scan gates remain required. No cache/manifest/source archive changes at this detached stage; combined release owner must adapt to exact future source and regenerate all applicable manifests/pins and corresponding source before publishing. 
