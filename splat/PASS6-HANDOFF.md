# Splat V84.55.4 | Corrective integration handoff

Input: exact `splat-v84.55.3-UNVERIFIED.zip`, SHA-256 `057eed32f6a37c1226b6c746d0791e82fe20188446af8573dfbdeb5a6852ec53`. The filename was a staging suffix; the Pass 5 offline checks were reported complete. This is a manual-test candidate, not release approval. No deployment, Spotify integration, recursive TV or mirror treatment, or new model expansion. Preserve the five openings, 43 effects (including general optical recursion), 348 Wada palettes, Ukrainian-only Cyrillic, original packaged scan assets, and existing controls. See the unchanged Audit 1 and Audit 2 ledgers and cumulative README for historical source/fixture evidence; historical rendered fidelity is not inferred.

## Runtime and ownership review

Entry `index.html` -> classic audio scripts and module `scene.js` -> `engine/scene.js`. The module fetches three manifests and starts the geometry worker; decoder and sorter share geometry-kernel with shaders. Single-in-flight request/epoch retirement, destination counts, watchdog/restart and context-loss fallback remain. Audio sources in `music.js` route either local media or monitored capture, with the worklet, spectral/model/track analysis and timestamped descriptors; the visual transport uses the audible clock, then music-score, composition, geometry, material, lighting and optical envelopes. The composition lease owns subject choice; auxiliary arrangements are explicitly leased. Camera motion has a separate bounded clock and exact authored passages have settled entry and readiness gating; recovery retains presented mix/offset/clip. Scene shader/sorter use the presented transform; cloud boundary invalidates image history. Visibility, resize and fullscreen recovery are explicit; context restoration requires reload. Actual GL, device capture, physical phase and GPU behavior are not established by this review.

Reproduced integration defect: room arrival framing used a wall-time expiry in `updateRoam`; a 4.2s pause consumed the entire 3.2s window-arrival hold. Change only the hold countdown to the existing active camera clock (3.2s for passage, 2.2s for ordinary scene handoff). The existing scene fixture now tests pause, visibility hide/show and source disconnection, then ordinary expiry. No change to camera servo, route definitions, audio, composition or lighting. The production fixture has the same assertions with the earlier successful Node direct-worker adapter incorporated, rather than relying on an out-of-archive temporary file. The new pre-render soak fixture uses mocked readiness and repeated reference cue timing, not actual playback. Final-extraction results are to be recorded in the accompanying delivery response, not assumed here.

## Preservation and edge-case review

| Request / subsystem | Current evidence and remaining acceptance |
|---|---|
| Startup / five distinct openings | MacBook Chrome Work 1 startup and variety passed; corrective openings have numerical/pre-render fixtures, actual fades and first movement untested. |
| Darkness, fixtures, chandelier, TV light, skin/hair and zebra stripes | Dark control 94, calibrated sources and local TV spill are present; Pass 5 numerical emitter check. Actual lighting and stripe removal not yet tested. |
| Wada colors and glyphs | 348 palettes and Ukrainian inventory retained, source/registry assertions. Actual palette transitions, colored glyph ink, dithering and glyph morphs not yet tested. Optional colored glyph paper deferred (black paper remains). |
| Room/head balance, cloud remnants, layers, peel, objects, pile and serpent | Pass 4 matched lease/object simulations and Pass 5 production-sort/history fixtures. Zero allocation at 90k is intentional; up to 2,048 at high budgets. Actual room dwell, recognizable transformations, additive restoration, peel/source luminance, negative space and cloud seams not yet tested. |
| Camera / eye, ear, window, TV | Pass 3 controller and calibrated crossings, Pass 5 surface orientation/clipping and cancellation/arrival fixtures. Room-opening focus proxy worsened in Pass 4 (37.17 to 42.61 degrees); some floor/table/window-wall gaze rates faster in Pass 5. Actual occlusion, framing, departure and perceived smoothness not yet tested. |
| All 43 effects / 9 combinations | Registry, guided paths and effect leads verified numerically; strengths, layering, directional sorting, subtle blur, motion field, filaments and recovery appearance not yet tested. |
| Audio / phase and sources | Pass 2 offline click refinement and mocked presentation/output routes; preserved Work 1 late tempo result. Initial MacBook report: glitches and unaligned beats; upload checked, dedicated tab/device/mic not confirmed. Actual output, suppression, buffering and phase not yet retested. 90s current default (explicit historical approval unresolved), 15/30/60/90 options unchanged. Long timestamp fallback error and quiet accent attenuation remain known limitations. |
| UI / lifecycle / performance | Mocked startup, worker queue, resize, fullscreen, visibility, context-loss reload, bounded simulations. Actual browser keyboard, mobile, sustained frame pacing, memory and renderer behavior not yet tested. |
| Source / licensing / privacy | AGPL application notice, Wada, model/music notices, pinned Essentia source and checksums, privacy page retained. File parity and HTTP availability are mechanical checks, not legal/accessibility/release approval. |
| Superseded / excluded | No TV/mirror recursion, Spotify integration, deployment, new model expansion or wholesale rollback. General optical recursion retained. |

## Reproduce

Use Node 22+ and Python/NumPy. `NEW` is the freshly extracted V84.55.4 `splat` directory, `P5` the verified Pass 5 extraction, `P4` Pass 4, `P3` Pass 3, `P2` Pass 2, `WORK1` the original manually tested build, `WAV` and `CUES` the verified reference fixture files. See README for original unchanged assertions and comparison bases.

```
node --check "$NEW/tools/verify-spatial-pass5-scene.cjs"
ARRIVAL_HOLD=1 COMPLETE=1 SPATIAL_CASE=window CAMERA_MODE=30 node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$P5" "$NEW" "$CUES"
ARRIVAL_HOLD=1 COMPLETE=1 SPATIAL_CASE=tv CAMERA_MODE=drop OPENING_AUDIO=click node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$P5" "$NEW" "$CUES"
SOAK_SECONDS=180 SOAK_SUBJECT=room CAMERA_MODE=30 node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$P5" "$NEW" "$CUES"
SOAK_SECONDS=180 SOAK_SUBJECT=head CAMERA_MODE=drop OPENING_AUDIO=click node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$P5" "$NEW" "$CUES"
node "$NEW/tools/verify-production.cjs" "$NEW"
```

## Consolidated Mac/Chrome test (manual acceptance, not release)

Privately serve the fresh extraction: from its parent directory containing `splat/`, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open `http://localhost:8000/splat/` and `http://localhost:8000/splat/?test` in Chrome, hard-refresh, record Mac model, Chrome version, renderer and Diagnostics. Alternatively the owner may separately authorize pushing to an appropriate private test host; this handoff does not deploy anything. Verify the delivered SHA-256 before use. Test the following in order, stopping at a severe failure rather than running every effect blindly.

1. Start and five openings: first visible frame, default darkness, distinct openings, restrained first movements and fades, no Gira/head/soccer-eye crowding. First try silence in guided mode, then ordinary music. Record first 30s if a problem occurs.
2. Reference upload: 112s 48k stereo WAV, 188 cues at 120 BPM starting 2s, 30 cues at 150 BPM starting 98.125s. Compare audible clicks and visual peaks, not just BPM; seek both directions. Record analysis time, delay or glitches. Test the same WAV in a dedicated Chrome tab with audio checked, then real uploaded music with quiet/loud passages and recognizable accents. Test device and mic separately only where supported; record actual picker surface, returned audio, original output suppression, 15/30/60/90 buffer timing, duplicate audio, source switches/pause/seek. Never assume a denied capture is an analysis failure.
3. Camera and composition: deliberate couch departure, natural motion and arrival, no walls or uncontrolled spinning; stable head/room holds, non-head fade-in/hold/exit, no unintended black seams; inspect chandelier, fixtures, peel, stripes, Wada colors, room restoration, nebulae, ball/can/pile/serpent.
4. Spatial: TV approach/emergence/hold/retreat with viewer-facing head, soft opacity/clipping and motivated local spill. Both eye and window routes including reverse window, eye/ear and room landings; pause/resume and interrupt a passage. Check room-to-cloud and back, residual layers. No recursive TV/mirror expected.
5. Once core experience passes, run all 43 guided effects and nine combinations; check subtle/strong settings, optical recovery, glyphs, directional sorting, datamosh and filaments. Test keyboard, fullscreen, resize, visibility and available other browsers/mobile. Run 20–30 minutes of ordinary playback with Diagnostics snapshots at start, 10/20/30 minutes; record actual FPS, memory if available, audible drift, stalls. Do not equate numerical fixtures with GPU performance.

Send short recordings with audible output for synchronization, screenshots for lighting/layers, guided step names, timestamp/source/buffer, browser console errors and Diagnostics. Mark actual heard/seen vs unsupported/not tested. A failure in audio, camera, composition or TV remains a manual acceptance blocker; release readiness is separate.
