// SPDX-License-Identifier: AGPL-3.0-only
// Keep scan inputs, timing, dimensions and raw inspection witnesses intact.
export function classicRenderer(draw, kind) {
 const url = new URL(globalThis.location?.href || 'http://localhost/');
 if (url.searchParams.get('retro') === '0' || (url.pathname.endsWith('/check.html') && url.searchParams.get('retro')!=='1')) return draw;
 let small, output, sample, paint, failed = false;
 function release() {
  for (const canvas of [small, output]) if (canvas) canvas.width = canvas.height = 1;
  small = output = sample = paint = null;
 }
 function present(image) {
  const {width:w,height:h} = image;
  const tile = Math.max(1,Math.round(h/192));
  if (tile === 1 || !w) return image;
  if (!small) {
   small = document.createElement('canvas');
   output = document.createElement('canvas');
   sample = small.getContext('2d',{willReadFrequently:true});
   paint = output.getContext('2d');
  }
  const cols = Math.ceil(w/tile), rows = Math.ceil(h/tile);
  if (small.width !== cols || small.height !== rows) { small.width=cols; small.height=rows; }
  if (output.width !== w || output.height !== h) { output.width=w; output.height=h; }
  sample.globalCompositeOperation = 'copy';
  sample.drawImage(image,0,0,cols,rows);
  const frame = sample.getImageData(0,0,cols,rows), pixels = frame.data;
  for (let y=0,i=0;y<rows;y++) for (let x=0;x<cols;x++,i+=4) {
   const threshold = .5 + .55*((2*((x^y)&1)+(y&1)+.5)/4-.5);
   for (let k=i;k<i+3;k++) pixels[k]=Math.floor(pixels[k]*12/255+threshold)*255/12;
  }
  sample.putImageData(frame,0,0);
  paint.globalCompositeOperation = 'copy';
  paint.imageSmoothingEnabled = false;
  paint.drawImage(small,0,0,w,h);
  return output;
 }
 // Forward live quality, culling and composition diagnostics to the owner.
 return new Proxy(draw,{
  get(target,key) {
   if (key === 'dispose') return () => { release(); target.dispose?.(); };
   return target[key];
  },
  apply(target,self,args) {
   const image = Reflect.apply(target,self,args);
   // Cropped ball masks are used for cell occupancy, not display.
   if (!image || failed || (kind==='scan' && args[7]) ||
       (kind==='study' && (args[4]?.studyOptics===false || args[4]?.sourceInspection))) return image;
   try {
    const result = present(image);
    if (target.studyPresentation?.canvas === image)
     target.studyPresentation = {...target.studyPresentation,canvas:result};
    return result;
   } catch (error) {
    failed=true; release(); console.warn('Using original scan presentation',error); return image;
   }
  }
 });
}
