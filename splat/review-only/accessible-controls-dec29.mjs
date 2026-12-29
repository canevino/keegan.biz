/*
Splat accessibility review (source-only, 2026-12-29)
BASE e320e5fa8f00165aea0fa0af89fb8b5f409bb389. Do not execute this in the browser.
This module prepares proposed source in memory only; no writes, no live deploy, no gate/renderer change.
Observed on exact base:
- /splat normal HTML 0d46b25bf7b1e5552b55b8d6c875d308b3af4ecb: music/watch available,
  no visible Tracks or Capture header; legacy normal markup still uppercase SPLAT and compact buttons.
  Do NOT replace this file: normal/canonical redirect + existing manifest depend on exact bytes.
- /splat/review-next1/index.html a87ca53b52427e95a133ef1e122a725db3cfca70:
  object/effect first is already the right model; existing wrapped labels and 44px Test controls
  are good. But test current/progress are inside a closed Guided details during simple mode,
  watch automatically is buried under Advanced, initial room comparison links are prepended
  by engine line 1474 before the header, making seven secondary links first in keyboard order.
- Shared next1 UI CSS 847828180339ee87cef628bd0b228262ced83d36; base Review7 CSS
  dd35f78526ebce5287505229866b9644c34b4b63 has 11px footer controls, 3px default
  button padding and small Music controls versus 44px test-only CSS. This candidate scopes
  larger targets to chrome, no changes to stages or canvas. Focus outline already exists.
- Engine 221bc030cefcd1dc743a7e866d7b6df69b5f433c lines 253–280: close/Escape 
  and panel-to-panel focus logic exists. Opening directly via user toggle leaves focus on footer,
  requiring keyboard travel; new explicit opener focuses existing close button, not a modal trap.
  Auto-open from loading remains unchanged.
- Engine respects reduced-motion in existing rendering. Do not claim all visual flash risks are 
  closed; browser test required. Current guidance and runtime controls retained.
- User mental model: choose scene/object, one effect, see current state, leave to automatic.
  Guided tests second, specialized room comparisons/calibration/metrics under Advanced.
  Music: watch without audio, choose audio files, then shared/live audio; advanced analysis retained.
  Effects: intensity/camera/color controls; mixer under separate details. Avoid gratuitous labels/rules.
- Keep native input/select and wrapped labels. Loading progress gets a name. Test progress changes
  every 250ms (engine line 1605); don't broadcast continuous counters, retain polite current
  test changes and separately existing status hint. Screen readers can read visible progress normally.
- Candidate changes canonical Advanced HTML and shared engine/CSS text only, not files themselves.
  Before actual integration, reconcile all route-specific HTML copies (normal root and legacy
  remain exact; ball, cheese, face I/J/K, Gira, Gansett, Guinness, cleaned can tests, sponge, palette);
  check each manifest probe and exact user-selected scene. Rebuild official package/archive,
  source credits/evidence and cache IDs in lockstep, retain exact previous published rollback.
  Validate main rebase with branch conflict check. Do not publish this review-only path as a live route.
- Acceptance: native keyboard and mobile 320/375/768, no overflow/footer occlusion; tab selects
  directly from opened panel; Escape returns to trigger; test current and watch visible without
  opening advanced; every simple choice still selects object/effect; guided Next/Replay unaffected;
  audio source/play/pause/normal room/media/can routes unchanged; reduced motion and test background
  availability unchanged. Native visual checks not run. Source checks 7 and panel mocks 6 passed.
*/
import {createHash} from 'node:crypto';
export const pins={html:'a87ca53b52427e95a133ef1e122a725db3cfca70',css:'847828180339ee87cef628bd0b228262ced83d36',engine:'221bc030cefcd1dc743a7e866d7b6df69b5f433c'};
export const rules={
  "html": [
    [
      "<progress id=\"progress\" max=\"100\" value=\"0\">",
      "<progress id=\"progress\" aria-label=\"Loading progress\" max=\"100\" value=\"0\">"
    ],
    [
      "<h1>SPLAT</h1>",
      "<h1>Music</h1>"
    ],
    [
      "<h1>VISUALS</h1>",
      "<h1>Effects</h1>"
    ],
    [
      "    <button id=\"testExit\" type=\"button\">Watch automatically</button>\n",
      ""
    ],
    [
      "  <p id=\"testCurrent\" aria-live=\"polite\"></p>\n",
      ""
    ],
    [
      "  <p id=\"testProgress\" role=\"status\">Preparing</p>\n",
      ""
    ],
    [
      "  <details id=\"testGuided\"><summary>Guided tests</summary>",
      "  <p id=\"testCurrent\" aria-live=\"polite\"></p>\n  <p id=\"testProgress\" aria-live=\"off\">Preparing</p>\n  <button id=\"testExit\" type=\"button\">Watch automatically</button>\n  <details id=\"testGuided\"><summary>Guided tests</summary>"
    ],
    [
      "    <button id=\"editVisuals\" type=\"button\">Edit effects</button>",
      "    <button id=\"editVisuals\" type=\"button\">Edit effects</button>\n    <details id=\"testRoomComparisons\" hidden><summary>Room comparisons</summary></details>"
    ]
  ],
  "engine": [
    [
      "$('musicToggle').onclick=()=>panel($('musicPanel').hidden?'music':null);if(test){$('testToggle').onclick=()=>panel($('testPanel').hidden?'test':null);}",
      "function panelFromControl(name){const opening=$(name+'Panel').hidden;panel(opening?name:null);if(opening&&!$(name+'Panel').hidden)$(name+'Panel').querySelector('[data-close]')?.focus({preventScroll:true});}\n$('musicToggle').onclick=()=>panelFromControl('music');if(test){$('testToggle').onclick=()=>panelFromControl('test');}"
    ],
    [
      "$('connectMusic').onclick=()=>panel('music');",
      "$('connectMusic').onclick=()=>{panel('music');$('musicPanel').querySelector('[data-close]')?.focus({preventScroll:true});};"
    ],
    [
      "$('effectsToggle').onclick=()=>panel($('effectsPanel').hidden?'effects':null);",
      "$('effectsToggle').onclick=()=>panelFromControl('effects');"
    ],
    [
      "$('testPanel').prepend(box);",
      "const comparison=$('testRoomComparisons');if(comparison){comparison.hidden=false;comparison.append(box);}else $('testPanel').prepend(box);"
    ]
  ],
  "cssAppend": "\n/* Review-only accessibility candidate: existing scene and filmstrip untouched. */\n:is(footer nav,#musicPanel,#effectsPanel,#testPanel,#sourceGate,#loading) button:not([hidden]),\n:is(#musicPanel,#effectsPanel,#testPanel) :is(summary,select,.filelabel,.check){min-height:44px}\n:is(footer nav,#musicPanel,#effectsPanel,#testPanel,#sourceGate,#loading) button:not([hidden]){padding-block:8px;min-width:44px;touch-action:manipulation}\n:is(#musicPanel,#effectsPanel,#testPanel) :is(summary,.filelabel){padding-block:12px}\n:is(#musicPanel,#effectsPanel,#testPanel) :is(select,.check){font-size:16px}\n:is(#musicPanel,#effectsPanel,#testPanel) input[type=checkbox]{width:20px;height:20px;flex:none}\n:is(#musicPanel,#effectsPanel,#testPanel) .panelhead button{min-width:44px;padding-inline:4px}\n#musicPanel .filelabel{border-bottom:0}\n#musicPanel #activeSource{white-space:normal;overflow-wrap:anywhere}\n#testPanel #testExit:not([hidden]){color:var(--chrome-green);font-weight:600;text-align:left;width:100%;margin-block:4px 8px}\n#testPanel #testProgress{font-size:12px;overflow-wrap:anywhere;margin:4px 0 10px}\n#testRoomComparisons a{display:block;min-height:44px;padding-block:10px;text-decoration:underline;text-decoration-color:currentColor;overflow-wrap:anywhere}\n#testRoomComparisons a:focus-visible{outline:2px solid var(--chrome-green);outline-offset:2px}\n:is(#musicPanel,#effectsPanel,#testPanel) summary:focus-visible{outline:2px solid var(--chrome-green);outline-offset:2px}\n:is(#musicPanel,#effectsPanel,#testPanel) input[type=range]{min-height:24px}\n@media(max-width:720px){footer nav{gap:4px;max-width:100%}footer nav button{padding-inline:8px}#musicPanel,#effectsPanel{max-width:100%;overflow-x:hidden}#sourceGate button{margin-left:0;padding-inline:8px}}\n@media(prefers-reduced-motion:reduce){:is(#musicPanel,#effectsPanel,#testPanel,footer nav) *{scroll-behavior:auto}}\n"
};
function blob(s){const b=Buffer.from(s,'utf8');return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')}
function exact(s,pairs){return pairs.reduce((t,[a,b])=>{if(t.split(a).length!==2)throw Error('Missing or ambiguous source match: '+a.slice(0,90));return t.replace(a,b)},s)}
export function prepare({html,css,engine}) {
  for(const [k,v] of Object.entries({html,css,engine}))if(blob(v)!==pins[k])throw Error('Source identity mismatch: '+k);
  const h=exact(html,rules.html),c=css+rules.cssAppend,e=exact(engine,rules.engine);
  const ids=s=>Array.from(s.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  if(!ids(html).every(x=>ids(h).filter(y=>x===y).length===1)||ids(h).length!==ids(html).length+1) throw Error('Control IDs changed');
  if(!(h.indexOf('id="testExit"')<h.indexOf('id="testGuided"')&&h.indexOf('id="testProgress"')<h.indexOf('id="testGuided"')&&h.indexOf('id="testRoomComparisons"')>h.indexOf('id="testAdvanced"'))) throw Error('Incorrect test control order');
  return {html:h,css:c,engine:e};
}
