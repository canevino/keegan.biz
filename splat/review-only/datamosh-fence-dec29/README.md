# Guided ID48 fenced motion overlay

Review files only. Parent ecf6b1dd175fb13f8ba5b22d8d6c42356e5803ab supplies
the original datamosh-motion-dec29 study. The review-next1 caller, visual
steps and effects match c1ebeab63bdf35b2b6f33d4d9a8b243699d7151c at review.
Caller blob 221bc030cefcd1dc743a7e866d7b6df69b5f433c, renderer blob
86f8fa33d86a67ee94f59383e89b68fc2dd7867f. No deployed file changed.

For isolated source testing, import overlay, caller and renderer from
guided.mjs. Read the two exported paths relative to splat/. Pass their
UTF-8 source strings to overlay(sceneSource, effectsSource, true).
Use its two returned path/source entries only in a disposable local
review-next1 module graph. Omit true to return both original strings.
No public switch, automatic cue, login change or route installation.
The overlay does not generate release manifests or source archives.

The real post function keeps all nine existing owner fields. Only eligible
guided ID48 positive amounts can receive a presentation ticket. It requires
the submitted upload's run, step, worker, scene, buffer, count, sort sequence
and active face, with no pending or discarded sort. Retiring a sort clears
the upload and advances the epoch. Existing source gates still apply.
An unavailable ticket or zero amount falls back to the source blit. The
existing requestSort runs before draw. Frequent requests may therefore
suppress history during movement. Measure that before accepting this build.
On pagehide the extra resources are disposed or reset for back/forward
cache. Context loss disposes the review lease. Reload after context loss.

Run here with Node 24 and Python/NumPy/Mesa available.

    node test.mjs
    node caller-test.mjs
    EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 python gles.py
    EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 python compare.py

The first two test the extracted effects lifecycle and real original/review
post functions in memory with mocked GL, scene state and sort deliveries.
The latter two exercise the original shader bodies on real software GLES,
separately from the JS tests. No browser, native or aesthetic acceptance.

## Single software receipt

Mesa 25.0.7 llvmpipe, GLES 3.2, 24 original 192×128 synthetic frames, 22
history draws per variant with two clean source seeds. Existing then review.
The 12×8 field found 0/488 versus 488/488 known 2px vectors. Stale patch
pixel observations fell from 13,720 to 0. RGB changes from current source
were 126,357 versus 70,885. 127,157 pixel observations differed between
outputs. Twenty prior-field polls signaled. No GL error.
Median 6.174 versus 6.698 ms, p95 13.327 versus 11.918 ms. One short
wall-clock sample includes CPU uploads, draws and pixel readback. Readback
can drain work before polling. These timings cannot establish throughput.

For this fixture the shared previous-source and two RGBA8 memory buffers
plus one versus two fields total 295,296 versus 295,680 bytes. This is
peak codec texture payload only, excluding other renderer, driver and host
storage. One extra 384-byte field and at most one live sync. Fine search
has up to 75 candidates instead of 25. Do not infer native memory usage.

Native gate remains open. Verify moving real scans, source transitions,
keyframes, pending sort and timeout coverage, recovery and 30-second
pacing on a stable target before considering integration.
