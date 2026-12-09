/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Composition follows foreground elapsed time; camera integration remains bounded.
export function frameSteps(elapsed){const seconds=Math.max(0,Number.isFinite(elapsed)?elapsed:0)/1000;return {camera:Math.min(seconds,.075),composition:Math.min(seconds,.5)};}
// Soft caps only in automatic mode. Manual effect controls remain unrestricted.
export function limitAutomaticEffects(values,frameMs){values[35]=Math.min(values[35],.42);const expensive=[17,18,26,29];const cap=frameMs>65?1.0:frameMs>40?1.45:2.2;const sum=expensive.reduce((n,k)=>n+values[k],0);if(sum>cap)for(const k of expensive)values[k]*=cap/sum;return values;}
