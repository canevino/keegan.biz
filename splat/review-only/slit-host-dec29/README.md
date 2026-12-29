# PHRO temporal slit history · detached renderer contract

Parent 0b961e278670525bc4ba67262b79de80e5400b69 carries the original
7687d18adefabca1f052221206901418d18d35d3 controller and moving proof.
No runtime import, user control, route, manifest or archive change.

## Why detached

The guided review-next1 scene blob 221bc030cefcd1dc743a7e866d7b6df69b5f433c
matches main c1ebeab63bdf35b2b6f33d4d9a8b243699d7151c. Its real
experimentalSourceReady predicate can accept upload 7 when sort 8 is pending.
It checks that the coverage texture exists. The draw path only writes and
clears attachment 1 on selected passes. There is no slit-specific write
or same-frame completion receipt. Shader blob 6a0637bf393072e4bcc6ef0e2ab79009ba5fa287
writes total alpha, so a mixed scene cannot establish Face J coverage.
historyValid and laneHistoryValid are flags, insufficient to prevent a
competing writer. The existing datamosh work remains independent.

## Missing private host boundary

Use one renderer-owned historyArbiter for every history writer, including
FX17, ID48 and subject/global history. Each owner claims before capture
and releases after reset. Never create a separate lock for each effect.
No existing writer participates yet. Keep this detached until they do.

snapshot must privately latch a single verified guided Face J frame with
a real typed upload, exact sort identity, immutable premultiplied source
and cleared coverage written by the same draw at the physical dimensions.
It must prove camera continuity, visible and uninterrupted transport,
current scene, worker, session, recipe, track, audio and target generations,
no other post ownership, and native G6 qualification. current rechecks that
identity synchronously. Never infer these from a page flag or debug object.
Mock qualification is a test input only.

allocate must validate array depth, RGBA8, framebuffer support and byte cap.
display writes a separate destination. captureAndFence then samples only
the immutable source and coverage, writes the named layer, checks errors
and returns a flushed fence. Preserve GL state. pollZero checks once
without waiting. Only confirmed copies can enter the next frame's plan.
drop and free release syncs and the ring. On null present the current raw
source, including after failed display or copy. Reset before interruptions,
resize, seek or source replacement. Dispose on teardown or context loss.
The host must never reuse a display output as source.

## Evidence

Run node host-test.mjs and python measure.py in this directory.
The extracted real predicate and mock adapter tests are separate from the
standalone software GL fixture. In 864 simulated submissions at 24 Hz the
adapter captured 264 layers through the envelope and issued 719 displays.
At 1920×1080 the ring payload was 4,718,592 bytes. Maximum is 5,242,880
bytes for eight 512×320 RGBA8 layers, excluding driver overhead.

Mesa llvmpipe GLES 3.2 synthetic fixture at 192×128, 196,608-byte ring.
864 source frames, 288 capture submissions, 16 display readbacks, 39,770
exact full-feather temporal pixels, 46,148 changed pixels, four exact
recovery and four exact empty/reset fallback frames. No context error.
Median capture submission 0.0753 ms, display including readback 2.4636 ms.
Total 5.522 seconds including synthetic generation and checking. The fixture
uses its original schedule, including clean portions. Submission timings
are not GPU completion times. No native 30-second capture, visual approval,
browser pacing, production eligibility or actual host integration claimed.
