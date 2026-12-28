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
export function drawLine(grid,a,b,ink){
 if(!Number.isInteger(ink)||ink<0||ink>4)throw Error('invalid yarn');
 const inside=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<grid.width&&p.y>=0&&p.y<grid.height;
 if(!inside(a)||!inside(b))return false;
 let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx+dy;
 while(true){grid.data[y*grid.width+x]=ink;if(x===b.x&&y===b.y)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
 return true;
}
export function gridPoint(rect,width,height,clientX,clientY){
 if(rect.width<=0||rect.height<=0)return null;
 const x=Math.floor((clientX-rect.left)*width/rect.width),y=Math.floor((clientY-rect.top)*height/rect.height);
 return x>=0&&x<width&&y>=0&&y<height?{x,y}:null;
}
