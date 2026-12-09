/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Foreground clocks share elapsed time; bounded integration prevents large camera jumps.
export function frameSteps(elapsed){const seconds=Math.max(0,Number.isFinite(elapsed)?elapsed:0)/1000;const step=Math.min(seconds,.20);return {camera:step,composition:step};}
// Apply after musical modulation. All effects remain selectable in manual mode.
export function limitAutomaticEffects(values,frameMs,opening=false){
 const caps=opening?{0:.28,11:.35,15:.38,16:.38,17:.42,26:.35,27:.35,35:.20,38:.55}:{0:.75,11:.70,15:.75,16:.65,17:.80,26:.70,27:.70,35:.48,38:.85};
 for(const [k,v] of Object.entries(caps))values[k]=Math.min(values[k],v);
 // Avoid stacked image-collapse treatments wiping out detail in automatic mode.
 const suppressors=[[0,.6],[11,1],[15,.45],[26,.45],[27,.55],[35,1],[38,.4]];
 const collapse=suppressors.reduce((sum,[k,c])=>sum+values[k]*c,0),collapseCap=opening?.64:1.05;
 if(collapse>collapseCap)for(const [k] of suppressors)values[k]*=collapseCap/collapse;
 const expensive=[[7,.5],[8,.7],[14,.6],[17,1.4],[18,1.5],[22,.5],[26,.6],[29,.5],[34,.4],[42,.5]];
 const cap=2.5-1.25*Math.max(0,Math.min(1,(frameMs-26)/22))-.40*Math.max(0,Math.min(1,(frameMs-48)/22));
 const sum=expensive.reduce((n,[k,c])=>n+values[k]*c,0);if(sum>cap)for(const [k] of expensive)values[k]*=cap/sum;
 return values;
}
