/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('engine/geometry-kernel.js?v=84.54.3','engine/review-next1-room-ab-decoder.js?v=84.55.14-ink1-review-next1-ui2-knit2-auto1-mix10-room1','engine/sorter.js?v=84.54.3');
importScripts('engine/review-next1-download.js?v=84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1');
fetchGeometry=createGeometryDownload();
onmessage=e=>{const m=e.data;try{if(m.type==='load')decode(m.files,m.recovery===true).catch(e=>postMessage({type:'error',error:e.message}));else if(m.type==='sort')sort(m);}catch(e){postMessage({type:'error',error:e.message});}};
