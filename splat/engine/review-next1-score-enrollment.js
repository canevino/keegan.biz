/* Planned-score extension contract. Metadata only: no renderer calls or URL-controlled enrollment. */
const immutable=x=>Object.freeze(x);
// Exact Matrix v1 entries retained, not guessed. Source ZIP f6cf15fa52b819fb96dc07e492c4918cf35cd639d1901ff842b9c0a4648e21d4.
const freezeDeep=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freezeDeep(v);Object.freeze(x);}return x;};
const capabilities=[
  {
    "autoAllowed": false,
    "status": "legacy guided comparison; aesthetic rejected",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "ordinary post framebuffer; reset",
    "mrt": false,
    "id": 43,
    "key": "43-overlay",
    "label": "Stitch overlay",
    "phases": [],
    "duration": 32,
    "plateau": 12,
    "cooldown": 120,
    "tier": "moderate-estimate",
    "acceptance": "Do not auto-enroll rejected overlay; revisit only if separately approved.",
    "kind": "reconstruction",
    "owner": "stitchEffect:43",
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": false,
    "id": 44,
    "key": "44-knit",
    "label": "Knit V-loop reconstruction",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 32,
    "plateau": 12,
    "cooldown": 70,
    "tier": "moderate-estimate",
    "acceptance": "Knit reconstruction, head and ball; stitch scale and clear source reconstruction, center details, no overlay; original source after fade.",
    "kind": "reconstruction",
    "owner": "stitchEffect:44",
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 45,
    "key": "45-ascii",
    "label": "ASCII source reconstruction (8 families)",
    "phases": [
      "quiet",
      "buildup",
      "peak"
    ],
    "duration": 32,
    "plateau": 12,
    "cooldown": 80,
    "tier": "moderate-estimate",
    "resources": "glyph atlas + coverage; nine taps; black only before color QA",
    "acceptance": "ASCII selection cycle all eight, one can label and face; glyph mask, dark detail and non-stale route.",
    "kind": "reconstruction",
    "owner": "asciiStudy:45",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided candidate visually rejected; not safe auto",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 46,
    "key": "46-ink",
    "label": "Ragged ink / paper cutout",
    "phases": [],
    "duration": 36,
    "plateau": 17,
    "cooldown": 120,
    "tier": "moderate-estimate",
    "acceptance": "No enrollment until revised variant and visual acceptance; retain comparison.",
    "kind": "reconstruction",
    "owner": "inkCutoutStudy:46",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 46,
    "key": "46-printPlate",
    "label": "Silver/cobalt print plate",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 36,
    "plateau": 17,
    "cooldown": 90,
    "tier": "moderate-estimate",
    "acceptance": "Guided print plate source dots/hatching on face and can, black gaps, label detail.",
    "kind": "reconstruction",
    "owner": "inkCutoutStudy:46+printPlate",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 47,
    "key": "47-rain",
    "label": "Falling glyph source-cell rain",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": 56,
    "plateau": 40,
    "cooldown": 120,
    "tier": "moderate-to-high-estimate",
    "resources": "glyph atlas + coverage; nine source taps, style sequencing; no global glyph8",
    "acceptance": "Full 56s all eight moving families, downward travel and source dark features.",
    "kind": "reconstruction",
    "owner": "glyphRainStudy:47",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "slow bounded move only",
    "combination": "exclusive; prohibit FX12,16,17,18,42, glyph history and every other owner",
    "history": "seed current source and both history buffers on entry; continuity delta<=.25/age monotonic, reset on any seek/resize/scene/owner change",
    "mrt": false,
    "id": 48,
    "key": "48-codec",
    "label": "Predictive macroblock datamosh",
    "phases": [
      "peak"
    ],
    "duration": 36,
    "plateau": 20,
    "cooldown": 120,
    "tier": "high-estimate",
    "resources": "existing FX17 m0/m1/previous/flow, 4 passes per steady frame",
    "acceptance": "36s deliberate camera motion, motion-corrupted displaced blocks, cyclic refresh & protected center; seek/route exit recovers clean.",
    "kind": "reconstruction",
    "owner": "codecStudy:48",
    "domain": "history",
    "historyOwner": true,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 49,
    "key": "49-donetsk",
    "label": "Donetsk double-cross embroidery",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 36,
    "plateau": 17,
    "cooldown": 90,
    "tier": "moderate-estimate",
    "acceptance": "Head+ball/can source-aware crossed threads, red/ivory original motif, dark detail, subtle tonal evolution.",
    "kind": "reconstruction",
    "owner": "donetskStudy:49",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 50,
    "key": "50-density",
    "label": "Optical density radiograph",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": 36,
    "plateau": 20,
    "cooldown": 100,
    "tier": "moderate-estimate",
    "acceptance": "Full sweep on head and one object, optical opacity variation and recovery; not actual X-ray depth.",
    "kind": "reconstruction",
    "owner": "densityStudy:50",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 51,
    "key": "51-branches",
    "label": "Calligraphic branches",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 40,
    "plateau": 23,
    "cooldown": 100,
    "tier": "moderate-to-high-estimate",
    "acceptance": "Branch growth completes, fixed source, recognizable recovery, no background twigs.",
    "kind": "reconstruction",
    "owner": "branchStudy:51",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "not found; never enroll ID",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": null,
    "id": 52,
    "key": "52-unassigned",
    "label": "Unassigned in exact Mix5",
    "phases": [],
    "duration": null,
    "plateau": null,
    "cooldown": null,
    "tier": "unknown",
    "acceptance": "Identify actual approved source first.",
    "kind": "reconstruction",
    "owner": null,
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": true,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 53,
    "key": "53-erosion",
    "label": "Metal / acid etching",
    "phases": [
      "buildup",
      "peak",
      "recovery"
    ],
    "duration": 36,
    "plateau": 20,
    "cooldown": 90,
    "tier": "moderate-to-high-estimate",
    "acceptance": "Steel to etched patina to steel to original, stable geometric pits/edges and no outside leakage.",
    "kind": "reconstruction",
    "owner": "erosionStudy:53",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 54,
    "key": "54-hex",
    "label": "Hex glyph tunnel",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": 40,
    "plateau": 23,
    "cooldown": 110,
    "tier": "moderate-to-high-estimate",
    "resources": "glyph atlas + coverage; five source samples and projected log radial cells",
    "acceptance": "Projected hex/letter tunnel, fixed subject/camera, moving cells and dark source details, full recovery.",
    "kind": "reconstruction",
    "owner": "hexTunnelStudy:54",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 55,
    "key": "55-charcoal",
    "label": "Charcoal dry-brush filaments",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 36,
    "plateau": 17,
    "cooldown": 90,
    "tier": "high-estimate",
    "resources": "nine neighboring strokes; each source gradient samples five positions; stress actual GPU before auto",
    "acceptance": "Source-aligned fiber direction and selective red on label, no blanket grain, stable pressure and black elsewhere.",
    "kind": "reconstruction",
    "owner": "charcoalStudy:55",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "not found; never enroll ID",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": null,
    "id": 56,
    "key": "56-unassigned",
    "label": "Unassigned in exact Mix5",
    "phases": [],
    "duration": null,
    "plateau": null,
    "cooldown": null,
    "tier": "unknown",
    "acceptance": "Identify actual approved source first.",
    "kind": "reconstruction",
    "owner": null,
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": true,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "later batch candidate reported; not in exact Mix5",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 57,
    "key": "57-marks-lettering",
    "label": "Directional marks / lettering variant",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": null,
    "plateau": null,
    "cooldown": 100,
    "tier": "estimate pending exact source",
    "acceptance": "Native proof of intended screen-space vs object anchor as implemented; do not claim real tracked wireframe.",
    "kind": "reconstruction",
    "owner": null,
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "guided-source-tested-native-open",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 58,
    "key": "58-spectral",
    "label": "Independent projected spectral sheets",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": 36,
    "plateau": 17,
    "cooldown": 100,
    "tier": "moderate-estimate",
    "resources": "three synthetic ray-plane depths + sort; independent phases 13/17/23s",
    "acceptance": "Observe distinct independent sheet rotations/bands and depth order, central hole, no fake per-Gaussian geometry.",
    "kind": "reconstruction",
    "owner": "spectralStudy:58",
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "autoAllowed": false,
    "status": "later batch candidate reported; not in exact Mix5",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 59,
    "key": "59-regional-cluster",
    "label": "Regional voxel/cluster",
    "phases": [
      "buildup",
      "peak"
    ],
    "duration": null,
    "plateau": null,
    "cooldown": 100,
    "tier": "estimate pending exact source",
    "acceptance": "Native source-owner/cluster mask and recovery; do not claim true geometry if projected.",
    "kind": "geometry-material",
    "owner": "clusterStudy:59",
    "domain": "canonical",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null,
    "laterCandidate": {
      "duration": 60,
      "region": "canonical Face J original slot 0",
      "evidence": "actual source and full vertex software GL-tested; not Mix5 deployed acceptance"
    }
  },
  {
    "autoAllowed": false,
    "status": "source-tested isolated Mix4 candidate; not deployed Mix5",
    "view": "head-or-one-clean-solo-object",
    "room": false,
    "camera": "fixed",
    "combination": "exclusive owner, no auto FX/other material/scene passage/geometry",
    "history": "none; clear stale global histories entering/exiting",
    "mrt": true,
    "id": 60,
    "key": "60-film-edge",
    "label": "Film edge halation and scratches",
    "phases": [
      "quiet",
      "buildup",
      "recovery"
    ],
    "duration": 36,
    "plateau": 4,
    "cooldown": 90,
    "tier": "moderate-estimate",
    "resources": "coverage, 8 nearby bright-source taps; 2 phases with zero interval; intentional edge fog",
    "acceptance": "Left/right film leak with untouched center/opposite edge and source bright-edge response; no orange blanket.",
    "kind": "reconstruction",
    "owner": null,
    "domain": "contribution",
    "historyOwner": false,
    "subjects": [
      "head",
      "ball",
      "can",
      "cheese",
      "sponge"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "paperFiberStudy",
    "status": "guided A/B; user rejected original mixed media",
    "phase": [
      "quiet",
      "buildup"
    ],
    "camera": "fixed head only; source-inspection",
    "autoAllowed": false,
    "notes": "Separate flag invoking FX15; zero interval; no blanket enrollment.",
    "id": null,
    "kind": "guided-sequence",
    "owner": "paperFiberStudy",
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "cooldown": 90,
    "phases": [
      "quiet",
      "buildup"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "glyphMorphStudy",
    "status": "guided-only true SDF other variant",
    "phase": [
      "buildup",
      "peak"
    ],
    "camera": "fixed head only",
    "autoAllowed": false,
    "notes": "FX8 as guide-only context; must not share glyph memory with arbitrary effects.",
    "id": null,
    "kind": "guided-sequence",
    "owner": "glyphMorphStudy",
    "domain": "screen-post",
    "historyOwner": true,
    "subjects": [
      "head"
    ],
    "cooldown": 90,
    "phases": [
      "buildup",
      "peak"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "printStudy",
    "status": "guided portrait/material sequence",
    "phase": [
      "buildup",
      "peak",
      "recovery"
    ],
    "duration": 72,
    "autoAllowed": false,
    "notes": "Already scripted 6-phase motif, avoid breaking by independent random effects.",
    "id": null,
    "kind": "guided-sequence",
    "owner": "printStudy",
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "cooldown": 90,
    "phases": [
      "buildup",
      "peak",
      "recovery"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "windowLeakStudy",
    "status": "guided physical room window fixture",
    "phase": [
      "quiet",
      "buildup"
    ],
    "duration": 36,
    "autoAllowed": false,
    "room": true,
    "notes": "True room emitter, not ID60 screen film.",
    "id": null,
    "kind": "lighting",
    "owner": "windowLeakStudy",
    "domain": "room-emitter",
    "historyOwner": false,
    "subjects": [
      "room"
    ],
    "cooldown": 90,
    "phases": [
      "quiet",
      "buildup"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "roomZoneStudy:fixture",
    "status": "deterministic guide fixture",
    "autoAllowed": false,
    "room": true,
    "notes": "Fixed 40s, no sound claim; never enter automatic.",
    "id": null,
    "kind": "lighting",
    "owner": "roomZoneStudy:fixture",
    "domain": "room-emitter",
    "historyOwner": false,
    "subjects": [
      "room"
    ],
    "cooldown": 90,
    "phases": [],
    "reservedOnly": true,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "roomZoneStudy:live",
    "status": "guided native musical acceptance open",
    "phase": [
      "buildup",
      "peak"
    ],
    "duration": 40,
    "autoAllowed": false,
    "room": true,
    "notes": "Only valid measured transient/source events, reset on staleness/jump; independent room-only owner.",
    "id": null,
    "kind": "lighting",
    "owner": "roomZoneStudy:live",
    "domain": "room-emitter",
    "historyOwner": false,
    "subjects": [
      "room"
    ],
    "cooldown": 90,
    "phases": [
      "buildup",
      "peak"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "eyeStudy",
    "status": "Mix4 guide geometry/sorter native open",
    "phase": [
      "peak"
    ],
    "duration": 42,
    "autoAllowed": false,
    "room": false,
    "notes": "Paired eye readiness/budget, both confirmed, avoid solo routes, never as one post effect.",
    "id": null,
    "kind": "composition",
    "owner": "eyeStudy",
    "domain": "paired-slot",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "cooldown": 120,
    "phases": [
      "peak"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "trioTour",
    "status": "Mix5 guide geometry/sorter native open, Face I/K aliases",
    "phase": [
      "buildup",
      "peak",
      "recovery"
    ],
    "duration": 96,
    "autoAllowed": false,
    "room": false,
    "notes": "Reserved camera tour with exact crew/shot owner; do not combine exclusive materials or fake actual distinct scans.",
    "id": null,
    "kind": "composition",
    "owner": "trioTour",
    "domain": "trio-tour",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "cooldown": 120,
    "phases": [
      "buildup",
      "peak",
      "recovery"
    ],
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "serpentStudy",
    "id": null,
    "label": "Serpent / five to nine heads / recovery",
    "status": "guided sequence, native acceptance open",
    "kind": "composition",
    "owner": "serpentStudy",
    "domain": "capacity",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "duration": 56,
    "cooldown": 120,
    "phases": [
      "buildup",
      "peak"
    ],
    "autoAllowed": false,
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "printStudy:contour",
    "id": null,
    "label": "Contour / halftone / tiles / recovery",
    "status": "guided combined sequence, native acceptance open",
    "kind": "guided-sequence",
    "owner": "printStudy:contour",
    "domain": "screen-post",
    "historyOwner": false,
    "subjects": [
      "head"
    ],
    "duration": 42,
    "cooldown": 90,
    "phases": [
      "buildup",
      "peak",
      "recovery"
    ],
    "autoAllowed": false,
    "reservedOnly": false,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  },
  {
    "key": "tv-image-tear",
    "id": null,
    "label": "Localized TV image tear",
    "status": "held: isolated TV image mask missing",
    "kind": "lighting",
    "owner": "tvImageTear",
    "domain": "screen-mask",
    "historyOwner": false,
    "subjects": [
      "room"
    ],
    "duration": null,
    "cooldown": null,
    "phases": [],
    "autoAllowed": false,
    "reservedOnly": true,
    "registered": false,
    "adapter": null,
    "sourcePin": null
  }
];
export const scoreEnrollmentRegistry=freezeDeep(Object.fromEntries(capabilities.map(r=>[r.key,r])));
export const scoreEnrollmentFlags=immutable({plannedAdvanced:false,reconstruction:false,geometryMaterial:false,composition:false,lighting:false,guidedSequence:false,normalAuto:false});
const allowedHex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/i.test(s);
const finite=n=>Number.isFinite(n);
const groupedSubject=(subject)=>({ball:11,can:12,cheese:13,sponge:14})[subject]||0;
// Testable contract for a future reviewed integration adapter.
// Caller is the trusted renderer, not URL/query/user-supplied state. It must independently prove its current guard.
export function evaluateScoreCapability(record,ctx={},approval={},adapter=null){
 const reasons=[];const no=(cond,reason)=>{if(!cond)reasons.push(reason);};
 if(!record)return immutable({eligible:false,reasons:immutable(['unknown capability'])});
 const flags=ctx.flags||{},subject=ctx.subject,scene=ctx.scene;
 no(ctx.mode==='planned-study'&&flags.plannedAdvanced===true&&flags.normalAuto===false,'Advanced opt-in only');
 no(record.registered===true&&record.status==='reviewed'&&record.autoAllowed===true&&!record.reservedOnly&&record.adapter&&allowedHex(record.sourcePin),'no reviewed enrollment binding');
 const flagKey=record.kind==='geometry-material'?'geometryMaterial':record.kind==='guided-sequence'?'guidedSequence':record.kind;
 no(flags[flagKey]===true,'mechanism flag off');
 no(allowedHex(ctx.sourcePin)&&ctx.sourcePin===record.sourcePin,'exact source pin missing or different');
 no(approval.trustedEvidence===true&&approval.native===true&&approval.aesthetic===true&&approval.sourcePin===record.sourcePin&&approval.key===record.key&&typeof approval.platform==='string'&&approval.platform===ctx.platform&&typeof approval.receipt==='string'&&approval.receipt.trim().length>0,'native and aesthetic acceptance not established for this source/platform');
 no(adapter&&adapter.name===record.adapter&&adapter.owner===record.owner&&adapter.sourcePin===record.sourcePin&&adapter.ready===true&&adapter.canRecover===true&&adapter.exclusive===true&&adapter.contextFailed===false,'trusted owner adapter not ready');
 no(Array.isArray(record.subjects)&&record.subjects.includes(subject)&&ctx.actualAsset===true,'selected subject/source not explicitly eligible');
 no(ctx.ready===true&&ctx.visible===true&&ctx.hardSettled===true&&ctx.sortEpochMatched===true,'readiness or exact sorter epoch not proven');
 no(ctx.stateKnown===true&&['sourceInspection','paused','reduced','manual','intro','passage','changing','busy'].every(k=>ctx[k]===false),'incompatible or unknown transition/control state');
 no(ctx.otherOwner===null,'another structural owner active or unknown');
 no(ctx.historyDrained===true&&ctx.effectsDrained===true&&finite(ctx.legacyVisibleMax)&&ctx.legacyVisibleMax<.026&&ctx.cooldownKnown===true,'previous owner not drained or cooldown unavailable');
 no(finite(record.cooldown)&&finite(ctx.now)&&(ctx.firstEver===true||finite(ctx.sinceLast)&&ctx.sinceLast>=record.cooldown),'effect cooldown not satisfied');
 no(finite(record.duration)&&record.duration>0&&finite(ctx.predictedRemaining)&&ctx.predictedRemaining>=record.duration&&Array.isArray(record.phases)&&record.phases.includes(ctx.phase),'insufficient reserved phrase or ineligible phase');
 no(ctx.contextAvailable===true&&ctx.contextEpochMatched===true&&ctx.sizeStable===true&&ctx.background==='black','render context, target size or background not accepted');
 const threshold=/high/i.test(record.tier||'')?26:34,windows=ctx.performanceWindows;
 no(Array.isArray(windows)&&windows.length>=3&&windows.slice(-3).every(w=>w.stable===true&&finite(w.durationSec)&&w.durationSec>=5&&finite(w.p95Ms)&&w.p95Ms<threshold),'three stable five-second performance windows not established');
 no(finite(ctx.budgetMs)&&ctx.budgetMs>0&&finite(ctx.renderMs)&&ctx.renderMs>=0&&ctx.renderMs<=ctx.budgetMs,'render budget not proven');
 if(record.kind==='reconstruction'||record.kind==='geometry-material'||record.kind==='guided-sequence'){
  no(scene==='head'&&['roomMix','headShape','peel','cloud','ensemble'].every(k=>finite(ctx[k]))&&ctx.roomMix<=.003&&ctx.headShape<=.001&&ctx.peel<=.001&&ctx.cloud<=.06&&ctx.ensemble<=.002&&ctx.subjectFx===false,'not a clean stable solo subject');
  if(subject==='head')no(ctx.pairedOrObjectSlots===0&&ctx.headFading===false&&finite(ctx.faceFade)&&ctx.faceFade<=.001,'head presentation not isolated');
  else no(ctx.pairedOrObjectSlots===1&&ctx.presentedGroup===groupedSubject(subject)&&ctx.objectPresented===true&&ctx.headFading===true&&finite(ctx.faceFade)&&ctx.faceFade>=.999&&finite(ctx.objectOpacity)&&ctx.objectOpacity>=.95,'exact sole object presentation not proven');
  if(record.domain==='contribution')no(ctx.coverageReady===true&&ctx.mrtAvailable===true,'current contribution mask not proven');
  if(record.domain==='canonical')no(ctx.canonicalFaceJ===true&&ctx.originalGroup===0,'exact Face J original canonical region not proven');
  if(record.historyOwner)no(ctx.historyContinuous===true&&ctx.historyOwner===null&&ctx.dedicatedHistoryBudget===true&&finite(ctx.historyDelta)&&ctx.historyDelta>=0&&ctx.historyDelta<=.25&&ctx.historyMonotonic===true&&(record.id===48?ctx.boundedCamera===true:ctx.fixedCamera===true),'exclusive continuous history not proven');
  else no(ctx.fixedCamera===true,'fixed clean camera required');
 }
 if(record.kind==='composition'){
  no(scene==='head'&&['roomMix','headShape','ensemble'].every(k=>finite(ctx[k]))&&ctx.roomMix<=.003&&ctx.headShape<=.001&&ctx.ensemble<=.002,'formation source not stable');
  if(record.domain==='paired-slot')no(ctx.fullSceneRoute===true&&ctx.exactPairSubmitted===true&&ctx.pairEpochMatched===true&&ctx.pairBudget===true,'paired ball slots not independently proven');
  if(record.domain==='capacity')no(ctx.copyCapacity>=4&&ctx.actualSlotReadiness===true,'formation capacity/readiness not proven');
  if(record.domain==='trio-tour')no(ctx.fullSceneRoute===true&&ctx.copyCapacity>=2&&ctx.distinctFaces===true&&ctx.actualSlotReadiness===true&&ctx.tourEpochMatched===true,'distinct faces/tour readiness not proven');
 }
 if(record.kind==='lighting'){
  no(scene==='room'&&finite(ctx.roomMix)&&finite(ctx.headMix)&&ctx.roomMix>=.98&&ctx.headMix<=.003&&ctx.pairedOrObjectSlots===0,'isolated room presentation not proven');
  no(ctx.emitterMaskReady===true,'measured emitter mask not proven');
  if(record.domain==='screen-mask')no(ctx.tvImageMaskReady===true,'isolated TV image mask missing');
  if(record.key==='roomZoneStudy:live')no(ctx.audioSourceEligible===true&&ctx.frequencyEvidence===true&&ctx.audioFresh===true&&ctx.audioJump===false,'live eligible audio evidence missing');
 }
 return immutable({key:record.key,owner:record.owner,eligible:reasons.length===0,reasons:immutable(reasons)});
}
export function scoreEnrollmentDecision(key,ctx={},approval={},adapter=null){
 // Registry records are immutable and all remain unbound; a future approved commit must explicitly enroll them.
 return evaluateScoreCapability(Object.hasOwn(scoreEnrollmentRegistry,key)?scoreEnrollmentRegistry[key]:null,ctx,approval,adapter);
}
export function scoreEnrollmentPreview(ctx={},approvals={},adapters={}){
 return Object.values(scoreEnrollmentRegistry).map(r=>({key:r.key,id:r.id,kind:r.kind,duration:r.duration,cooldown:r.cooldown,status:r.status,...scoreEnrollmentDecision(r.key,ctx,approvals[r.key],adapters[r.key])}));
}


