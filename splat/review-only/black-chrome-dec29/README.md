# Black1 Splat interface review (do not publish)
Base b7ccf3b385325f92545aeb3657bdbafe93b0eb20 (Watch9 current main). User feedback: retain the black interface, not paper; only replace white text with green/red/yellow. Public normal root stays black. The prior Advanced paper chrome is removed: no cream surface/light color-scheme, black panel and primary actions, dark inputs, green primary labels, yellow current selection/primary/focus states, red stop/exit/retry actions, legible grey secondary/disabled. Exact site palette #006A44/#C1272D/#FDB913 retained as tokens; direct dark green/red lack 4.5:1 black contrast so same-hue accessible text #00A66A/#F05D63 used. Contrast ratios {"#00a66a":{"#000000":6.66,"#111111":5.99,"#242424":4.92},"#f05d63":{"#000000":6.45,"#111111":5.8,"#242424":4.77},"#fdb913":{"#000000":12.13,"#111111":10.9,"#242424":8.96},"#bcbcbc":{"#000000":11.06,"#111111":9.94},"#888888":{"#000000":5.92,"#111111":5.33}}. Black/background #000, dark input #111, legacy disabled dark #242424. No paper/cream. Existing CSS dimensions, font/label layout, dropdown treatment and all settings IDs unchanged; text/action color only and disabled opacity normalized to readable gray. Rendered stage and background effects, palette diagnostic swatches, images, audio, scene/worker code, all can data and automatic logic untouched.

## Exact scope
Two stylesheets only: style.css appends color declarations to byte-identical base; review-next1-test-ui.css preserves original pre-brand layout prefix byte-identically and changes the paper section's color declarations only, with scoped final black color rules. 6 ordinary and 13 Next1 HTML files changed only by literal CSS query version -black1. This includes actual clean-can standalone pages solely because they share Next1 CSS; no subject routing/alias/can data or JS is modified. Older historical Review7 stylesheet/runtime and manifest untouched. A separate clean-can route/UI task owns any actual scan selection correction.

Five manifests: original JS build strings and evidence scripts unchanged; manifest requests already `cache:'no-store'`; 56 changed probes pin exact new stylesheet/HTML/source-page bytes and CSS URLs. Details [{"p":"splat/build-manifest.json","build":"84.55.9-sponge1","pinCount":56,"updated":8,"stale":["splat/index.html","splat/ball/index.html","splat/cheese/index.html","splat/facej/index.html","splat/gira/index.html","splat/sponge/index.html"]},{"p":"splat/review-next1-build-manifest.json","build":"84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1-cue1-queue1-trace1-brand1-eyeupload1-measured1-cuelease2-residence1","pinCount":74,"updated":12,"stale":[]},{"p":"splat/review-next1-build-manifest-palette1.json","build":"84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1-cue1-queue1-trace1-brand1-eyeupload1-measured1-cuelease2-residence1-palette1","pinCount":75,"updated":12,"stale":[]},{"p":"splat/review-gansett-v10-build-manifest.json","build":"84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1-cue1-queue1-trace1-brand1-gansett-v10-test1","pinCount":75,"updated":12,"stale":[]},{"p":"splat/review-guinness-v02-build-manifest.json","build":"84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1-cue1-queue1-trace1-brand1-guinness-v02-test1","pinCount":75,"updated":12,"stale":[]}]. Important **pre-existing normal manifest drift**: six ordinary HTML probe hashes did not match exact current b7ccf3b bytes before this patch. Current startup/redirect HTML is preserved except stylesheet token, and exact new candidate hashes replace those old pins. Not a claims correction for unrelated files. Source-page notices label downloadable ZIPs as prior releases. Cannot bypass matching corresponding-source archive and publish blindly; CSS-only candidate is independently integrable from ee51's renderer if later merged against exact main, but fresh corresponding-source ZIP/cache and live/browser verification required before publish.

Source-level test: 529 V8 assertions (actual CSS declarations/layout prefix/non-color rule diff, contrast, route reverse byte exact, manifest pin update and immutable JS build/scene/assets). No browser here; check candidate runtime via one canonical /splat/?test and ordinary /splat/ on mobile and desktop only when matching archive and approved test publication ready. Run node splat/review-only/black-chrome-dec29/verify.mjs from repo checkout to verify exact candidate file hashes, base-relative route identity and all five manifest probes; Node harness not executed here. Normal legacy source HTML pin drift logged below.

## Prior pin drift
- splat/index.html old 615443254b5d8be6c0702c381d45f8ef087dd1be70d2fee46efa324dfda4035c current dd2abb463331d3e379dfbf287784dd6866a8a724dbb199a88edae20cc8561635
- splat/ball/index.html old df12fa76c31c751faaee327554026fb1b7a93e55d828494b4fda405d9cbb6121 current 4f01844d835f780898945fcc28c29c66fbc06fc1bdbfe56b544c0d17a2ca98d4
- splat/cheese/index.html old 29031cfffb210c92d4842234129252b54975e2c58b9464fd60800e0d418d7f51 current 726ef8ab8225630843c555226281fe9d07491f7d83a25c4fdb6fc58818078c82
- splat/facej/index.html old f764a7db5a6de3be043507106283d32476966e03809d45746602e38cea0d6cd7 current 7af97740f01cfcfa0fad823a7f87d5e092d031db601dc7d56c8674abe816e2ba
- splat/gira/index.html old b244960be80b067793c3bdc4a9ff1485fb438a5488ece635291a0403853d3f63 current 582264a6401fa7a771cfeeade6d07caa10107a2c3e132635a636f85333a72898
- splat/sponge/index.html old 3924de091fa915959b1ee87779a4f8a2b747cdf8fc6188c9aec38af50e5ec4c1 current 438c43169838feefbb319ae429a732e1ff48723bfe951a96ada3c48b3d53ded8

## Candidate source SHA-256
- splat/style.css: 40eefcb26f381fac44994d31e1f191e71115674e705b1c8bb9882222f4073621
- splat/review-next1-test-ui.css: ba3edf4cb2be8ea508a7720fe21c8fa15b4d124b3398a85d85bc6c90651a98e4
- splat/index.html: aa28fb537fbc15ed7bea59485b9a19d0a517d22cd41efd54cb458456e9d7da9f
- splat/ball/index.html: 268a6fbf2a9344080bbe3f450b2631f3b0119fd7ba94a908db199ce73a0331fb
- splat/cheese/index.html: 4e323925d0875a134d9ba14685babb17ceaa31e539bd18359944ded500b7ecee
- splat/facej/index.html: 12814cba5cdfd576e60fff1e4fd44e0283b177ba2be4a18945ed4294c91102a5
- splat/gira/index.html: 45dc68b671dbafc2c033e3051f51057c1fc41615956a825da63d526664cc460a
- splat/sponge/index.html: 6b470d1f7db53aef68a3a373d38c4e7203725daf3211bd14f66a83a3bd215d0a
- splat/review-next1/index.html: c9afa0da113f73821805cd918ed079fb3af20627d92153234c190880b7b30689
- splat/review-next1/palette/index.html: 06bb5172e2928948c2737a8b93b3ed9f1b9a1f4d3a9412b3e9cbbd98e4a1a817
- splat/review-next1/ball/index.html: 2fdf1b4bc111affac2f9eef01f4c1d3fc34de2c1920fb085c3a4d3ed008833f4
- splat/review-next1/cheese/index.html: 5fc5bceee66f569bad9ef54be9808c451f7a1e11ba47e0b9c3c9240718456122
- splat/review-next1/facei/index.html: a565f96b39ea5b728f63114893dbc6909dad42b3228e74830138482e3ac42682
- splat/review-next1/facej/index.html: d6af0604097c1a98c0d9adf74f64238344bae380f06230fabb60431e8b43971b
- splat/review-next1/facek/index.html: 0c6e59f81f2e8ac87ce4d19876051ad0f1b9caf1aa9d28cc7f7d7e6f0b1ef0f0
- splat/review-next1/gansett-v10/index.html: ef89f190e2cc66f6fca3942228e9df931133eeee76e955c4cd1c93e363e9981f
- splat/review-next1/gansett/index.html: 8a3acf8d921915a1bd9294c95968aad863509c0a6e93be8773f697913dc796d0
- splat/review-next1/gira/index.html: fb2055eb96e36211935d22c08a48338a67d1481d119cc094a98255e661f654c6
- splat/review-next1/guinness-v02/index.html: f7bae2152cace0cead3d03832fb639b30704c99e6c3c2b9d7e69bc9b5718934b
- splat/review-next1/guinness/index.html: 830cc449436b52928c9b350fa3bc373b3896b8c0ba3405f0e4c03415035fb74e
- splat/review-next1/sponge/index.html: 3f8aede6fc99cd7312a8ab038cd5d0d371fad01eb51e2444ced96cc6a2758154
- splat/source.html: 70c9c9f61a42caeb5dd899ff34d80473a4628705ef5a2075f5ddd55806bd9903
- splat/review-next1-source.html: d838ae0f71df477c7f93cb274ed8d7765cd1eca810ea8b29c3463bf9b7f27b8d
- splat/review-next1-source-palette1.html: acbf3d87841288e1d0aac2094a931a04e7ace4dac073855b483438da1ac0fe2f
- splat/build-manifest.json: 040c7b19c98ca8290831bb4913935bb973df7dbbc866cdf08e25fc39a1c21efb
- splat/review-next1-build-manifest.json: c44e47fbfd7da42aaa8eb71310a91861ca85d7b5f42792f6d83f3d85494b0b0f
- splat/review-next1-build-manifest-palette1.json: ffd32fef22433b68c84986899885dfd376dc7eb5e705061ee06a180320b4189e
- splat/review-gansett-v10-build-manifest.json: ac5daaa6bb75bf414248575c3f396384c32b43d9f796580659c883f7ee840268
- splat/review-guinness-v02-build-manifest.json: 96e343e7160dc0c4451688529761efb6d47007c987145711211ba2f63c273182
