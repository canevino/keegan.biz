# Integrated review candidate (not for publication)

Pinned base 0a92b15801e77711f3970d5d0d104a9779ae81ba. Actual handler test in hosted V8 on exact extracted candidate handler, actual populateTestSubjects and actual registry/runner; renderer start/seek and DOM modeled, no native/browser/GPU proof. Both host variants carry identical tested handler. 67506 checks per identical handler; 16128 kept and 746 neutral (each source pair tested live runner and no runner). Original detached checks remain pinned to the ancestor, not this commit. Re-run integrated check from checkout: node splat/review-only/guided-effect-identity-dec29/run-integration-checks.mjs.

Four manifest fanouts: [{"p":"splat/review-next1-build-manifest.json","touched":14,"helper":true,"oldProbe":74,"newProbe":75},{"p":"splat/review-next1-build-manifest-palette1.json","touched":14,"helper":true,"oldProbe":75,"newProbe":76},{"p":"splat/review-gansett-v10-build-manifest.json","touched":10,"helper":false,"oldProbe":75,"newProbe":75},{"p":"splat/review-guinness-v02-build-manifest.json","touched":10,"helper":false,"oldProbe":75,"newProbe":75}]. Each changed old digest matched before rehash. Existing static archives remain prior releases. Hold publication until source archive rebuilt, exact final manifests rechecked and current browser `/splat/?test` advanced path/normal and optional clean-can/palette routes regression tested. No new media/assets or main changes. 

Candidate file SHA-256:
- splat/engine/review-next1-guided-effect-selection.js: 3261c4aed61e03abf2b88758f49f28ac4789fb0a08f08a5c1827a03df11c4e3a
- splat/engine/review-next1-scene.js: 628f81209076dd332c873a262abcc87e7c0c5dc653e3a76c94efff71dd29167d
- splat/review-next1-scene.js: 9c03441b3e7a48be26c8a5b87705e9a942640e9df401089740b0aca43cae87e3
- splat/review-next1-build-evidence.js: 9da4d5c390831179802e3fde0b0bc96313e22fda225ca197d43a247a54e50637
- splat/review-next1/index.html: a1783be7b23686eb80fbd48e18cd3a248eb03882e0a907c7bd167b059a5117d9
- splat/review-next1/ball/index.html: a860a87457442adc468abc573559cffc2e8777a8a947d33b9eee6d4d9109defa
- splat/review-next1/cheese/index.html: ac91a9d366bd61f77957828a6b8227d660b23acd77994b218d3f0fa9164ba536
- splat/review-next1/facej/index.html: e94b358b71830940d5caaacb6a29ee7bfc256459d9ee3fcec636ee1a69c2b68f
- splat/review-next1/gira/index.html: aa4a24d34db8526dbec0bd7266494360df5bdb41795c5c20b32142a8f7b15afc
- splat/review-next1/sponge/index.html: a9361cb81ec98a49683631545d7c4f23cb48a4a0ce30795015a51a8e62eb1a6c
- splat/review-next1/facei/index.html: 3cc9ac4672df356f03bbd80df98c00eec294604a619d713e207a95bfe8524e31
- splat/review-next1/facek/index.html: b42e7036b5ce285e512332cd2eb420c80f216abec98325231eb44f79dcbc20ad
- splat/review-next1/gansett/index.html: 491cf00bdaeff4c294cad02e21dcd5989909280261ec39986595216ab6279cc8
- splat/review-next1/guinness/index.html: 34b8dc590d8cc76d3118cec1bce97cfa8303ea65538d0e72a9fc3d76b937c6af
- splat/review-next1-source.html: e355553335c0705baaee75460d883768e4c31b6d480f01480d0e109beb735770
- splat/engine/review-next1-scene-palette1.js: f9d97e95b9d834fe3974ced14dd37940baa1b39f579785530290a7a6534f2e42
- splat/review-next1-scene-palette1.js: 3da2c372a39e241e29091ceecf1f070920e9d51262cdb7a65e1799f6d3e996ea
- splat/review-next1-build-evidence-palette1.js: 5afa6ee7c0715ef7b06d4242a8906b48dae3d5e2ca30ad9065aed04871e4da16
- splat/review-next1/palette/index.html: e9a8dd5ce9dd7d5a0882a190fb5b4e221ff39f017271d3dfd539d3a404c67225
- splat/review-next1-source-palette1.html: 696e52f7527a7f6998283acb7c60ed82532849e398397e7cc46a752020e208c6
- splat/review-next1-build-manifest.json: 75268791ee1a91952a5f8caed32c14f8351966abd28c981b2bc6362100b0706b
- splat/review-next1-build-manifest-palette1.json: c8ad18b1a12a3c354dea24175c3bd1317528970431001b81df89740beff3653f
- splat/review-gansett-v10-build-manifest.json: 01cf08d18fae2af38568d32f0eb67c870995935274c3daf8ccf1864c66eb8044
- splat/review-guinness-v02-build-manifest.json: 06e9b3d4a077c513d99c327635f10b8483c2c2c82bf9c42271de2661bf49b761
- splat/review-only/guided-effect-identity-dec29/run-integration-checks.mjs: d7bc2f58abe71f72567dc81b83925a3e349be349e43001d315d7b148a2fcf3f8
