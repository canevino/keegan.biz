import {makeJerseyAtlas,jerseyGrid} from './jersey-atlas.js';
import {numeralChart,TYPES} from './typography.mjs';
const colors=['101f1a','006a44','fdb913','efe7ca','c1272d','7aa579'];
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let q=clamp((t-a)/(b-a));return q*q*(3-2*q)};
function ordered(x,y){return (((x&1)*2+(y&1))*4+((x>>1&1)*2+(y>>1&1))+.5)/16;}
export function countdownPlacement(w,h,time,layout='center'){
 const elapsed=60+time;if(w<h)return {x:(w<=340?.169:.185)*w,y:.050*h};
 if(layout==='left')return {x:.18*w,y:.50*h};
 if(layout==='corner')return {x:.79*w,y:.21*h};
 // Follow negative space around the descending Ball; travel upward first, then inward.
 return {x:w*(.18+.32*smooth(32,43,elapsed)),y:h*(.50-.32*smooth(19,32,elapsed))};
}
export function createNumeralPainter(factory=()=>document.createElement('canvas')){
 let state=null;
 return {draw(w,h,text,fontId,zone='countdown',palette=colors,opt={}){
 const pitch=w<h&&zone==='countdown'?4:Math.max(5,Math.min(12,Math.round(Math.min(w,h)/85))),key=[w,h,pitch,...palette].join(':');
 if(!state||state.key!==key){let canvas=factory();canvas.width=w;canvas.height=h;state={key,canvas,atlas:makeJerseyAtlas(pitch,palette,factory),grid:jerseyGrid(w,h,pitch)};}
 const {canvas,atlas,grid:{cols,rows,nx,ny,placement}}=state,g=canvas.getContext('2d');g.clearRect(0,0,w,h);
 const desktop=w/h>1.2,count=zone==='countdown',t=Number.isFinite(opt.time)?opt.time:-Number(text),layout=opt.layout??'center';let chart=null,chosen=0;
 const maxW=count?(desktop?w*.31:w*.34):w*.82,maxH=count?Math.min(h*.19,w*.30):h*.16;
 for(const n of (w<h&&count?(w<=340?[16]:[18,16]):[22,20,18,16])){let q=numeralChart(text,fontId,n);if(q.width*pitch<=maxW&&q.height*.75*pitch<=maxH){chart=q;chosen=n;break}}
 if(!chart){chart=numeralChart(text,fontId,16);chosen=16;}
 const place=count?countdownPlacement(w,h,t,layout):{x:w*.5,y:desktop?h*.87:h*.10},x0=cols+Math.round((place.x-w/2)/pitch)-Math.floor(chart.width/2),y0=rows+Math.round((place.y-h/2)/(.75*pitch))-Math.floor(chart.height/2);
 let cells=0,accentCells=0,opticalCells=0;const digit=Number(text),last=count&&digit>=1&&digit<=10&&Number.isInteger(digit),role=last&&digit%2===0?3:2,accent=role===2?3:2,age=clamp(t+Math.ceil(-t)),pulse=last?1-smooth(.06,.27,age):0;
 const tile=(X,Y,R)=>{let k=(Y*nx+X)*4;g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+R*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);};
 const alive=(x,y)=>x>=0&&x<chart.width&&y>=0&&y<chart.height&&chart.mask[y*chart.width+x];
 if(count){let outline=new Set();for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(alive(x,y))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let X=x0+x+dx,Y=y0+y+dy;if(X>=1&&X<nx-1&&Y>=1&&Y<ny-1)outline.add(Y*nx+X);}for(const k of [...outline].sort((a,b)=>b-a))tile(k%nx,Math.floor(k/nx),0);}
 // Localized single-second thread highlight. The rest of the scene is untouched.
 const stage=t<-38?'jersey':t<-22?'dither':t<-10?'ASCII':digit<=3?'jersey':digit%2===0?'dither':'ASCII';
 const optic=count?stage==='jersey'?0:stage==='dither'?.22:.16:0;
 for(let y=chart.height-1;y>=0;y--)for(let x=chart.width-1;x>=0;x--)if(alive(x,y)){
  const X=x0+x,Y=y0+y;if(X<1||X>=nx-1||Y<1||Y>=ny-1)throw Error('numeral clipped');
  const interior=alive(x-1,y)&&alive(x+1,y)&&alive(x,y-1)&&alive(x,y+1),edge=!interior,band=x/chart.width*.65+y/chart.height*.35,rank=ordered(x,y),on=last&&pulse>.02&&((edge&&rank<pulse*.65)||(Math.abs(band-(.25+age*2.5))<.16*pulse&&rank<pulse*.9)),r=on?accent:role;tile(X,Y,r);if(on)accentCells++;cells++;
  // Alternate media only within actual glyph interiors. Fixed occupied-cell mask, never an overlay across the scene.
  if(interior&&!on&&rank<optic){const cx=w/2+pitch*(X-cols),cy=h/2+pitch*.75*(Y-rows);g.fillStyle='#'+palette[0];g.globalAlpha=.82;g.fillRect(cx-pitch*.43,cy-pitch*.30,pitch*.86,pitch*.60);g.globalAlpha=1;g.fillStyle='#'+palette[r];if(stage==='dither'){let q=Math.max(1,pitch*.21);g.fillRect(cx-q,cy-q*.7,q,q);g.fillRect(cx+.12*pitch,cy+.03*pitch,q,q);}else{g.font=Math.max(5,Math.round(pitch*.92))+'px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(['+','x','o','#'][(x+y)%4],cx,cy);}opticalCells++;}
 }
 return {canvas,family:TYPES[fontId].family,rows:chosen,cells,role,color:'#'+palette[role],accentCells,opticalCells,stage,layout,pulse,bounds:{x:(x0-cols)*pitch+w/2-pitch,y:(y0-rows)*pitch*.75+h/2-pitch,width:chart.width*pitch+pitch,height:chart.height*.75*pitch+pitch}};
 },reset(){state=null}};
}
// Exact target occupancy for the source-authoritative Ball→year transport.
export const YEAR_PALETTE=Object.freeze(colors.slice());
export function yearTargetCells(w,h,fontId='archivo-black',year=2027,pitchOverride,centerY=.78){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||!Number.isSafeInteger(year)||year<1000||year>9999)throw Error('invalid year target');const pitch=Math.max(4,Math.min(14,Number.isFinite(pitchOverride)?pitchOverride:Math.round(Math.min(w,h)/85))),desktop=w/h>1.2,text=String(year),g=jerseyGrid(w,h,pitch);let chart=null;
 for(const n of [22,20,18,16]){let q=numeralChart(text,fontId,n);if(q.width*pitch<=w*.86&&q.height*.75*pitch<=h*.21){chart=q;break}}if(!chart)throw Error('year target does not fit');const x0=g.cols-Math.floor(chart.width/2),y0=g.rows+Math.round((centerY*h-h/2)/(.75*pitch))-Math.floor(chart.height/2),cells=[];
 for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(chart.mask[y*chart.width+x]){const X=x0+x,Y=y0+y;if(X<1||X>=g.nx-1||Y<1||Y>=g.ny-1)throw Error('year target clipped');const k=(Y*g.nx+X)*4;cells.push({x:w/2+pitch*(X-g.cols),y:h/2+.75*pitch*(Y-g.rows),left:g.placement[k],top:g.placement[k+1],variant:g.placement[k+2],role:2,coverage:1,pitch});}
 return {cells,pitch,bounds:{x:w/2+pitch*(x0-g.cols)-pitch,y:h/2+.75*pitch*(y0-g.rows)-pitch,width:chart.width*pitch+pitch,height:chart.height*.75*pitch+pitch},font:chart.family,year,text,rows:chart.height,palette:YEAR_PALETTE.slice()};
}
