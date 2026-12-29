# Same-frame coverage contract · review only

No runtime integration. Parent 7da14cb8d2fe0799d0f38bdf12514a25d1cf6c3e.
Run node trace.mjs, node coverage-test.mjs and node host-test.mjs here.

trace.mjs checks the exact guided scene blob 221bc030cefcd1dc743a7e866d7b6df69b5f433c.
It executes uploadIds (547), retireSort (996), uploadSort (1006–1013),
drawSplats (1014) and drawFrame fragments (1064, 1095) with mock GL
and stubbed isolation, post and diagnostic endpoints. The main loop
requests sorts before drawing. A retired sort can leave old IDs resident.
The accepted upload rotates buffers. Its experimental stamp records
CPU submission after an error check. It supplies no GPU completion token.

* Accepted 7 with 8 pending reached outputs 0, clear 0, draw, isolate, post.
* Retired 8 was discarded. Accepted 9 with ASCII requested reached outputs
  0 and 1, clear 0, clear 1, draw, isolate, post.

Neither trace proves successful alpha coverage. Attachment 1 is total
coverage. Slit history requires exclusive, premultiplied Face J and an
independent GPU witness. No supported witness exists in this caller.

## Required renderer interface

Instantiate coverageGate only in a private qualified renderer, once per
monotonic render/sort sequence namespace. All temporal writers must use
the same host historyArbiter, including FX17, codec, global and subject
histories. The gate borrows its outer lease for the existing ring. Existing
writers are still unmodified. Never install this gate alone on live paths.

Call begin before MRT clear and finish with its exact opaque token after
draw, before any isolation/post or texture reuse. The host must supply
the private snapshot fields from host.mjs plus physical framebuffer,
idBuffer, sortDiscard and sortRestarting. current validates all identities
and continuity against authoritative state on every check. completedUpload
returns the private typed upload record after GPU success, including the
actual buffer, sequence, caller, scene and worker. Newer pending sequences
invalidate older ones, even after cancellation. Never use visible counts.

beginCoverage arms a one-shot private witness binding that upload and draw
epoch to both textures and the actual framebuffer. consumeZero must clean
up and return only an already-completed matching proof of clear, draw,
error-free GL and supported alpha from that draw. Check attachment bindings,
dimensions, state and actual alpha reduction. A fence alone, samples-passed
query, public boolean, old PBO or texture presence cannot prove this.
cancel releases an unused probe. No blocking waits. No same-turn WebGL
fence completion assumed. Without a proven implementation leave disabled.

On null, present the unchanged current source. Call reset on interruptions
and dispose on teardown. After rejection the inner sequence guard may need
one additional clean presentation before rebuilding two completed samples.
The mock tests cover this extra clean frame. They do not establish native
coverage, real GPU signal availability, browser behavior or 30-second pacing.
