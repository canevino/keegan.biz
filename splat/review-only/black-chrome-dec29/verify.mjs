/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const base='b7ccf3b385325f92545aeb3657bdbafe93b0eb20',pins={
  "splat/style.css": "40eefcb26f381fac44994d31e1f191e71115674e705b1c8bb9882222f4073621",
  "splat/review-next1-test-ui.css": "ba3edf4cb2be8ea508a7720fe21c8fa15b4d124b3398a85d85bc6c90651a98e4",
  "splat/index.html": "aa28fb537fbc15ed7bea59485b9a19d0a517d22cd41efd54cb458456e9d7da9f",
  "splat/ball/index.html": "268a6fbf2a9344080bbe3f450b2631f3b0119fd7ba94a908db199ce73a0331fb",
  "splat/cheese/index.html": "4e323925d0875a134d9ba14685babb17ceaa31e539bd18359944ded500b7ecee",
  "splat/facej/index.html": "12814cba5cdfd576e60fff1e4fd44e0283b177ba2be4a18945ed4294c91102a5",
  "splat/gira/index.html": "45dc68b671dbafc2c033e3051f51057c1fc41615956a825da63d526664cc460a",
  "splat/sponge/index.html": "6b470d1f7db53aef68a3a373d38c4e7203725daf3211bd14f66a83a3bd215d0a",
  "splat/review-next1/index.html": "c9afa0da113f73821805cd918ed079fb3af20627d92153234c190880b7b30689",
  "splat/review-next1/palette/index.html": "06bb5172e2928948c2737a8b93b3ed9f1b9a1f4d3a9412b3e9cbbd98e4a1a817",
  "splat/review-next1/ball/index.html": "2fdf1b4bc111affac2f9eef01f4c1d3fc34de2c1920fb085c3a4d3ed008833f4",
  "splat/review-next1/cheese/index.html": "5fc5bceee66f569bad9ef54be9808c451f7a1e11ba47e0b9c3c9240718456122",
  "splat/review-next1/facei/index.html": "a565f96b39ea5b728f63114893dbc6909dad42b3228e74830138482e3ac42682",
  "splat/review-next1/facej/index.html": "d6af0604097c1a98c0d9adf74f64238344bae380f06230fabb60431e8b43971b",
  "splat/review-next1/facek/index.html": "0c6e59f81f2e8ac87ce4d19876051ad0f1b9caf1aa9d28cc7f7d7e6f0b1ef0f0",
  "splat/review-next1/gansett-v10/index.html": "ef89f190e2cc66f6fca3942228e9df931133eeee76e955c4cd1c93e363e9981f",
  "splat/review-next1/gansett/index.html": "8a3acf8d921915a1bd9294c95968aad863509c0a6e93be8773f697913dc796d0",
  "splat/review-next1/gira/index.html": "fb2055eb96e36211935d22c08a48338a67d1481d119cc094a98255e661f654c6",
  "splat/review-next1/guinness-v02/index.html": "f7bae2152cace0cead3d03832fb639b30704c99e6c3c2b9d7e69bc9b5718934b",
  "splat/review-next1/guinness/index.html": "830cc449436b52928c9b350fa3bc373b3896b8c0ba3405f0e4c03415035fb74e",
  "splat/review-next1/sponge/index.html": "3f8aede6fc99cd7312a8ab038cd5d0d371fad01eb51e2444ced96cc6a2758154",
  "splat/source.html": "70c9c9f61a42caeb5dd899ff34d80473a4628705ef5a2075f5ddd55806bd9903",
  "splat/review-next1-source.html": "d838ae0f71df477c7f93cb274ed8d7765cd1eca810ea8b29c3463bf9b7f27b8d",
  "splat/review-next1-source-palette1.html": "acbf3d87841288e1d0aac2094a931a04e7ace4dac073855b483438da1ac0fe2f",
  "splat/build-manifest.json": "040c7b19c98ca8290831bb4913935bb973df7dbbc866cdf08e25fc39a1c21efb",
  "splat/review-next1-build-manifest.json": "c44e47fbfd7da42aaa8eb71310a91861ca85d7b5f42792f6d83f3d85494b0b0f",
  "splat/review-next1-build-manifest-palette1.json": "ffd32fef22433b68c84986899885dfd376dc7eb5e705061ee06a180320b4189e",
  "splat/review-gansett-v10-build-manifest.json": "ac5daaa6bb75bf414248575c3f396384c32b43d9f796580659c883f7ee840268",
  "splat/review-guinness-v02-build-manifest.json": "96e343e7160dc0c4451688529761efb6d47007c987145711211ba2f63c273182"
},normal=["splat/index.html","splat/ball/index.html","splat/cheese/index.html","splat/facej/index.html","splat/gira/index.html","splat/sponge/index.html"],advanced=["splat/review-next1/index.html","splat/review-next1/palette/index.html","splat/review-next1/ball/index.html","splat/review-next1/cheese/index.html","splat/review-next1/facei/index.html","splat/review-next1/facej/index.html","splat/review-next1/facek/index.html","splat/review-next1/gansett-v10/index.html","splat/review-next1/gansett/index.html","splat/review-next1/gira/index.html","splat/review-next1/guinness-v02/index.html","splat/review-next1/guinness/index.html","splat/review-next1/sponge/index.html"],normalToken="style.css?v=84.55.9-sponge1",nextToken="review-next1-test-ui.css?v=review-next1-ui2-brand1",pages=["splat/source.html","splat/review-next1-source.html","splat/review-next1-source-palette1.html"],warning="<p><strong>Black interface review candidate.</strong> This branch is not a public release. The source archives listed below are previous releases, not this candidate. Corresponding source is the <a href=\"https://github.com/canevino/keegan.biz/tree/review-only/splat-black-chrome-dec29/splat\">review branch</a>. Rebuild and verify its matching archive before publication.</p>",manifests=["splat/build-manifest.json","splat/review-next1-build-manifest.json","splat/review-next1-build-manifest-palette1.json","splat/review-gansett-v10-build-manifest.json","splat/review-guinness-v02-build-manifest.json"];
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root)),old=p=>execFileSync('git',['show',base+':'+p],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024}),sha=x=>createHash('sha256').update(x).digest('hex');
for(const [p,v] of Object.entries(pins))if(sha(read(p))!==v)throw Error('Candidate file changed: '+p);
for(const p of normal)if(read(p).toString('utf8').replace(normalToken+'-black1',normalToken)!==old(p))throw Error('Normal route changed beyond cache pin: '+p);
for(const p of advanced)if(read(p).toString('utf8').replace(nextToken+'-black1',nextToken)!==old(p))throw Error('Advanced route changed beyond cache pin: '+p);
for(const p of pages){const s=read(p).toString('utf8');if(s.replace(warning,'')!==old(p)||!s.includes('previous releases, not this candidate'))throw Error('Prior archive label changed: '+p);}
const css=read('splat/review-next1-test-ui.css').toString('utf8'),before=old('splat/review-next1-test-ui.css');
const marker='/* Splat interface colors on black',prior='/* Splat interface colors, mirrored from assets/site.css.';
if(css.slice(0,css.indexOf(marker))!==before.slice(0,before.indexOf(prior))||/chrome-paper|#ece7d7|color-scheme:light/i.test(css))throw Error('Paper or layout source regression');
let checks=0;for(const p of manifests){const m=JSON.parse(read(p)),b=JSON.parse(old(p));if(m.build!==b.build||m.probe.length!==b.probe.length)throw Error('JS build identity changed: '+p);
 for(const k of Object.keys(b))if(k!=='probe'&&k!=='notes'&&JSON.stringify(m[k])!==JSON.stringify(b[k]))throw Error('Unrelated manifest field changed: '+p);
 for(const row of m.probe){const target='splat/'+row.url.split('?')[0];if(sha(read(target))!==row.sha256)throw Error('Manifest probe mismatch: '+p+' '+row.url);checks++;}
}
console.log(JSON.stringify({candidateFiles:Object.keys(pins).length,htmlRoutes:normal.length+advanced.length,manifestProbes:checks,result:'source identity/pins passed; no browser proof, prior ZIP not matching'},null,2));
