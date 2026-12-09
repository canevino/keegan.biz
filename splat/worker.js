/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
importScripts('engine/decoder.js?v=81.7r1fix','engine/sorter.js?v=81.7r1fix');
onmessage=e=>{const m=e.data;try{if(m.type==='load')decode(m.files).catch(e=>postMessage({type:'error',error:e.message}));else if(m.type==='sort')sort(m);}catch(e){postMessage({type:'error',error:e.message});}};
