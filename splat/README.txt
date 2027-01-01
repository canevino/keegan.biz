Player links

/splat/ runs regular Splat year-round. /splat/nye/ adds the New Year show.
For the 2027 countdown, start playback on /splat/nye/ with audio or choose
Watch without audio. Leave the tab visible with playback running. The live
sequence starts at 11:58 PM local time on December 31, 2026 and the countdown
starts at 11:59 PM. Play NYE show now runs it manually outside the live window.
Both links support ?safe=1 for lightweight playback.

After editing index.html, run node tools/build-nye.mjs from the splat directory
and commit nye/index.html with it.

Device audio in the full /splat player

For uninterrupted desktop music in Chrome, open Music → Continuous device audio.
Select a lookahead of 15, 30, 60 or 90 seconds. Start with the music paused.

• macOS — Install BlackHole 2ch and choose it in System Settings → Sound → Output.
• Windows — Install VB-CABLE. In Volume mixer, send the music app to CABLE Input.

Click Find audio devices and allow Chrome to list devices. Select BlackHole 2ch
or CABLE Output for Music input and physical speakers or headphones for Play
through. Click Start device buffer, then play the music. The original goes to
the cable, so silence during the initial delay is expected. Leave Splat open
and in the foreground. Stop clears the buffer. Restore the usual system or app
output when done. Audio routed to the cable can include other apps and alerts.

Without a cable, select system audio, choose Entire Screen and share audio.
If Chrome confirms local playback suppression and self-audio exclusion, Splat
runs continuously. Otherwise it holds the last selected interval in memory.
Pause the original when ready, leave sharing active and click Play last … seconds.
Splat ends sharing before playing that interval once. To listen to the original
and use live visuals without advance planning, uncheck Buffer before sharing.
Microphone input always stays analysis-only. Lightweight playback is visual-only.

Music direction and room coverage

The full player uses the V39 room with 144 source layers including all 40
additive repairs. The renderer samples each layer within the point budget.
The normal two-face player peels J to reveal K and K to reveal J. Dedicated
single-face studies keep their own geometry. A measured section, harmony or
drop can time the crossing or reveal. Without a forecast the director uses
a reliable beat grid or its ordinary pace. Manual scenes remain independent.

Automatic optical effects

Leave Single effect override on auto with automatic phases enabled in the
full player. When the scene settles, pixel sorting and datamoshing lead the
first two optical holds. The opening face gets four seconds to settle before
pixel sorting starts. Datamoshing waits for a stable scene after the portrait.
After that, musical cues and the current scene
guide a rotation through all 43 effects. A completed hold takes 4–7.4
visible seconds plus attack and release. Scene changes, peels, sky events
and material studies can pause the rotation. A missing history frame or
an interrupted attack leaves the effect eligible for another attempt.

Checks from this directory
  node --test tests/*.test.*
  node --experimental-vm-modules tools/verify-integration.cjs
  node --experimental-vm-modules tools/verify-audit2.cjs
  node tools/verify-production.cjs
  node tools/verify-room-peel.cjs
  node tools/verify-audio-pass7.cjs
  node tools/verify-capture-pass8.cjs

With the repository served at localhost:3000 and Playwright installed
  node tools/verify-device-audio.cjs http://localhost:3000/splat/
  node tools/verify-device-audio.cjs http://localhost:3000/splat/ --renderer --models
  node tools/verify-effect-frames.cjs http://localhost:3000/splat/
  node tools/verify-effect-frames.cjs http://localhost:3000/splat/ --auto

The effects checks use the room scan and WebGL. The first checks each effect
in isolation. The second advances the automatic optical director on a moving
crop and compares each hold with a frame with the lead removed. Set SAMPLE_FILE
to a JSON file path to capture both versions of each image in the second run.

The browser test uses synthetic stereo input and simulated device selection.
Set LOOKAHEAD to a supported number of seconds and CHROMIUM_PATH to a browser
executable as needed. Check real output, fallback and unplug behavior on each OS.

Splat V84.53 (complete)
Optical review: explicit dominant optical phrasing, one or two compatible supports, 14-second ordinary lead dwell and drain before discrete seed changes; removed the all-43 automatic recipe. Audible accents reinforce only selected layers. Existing manual mixer remains unrestricted, and the guided Optical effects category adds nine controlled combination studies after the 43 individual choices. Reset image histories on transport jumps, source changes, passages, layout changes, invalid history, rendering gaps and explicit reset; the datamosh pass uses confidence-aware block/dense optical flow and elapsed-frame-scaled retention. Directional contiguous-run sorting retains full manual and bounded automatic variants. Glyph reconstruction uses a spatial reveal with irregular pockets; Ukrainian edge treatments retain letters, with small local rotations rather than replacement by line symbols. Existing black paper setting is passed through (black is its sole UI choice); source/palette ink coloration retained. Ordered/blue-noise dither no longer computes an unnecessary stochastic hash, and manual error-diffusion buffers are capped at 320 x 240. Visibility recovery clears optical envelopes. Longer dedicated optics leases allow development and recovery. No TV or mirror recursion added. Prior visual and audio code remains intact except for optical integration and version references.

Splat V84.52 (complete)
Organic abstraction: stable asymmetrical nebula density with diffuse lobes, a quiet cavity and a curved dust sheet; slow angular drift, subdued radial pulse and distinct sharp celestial variants. Shared room-support opacity gate and worker cleanup for full room dissolution, excluding the original asset files from modification. Rare surreal object room leases with enlarged, tilted, floating or overlapping three/four-copy arrangements; ordinary placement, eyes and standalone portraits remain. Per-slot group validation prevents obsolete sorted object instances from appearing with the wrong transform or hiding FACE J. Denser irregular pile (up to 2,048 bounded lightweight copies) and closer overlapping serpent. Actual rendered appearance and hardware performance remain deferred.

Splat V84.51 (complete)
Audio and musical transport: explicit analysis-only vs confirmed native monitoring/delay for tab, system and microphone; permission and safe-routing diagnostics. Descriptor history is timestamped at input PCM/analysis time and sampled against the audible output timestamp or reported latency fallback, with the selected native delay applied exactly once. Uploaded media uses the media position corrected for estimated output lag, handles waiting, pause, seek, resume and source discontinuities, and uses the existing offline map at the audible media position. Quiet and stale cues are gated; worklet phase fallback has no asserted meter, observed intervals can survive abrupt tempo changes, and low-confidence harmonic/instrument/model cues are subordinate. Native playback remains direct or unity-gain delay; only analysis uses downmix/resampling. Browser/OS support must confirm both playback suppression and self-audio exclusion for system monitoring; unavailable capabilities mean analysis-only or safe rejection, not guaranteed device buffering. The browser controls its own sharing indicator. No model additions. Actual capture, audible alignment, and sustained performance remain unverified.

Splat V84.50 (complete)
Lighting and materials: scene-aligned fixture axes and transformed aperture normals; smooth directional response, practical emission and localized bounce separated from atmosphere; no unconditional global room wash. Broader motivated contrast through existing portrait and room looks; palette tint retains practical light identity. Stable face-normal transport near singular deformations, source-relative skin/hair and paired peel materials, controlled shared illumination on face and objects in the room. Removed the periodic opacity modulation on recognizable faces and objects and repeating ensemble ink bands; all intentional optical effects remain. This eliminates specific procedural banding sources but is not proof that the intermittent rendered zebra artifact has disappeared. Lighting slider zero leaves only low rig ambient; the light sources toggle restores captured material. No original asset changes.

Splat V84.49 (complete)
FACE J peel: explicit seven-phase cycle; canonical scan-space masks and curl; variable-radius moving hinge, bounded follow-through, separated sheet release and drift; footprint-aware reveal of the paired captured surface, matching sample allocation and reveal prewarming, gradual presentation gated by sorted geometry, source-relative materials, fixed-phase guided tests. Derived surfaces reuse the original scan and do not reconstruct internal anatomy.

Splat V84.48 (complete)
Camera and passage choreography: slower calibrated bidirectional window crossings, room arrival holds, continuous object framing, scene-layout handoffs, and varied spinning/revolving physical surface emergence with per-fragment billboard-plane clipping. Sorter reports per-object submitted points before suppressing FACE J. Room support geometry and light fades tightened during dissolution. Original source assets unchanged. No TV or mirror recursion.

Deferred consolidated playback checklist (after implementation and both full-code audits):
V84.47: all five rendered openings; visible palette evolution on contrasting musical inputs; subject diversity; unintended blank frames and composition regressions.
V84.48: both pupils and both windows, forward and reverse, rhythmic repeat; continuous visible arrivals and room framing; camera speed, gaze, stillness, and motion on busy beats; head/room/ball/can/abstract handoffs; TV/floor physical emergence, spin and revolution, clipping and occlusion; no residual architecture or atmosphere in full abstraction; manual test camera; unintended blank-frame recovery. Actual rendered and audible playback, hardware performance and artistic quality remain deferred.
V84.49: Test / Geometry and multiple heads: inspect intact, lifting, curling, revealing, detaching, drifting and reconstruction studies and full peel cycles from front, oblique, side and rear angles; verify moving hinge, curl and follow-through; verify actual captured underlayer retains facial features, source texture and skin/hair regions; check sheet/base separation, unintended doubled features, clipping, gaps, blank frames, reduced-budget coverage, optional strata and particles, and complete restoration of the original face. Check interrupted peel, transition into abstraction, and ordinary playback without lasting deformation.
V84.50: inspect portrait lighting and all seven peel phases from multiple angles; compare recognizable facial contour, preserved skin/hair detail, exposed scan material, eyes and shadows; check specifically for intermittent zebra bands during solo, ensemble, peel and deforming-head scenes while distinguishing intentional scanline effects. Check all practical room anchors (chandelier, bookshelf and ribbed lamps, both windows, TV), local directional spill, wall/floor falloff, darker areas, practical emission vs atmosphere, and both theatrical spots; confirm no global wash or detached glow. Observe dark-to-bright transitions, blackout recovery and lighting-only vs normal playback, neutral vs contrasting Wada palettes, skin/hair material contrast, objects and heads receiving shared room illumination, and lighting during both directions of the eye/window routes and TV/floor emergence. All are deferred visual checks, not established by shader compilation or numerical tests.

V84.51: Test real device/system and tab capture separately: allow or deny permissions, choose a correct source, verify that missing audio is reported, confirm browser-reported suppression and self-audio exclusion, check native 90-second delayed playback (also 15/30/60 if supported), and verify exactly one audible signal with no feedback or duplicate sound. If system buffering is unsupported, verify explicit analysis-only status and original playback, or safe rejection if suppression is confirmed but feedback exclusion is not. Test microphone analysis-only (no monitoring), upload preanalysis and live fallback, built-in tracks, and all source switches/canceled capture. Check pause/seek/resume/restart, gaps, track changes and low confidence for stale cues and jumps. Compare beat indicator and optional metronome against actual audible music, including off-grid tempo changes, irregular meter, clear percussion, contrast in musical character, instrumentation, harmony and phrases. Confirm no false downbeats when meter is uncertain; verify color and subject response to two contrasting tracks. Run sustained playback (at least 20–30 minutes) through multiple compositions, with Diagnostics monitoring feature age, clock lag, buffer state, FPS, memory/stalls and capture continuity. Device and external-source latency are platform dependent; all real audio and audible/visual alignment checks remain deferred.

V84.52: In Clouds and celestial forms inspect the organic nebula on FACE J and in the room: irregular diffuse density, negative space, dust and filaments, restrained movement and distinct sharper structures; ensure no persistent tornado, abrupt mode switch, blank frames or leftover repair/atmospheric/window fragments, including complete reconstruction. In Objects and combined scenes inspect giant floating ball/can, intentional room intersections, three/four-copy overlap, framing, scale, stable return and correct group/eye masks; compare ordinary props, standalone objects and pupil replacement. In Geometry and multiple heads check progressive mass accumulation, dense pile readability, dispersal, serpent continuity/overlap and recovery at normal and reduced budgets. Compare frequency and musical motivation during the final sustained playback, not just guided tests. Numerical selection and budgets do not establish visible quality.

V84.53: Under Test / Optical effects, inspect all 43 individual IDs on FACE J, room, soccer ball and Gira can, including moving viewpoints and several palettes; assess artistic distinctiveness, strength, entry, persistence and exit. Inspect the nine appended combination studies: datamosh/RGB/fragments, sorting/linewarp, recursive folds/refraction, glyphs/dither, blur/bloom, and the intentionally conflicting threshold/negative, glyph/halftone, datamosh/sorting and folds/lens combinations. In automatic playback verify that compatible supports reinforce a stable dominant effect, unrelated glitches do not churn, and conflicts are suppressed rather than obscuring the subject. Specifically verify actual datamosh motion trails, fidelity, clean reset after source/seek/resize/scene changes; directional pixel sorting on both axes and varied runs; motion-field behavior on moving and static regions; general recursive optical folds without TV/mirror recursion; Ukrainian glyph shape, color, local rotation, spread and black background; ordered, blue-noise, stochastic and manual diffusion modes and their cost. Inspect dim scenes, transient blank frames, recovery, all seven head arrangements, and sustained FPS. Standalone image fixtures and numerical selection do not establish artistic approval, real browser atlas appearance, or audible synchronization.

Splat V84.47 (complete)
First-class subject scheduling, weighted openings, rolling exposure balancing, and an independent music-weighted palette clock. Full-page audiovisual verification remains outstanding.

Splat V84.46.1 (complete)
Glyph reconstruction: Ukrainian Cyrillic alphabet replaces Russian Cyrillic; the other atlas rows, effects and palettes remain unchanged.
Directional lighting overhaul: eight fixed portrait rigs; twelve room looks from eight calibrated or explicitly virtual emitters; one shared room-space radiance model for surfaces, heads inside the room and existing atmospheric splats. Original FACE J SPZ is unchanged; a separately derived 116,112-normal octahedral sidecar is reproducible via tools/derive_face_normals.py. The worker falls back to procedural normals if the sidecar is unavailable. Original scan colors retain baked light. Lighting uses diffuse normal and cone approximations, not full shadow rays. The Lighting only guided sequence holds a stable viewpoint, uses neutral material colors, and suppresses atmospheric and optical overlays. Additive placement and geometry remain for the dedicated later pass.

V84.40 changes (previous baseline)
Pre-release fixes: bounded spectral-worker recovery before grid startup, PCM-pool reset and retry backoff, capture cancellation and stale-stream cleanup, and consistent first-party cache versions. Hardware audio and full-scene rendering remain unverified.

V84.39 changes (previous baseline)
Stability pass: adaptive geometry budgets for room and head ensembles, bounded render target dimensions, reusable index buffers, delayed geometry-worker retry, rejected-sort readiness protection, model worker cancellation and uploaded-track timeout handling, and idle/background quality reset. Actual device capture, full-scene visual quality and sustained hardware performance require laptop testing.

V84.38 changes (previous baseline)
Regional materials: soft scan-relative eye, lip, hair, jaw and cheek masks; three additional localized deformation modes with shared CPU/GPU positions; source-luminance-preserving skin chroma; broad face illumination and smoothly varied fixed room light pools. Repeating pigment fields removed from ordinary head and room coloration. Anatomical masks are approximations; live appearance and the reported zebra artifact remain unverified.

V84.37 changes (previous baseline)
Celestial and ensemble geometry: a sixth tidal-cluster formation, irregular nebula density, a bounded curved particle-volume camera flight, progressive 2,048-copy accumulation and dispersal, distance-weighted stable low-detail samples, braided serpents and budding-head compositions. Original scan assets, all original effects and palettes retained. Camera paths and low-detail copies are approximations; full-page rendering and hardware performance require validation.

V84.36 changes (previous baseline)
Independent optical lanes: 37 original effect indices now have dedicated lightweight subject kernels. Selected individual copies, facial regions and additive geometry can be targeted using occlusion-weighted contribution masks. Two independent processed feedback histories are stored in half-resolution ping-pong buffers. The original global 43-effect pipeline remains available, including full glyph, motion-estimation and long-run pixel-sorting passes. Local variants use lower-cost approximations. The other six effects (dithering, glyph reconstruction, recursive optical folds, material textures, halftone and stochastic dithering) remain global-only. A selected copy or region can receive a separate optical treatment from the rest of the composition; this is not independent post-processing for every instance simultaneously.

V84.35 changes (previous baseline)
Layered geometry: derived inner surfaces and luminous particle layers reuse the captured FACE J scan with bounded point allocation. Detached peel sheets and displaced slices use the shared CPU/GPU transform. A converging-head composition and extended nested-room traversal are available automatically and in guided tests. These are scan-derived artistic layers, not a reconstructed anatomy or fused mesh.

V84.34 changes (previous baseline)
Architectural geometry: seven localized modes operate on captured room surfaces, including upper scan fragments; existing ambient room warp now uses the same CPU and GPU position transform. Two physical emergence routes use scan-derived anchors at rear furniture and a window-adjacent wall. Ordinary room portraits use a conservative sampled occupancy-distance field and a wider continuous placement path; this is not a complete collision mesh. Exterior orbits vary in altitude and shape. All original optical effects and palettes remain available.

V84.33 changes (previous baseline)
Musical analysis: preserve measured beat intervals and distinguish estimated grids; correct strong bar-accent aliases; infer sustained drops, buildups and harmonic resolutions; retain slow track-level signal character, age instrument evidence, and discard stale buffered descriptors. Live cues are presented on confirmation rather than retroactively. These are estimates, not guaranteed music transcription or hardware synchronization.

V84.32 changes (previous baseline)
Master direction: a shared composition lease reserves imminent audible structural cues, balances rolling visual exposure, remembers section motifs, waits for settling and crossing readiness, and assigns smooth control envelopes to camera, geometry, optics, lighting, color and texture. Manual and guided tests retain their overrides. V84.32 is a development candidate; rendered quality and real-device synchronization still require verification.

V84.31 changes (previous baseline)
Device capture requests buffered playback when selected, but uses live analysis if suppression is not confirmed; replay of system audio also requires confirmed feedback exclusion. Buffered visuals wait for the audible timeline. The camera integrates independently of packet timing. Room arrivals hold longer; the surface passage uses a clipping plane. Celestial geometry includes irregular scatter and a separate nebula. The mass-head composition uses up to 2,048 lightweight copies within the point budget. The nine-head and overlapping serpent compositions remain separate.

V84.31 verification: all 16 shader programs linked in standalone ANGLE SwiftShader; the local public entry point was blocked in Chromium by administrator policy. Capture routing and timeline lookup were tested synthetically, not with an actual audio device. Live device capture, audible synchronization, complete rendered pixel comparisons, and hardware performance remain unverified.

V84.30 playback changes (previous baseline)
A shared composition director uses audible time, musical cues, recent choices and time spent in each scene. It schedules eight composition families, including complete multi-head formations, four celestial geometries and physical passages. Room quality reductions and head capacity are tracked independently. The group camera fits the full formation. Specified pupil, ear and window routes follow the registered scan landmarks in both directions. Surface emergence varies on the TV, floor and central table. Kick, snare, hat and room haze have separate lighting responses. Twelve optical treatments can be isolated to the head or the room.

Previous V84.30 local verification used Chromium WebGL2 with SwiftShader, a generated musical fixture and controlled renders. All 16 programs linked. Each of the 43 effects produced a measurable pixel change in a moving scene. The nine-head render submitted 1,045,008 primary scan points, including eight complete copies. The automated selector also produced a serpent and a constellation in accelerated musical playback. Route tests covered both sides of the face and two face poses. A connected synthetic tab stream exercised the full 90-second buffer. Physical playback latency, target GPU frame rates, Safari, Firefox and mobile remain unverified. Software rendering measured about 1 FPS at a small viewport.

For a local preview, extract the ZIP to a fresh folder, enter splat, run python3 -m http.server 8000 and open http://localhost:8000/. Choose a music source. For target-device testing, use a track with a clear beat and a section change, then check a return through the window and a large head formation while watching Diagnostics.

Copyright (C) 2026 Keegan Andrulis. Visualizer software: AGPL-3.0-only.
Deploy by removing the old splat folder and installing this complete folder; do not merge. The scene uses all active layers of the three Maverick V33 archives. Geometry is encoded into the existing degree-1 SPZ format; the original PLY archives are separate source artwork. The source-layer inventory is in assets/manifest.json. Run locally: cd splat; python3 -m http.server 8000; open http://localhost:8000/.
Native Essentia rebuilt from pinned commits; keep all source downloads and notices. See source.html and vendor/essentia/source/BUILD.txt.
The Visuals panel includes a layer mixer. Each layer retains its own strength when another layer is selected. Rendering statistics appear in Music under Diagnostics.
Live analysis runs on an independent timer; diagnostics report audio clock, packet age and analyser switching. Device audio requires screen sharing and browser/OS support; no video is recorded or transmitted.
Automatic palettes use all 348 Wada combinations, with a shuffled deck and persistent roles. See source.html and WADA-LICENSE.txt.
Password-gated testing mode: open ?test and enter the testing password. This is a convenience gate on a static website, not access control. Test mode supports silent guided scene/effect checks. Public camera controls are disabled. Manual camera (testing only): drag to look, WASD to move horizontally, Q/E to change height, Shift to move faster, arrows to turn, scroll to zoom.

V82.1: Tab capture requests a selectable 15-, 30-, 60- or 90-second native PCM delay; if browser suppression is unconfirmed it uses live analysis, and device audio previously used analysis-only to avoid duplicate playback. Microphone remains live. Stop discards the buffer. Pause/seek/track changes at the capture source enter the same delayed timeline; restart capture to discard earlier queued audio. Uploaded files are analyzed before playback using a section map and onset/accent-based rhythm windows. Meter is an estimated beat grouping, not a guaranteed notated signature. Analysis can be canceled. Floor viewpoint is available in editor mode and automatic camera routes.

Rhythm analysis uses timestamped PCM blocks from the lightweight audio worklet; spectral flux, beat-grid fitting and sustained spectral-layer change detection run in a worker. The bounded three-block PCM pool drops analysis samples under pressure, never audio playback. Diagnostics report analysis cost and dropped sample duration. Buffered and uploaded playback use audio-clock-aligned musical cues; layer detection is not named-instrument recognition. Meter remains an estimate.

V82.4: Rhythm grid updates require sustained tempo evidence, with bounded prediction through short uncertain windows. Meter remains uncertain until repeated evidence supports a beat grouping. The diagnostic beat indicator uses the same audible-clock grid as the visual accent; response controls alter the art, not the indicator. Diagnostics also show the last major visual cue. Default draw target is 30 FPS, with 60 FPS selectable.

V82.5: Beat phase refinement uses measured local spectral onsets. Tab buffer duration is selected before capture; default 90 seconds (as of V84.17). Filaments is a manual geometry control and an occasional automatic 3D Gaussian elongation; all 43 original post-processing effects remain. Musical accents rotate between saturation, optical breathing, filament tension and illumination.

V82.6: Native Essentia multifeature rhythm extraction runs in a separate worker over bounded PCM windows, with spectral-grid fallback and confidence checks. Uploaded tracks also use bounded native rhythm windows. Visual sync offset is adjustable in Diagnostics (positive advances visual timing). Sustained spectral/harmonic and dynamic changes inform composition cues; chord and recurrence estimates are heuristic. Pretrained neural models are bundled in this beta; see models/MODEL-LICENSE.txt. Device capture uses confirmed safe buffering where supported; otherwise live analysis. No remote audio processing.

V84 beta: grouped interface, continuous audible-clock beat grid, optional local/tab metronome, six pretrained models and local inference workers, tentative instrument-activity and character estimates, embedding similarity, predictive composition coordination. Optional model inference requires pinned CDN runtime downloads; if unavailable or timed out, conventional analysis remains available. Uploaded tracks are analyzed across their full duration, with neural analysis sampled at bounded intervals. Instrument estimates and meter are probabilistic, not separated stems or verified scores. Four owner-authorized built-in music recordings are served as 320 kbps MP3 copies, loaded on selection. Original WAV files are not included. The recordings are separate artwork, not part of the software license. V84.1 adds a monochrome settings interface, visible analysis and cue status, full-cloud opening hold, and continuous palette/exposure transitions.

Scene selection: Automatic (default), FACE J, Living room, FACE J in room, or Room inside FACE J in the Music panel. The two scans are resident in one shared depth sort; scene transforms and opacity blend over time without reloading geometry or audio. The nested composition restricts the shrunken room to its principal interior region. Automatic scene changes favor musical boundaries, with slower freeform changes when detection is uncertain. Head uses the supplied Maverick_Head_v25_Skin_Hair_Seam.ply converted into degree-1 SPZ; tools/convert_head.py records the transformation. All source points are retained; higher-order spherical harmonics are not included in this renderer format.

V84.3: head-focused camera paths, continuous scene mixing, full-track timestamped spectral accents and independent musical timescales for percussion, dynamics, timbre, harmony, vocal activity and composition. Model classifications are probabilistic; visual synchronization remains experimental.

V84.4: portrait scale is 0.14 (approximately 0.30 room units tall), with independent head translation and rotation applied consistently to Gaussian axes, cloud morph, camera and depth sorting. Room-inside-head uses 0.14 scale and the existing interior crop. Automatic scene and effect selection uses a shared probabilistic profile of style, instrumentation, mood, dynamics, timbre, harmony, recent and upcoming events. All Wada combinations remain eligible; weighted selection and tonal grading favor restrained colors when evidence supports darker musical character. Background and glyph paper are grayscale. Rhythm remains estimated; optional 90-second lookahead retains earlier feature history. No claim of exact genre, instrument or beat identification.

V84.6 stage 3: shared audible-clock beat cues, time-local model confidence and instrument presence estimates, denser sampled character analysis, local harmonic and texture timeline, and inferred recording boundaries after sustained silence. Neural estimates are not stem separation, and captured tab audio does not expose reliable track metadata.

Face registration: engine/face-library.js defines the default FACE J and its calibrated approximate masks and routes. Additional scans require a manifest, a normalized center and orientation matching FACE J, their own facial masks/route calibration, and a registry entry. Only the selected face and its underlying reveal copy are loaded. The figure selector appears when more than one face is registered; changing it reloads the page and audio.
The live score summarizes actual composition and musical cues. Analysis and Diagnostics expand separately; the palette preview is in Diagnostics. Capture and local audio controls are preserved.

V84.26: Occasional celestial compositions use the original scan particles, with four geometric formations, music-weighted scheduling, per-subject morphs, transient waves, and shared renderer/sorter coordinates. Guided testing includes Celestial formations.

V84.28: rendering diagnostics live inside Music / Diagnostics; uploaded audio controls remain available in testing mode. Fixed test budgets remain fixed and adaptive quality ignores idle windows. Regression focus is a subset of the full guided checks.

V84.42: Two full-point SPZ objects, independently transformed and lit; scan-derived support positions, pupil substitutions, standalone portraits, object-only optical lane, Objects guided sequence. Original PLY hashes and transforms in assets/object-manifest.json.

V84.43: Test panel grouped by purpose; subject selection for preview, lighting and optical tests; direct guided fixtures bypass opening, individual inspections remain visible, optional auto advance. No automatic composition or asset changes.

V84.44: Original V33 layer provenance is retained at decode; balanced stable sampling protects small source layers and independent repair coverage. Room layers guided tests compare the normal budget, full source budget, and isolated groups with source colors. All converted assets unchanged.

V84.45: measured window apertures, separately generated exterior light backings, corrected seated-view labels, visible practical emission and five additional room lighting looks. Source assets unchanged.

V84.45.2: restored five passage scheduler declarations accidentally removed in V84.43. No lighting or asset changes.

V84.46.1: shared camera pose integration for automatic and manual movement; exact route samples, display-clock passage progression and readiness braking, post-arrival room hold, standalone object framing, asynchronous final-frame visibility monitoring and bounded recovery. Window route geometry, lighting and audio capture are unchanged.

V84.53 optical audit ledger (stable zero-based IDs)
Sources: recovered splat-v81-effect-audit.csv (V75/V81 pixel measurements and observations); V84.10 migration context/Feedback_and_Decisions.md (glyph entrances described as corny, threshold as broken, fractal refraction liked); V84.46 audit; exact V84.52 and V84.53 source. The original V75/V81 executable archives and complete pre-Essentia transcript were not recovered. Earlier behavior is evidenced by the named inventory and measurements, not independently reconstructed old shader algorithms. Every listed ID was historically reported as producing a measurable change. V81 reports split image retested after band-mask correction, sparse threshold output on dark input, and weak datamosh and solarize differences; temporal motion fidelity cannot be inferred from historical stills. Intended purpose below is derived from current code and the historical effect name, not a claim of exact old implementation. V81/V75 metrics use their own baselines. Current metrics use a different synthetic colored 80x64 input and standalone Mesa GLES with a fixture glyph atlas, so the numbers are NOT cross-version visual quality comparisons. Manual and individual guided descriptor, automatic nomination and isolated phrase-envelope reachability passed for every ID. Actual automatic on-screen reachability remains deferred. Local column identifies existing subjectFS approximations, not another fresh per-lane pixel test.

ID | Name (stable registry) | Current global path (engine/shaders.js postFS; engine/effects.js all other passes) | Purpose | Local kernel | V75 delta | V81 delta | V84.53 fixture delta
00 | monochrome | postFS | Luminance monochrome | yes | 2.65 | 2.02 | 14.055
01 | channel shift | postFS | Channel permutation | yes | 4.75 | 3.68 | 22.491
02 | color folding | postFS | Channel mixing / color folding | yes | 2.19 | 1.66 | 10.274
03 | negative | postFS | Support-masked inversion | yes | 168.26 | 182.63 | 34.264
04 | pixelation | finishFS | Pixel grid quantization | yes | 26.39 | 18.53 | 74.540
05 | image folding | postFS | Strip and rotated image folds | yes | 38.85 | 27.04 | 20.514
06 | misregistration | postFS | Print-like channel offsets | yes | 13.79 | 10.26 | 8.456
07 | dithering | finishFS / optional diffuseRGBA | Ordered or blue-noise quantization; optional manual error diffusion | global only | 17.21 | 16.71 | 2.997
08 | Glyph reconstruction | finishFS / memoryFS / atlas | Density-ranked glyph reconstruction, local ink, spatial reveal | global only | 39.02 | 30.1 | 45.124
09 | wave displacement | postFS | Smooth wave coordinate displacement | yes | 24.04 | 18.14 | 4.920
10 | split image | postFS | Band split and image offset | yes | 0.19 | 18.89 | 24.370
11 | threshold | finishFS | Local luminance threshold | yes | 33.99 | 24.99 | 47.142
12 | feedback warp | postFS / historyTex | Radial warp and previous post-frame persistence | yes | 22.56 | 17.03 | 20.587
13 | recursive optical folds | postFS | Iterated screen-space optical folds | global only | 33.61 | 36.02 | 97.382
14 | fractal refraction | postFS | Multiscale noise refraction | yes | 23.6 | 18.4 | 17.003
15 | material textures | postFS | Image-derived texture and print material | global only | 8.39 | 6.35 | 11.467
16 | temporal mosaic | postFS / historyTex | Block offset and temporal sampling | yes | 5.53 | 3.97 | 10.602
17 | datamosh | flowFS / denseFS / moshFS | Motion-estimated persistent corrupted frame | yes | 1.05 | 0.62 | 44.139
18 | pixel sorting | sortFS / autoSortFS / sortApplyFS | Contiguous eligible pixel runs sorted along selected axis | yes | 12.64 | 7.34 | 16.861
19 | jpeg corruption | postFS | Block chroma shifts and compression-like quantization | yes | 4.54 | 4.34 | 10.503
20 | rgb splitting | postFS | Directional RGB offset | yes | 11.95 | 8.78 | 6.490
21 | shader glitch | postFS | Sheared and quantized coordinate glitch | yes | 26.92 | 19.99 | 13.671
22 | fragmentation | postFS | Voronoi-like fragmentation | yes | 12.29 | 9.65 | 14.260
23 | misalignment | postFS | Panel offsets | yes | 7.97 | 5.35 | 9.256
24 | linewarp | postFS | Horizontal row displacement | yes | 13.22 | 9.92 | 7.269
25 | posterize | finishFS | Tonal quantization | yes | 7.5 | 7.17 | 0.825
26 | gaussian blur | blurFS / blendFS | Separable Gaussian approximation | yes | 18.04 | 13.66 | 30.677
27 | halftone | finishFS | Rotated dot halftone | global only | 28.07 | 22.59 | 32.709
28 | stochastic dithering | finishFS | Stochastic threshold quantization | global only | 17.18 | 16.71 | 3.024
29 | bloom / ink bleed | blurFS / finishFS | Bloom / ink-bleed contribution | yes | 1.25 | 3.43 | 18.505
30 | contour outlines | finishFS | Image gradient contour color | yes | 19.67 | 14.14 | 21.858
31 | sharpen | finishFS | Laplacian sharpening | yes | 19.62 | 14.81 | 4.246
32 | vhs smear | postFS / finishFS | Row distortion and chromatic trail | yes | 16.73 | 12.28 | 6.733
33 | scanlines | finishFS | Intentional scanline modulation | yes | 5.01 | 3.71 | 6.564
34 | kaleidoscope | postFS | Angular kaleidoscope fold | yes | 41.55 | 28.19 | 62.791
35 | emboss | finishFS | Directional emboss with subject support | yes | 91.57 | 91.8 | 30.540
36 | displacement field | postFS | Noise displacement field | yes | 20.8 | 15.24 | 10.968
37 | tile mosaic | postFS | Repeated tiled coordinate mosaic | yes | 32.94 | 23.79 | 81.351
38 | solarize | finishFS | Support-masked solarize | yes | 0.46 | 0.18 | 20.414
39 | duotone | finishFS | Palette-based duotone | yes | 8.49 | 7.82 | 17.411
40 | lens distortion | postFS | Radial lens distortion | yes | 27.41 | 19.65 | 35.721
41 | chromatic aberration | finishFS | Radial chromatic aberration | yes | 14.07 | 10.56 | 7.175
42 | motion blur | finishFS | Directional sampled motion blur (not true exposure integration) | yes | 10.4 | 7.5 | 2.005

Checks: all 43 standalone individual fixtures had measurable RGB changes and nonzero output. Nine combination fixtures also passed nonzero/change checks; four directional sorting maps preserved axis permutations. Motion estimator fixture: expected +4 pixels, median +3.984 pixels among 195 dense cells above the fixture confidence threshold; flat coarse field confidence zero. Synthetic dim fixtures were nonblank, but intentionally conflicting glyph+halftone left only 5.6% of pixels above level 1, reinforcing automatic suppression of that pair. Actual createEffects control flow exercised with mocked canvas/GL: initial and consecutive frames, invalid history, long frame gap, explicit reset, effect exit/re-entry, resize and diffusion dimensions. Real Canvas rasterization, browser rendering, full-screen artifact quality and moving scan playback remain unverified. Local datamosh remains a lightweight block-history approximation, not the global optical-flow pipeline. The global datamosh is an image-motion corruption simulation, not manipulation of actual compressed video motion vectors. The full effect deck remains available; automatic dominant/support phrases constrain concurrency, not registry membership.

V84.54 integration and recovery (non-playback)
Exact V84.53 baseline SHA-256 28fa35293c05546745657a40f729a39243c857c0806bf33cd16ee00786e9b179.
Room support reservation follows the shared fade; fixture geometry and lighting use the same architecture gate. Screen-space fog fades during nonlinear room deformation rather than remaining in an untransformed volume. Visibility return resets temporal histories and pacing counters; resize marks sorting dirty and invalidates pending visibility probes. Context loss stops rendering and offers explicit reload after restoration (no automatic capture). Audio navigation releases capture and cancels analysis; analysis exceptions have a bounded retry interval. Existing Diagnostics and manual mixer retained; single-effect override clarified. Runtime cache keys and source archive refreshed.
Non-playback checks: first-party JS syntax, 10,000 randomized automatic effect mixes, 10 frame-pacing simulations, quality governor, resize bounds, blank-watch logic, room support endpoints, registry counts, local HTTP entry and dependencies, ZIP and asset byte comparisons. These do not establish browser startup, rendered alignment, audible sync, actual GPU performance or capture/context recovery. Full lifecycle and composition stress testing remains incomplete. No browser playback or deployment attempted.

V84.54.1 verification follow-up (non-playback, before Audit 1)
Exact V84.54 input SHA-256 c89ed294294fb254ac63e1adf268b706e0fdf59fad3ef256096f506859d75a71.
Four reproduced and corrected defects: fatal scene/context loss left a pending sort/restart state; partial AudioContext creation poisoned retries; an analyser exception erased descriptors for audio already queued in the native delay; pagehide canceled track analysis but left the pending-analysis control visible. Fatal scene cleanup now retires pending work and probe references; partial audio init closes and clears failed context; transient analysis recovery retains existing buffered descriptors but retires analysis workers/cues, without fabricating new descriptors for a missed interval; pagehide clears the cancelled analysis UI. Restoration of a lost graphics context still requires explicit reload. No new capture permission is requested by recovery. No effect or palette changes, scan modifications, TV/mirror recursion or deployment.
Reproduce from extracted splat directory with Node 22: node --experimental-vm-modules tools/verify-integration.cjs. Deterministic seeded VM hooks execute actual ES/classic modules with controlled DOM, GPU, timer, worker, audio graph and permission mocks. A separate actual worker.js/decoder/sorter VM uses five synthetic 32-point gzip SPZ fixtures (192 points including the head reveal duplicate), not the original scans. Harness does not execute a browser renderer or play audio.
Results: five seeds, 27,000 composition steps each at 0.2 s nominal step (135,000 steps; 7.5 nominal simulated hours, pauses and jumps injected); 634 plans; all five primary subjects, all ten composition families, all 43 effect leads; 130 transport discontinuities re-anchored with zero advance. Largest per-step lane/effect/scene-mix deltas 0.103073/0.031278/0.062480; motif memory peaked at 11 (asserted <=64). Effect outputs finite and within profile maxima; pause/jump continuity asserted; rolling exposure bounded. Spatial plan transitions are modeled through the scene mixer; full portal traversal is not exercised by this harness.
Sort client: 300 single-in-flight cycles, 3,000 redundant requests suppressed, 300 wrong-sequence results ignored, timeout restart and old-worker message rejected; 8 s sort timeout (strictly greater), 120 s initial geometry watchdog, 3 recovery attempts then explicit failure on fourth; manifest failure, initial worker error and unavailable-WebGL fallback verified. Actual decoder/sorter: 240 requests at budgets 32/56/80/104/128, valid point IDs and bounded result lengths; recovery decode produced identical first-sort IDs. No production-size scan or hardware timing claim.
Lifecycle: 30 hide/show, fullscreen/resize event sequences; 7.5 s total hidden time compensated in camera/transition clocks; histories invalidated. Deferred resize with mock resource allocation deletes five prior textures and five framebuffers, clears pending fence; context-loss event prevents default, retires worker/request/fence and shows reload after restoration. 50 unsignaled probes retained at 7,999 ms and dropped at 8,000 ms without readback; three blank samples over 4 s triggered actual recovery; 10 s cooldown and manual exclusion checked. All GL operations are mocks, not actual GPU work.
Audio: 60 connect/stop cycles (20 each mic/tab/device), 180 analysis-worker terminations, 20 stale tickets, three pending permission results after stop, unsafe device route rejected, navigation abort and actual track-analysis worker cancellation, partial-context startup error then clean retry. Model client: 100 single-in-flight cancel/error/timeout cycles with stale-generation rejection. Worklet: 30 pool starvation/reset/recycle cycles, three transferable-buffer cap; spectral worker: 20 stalls, >3 s no-grid timeout and 2 s retry backoff with retired messages ignored. Analyser error: 901 prequeued timestamped descriptors retained, no retries before 2 s, aligned descriptor at 2 s after retry, full clearing on stop. Audio inputs, permission, nodes, clocks and workers are simulated; not proof of audible buffering or synchronization. Actual visuals, audio, real-browser startup/recovery, and hardware performance remain reserved for consolidated playback after both audits and independent Work testing. No audit started in this pass.

V84.54.2 Audit 1 (non-playback)
Exact V84.54.1 baseline SHA-256 fa9627f8ac66b562a31a700238fdd647d439401f3862d5b5ff4c52dc950e3d30. Fixed stale file-analysis status on switching to live capture; simulated permission denial for tab/device/mic verifies cancellation, hidden cancel button and accurate status. Added object scan provenance links to Source & credits. No changes to effect registry, palettes, geometry allocation or scan bytes. Cache keys refreshed. See AUDIT1-TRACEABILITY.md for cross-chat request ledger, evidence limits and subsequent test gates.
Production verification: node tools/verify-production.cjs. Actual worker, decoder and sorter with 20 packaged SPZ files, 3,074,439 stored points and 3,190,551 decoded points including reveal copy. 52 fixture sorts (13 configurations x 4 budgets), valid IDs and bounded budget. Full pile allocations 0/1290/2048/2048 at 90k/240k/600k/1.2M, matching V84.52; accumulating 0/742/742/742, dispersing 0/1290/1626/1626, retired all zero. Room support gate suppresses extra heads; repair and fixture light selection disappears in full dissolve/nebula and restores exact room selection on return. These are production-data selection fixtures, not rendering or performance benchmarks.
Integration harness retains previous V84.54.1 coverage and three new capture-switch denial cases. Audit 1 does not establish rendered quality, actual browser or audible audio behavior, hardware performance, or release/legal approval. No playback, renderer launch, Audit 2 or deployment.

V84.54.3 — Audit 2 (non-playback)
Independent fresh V84.54.2 review: retire guided-test sort results without freeing the busy worker slot; cancel obsolete file reads before decode; clear abandoned analysis status on built-in switches; abort pending built-in fetch on queue clear/local selection. Integration, route and production geometry fixtures passed. Current buffer default 90s remains implemented, not established as explicit user preference. See AUDIT2-TRACEABILITY.md for exact scope, evidence and consolidated playback checklist. No live playback, deployment or Work testing.

V84.55.0 — corrective Pass 2: audio only
========================================
Baseline: exact manually tested splat-v84.54.3-work1-complete.zip,
SHA-256 0647086bc7dd03fba08f51a8318057c35ea35dba38b6a70acd0921d236598f86.
MacBook Chrome reports: startup and opening variety passed; audible glitches,
beat mismatch, jitter and visual choreography problems reported. Upload tested;
tab/device/mic not confirmed. This pass does not alter camera architecture,
composition/openings, fades, portals, TV or lighting. No deployment.

Changes: time-domain PCM attack evidence and local grid alignment (no global
phase offset); separate confirmed-event presentation and raw tempo diagnostics;
monotonic output timestamp adapter with bounded recent-lag fallback; evidence-
gated fast impulses, including unaccented loudness-drop rejection; preserve slow
energy and structural analysis; skip redundant mapped-track PCM/Essentia traffic;
exclusive local/capture monitor connections; epoch validation for spectral PCM
and recycling; clear stale nodes, reset on transport changes and preserve delayed
history during transient analysis error. Native media element output remains direct.
Work 1 tempo restart model unchanged. 90s capture default and 15/30/60/90 options
unchanged. Camera/scene changes are cache references only.

Evidence: actual track-analysis workers, packaged Essentia, optional external
models off, same decoded 24k mono float PCM. Five matched maps retain identical
existing eventMap, frames, boundaries, accentBytes, tempo and model outputs.
Reference WAV 607f1dcb16f15d90e97642be562e73d0a524376999b3299af1e9b9f7e4bd523b;
CSV 3f0626766c8a827a006669ac62d32797557b81026fd5f0ac703c7207c9ba930d.
Offline cue-grid signed/median absolute/p95 ms early -29.897/29.897/29.975 ->
0/0/0; late -34.330/34.330/56.958 -> 0/0/0. Tempo tolerance unchanged
188/188 and 26/30. Synthetic attacks are exactly measurable; not general music
accuracy or audible sync. Mock actual presentation API, 60 simulated fps:
218/218 transient cues both; signed early -50 -> 0, late -41.667 -> +8.333 ms;
late absolute p95 108.333 -> 8.333 ms. Clock regressions 56 -> 0 over 6720
frames with 560 missing timestamps. Separate drifting-clock test short-gap p95
61.7 -> .713 ms; long 2.5s gap p95 73.625 ms in both: fallback cannot recover
unknown hardware latency during prolonged missing timestamps.
Silence transient frames 0 -> 0; weak noise 427 -> 0; stronger nonrhythmic
noise 718 -> 3 (initial signal attack), beat frames 169 -> 0, each of 720.
Strong musical accents 80/80 both; quiet 4%-amplitude section strong response
12/16 -> 3/16: quieter real attacks attenuated, artistic acceptance pending.
Slow band/energy on phrase .788/.352 unchanged; structural drop count unchanged.
Unaccented loudness rise drop 1 -> 0, corroborated accent drop 1 -> 1.
Mapped PCM transfer count over 10s 117 -> 0; raw level/pulse/tempo values equal.
Mock graph: 12 source/duration cases, 5 other routing cases, unsafe/stale capture
rejected; local direct connection during capture 1 -> 0, monitor path 1; does not
prove old duplicate audible playback. Pause/seek/restart/end/error, four delay
alignment cases, old PCM epoch rejection and partial-worklet cleanup passed.

Reproduce with Node and Python/NumPy (BASE and NEW absolute extracted splat dirs,
OUT temporary dir, WAV and CUES paths from handoff):
  python "$NEW/tools/prepare-audio-pass2.py" "$WAV" "$OUT"
  for stem in click silence weak noise phrase; do
    node "$NEW/tools/verify-audio-pass2.cjs" analyze "$BASE" "$OUT/$stem.raw" "$OUT/base-$stem.json"
    node "$NEW/tools/verify-audio-pass2.cjs" analyze "$NEW" "$OUT/$stem.raw" "$OUT/new-$stem.json"
  done
  node "$NEW/tools/verify-audio-pass2.cjs" "$BASE" "$NEW" "$OUT" "$CUES"
  node --experimental-vm-modules "$NEW/tools/verify-integration.cjs" "$NEW"
  node --experimental-vm-modules "$NEW/tools/verify-audit2.cjs" "$NEW"
No browser playback, real output latency, actual tab/device/mic capture, sustained
hardware performance or visual quality measured. Administrator-blocked browser
not retried. Audible glitch root cause unresolved. Subsequent passes must address
camera, composition/fades, TV and lighting; no TV/mirror recursion or Spotify.

V84.55.1 — corrective Pass 3: camera only
Input V84.55.0 SHA-256 7180dbb6d7543489193976cb8ea6998933d2d95fdcf7265c85363f5b0fac0e9f.
Preserve pose/velocity and blend controller limits across automatic ownership changes; short substeps, bounded jerk, angular braking, gaze-dependent travel speed. Manual/station navigation and exact authored camera samples exempt from gaze-dependent positional braking. Settle live pose before starting passage, then author its approach from the settled pose; shared route clock previews anatomical angular rates and brakes for readiness and arrival. Route definitions, landmarks, crossing geometry, subject scales, and authored effects unchanged. Slow camera musical intent; correct initial head and standalone-object framing. No composition/fade, TV-specific route/lighting, audio, scan, or palette changes. Shared passage approach and timing apply to surface routes, but their authored rotation/opacity remain for Pass 5.
Working-copy matched controller fixtures, identical shot requests at 30/60/144 Hz and dropped frames: 22,838 samples per build, seven ownership changes per mode. At 60 Hz, initial recovered patch had 30 behind-camera and 58 near-depth frames; corrected patch has 0/0 at every rate. V84.55.0 -> corrected: max framing 75.197 -> 41.192 deg; max angular acceleration 109.388 -> 35.802 deg/s^2; max positional jerk 14.357 -> 2.250 scene units/s^3. 144 Hz jerk 34.024 -> 2.250. Dropped-frame controller jerk 14.352 -> 3.375. Near threshold is target depth 0.035 scaled to unit scale (shader convention), not a rendered splat visibility or collision test.
64 anatomical route fixtures per build (8 variants, 2 sides, 4 timing modes), with readiness holds and resumed exact samples. Maximum angular speed 72.306 -> 30.195 deg/s; acceleration .64861 -> .31161 scene units/s^2; matched authored sample drift <1e-6 (maximum observed angular deviation 3.66e-8 rad). Transformed window-center alignment error <1.1e-13 scene units. Route aim is a forward lookahead proxy, not a measured gap between splats. All five opening scene-loop fixtures under silent/30 Hz and reference cue-driven/drop timing (6,142 pre-render samples per build) have no behind-camera or near-depth focus samples. Initial head framing 6.318 -> .470 deg, first-frame rotation 6.735 -> 0; ball/can initial framing 1.878 -> 0. Room proxy maximum framing slightly increased (36.93 -> 37.17 deg in silent fixture); actual room framing requires visual check. Abstract focus is a proxy. Three actual pre-render scene-loop interruption cases: left window pause/resume/cancel at 30 Hz silent, right eye pause/resume/cancel with reference cues/drop timing, right window readiness timeout at 30 Hz silent. Settling from moving camera 1.57–1.70 s, no pose drift during pause, no cancellation pose jump, exact route samples retained, no stale route and target re-acquired over 14 s follow-up. Timeout returned to origin. These are mocked browser/geometry-readiness events, not rendered recovery.
Reproduce using extracted V84.55.0 BASE and V84.55.1 NEW splat directories, reference cue CSV CUES, Node 22. Use individual bounded invocations as needed (optional CAMERA_REPORT sets output JSON):
  OWNERS_ONLY=1 SKIP_SCENE=1 node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  # repeat for MODE=30,60,144,drop (or additionally ROUTE_VARIANT=window etc.)
  CAMERA_MODE=$MODE ROUTES_ONLY=1 SKIP_SCENE=1 node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  # repeat SUBJECT=head,room,ball,can,abstract; default silence/30 and click/drop
  SCENE_ONLY=1 OPENING_SUBJECT=$SUBJECT node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  RECOVERY_ONLY=1 CAMERA_MODE=30 INTERRUPT_VARIANT=window node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  RECOVERY_ONLY=1 CAMERA_MODE=drop OPENING_AUDIO=click INTERRUPT_VARIANT=eyes ROUTE_SIDE=1 node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  RECOVERY_ONLY=1 CAMERA_MODE=30 INTERRUPT_VARIANT=window INTERRUPT_ACTION=timeout ROUTE_SIDE=1 node --experimental-vm-modules "$NEW/tools/verify-camera-pass3.cjs" "$BASE" "$NEW" "$CUES"
  node --experimental-vm-modules "$NEW/tools/verify-audit2.cjs" "$NEW"
  node --experimental-vm-modules "$NEW/tools/verify-integration.cjs" "$NEW"
Pass 2 focused audio suite retains Work 1 as its comparison baseline, using the commands above in the Pass 2 README section. No live playback attempted; administrator-blocked browser not retried. Actual collision/occlusion, pupil/window framing, perceived naturalness, audible timing and GPU performance remain for authorized manual playback. Pass 4 subject pacing/fades and Pass 5 TV emergence/lighting remain outstanding. No recursive TV/mirror treatment, Spotify integration or deployment.

V84.55.2 — corrective Pass 4: composition and transitions
Input V84.55.1 SHA-256 dfa89e2af9029d1042e3a0cc06f25e43653d227e2919ebdfe048c17e8ffc4b08. Existing camera controller, route definitions, lighting fixtures, audio implementation, effects registry, Wada deck, glyphs and scan bytes preserved. Non-head openings use zero-age leases, gradual exposure (.34 to 1 over 5.4 s), opening color (12 s) and optical development (after 2 s, 12 s ramp). Standalone ball/can begin at .24 opacity rather than fully opaque; object-specific shader now respects opening exposure. Sort readiness/group guards keep head fallback if replacement unavailable; separately eased face mask restores head on exit. Abstract opening retains prepared geometry but not pre-aged lease. Establishment/hold/exit shared envelope; recovery waits for object, celestial and ensemble releases. Re-establish head/room before subsequent standalone subject selection; favor longer room residence. Auxiliary object selection resides in composition plan (>=45 s from startup, portrait lease, 65 s cooldown, gradual enter .26–.42 and exit .70–.88); every original object mode retained. One structural support director allowed in hold per lease; optical activation restricted to appropriate phases, without changing effect definitions or explicit guided overrides. Musical structure still influences plan choice; no beat-by-beat replacement. No TV/portal rewrite, recursive TV/mirror treatment, Spotify integration or deployment.
Matched director/layout/object fixtures: six seeds x five openings x two cue conditions x 480 s x 5 updates/s = 144,000 samples per build. V84.55.1 -> candidate: leases 700 -> 781, subject changes 622 -> 597; room-layer alpha > .5 for 38.62 -> 42.67% (silence), 38.84 -> 42.87% (repeating reference cue input); median primary-change intervals 39.6 -> 39.2 s in both modes; shortest 22 -> 17.8 s silence and 19 -> 18 s cues (not a global slowdown). Samples with unplanned auxiliary mode alpha > .05: 4243 -> 0; overlapping chapter/material/light/palette permissions 109402 -> 0. These are permission opportunities, not measured rendered switches. No coverage-proxy failures in either build (max room opacity, remaining head opacity, requested object opacity >= .10), or first-20s auxiliary conflicts/primary changes in either matched run. 34 new explicit auxiliary leases, six targeted auxiliary modes pass entrance/release, all 14 object modes forced and checked. Both opening objects pass valid-slot crossfade/restore and withheld/mismatched group fallback. Not all auxiliary modes happened in the random 8-min runs; targeted tests verify availability. Max observed .2s opacity change .09757 -> .07570, dominance change 1 -> .11069. All ten families and five subjects reached in candidate. Structural permissions reduced intentionally, actual frequency of radical relighting and optical variety still requires playback.
Actual pre-render scene-loop fixtures: five normal openings x silent 30Hz or reference-cue/drop timing, 40s head/32s others, 13,162 frames per build. Candidate initial ball/can plan age 0 vs 5.51667 s; abstract 0 vs 9.77501 s. No coverage proxy < .10; smallest .24 (deliberately subdued object start). Opening framing windows 30s head/12s others: zero target-behind/near-depth frames; head and ball/can metrics essentially unchanged; abstract max framing improved 26.26 -> 5.11 degrees, room proxy worsened 37.17 -> 42.61 degrees across the two modes. Shared camera code unchanged; changed composition/random timing can affect actual shot framing. No rendered collision, occlusion or pixel coverage evidence. Real audio and visual playback remain unverified; do not retry administrator-blocked browser. Pass 5 should repair TV-specific exit path, restrain full turns, maintain viewer-facing framing, coordinate continuous opacity/clipping and TV light envelope with emergence, without changing anatomical crossing geometry or adding recursion.
Reproduce with Node 22 and extracted V84.55.1 BASE and V84.55.2 NEW splat directories; CUES is verified reference cue CSV:
  SCHED_ONLY=1 node --experimental-vm-modules "$NEW/tools/verify-composition-pass4.cjs" "$BASE" "$NEW" "$CUES"
  # repeat SUBJECT=head,room,ball,can,abstract
  SCENE_ONLY=1 OPENING_SUBJECT=$SUBJECT node --experimental-vm-modules "$NEW/tools/verify-composition-pass4.cjs" "$BASE" "$NEW" "$CUES"
  node --experimental-vm-modules "$NEW/tools/verify-audit2.cjs" "$NEW"
  node --experimental-vm-modules "$NEW/tools/verify-integration.cjs" "$NEW"
Use Pass 2 and Pass 3 reproduction commands in the previous sections for their regression harnesses. No broad manual retest until remaining passes integrated.

V84.55.3 — corrective Pass 5: TV and spatial transitions
Input V84.55.2 SHA-256 6da1286105108bf9239ffce86b3a2bb9434f6c4bc94eed974e97aa3e1f3c8ab9.
Reconstructed from the exact input because the prior temporary working copy was unavailable. Surface emergence now uses viewer-facing orientation, bounded variation, continuous opacity plus the original physical clipping plane, and a soft clip edge. The TV emitter alone receives a shot-local spill envelope. The calibrated anatomical and reverse-window paths are unchanged. Obsolete in-flight sorts are retired on route changes; a partial sort cannot replace a ready destination. Cancellation of a visibly mixed passage retains the presented transform and fades to its origin over six seconds. Automatic room-cloud transitions retire image history once at complete support loss and again on restoration; explicit guided effects and manual control are not reset. No recursive TV or mirror treatment. No Spotify integration.
Reproduction (Node 22, extracted splat directories BASE=V84.55.2, NEW=V84.55.3, CUES=reference cue CSV):
  node --check "$NEW/tools/verify-spatial-pass5.cjs"
  node --check "$NEW/tools/verify-spatial-pass5-scene.cjs"
  node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5.cjs" "$BASE" "$NEW" "$CUES"
  CLOUD_ONLY=1 node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$BASE" "$NEW" "$CUES"
  SPATIAL_CASE=window ROUTE_SIDE=-1 node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$BASE" "$NEW" "$CUES"
  SPATIAL_CASE=window ROUTE_SIDE=1 CAMERA_MODE=drop OPENING_AUDIO=click node --experimental-vm-modules "$NEW/tools/verify-spatial-pass5-scene.cjs" "$BASE" "$NEW" "$CUES"
  # Repeat for SPATIAL_CASE=eyes, windowReverse, tv; COMPLETE=1 tests arrival rather than interruption.
  node "$NEW/tools/verify-production.cjs" "$NEW" # includes explicit synthetic window backing counts; PRODUCTION_BUDGET selects one of four original budgets.
Run the previous Pass 2–4 and audit fixtures as documented above with their original comparison bases and the new candidate. Tests exercise actual source modules, numerical routes, sorter selection, and mocked pre-render scene state; they do not verify visible or audible playback or GPU shader compilation.

V84.55.4 — corrective Pass 6: final integration checkpoint
Exact input V84.55.3 SHA-256 057eed32f6a37c1226b6c746d0791e82fe20188446af8573dfbdeb5a6852ec53. Narrow reproduced runtime correction: room arrival pose expires on the active camera clock instead of wall time, preserving the 3.2s passage / 2.2s ordinary handoff framing hold through pauses, hidden tabs and source interruptions. Pass 5 baseline fails after a 4.2s pause; updated matched fixture checks pause, hidden, source and active expiry. Existing controller, authored routes, audio, effects, palettes, geometry and lighting unchanged. Version/cache links updated only for entry/scene/source. Existing production test uses the prior direct-Node adapter with the exact same worker source and assertions. Existing spatial scene harness gains optional arrival-hold and bounded pre-render soak fixtures; original assertions retained. See PASS6-HANDOFF.md for traceability, commands and consolidated manual protocol. Actual rendered/audio acceptance remains outstanding; do not retry blocked browser or deploy. Final-extraction evidence is reported separately with the delivered archive checksum.


V84.55.5 — narrow audio candidate from exact V84.55.4
Uploaded-track analysis uses fractional sample overlap and a deterministic strongest-channel fallback when the ordinary mono mix loses more than 93.75% of strongest-channel power. Native playback remains unchanged. Output clock retains the last measured lag across timestamp outages until a new measurement or context reset. Physical latency changes during missing timestamps cannot be measured. No scene, asset, shader, route, lighting, effect or palette changes. See tools/verify-audio-pass7.cjs for isolated regression.

V84.55.6 — capture handoff correction from exact V84.55.5
Input SHA-256 80672b842a19dc6021c1a8f98df61dabf19ba699f7bb3a8c1ac22b82852644b9. Explicit tab/device/mic capture permission takes precedence over automatic local queue advance. A deferred advance is resumed only after unsuccessful current capture, when the same ended item is still selected; stop, explicit file selection and superseding requests retire stale intent. Stale ended events cannot interrupt active capture. Preserve V84.55.5 downmix/resampling and measured latency. Browser source-ended behavior remains immediate teardown: mocked graph confirms descriptor/monitor discard, but actual audible tail and whether ending sharing should drain are not established. Explicit Stop remains immediate. No visual, route, geometry or asset changes.
Regression: node tools/verify-capture-pass8.cjs [root]; append --baseline when using exact V84.55.5 root to reproduce the old behavior. Existing integration and Pass 7 regressions remain unchanged. Mock tests do not prove physical capture, output suppression, audible timing or renderer behavior.
