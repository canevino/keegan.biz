/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('engine/geometry-kernel.js?v=84.54.3','engine/decoder.js?v=84.55.9-sponge1','engine/sorter.js?v=84.54.3');
onmessage=e=>{const m=e.data;try{if(m.type==='load')decode(m.files,m.recovery===true).catch(e=>postMessage({type:'error',error:e.message}));else if(m.type==='sort')sort(m);}catch(e){postMessage({type:'error',error:e.message});}};
