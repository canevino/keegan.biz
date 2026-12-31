import {makeJerseyAtlas,jerseyGrid} from '../nye-preview/jersey-atlas.js';
import {numeralChart,TYPES} from '../nye-preview/typography.mjs';
const colors=['101f1a','006a44','fdb913','efe7ca','c1272d','7aa579'];
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let q=clamp((t-a)/(b-a));return q*q*(3-2*q)};
function ordered(x,y){return (((x&1)*2+(y&1))*4+((x>>1&1)*2+(y>>1&1))+.5)/16;}
// Fixed top-center alignment; Ball projection may constrain only local glyph scale, never lateral placement.
export function countdownPlacement(w,h,time,layout='center'){return {x:w*.5,y:Math.max(5,Math.round(h*.024))};}
export function countdownFit(w,h,time,ball){
 const top=Math.max(5,Math.round(h*.024)),projected=ball&&Number.isFinite(ball.x+ball.y+ball.r)&&ball.r>0?ball:{x:w*.5,y:h*(.203+.439*smooth(-60,0,time)),r:h*.123};
 const available=Math.max(1,Math.floor(projected.y-projected.r-11-top)),maxH=Math.min(h*(.204+.052*smooth(-15,-1,time)),available),natural=Math.max(4,Math.min(16,Math.round(Math.min(w,h)/85)+Math.floor(4*smooth(-17,-1,time))));return {top,maxH,natural,available};
}
export function createNumeralPainter(factory=()=>document.createElement('canvas')){
 let state=null;
 return {draw(w,h,text,fontId,zone='countdown',palette=colors,opt={}){
 const t0=Number.isFinite(opt.time)?opt.time:-Number(text),countZone=zone==='countdown',fit=countZone?countdownFit(w,h,t0,opt.ball):null,pitch=countZone?Math.max(3,Math.min(16,Math.floor(Math.min(w/54,h/66)))):Math.max(5,Math.min(12,Math.round(Math.min(w,h)/85))),key=[w,h,pitch,...palette].join(':');
 if(!state||state.key!==key){let canvas=factory();canvas.width=w;canvas.height=h;state={key,canvas,scaled:factory(),atlas:makeJerseyAtlas(pitch,palette,factory),grid:jerseyGrid(w,h,pitch)};}
 const {canvas,atlas,grid:{cols,rows,nx,ny,placement}}=state,g=canvas.getContext('2d');g.clearRect(0,0,w,h);
 const desktop=w/h>1.2,count=zone==='countdown',t=Number.isFinite(opt.time)?opt.time:-Number(text),layout=opt.layout??'center';let chart=null,chosen=0;
 const maxW=count?(desktop?w*(.31+.07*smooth(-17,-1,t)):w*.34):w*.82,maxH=count?fit.maxH:h*.16;
 for(const n of (count?[22]:[22,20,18,16])){let q=numeralChart(text,fontId,n);if(count||(q.width+3)*pitch<=maxW&&(q.height*.75+3)*pitch<=maxH){chart=q;chosen=n;break}}
 if(!chart){chart=numeralChart(text,fontId,16);chosen=16;}
 const place=count?{x:w*.5,y:h*.5}:{x:w*.5,y:desktop?h*.87:h*.10},x0=cols+Math.round((place.x-w/2)/pitch)-Math.floor(chart.width/2),y0=rows+Math.round((place.y-h/2)/(.75*pitch))-Math.floor(chart.height/2);
 let cells=0,accentCells=0,opticalCells=0;const digit=Number(text),last=count&&digit>=1&&digit<=10&&Number.isInteger(digit),role=2,accent=role===2?3:2,age=clamp(t+Math.ceil(-t)),pulse=last?1-smooth(.035,.48,age):0;
 const tile=(X,Y,R)=>{let k=(Y*nx+X)*4;g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+R*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);};
 const alive=(x,y)=>x>=0&&x<chart.width&&y>=0&&y<chart.height&&chart.mask[y*chart.width+x];
 if(count){let outline=new Set();for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(alive(x,y))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(Math.abs(dx)+Math.abs(dy)>1)continue;let X=x0+x+dx,Y=y0+y+dy;if(X>=1&&X<nx-1&&Y>=1&&Y<ny-1)outline.add(Y*nx+X);}for(const k of [...outline].sort((a,b)=>b-a))tile(k%nx,Math.floor(k/nx),0);}
 // Localized single-second thread highlight. The rest of the scene is untouched.
 const stage=t<-38?'jersey':t<-22?'dither':t<-10?'ASCII':'jersey';
 const optic=count?stage==='jersey'?0:stage==='dither'?.35:.26:0;
 for(let y=chart.height-1;y>=0;y--)for(let x=chart.width-1;x>=0;x--)if(alive(x,y)){
  const X=x0+x,Y=y0+y;if(X<1||X>=nx-1||Y<1||Y>=ny-1)throw Error('numeral clipped');
  const interior=alive(x-1,y)&&alive(x+1,y)&&alive(x,y-1)&&alive(x,y+1),edge=!interior,band=x/chart.width*.65+y/chart.height*.35,rank=ordered(x,y),on=last&&pulse>.02&&((edge&&rank<pulse*.65)||(Math.abs(band-(.25+age*2.5))<.16*pulse&&rank<pulse*.9)),r=on?accent:role;tile(X,Y,r);if(on)accentCells++;cells++;
  // Alternate media only within actual glyph interiors. Fixed occupied-cell mask, never an overlay across the scene.
  if(interior&&!on&&rank<optic){const cx=w/2+pitch*(X-cols),cy=h/2+pitch*.75*(Y-rows);g.fillStyle='#'+palette[0];g.globalAlpha=.82;g.fillRect(cx-pitch*.43,cy-pitch*.30,pitch*.86,pitch*.60);g.globalAlpha=1;g.fillStyle='#'+palette[r];if(stage==='dither'){let q=Math.max(1,pitch*.21);g.fillRect(cx-q,cy-q*.7,q,q);g.fillRect(cx+.12*pitch,cy+.03*pitch,q,q);}else{g.font=Math.max(5,Math.round(pitch*.92))+'px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(['+','x','o','#'][(x+y)%4],cx,cy);}opticalCells++;}
 }
 let output=canvas,bounds={x:(x0-cols)*pitch+w/2-pitch*2-2,y:(y0-rows)*pitch*.75+h/2-pitch*2-2,width:(chart.width+4)*pitch+4,height:(chart.height*.75+4)*pitch+4},scale=1;
 // Compose only this actual outlined glyph crop into the fixed top-center band; no room/ball pixels are sampled.
 if(count){const cropX=Math.max(0,Math.floor(bounds.x)),cropY=Math.max(0,Math.floor(bounds.y)),cropW=Math.min(w-cropX,Math.ceil(bounds.width+1)),cropH=Math.min(h-cropY,Math.ceil(bounds.height+1)),out=state.scaled;if(out.width!==w||out.height!==h){out.width=w;out.height=h;}const q=out.getContext('2d');q.clearRect(0,0,w,h);scale=Math.min(maxW/cropW,fit.maxH/cropH);const W=cropW*scale,H=cropH*scale,X=(w-W)/2,Y=fit.top;q.imageSmoothingEnabled=true;q.imageSmoothingQuality="high";q.drawImage(canvas,cropX,cropY,cropW,cropH,X,Y,W,H);bounds={x:X,y:Y,width:W,height:H};output=out;}
 return {canvas:output,family:TYPES[fontId].family,rows:chosen,cells,role,color:'#'+palette[role],accentCells,opticalCells,stage,layout:'top-center',pulse,bounds,scale};
 },reset(){state=null}};
}
// Exact target occupancy for the source-authoritative Ball→year transport.
export const YEAR_PALETTE=Object.freeze(colors.slice());
export function yearTargetCells(w,h,fontId='archivo-black',year=2027,pitchOverride,centerY=.78,wide=false){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||!Number.isSafeInteger(year)||year<1000||year>9999)throw Error('invalid year target');const pitch=Math.max(4,Math.min(wide?22:14,Number.isFinite(pitchOverride)?pitchOverride:Math.round(Math.min(w,h)/85))),desktop=w/h>1.2,text=String(year),g=jerseyGrid(w,h,pitch);let chart=null;
 for(const n of [22,20,18,16]){let q=numeralChart(text,fontId,n);if(q.width*pitch<=w*(wide?.92:.86)&&q.height*.75*pitch<=h*(wide?.39:.31)){chart=q;break}}if(!chart)throw Error('year target does not fit');const x0=g.cols-Math.floor(chart.width/2),y0=g.rows+Math.round((centerY*h-h/2)/(.75*pitch))-Math.floor(chart.height/2),cells=[];
 for(let y=0;y<chart.height;y++)for(let x=0;x<chart.width;x++)if(chart.mask[y*chart.width+x]){const X=x0+x,Y=y0+y;if(X<1||X>=g.nx-1||Y<1||Y>=g.ny-1)throw Error('year target clipped');const k=(Y*g.nx+X)*4;cells.push({x:w/2+pitch*(X-g.cols),y:h/2+.75*pitch*(Y-g.rows),left:g.placement[k],top:g.placement[k+1],variant:g.placement[k+2],role:2,coverage:1,pitch});}
 return {cells,pitch,bounds:{x:w/2+pitch*(x0-g.cols)-pitch,y:h/2+.75*pitch*(y0-g.rows)-pitch,width:chart.width*pitch+pitch,height:chart.height*.75*pitch+pitch},font:chart.family,year,text,rows:chart.height,palette:YEAR_PALETTE.slice()};
}
