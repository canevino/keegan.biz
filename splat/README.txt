Splat V82.3a
Copyright (C) 2026 Keegan Andrulis. Visualizer software: AGPL-3.0-only.
Deploy by removing the old splat folder and installing this complete folder; do not merge. The scene uses all active layers of the three Maverick V33 archives. Geometry is encoded into the existing degree-1 SPZ format; the original PLY archives are separate source artwork. The source-layer inventory is in assets/manifest.json. Run locally: cd splat; python3 -m http.server 8000; open http://localhost:8000/.
Native Essentia rebuilt from pinned commits; keep all source downloads and notices. See source.html and vendor/essentia/source/BUILD.txt.
The Visuals panel includes a layer mixer. Each layer retains its own strength when another layer is selected. Rendering statistics appear in Music under Diagnostics.
Live analysis runs on an independent timer; diagnostics report audio clock, packet age and analyser switching. Device audio requires screen sharing and browser/OS support; no video is recorded or transmitted.
Automatic palettes use all 348 Wada combinations, with a shuffled deck and persistent roles. See source.html and WADA-LICENSE.txt.
Manual camera: drag to look, WASD to move horizontally, Q/E to change height, Shift to move faster, arrows to turn, scroll to zoom.

V82.1: Tab capture requests a 30-second native PCM delay; if browser suppression is unconfirmed it uses live analysis, and device audio is analysis-only to avoid duplicate playback. Microphone remains live. Stop discards the buffer. Pause/seek/track changes at the capture source enter the same delayed timeline; restart capture to discard earlier queued audio. Uploaded files are analyzed before playback using a section map and onset/accent-based rhythm windows. Meter is an estimated beat grouping, not a guaranteed notated signature. Analysis can be canceled. Floor viewpoint is available in editor mode and automatic camera routes.

Rhythm analysis uses timestamped PCM blocks from the lightweight audio worklet; spectral flux, beat-grid fitting and sustained spectral-layer change detection run in a worker. The bounded three-block PCM pool drops analysis samples under pressure, never audio playback. Diagnostics report analysis cost and dropped sample duration. Buffered and uploaded playback use audio-clock-aligned musical cues; layer detection is not named-instrument recognition. Meter remains an estimate.
