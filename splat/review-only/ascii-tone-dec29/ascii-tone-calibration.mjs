/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Review-only ASCII source reconstruction from measured glyph opacity, no external assets.
export const COLS=20, ROWS=8, TILE=40, LEVELS=16;
const finiteUnit=x=>Number.isFinite(x)&&x>=0&&x<=1;
export function measureAsciiAtlasCoverage(rgba,width,height){
 if(width!==COLS*TILE||height!==ROWS*TILE||!(rgba instanceof Uint8Array||rgba instanceof Uint8ClampedArray)||rgba.length!==width*height*4)return null;
 const rows=[];
 for(let row=0;row<ROWS;row++){
  const levels=[];
  for(let col=0;col<LEVELS;col++){
   let sum=0;
   for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++)sum+=rgba[((row*TILE+y)*width+col*TILE+x)*4+3];
   levels.push(sum/(255*TILE*TILE));
  }
  // A missing/flat glyph font is not a usable calibration; retain the previous renderer for that row.
  rows.push(validRow(levels)?new Float32Array(levels):null);
 }
 return rows;
}
export function validRow(row){
 return !!row&&(Array.isArray(row)||row instanceof Float32Array)&&row.length===LEVELS&&Array.from(row).every(finiteUnit)
  &&Math.max(...row)>=.03&&Math.min(...row)<=.005;
}
export function selectCalibratedGlyph(row,peak){
 if(!validRow(row)||!finiteUnit(peak))return -1;
 const target=peak*Math.max(...row);
 let pick=0,diff=2;
 for(let i=0;i<LEVELS;i++){const e=Math.abs(row[i]-target);if(e<diff){pick=i;diff=e;}}
 return pick;
}
export function reconstructInk(rgb,alpha,localRgb,localAlpha){
 const validRgb=a=>Array.isArray(a)&&a.length===3&&a.every(finiteUnit);
 if(!Array.isArray(rgb)||rgb.length!==3||rgb.some(v=>!Number.isFinite(v)||v<0||v>9)||!validRgb(localRgb)||!Number.isFinite(alpha)||alpha<0||alpha>9||!finiteUnit(localAlpha))return null;
 const denom=alpha>.0001?alpha:localAlpha;
 const values=alpha>.0001?rgb:localRgb;
 const color=denom>.0001?values.map(v=>Math.min(1,v/denom)):[0,0,0];
 const peak=Math.max(...color);
 return {color,peak,hue:peak>.0001?color.map(v=>v/peak):[0,0,0]};
}
