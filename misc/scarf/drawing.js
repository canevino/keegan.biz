/* Scarf editable body grid. All dimensions count whole stitches; no image generation or upload. */
export function seedBody(width,height,sample){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>772||height>84||typeof sample!=='function')throw Error('invalid grid');
 const data=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data[y*width+x]=Math.max(0,Math.min(4,Math.trunc(sample(x,y))||0));
 return {width,height,data};
}
export function bodyCell(grid,x,y,width,count){
 const sx=x+Math.floor((grid.width-width)/2);
 if(sx<0||sx>=grid.width||y<0||y>=grid.height)return 0;
 return Math.min(count-1,grid.data[y*grid.width+sx]);
}
export function clearBody(grid){grid.data.fill(0);return grid;}
export function brushRows(grid,p,size=1){
 if(![1,3,5,7].includes(size))throw Error('invalid brush size');
 const r=(size-1)/2,rows=[];
 for(let y=Math.max(0,p.y-r);y<=Math.min(grid.height-1,p.y+r);y++){
  const span=Math.floor(Math.sqrt(r*r-(y-p.y)**2));
  rows.push({y,left:Math.max(0,p.x-span),right:Math.min(grid.width-1,p.x+span)});
 }
 return rows;
}
export function drawLine(grid,a,b,ink,size=1){
 if(!Number.isInteger(ink)||ink<0||ink>4)throw Error('invalid yarn');
 const inside=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<grid.width&&p.y>=0&&p.y<grid.height;
 if(!inside(a)||!inside(b))return false;
 let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx+dy;
 while(true){for(const row of brushRows(grid,{x,y},size))grid.data.fill(ink,row.y*grid.width+row.left,row.y*grid.width+row.right+1);if(x===b.x&&y===b.y)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
 return true;
}
export function gridPoint(rect,width,height,clientX,clientY){
 if(rect.width<=0||rect.height<=0)return null;
 const x=Math.floor((clientX-rect.left)*width/rect.width),y=Math.floor((clientY-rect.top)*height/rect.height);
 return x>=0&&x<width&&y>=0&&y<height?{x,y}:null;
}

// A full-fabric paint layer is centered on the largest supported stitch grid.
// -1 leaves the composed design alone; 0..4 explicitly replaces a cell.
export function createFabricPaint(width=772,height=84){
 const data=new Int8Array(width*height);data.fill(-1);
 return {width,height,data};
}
export function fabricPaintIndex(paint,x,y,width){
 const sx=x+Math.floor((paint.width-width)/2);
 return sx>=0&&sx<paint.width&&y>=0&&y<paint.height?y*paint.width+sx:-1;
}
export function fabricPaintCell(paint,x,y,width,count){
 if(!paint)return -1;
 const i=fabricPaintIndex(paint,x,y,width);
 return i<0||paint.data[i]<0?-1:Math.min(count-1,paint.data[i]);
}
export function applyFabricPaint(chart,paint,width,height,count){
 if(!paint)return chart;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const k=fabricPaintCell(paint,x,y,width,count);
  if(k>=0)chart[y*width+x]=k;
 }
 return chart;
}
export function commitFabricPaint(paint,draft,origin){
 if(!draft||!origin||draft.width!==origin.width||draft.height!==origin.height)return paint;
 for(let y=0;y<draft.height;y++)for(let x=0;x<draft.width;x++){
  const i=y*draft.width+x;
  if(draft.data[i]!==origin.data[i]){
   const j=fabricPaintIndex(paint,x,y,draft.width);
   if(j>=0)paint.data[j]=draft.data[i];
  }
 }
 return paint;
}
