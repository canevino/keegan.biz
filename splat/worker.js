/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('engine/decoder.js?v=82.3a','engine/sorter.js?v=82.3a');
onmessage=e=>{const m=e.data;try{if(m.type==='load')decode(m.files).catch(e=>postMessage({type:'error',error:e.message}));else if(m.type==='sort')sort(m);}catch(e){postMessage({type:'error',error:e.message});}};
