/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Route selector only. The exact existing Advanced renderer is unchanged
// for all other requests. Authorization remains inside the chosen renderer.
const p=new URLSearchParams(location.search);
const explicit=['/splat/review-next1/','/splat/review-next1/index.html'].includes(location.pathname)&&p.has('test')&&p.getAll('testCase').length===1&&p.get('testCase')==='coherent-datamosh'&&p.getAll('coherentMoshStudy').length===1&&p.get('coherentMoshStudy')==='1'&&Array.from(p.keys()).every(k=>['test','testCase','coherentMoshStudy'].includes(k));
if(explicit)await import('./engine/review-next1-coherent-scene.js?v=coherent-advanced-v4');
else await import('./engine/review-next1-scene.js?v=r5-33a77677e85c');
