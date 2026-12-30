/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Route selector only. The exact existing Advanced renderer is unchanged
// for all other requests. Authorization remains inside the chosen renderer.
const p=new URLSearchParams(location.search);
const explicit=['/splat/review-next1/','/splat/review-next1/index.html'].includes(location.pathname)&&p.has('test')&&p.getAll('testCase').length===1&&p.get('testCase')==='coherent-datamosh'&&p.getAll('coherentMoshStudy').length===1&&p.get('coherentMoshStudy')==='1'&&Array.from(p.keys()).every(k=>['test','testCase','coherentMoshStudy'].includes(k));
const nyeExplicit=['/splat/review-next1/','/splat/review-next1/index.html'].includes(location.pathname)&&p.getAll('test').length===1&&p.getAll('roomStudy').length===1&&p.get('roomStudy')==='v39'&&p.getAll('roomSignal').length===1&&['nyeChairArc','nyeChairCountdown'].includes(p.get('roomSignal'))&&p.getAll('budget').length===1&&['260000','550000','700000','1200000'].includes(p.get('budget'))&&p.getAll('face').length===1&&p.get('face')==='j'&&Array.from(p.keys()).every(k=>['test','roomStudy','roomSignal','budget','face'].includes(k));
if(nyeExplicit)await import('./engine/review-next1-nye-v5-scene.js?v=r5-c192223b8490');
else if(explicit)await import('./engine/review-next1-coherent-scene.js?v=r5-c192223b8490');
else await import('./engine/review-next1-scene.js?v=r5-c192223b8490');
