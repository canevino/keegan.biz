// SPDX-License-Identifier: AGPL-3.0-only
// GitHub Pages serves static HTML. Keep the full player and all asset paths
// in sync by running node tools/build-nye.mjs after editing index.html.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const style=`#festivalControls[hidden]{display:none!important}
#festivalControls{position:fixed;z-index:99999;bottom:max(12px,env(safe-area-inset-bottom));right:12px;display:flex;align-items:center;flex-wrap:wrap;gap:12px;background:#10101adc;color:#f7dfac;padding:8px 14px;max-width:94vw;font:14px Arial,sans-serif}
#festivalControls button{font:inherit;color:inherit;background:none;border:none;padding:6px;cursor:pointer}
#festivalMessage:empty{display:none}
body.festival-playing>:is(header,footer,aside,#notice,#loading,#sourceGate){visibility:hidden!important}
body.festival-playing #stage{pointer-events:none}
body.festival-playing #compatibleControls{display:none!important}
#compatibleControls{flex-wrap:wrap;max-width:calc(100% - 32px);gap:10px 16px}
#nyeTiming{font-size:13px;line-height:1.45}
#nyeTiming:empty{display:none}
#compatibleControls #nyeTiming{flex-basis:100%}
#musicPanel #nyeTiming{margin-bottom:10px}
#nyeHint{display:none}
body:has(#sourceGate:not([hidden])) #nyeTiming:not(:empty)+#nyeHint{display:block;margin:0 0 10px}
#musicPanel #rehearse{margin:4px 0 10px}
`;
const controls=`<div id="festivalControls" hidden><button id="festivalMessage"></button><button id="skipToYear">Midnight</button><button id="festivalMute">Mute</button><button id="festivalExit">Return to Splat</button></div>`;
const actions=`<button type="button" id="rehearse" class="primary-action" disabled>Play NYE show now</button>
  <div id="nyeTiming" role="status"></div>
  <p class="note" id="nyeHint">For the live countdown, start Splat with or without audio and keep this tab visible.</p>`;

export function renderNyePage(){
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 return html
  .replace('<meta charset="utf-8">','$&<base href="/splat/">')
  .replace('<title>splat |','<title>Splat NYE |')
  .replace('</style>',style+'$&')
  .replace('<header>',controls+'\n$&')
  .replace('<h1>SPLAT</h1>','<h1>SPLAT / NYE</h1>')
  .replace('<button id="watchOnly">',actions+'\n  $&')
  .replaceAll('href="?safe=1"','href="/splat/nye/?safe=1"');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 writeFileSync(new URL('../nye/index.html',import.meta.url),renderNyePage());
}
