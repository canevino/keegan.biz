# Continuous Color drift · offline candidate

Frozen combined review parent a4fb677d34593cf8a7f7d24e2c497607f1ba5570.
No shipped import, route change, archive or default enrollment. In a disposable
review build only, pass either pinned engine/review-next1-scene.js or
engine/review-next1-scene-palette1.js UTF-8 text to overlay(text,true) from
drift.mjs. The default returns the unchanged string. Other source revisions
are refused when enabled.

## Scope and constraints

The scene runs createOpticalPhrasing before the effect transition and cost
cap. Pending changes clear targets and wait for the visible maximum below
.026 and permission to change. The overlay never edits that path, cue queue,
support nominations, seeds, history state, effect arrays, camera or geometry.
It only varies the existing colorDrift post uniform when base > .004. At
that level both postFS drift and its registration term (.25 × drift) already
execute. No effect is added to the 43 slots, no extra draw, texture, tap or
GPU allocation. CPU overhead includes one diagnostics snapshot per tick
and scalar math per enabled post. No native cost measurement.

The clock follows compositionDt, including explicit Watch Only time. Paused,
stalled, disconnected, jumping and hidden intervals clear the ramp. Only a
resolved automatic phrase with director permission and matching preferred
lead can participate. The controls must be positive. Drift stays under its
existing opening and gentle-adjusted ceiling. The extra amount uses a
1.2-second entry and a rounded 7.4-second wave. Return to original immediately
at exclusions, including passage, crossing, recovery, drain, isolated study,
manual mode, reduced motion and unavailable source. No claim about natural
continuity during excluded intervals or instantaneous exits.

## Reproduce

Run node trace.mjs for the control tests or python pixels.py for both.
Requires Node 24, Python, NumPy and software EGL/GLES3. Both pinned overlays
parse. The tests run the injected functions and extracted original/review
uniform expressions and upload loop in a VM with mocked controls and GL.
They use real review7-policy phrasing, compatibility and cost, continuity
transition and visual transport. The director row also uses the seeded
combined composition director. Other rows supply controlled lease windows.
Effect nominations and scene conditions are fixtures, not an end-to-end
renderer. Each trace spans 300 seconds at 24 ticks/s, sampled every 250 ms.

The quiet baseline holds Color drift at .0108 (24% × .25 × .18), effects
strength 75%. Uniform change threshold .0005. The separate pixel test uses
actual frozen postVS/postFS on Mesa llvmpipe GLES 3.2, 64×48 synthetic
colored edges. Time, scene, palette, seed and other effects are frozen to
isolate this one contribution. At least 1% of pixels must change an RGB byte
from the preceding sample. Cached identical float32 inputs required 338
distinct draws for 8,400 samples. Protected samples matched the original
pixel result exactly. Original fixed baseline alone has no motion.

| Five-minute trace | Eligible / 1200 | Uniform changes | Pixel changes |
|---|---:|---:|---:|
| Quiet 16 ms budget input | 1199 | 1199 | 1199 |
| Watch Only | 1200 | 1183 | 1199 |
| Constrained 72 ms budget input | 1199 | 1199 | 1199 |
| Crossings, passage and drain | 766 | 742 | 751 |
| Source loss and reconnect | 1134 | 1134 | 1134 |
| Protected controls and recovery | 460 | 450 | 455 |
| Seeded composition director | 519 | 506 | 508 |

Worst eligible static run 0.25 seconds. These figures measure eligible
variation only. In the director fixture 681 samples were outside the gate.
No browser, native, musical or perceptual acceptance. Verify dwell, subtlety,
entry and exit on real subjects, working devices and actual owner timing.
Opening selection, camera and serpent direction remain separate.
