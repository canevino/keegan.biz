/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('engine/geometry-kernel.js?v=r5-35a195a294ac','engine/review-next1-room-ab-decoder.js?v=r5-35a195a294ac','engine/sorter.js?v=r5-35a195a294ac');
onmessage=e=>{const m=e.data;try{if(m.type==='load')decode(m.files,m.recovery===true).catch(e=>postMessage({type:'error',error:e.message}));else if(m.type==='sort')sort(m);}catch(e){postMessage({type:'error',error:e.message});}};
