/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('musical-events.js?v=82.3');
onmessage=e=>{const {rows,generation}=e.data;try{postMessage({generation,model:SplatMusicalEvents.grid(rows),layers:SplatMusicalEvents.layers(rows)});}catch(err){postMessage({generation,error:String(err)});}};
