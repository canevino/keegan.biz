import { createPatterns, categories, labelFor } from '/misc/stitch-patterns.js';
import { wadaPalettes } from '/splat/engine/wada.js';
import { SIDE, point, stroke, sampler } from '/misc/stitch-drawing.js';

(() => {
  const launcher = document.getElementById('knit');
  const home = launcher.closest('.home');
  const panel = document.getElementById('knit-panel');
  const close = panel.querySelector('button');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const control = name => document.getElementById('knit-' + name);
  const play = control('play');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, abs, floor } = Math;
  const designs=createPatterns(()=>moving);
  const pattern = control('pattern'), palette = control('palette');
  pattern.replaceChildren();
  for (const [label,keys] of Object.entries(categories)) {
    const group=document.createElement('optgroup');
    group.label=label;
    for (const key of keys) group.append(new Option(labelFor(key),key));
    pattern.append(group);
  }
  pattern.value = 'fair isle';
  const channels = hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16));
  const brightness = hex => {
    const [r,g,b] = channels(hex);
    return .299*r + .587*g + .114*b;
  };
  // Descriptive English labels are ours. Keep the catalog number and
  // unmodified swatches from Splat's licensed Wada module.
  function colorName(hex) {
    const [r,g,b] = channels(hex);
    const hi=Math.max(r,g,b), lo=Math.min(r,g,b), d=hi-lo;
    if (d<26) return hi<55?'ink':hi<120?'slate':hi<190?'ash':hi<235?'pearl':'chalk';
    const h = ((hi===r ? (g-b)/d : hi===g ? 2+(b-r)/d : 4+(r-g)/d)+6)%6;
    const names = hi<130 ? 'oxblood rust umber olive moss pine spruce teal navy midnight violet aubergine'.split(' ')
      : lo>140 ? 'rose apricot cream straw lime mint seafoam sky ice lilac mauve blush'.split(' ')
      : 'scarlet amber gold leaf fern jade turquoise azure cobalt iris orchid berry'.split(' ');
    return names[Math.round(h*2)%12];
  }
  const catalog = wadaPalettes.map((colors,i) => {
    const yarns = colors.map(s=>s.slice(1)).sort((a,b)=>brightness(a)-brightness(b));
    const name = colorName(yarns[0]) + ' & ' + colorName(yarns.at(-1));
    return {yarns, name, id:i+1};
  });
  for (const count of [4,3,2]) {
    const group = document.createElement('optgroup');
    group.label = count + ' colors';
    const choices = catalog.filter(c=>c.yarns.length===count);
    choices.sort((a,b)=>a.name.localeCompare(b.name));
    for (const {name,id} of choices) group.append(new Option(id+' · '+name,id));
    palette.append(group);
  }
  palette.value='284';
  // Enumerate assignments within a single combination. No colors are mixed
  // across catalog entries. Advance the ground color before the accents.
  function assignments(items) {
    if (!items.length) return [[]];
    const lists=items.map((item,i)=>assignments(items.filter((_,j)=>j!==i))
      .map(rest=>[item,...rest]));
    return lists[0].flatMap((_,i)=>lists.map(list=>list[i]));
  }
  const orders = [2,3,4].map(n=>assignments(Array.from({length:n},(_,i)=>i)));
  let rotation=0;
  palette.prepend(new Option('custom','custom'));
  const isCustom=()=>palette.value==='custom';
  let custom;
  const editor=document.createElement('div');
  editor.id='stitch-custom';
  editor.hidden=true;
  panel.querySelector('.knit-controls').after(editor);
  const swap=control('rotate');
  function activeYarns() {
    if (isCustom()) return custom;
    const {yarns}=catalog[+palette.value-1];
    return orders[yarns.length-2][rotation].map(i=>yarns[i]);
  }
  let repaint;
  function refreshColor() {
    cancelAnimationFrame(repaint);
    repaint=requestAnimationFrame(()=>{build();draw();});
  }
  function editYarns(focus) {
    editor.replaceChildren();
    custom.forEach((color,i)=>{
      const row=document.createElement('div');
      const picker=document.createElement('input'), hex=document.createElement('input');
      picker.type='color';
      picker.setAttribute('aria-label','Yarn '+(i+1));
      hex.setAttribute('aria-label','Yarn '+(i+1)+' hex');
      hex.maxLength=7;
      hex.spellcheck=false;
      hex.autocomplete='off';
      hex.autocapitalize='off';
      hex.value=picker.value='#'+color;
      function commit(value) {
        custom[i]=value;
        picker.value='#'+value;
        refreshColor();
      }
      picker.oninput=()=>{
        hex.value=picker.value;
        commit(picker.value.slice(1));
      };
      hex.oninput=()=>{
        const value=hex.value.trim().replace(/^#/,'');
        if (/^[a-f0-9]{6}$/i.test(value)) commit(value.toLowerCase());
      };
      hex.onblur=()=>{
        const value=hex.value.trim().replace(/^#/,'');
        if (/^[a-f0-9]{3}$/i.test(value)) commit([...value.toLowerCase()].map(c=>c+c).join(''));
        hex.value='#'+custom[i];
      };
      hex.onkeydown=e=>{if (e.key==='Enter') hex.blur();};
      row.append(picker,hex);
      editor.append(row);
    });
    const sizes=document.createElement('div');
    editor.append(sizes);
    for (const delta of [1,-1]) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=delta>0?'add':'remove';
      button.disabled=custom.length===(delta>0?4:2);
      button.onclick=()=>{
        if (delta>0) custom.push(['ffffff','000000','d94c32','266d85'].find(c=>!custom.includes(c)));
        else custom.pop();
        editYarns(true);
        refreshColor();
      };
      sizes.append(button);
    }
    if (focus) editor.querySelector('div:nth-last-child(2) input').focus();
  }
  function yarnOrder() {
    const order=activeYarns();
    editor.hidden=!isCustom();
    swap.lastChild.textContent=isCustom()?'rotate':'swap colors';
    const colors = control('colors');
    colors.replaceChildren();
    for (const color of order) {
      const swatch=document.createElement('i');
      swatch.dataset.hex=color;
      swatch.style.backgroundColor='#'+color;
      colors.append(swatch);
    }
    syncDrawingPalette(order);
    return [order[0],order.at(-1),order.length===2 ? order[0] : order[1],order[2] || order[1]];
  }
  swap.onclick=()=>{
    if (isCustom()) {
      custom.push(custom.shift());
      editYarns();
    } else rotation=(rotation+1)%orders[activeYarns().length-2].length;
    build();
    draw();
  };
  // One monochrome relief atlas per gauge. Fibre paths follow a rotating
  // cross-section along each leg. Back-facing fibres disappear into the yarn.
  function yarn(purl, variant, size) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const g = tile.getContext('2d');
    g.translate(size / 2, size / 2);
    g.scale(size / 2, size / 2);
    let seed = 1771 + variant * 383;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const tau = 2 * Math.PI;
    for (const side of [-1, 1]) {
      const phase = rand() * tau, lean = rand() * .06;
      const qEdge = q => 1 - Math.sqrt(1-q*q);
      function line(offset, fuzz, angle = 0) {
        g.beginPath();
        let visible = false;
        const count = fuzz ? 32 : 16;
        for (let k = 0; k <= count; k++) {
          const progress = k/count;
          const end = .105 * qEdge(offset);
          const t = end + (1 - 2*end)*progress;
          const theta = angle + t * 5.6 + .15*sin(12*t+phase);
          if (fuzz && cos(theta) < -.1) { visible = false; continue; }
          const radius = .114 + .136 * sin(Math.PI * t) ** .58;
          const q = fuzz ? sin(theta) * fuzz + .045 * sin(14*t + angle) + .012 * sin(t*52 + angle*9) : offset;
          const d = radius * q;
          let x = side * (.049 + (.345 + lean) * t + .016 * sin(7*t + phase)) + d;
          let y = .64 - 1.21*t + side * d * (.35 - .94*(1-t)**5);
          if (purl) {
            x = t * 1.18 - .59;
            y = side * .19 + .086 * cos(tau*t + lean) + d * .91;
          }
          if (visible) g.lineTo(x,y);
          else g.moveTo(x,y);
          visible = true;
        }
        g.stroke();
      }
      g.lineCap = "butt";
      for (const [width, alpha] of [[.47,.05],[.35,.13],[.28,.26]]) {
        g.strokeStyle = 'rgba(0,0,0,' + alpha + ')';
        g.lineWidth = width;
        line(0,0);
      }
      // Shade across the bundle as well as along its tucked ends.
      g.lineCap = "round";
      const steps = Math.min(100, size);
      g.lineWidth = 1.65 / steps;
      for (let i = 0; i <= steps; i++) {
        const q = 2*i/steps - 1;
        const light = Math.sqrt(1-q*q) * .70 + .32 - .16*q;
        const ramp = purl ? g.createLinearGradient(-.59,0,.59,0) : g.createLinearGradient(0,.58,0,-.57);
        for (const [t,v] of [[0,.42],[.19,.82],[.48,1],[.71,.92],[1,.28]]) {
          const ply = .92 + .08 * cos(q*7 + phase + t*16);
          const value = floor(268 * light * ply * v * (purl ? .71 : 1));
          ramp.addColorStop(t,'rgb('+[value,value,value]+')');
        }
        g.strokeStyle = ramp;
        line(q,0);
      }
      for (let i=0; i<200; i++) {
        const flyaway = i < 16;
        g.lineWidth = flyaway ? .007 : .005 + rand()*.01;
        g.strokeStyle = rand() < .54 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.086)';
        line(0, flyaway ? 1.05 + rand()*.62 : .35 + rand()*.72, rand()*tau);
      }
    }
    return tile;
  }

  let atlas, gauge;
  function tintTile(source, color, width) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = width;
    const g = tile.getContext('2d');
    g.drawImage(source,0,0,width,width);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#' + color;
    g.fillRect(0,0,tile.width,tile.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(source,0,0,width,width);
    return tile;
  }
  const actions=control('tools'), files=control('files');
  files.onclick=()=>{
    actions.hidden=!actions.hidden;
    files.setAttribute('aria-expanded',String(!actions.hidden));
  };
  actions.insertAdjacentHTML('beforeend', `
    <button id="knit-photo">open image</button>
    <input type="file" hidden accept="image/*" id="knit-image">
    <button id="knit-upload">open video</button>
    <input type="file" hidden accept="video/*" id="knit-file">
    <span role="status" id="knit-status"></span>`);
  actions.insertAdjacentHTML('afterend', `
    <div id="knit-film" hidden>
      <input type="range" aria-label="Seek video" id="knit-seek" min="0" step=".01">
      <select id="knit-fit" aria-label="Framing"><option>fit</option><option>crop</option></select>
      <select id="knit-speed" aria-label="Video speed"><option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
      <label><input id="knit-loop" type="checkbox" checked>loop</label>
      <button id="knit-remove">back to patterns</button>
    </div>`);
  const film=control('film'), file=control('file'), seek=control('seek'), status=control('status');
  const sample=document.createElement('canvas');
  const pixels=sample.getContext('2d',{willReadFrequently:true});
  let video, pending, tones, photo;
  const imageFile=control('image');
  function showMedia(still) {
    setDrawing(false);
    film.hidden=false;
    pattern.disabled=true;
    for (const item of [seek,control('speed'),control('loop').parentElement,play,record]) {
      item.style.display=still?'none':'';
    }
    status.textContent='';
    stitches.forEach(s=>s.tone=undefined);
  }
  function clearPhoto() {
    photo=null;
    showMedia(false);
  }
  control('photo').onclick=()=>imageFile.click();
  imageFile.onchange=()=>{
    const source=imageFile.files[0];
    imageFile.value='';
    if (!source) return;
    dispose(pending);
    const img=pending=new Image();
    status.textContent='loading…';
    img.onerror=()=>{
      if (pending!==img) return;
      dispose(img);
      pending=null;
      status.textContent='can’t open image';
    };
    img.onload=()=>{
      if (pending!==img) return;
      if (!img.naturalWidth || !img.naturalHeight) return img.onerror();
      // Snapshot one frame, including for animated image files.
      const still=document.createElement('canvas');
      const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
      still.width=Math.max(1,Math.round(img.naturalWidth*scale));
      still.height=Math.max(1,Math.round(img.naturalHeight*scale));
      still.getContext('2d').drawImage(img,0,0,still.width,still.height);
      dispose(img);
      pending=null;
      dispose(video);
      video=null;
      photo=still;
      showMedia(true);
      draw();
      animate();
    };
    img.src=URL.createObjectURL(source);
  };
  function dispose(v) {
    if (!v) return;
    if (v instanceof HTMLImageElement) {
      v.onload=v.onerror=null;
      URL.revokeObjectURL(v.src);
      v.removeAttribute('src');
      return;
    }
    v.onloadeddata=v.onerror=v.onseeked=v.onended=null;
    v.pause();
    URL.revokeObjectURL(v.src);
    v.removeAttribute('src');
    v.load();
  }
  function removeMedia() {
    dispose(pending);
    pending=null;
    dispose(video);
    video=null;
    clearPhoto();
    film.hidden=true;
    pattern.disabled=false;
    status.textContent='';
    draw();
    animate();
  }
  control('remove').onclick=removeMedia;
  control('upload').onclick=()=>file.click();
  file.onchange=()=>{
    const source=file.files[0];
    file.value='';
    if (!source) return;
    dispose(pending);
    const v=pending=document.createElement('video');
    v.muted=true;
    v.playsInline=true;
    v.preload="auto";
    v.defaultMuted=true;
    v.onerror=()=>{
      if (v===video) removeMedia();
      else if (v===pending) { dispose(v); pending=null; }
      status.textContent='can’t open video';
    };
    v.onloadeddata=()=>{
      if (!v.videoWidth || !Number.isFinite(v.duration) || !v.duration) return v.onerror();
      dispose(video);
      photo=null;
      video=v;
      pending=null;
      showMedia(false);
      seek.max=v.duration;
      v.loop=control('loop').checked;
      v.playbackRate=+control('speed').value;
      v.onseeked=()=>{ draw(); };
      v.onended=()=>{ moving=false; draw(); finish(); animate(); };
      draw();
      animate();
    };
    status.textContent='loading…';
    v.src=URL.createObjectURL(source);
  };
  seek.oninput=()=>{ video.currentTime=+seek.value; };
  control('speed').onchange=e=>{video.playbackRate=+e.target.value;};
  control('loop').onchange=e=>{video.loop=e.target.checked;};
  control('fit').onchange=()=>{draw();};

  // Decode at one sample per stitch. Use the same central crop as the
  // pattern lens, with a small dead band to suppress quantization chatter.
  function frame(grid) {
    if (video && video.readyState<2) return;
    const source=photo || video;
    const width=photo ? photo.width : video.videoWidth;
    const height=photo ? photo.height : video.videoHeight;
    const w=grid.across,h=grid.down;
    if (sample.width!==w) sample.width=w;
    if (sample.height!==h) sample.height=h;
    const sx=grid.width/width, sy=grid.height/height;
    const scale=(control('fit').value==='fit'?Math.min:Math.max)(sx,sy);
    const dw=width*scale/pitch, dh=height*scale/(.75*pitch);
    pixels.fillStyle='#000';
    pixels.fillRect(0,0,w,h);
    pixels.drawImage(source,(w-dw)/2,(h-dh)/2,dw,dh);
    if (video) seek.value=video.currentTime;
    return pixels.getImageData(0,0,w,h).data;
  }
  function quantize(data,s) {
    const i=s.index*4;
    const value=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;
    const next=Math.round(value*(tones.length-1));
    if (photo || s.tone===undefined || abs(value*(tones.length-1)-s.tone)>.56) s.tone=next;
    return tones[s.tone];
  }
  let stitches, tiles, pitch, time = 0, last = 0, timer;
  let preference;
  try { preference=localStorage.getItem('stitch-motion'); } catch {}
  let moving = preference==='off' ? false : !reduced.matches;

  const auto=control('auto'), texture=control('stitch');
  const lock=document.createElement('label');
  lock.id='stitch-lock';
  lock.innerHTML='<input type="checkbox">keep texture';
  lock.hidden=true;
  control('cycle').after(lock);
  let alarm, transition, pausedAt=null;
  function schedule() {
    clearTimeout(alarm);
    lock.hidden=!auto.checked;
    if (pausedAt!==null || !auto.checked || !moving || drawingMode || photo || video || panel.hidden || document.hidden) return;
    alarm=setTimeout(()=>{
      different(pattern);
      if (!lock.firstChild.checked) different(texture);
      changeDesign();
    },30000);
  }
  function different(select) {
    const n=select.length;
    select.selectedIndex=(select.selectedIndex+1+floor(Math.random()*(n-1)))%n;
  }
  auto.onchange=schedule;
  function changeDesign() {
    // Snapshot the actual yarn at each cell, including a partially completed
    // change. The wave replaces individual loops without translating the grid.
    const before=moving && pausedAt===null && !video && !photo ? stitches.map(s=>s.shown) : null;
    const full=fullGrid?.cells.map(s=>s.shown);
    build();
    if (before && before.length===stitches.length) {
      transition={before,full,start:performance.now()};
    }
    draw();
    schedule();
  }

  // A private, session-local counted chart. The editor never writes files or storage.
  let drawingMode=false, drawingYarns=[], brush=1, drawingPointer=null, cursor=null;
  const chart=new Uint8Array(SIDE*SIDE), history=[];
  const drawPanel=control('drawing'),drawButton=control('draw'),drawMode=control('draw-layout');
  const drawCanvas=control('draw-grid'),drawCtx=drawCanvas.getContext('2d');
  const drawUndo=control('draw-undo'),drawErase=control('draw-erase');
  function syncDrawingPalette(order) {
    drawingYarns=order;
    brush=Math.min(brush,order.length-1);
    const swatches=control('draw-yarns');
    swatches.replaceChildren();
    order.forEach((color,index)=>{
      const button=document.createElement('button');
      button.type='button';button.style.backgroundColor='#'+color;
      button.setAttribute('aria-label','Yarn '+(index+1));
      button.setAttribute('aria-pressed',String(index===brush && !erasing));
      button.onclick=()=>{brush=index;erasing=false;updateBrush();};
      swatches.append(button);
    });
    drawEditor();
  }
  let erasing=false;
  function updateBrush(){
    drawErase.setAttribute('aria-pressed',String(erasing));
    [...control('draw-yarns').children].forEach((button,i)=>button.setAttribute('aria-pressed',String(!erasing&&i===brush)));
  }
  function drawEditor(){
    const w=drawCanvas.width/SIDE,h=drawCanvas.height/SIDE;
    for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
      const index=Math.min(chart[y*SIDE+x],drawingYarns.length-1);
      drawCtx.fillStyle='#'+(drawingYarns[index]||'ece7d7');
      drawCtx.fillRect(x*w,y*h,w,h);
    }
    drawCtx.strokeStyle='#11110f55';drawCtx.lineWidth=1;
    drawCtx.beginPath();
    for(let i=0;i<=SIDE;i++){
      drawCtx.moveTo(i*w,0);drawCtx.lineTo(i*w,drawCanvas.height);
      drawCtx.moveTo(0,i*h);drawCtx.lineTo(drawCanvas.width,i*h);
    }
    drawCtx.stroke();
    if(cursor && document.activeElement===drawCanvas){
      const [x,y]=cursor;
      drawCtx.strokeStyle='#ece7d7';drawCtx.lineWidth=4;
      drawCtx.strokeRect(x*w+2,y*h+2,w-4,h-4);
      drawCtx.strokeStyle='#11110f';drawCtx.lineWidth=2;
      drawCtx.strokeRect(x*w+2,y*h+2,w-4,h-4);
    }
  }
  function rememberChart(){
    history.push(chart.slice());if(history.length>32)history.shift();drawUndo.disabled=false;
  }
  function updateDrawing(){drawEditor();transition=null;draw();}
  function drawStroke(from,to){
    stroke(from,to,(x,y)=>{chart[y*SIDE+x]=erasing?0:brush;});updateDrawing();
  }
  drawCanvas.onpointerdown=e=>{
    if(!drawingMode || drawingPointer!==null || (e.pointerType==='mouse'&&e.button!==0))return;
    const cell=point(e.clientX,e.clientY,drawCanvas.getBoundingClientRect());if(!cell)return;
    drawingPointer=e.pointerId;drawCanvas.setPointerCapture(e.pointerId);
    rememberChart();cursor=cell;drawStroke(cell,cell);e.preventDefault();
  };
  drawCanvas.onpointermove=e=>{
    if(e.pointerId!==drawingPointer)return;
    const cell=point(e.clientX,e.clientY,drawCanvas.getBoundingClientRect());if(!cell)return;
    drawStroke(cursor,cell);cursor=cell;
  };
  const endStroke=e=>{if(e.pointerId===drawingPointer)drawingPointer=null;};
  drawCanvas.onpointerup=drawCanvas.onpointercancel=drawCanvas.onlostpointercapture=endStroke;
  drawCanvas.onfocus=()=>{cursor??=[SIDE>>1,SIDE>>1];drawEditor();};drawCanvas.onblur=drawEditor;
  drawCanvas.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      cursor??=[SIDE>>1,SIDE>>1];const [x,y]=cursor;
      cursor=[Math.max(0,Math.min(SIDE-1,x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0))),Math.max(0,Math.min(SIDE-1,y+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)))];
      drawEditor();e.preventDefault();
    }else if(e.key===' '||e.key==='Enter'){cursor??=[SIDE>>1,SIDE>>1];rememberChart();drawStroke(cursor,cursor);e.preventDefault();}
  };
  drawErase.onclick=()=>{erasing=!erasing;updateBrush();};
  drawUndo.onclick=()=>{if(!history.length)return;chart.set(history.pop());drawUndo.disabled=!history.length;updateDrawing();};
  control('draw-clear').onclick=()=>{if(!chart.some(Boolean))return;rememberChart();chart.fill(0);updateDrawing();};
  drawMode.onchange=updateDrawing;
  function setDrawing(active){
    drawingMode=active;drawPanel.hidden=!active;
    drawingPointer=null;drawButton.setAttribute('aria-expanded',String(active));
    drawButton.textContent=active?'back to patterns':'draw pattern';
    pattern.disabled=active||!!photo||!!video;
    if(!active)cursor=null;
    if(active){auto.checked=false;drawEditor();}
  }
  drawButton.onclick=()=>{
    if(recorder && (photo||video||pending))return;
    if(photo||video||pending)removeMedia();
    setDrawing(!drawingMode);transition=null;draw();animate();
    if(drawingMode)drawCanvas.focus({preventScroll:true});
  };
  // A modal fills the viewport even when native fullscreen is unavailable.
  const expand=control('expand');
  const viewer=document.createElement('dialog');
  viewer.id='stitch-view';
  viewer.setAttribute('aria-label','Stitch');
  viewer.innerHTML=`<div><div role="group" aria-label="Full screen controls">
    <button type="button">randomize</button>
    <button type="button">pause</button>
    <button type="button">export png</button>
    <button type="button" aria-label="Exit full screen">exit</button>
  </div></div>`;
  document.body.append(viewer);
  const screen=viewer.firstChild;
  const [shuffle,pause,png,exit]=screen.querySelectorAll('button');
  shuffle.onclick=()=>control('random').click();
  png.onclick=()=>control('save').click();
  function resumeClock() {
    if (pausedAt!==null && transition) transition.start+=performance.now()-pausedAt;
    pausedAt=null;
  }
  pause.onclick=()=>{
    if (!moving) return play.click();
    if (pausedAt===null) pausedAt=performance.now();
    else resumeClock();
    animate();
  };

  let native=false, restoreFocus=false;
  function leave() {
    if (!viewer.open) return;
    native=false;
    if (document.fullscreenElement===screen) {
      restoreFocus=true;
      document.exitFullscreen().catch(()=>{restoreFocus=false;});
    }
    fullGrid=null;
    preview.width=preview.height=1;
    draw();
    viewer.close();
    expand.focus({preventScroll:true});
  }
  expand.onclick=()=>{
    viewer.showModal();
    fitScreen();
    exit.focus();
    if (screen.requestFullscreen && document.fullscreenEnabled) {
      try { screen.requestFullscreen().catch(()=>{}); } catch {}
    }
  };
  exit.onclick=leave;
  viewer.oncancel=e=>{e.preventDefault();leave();};
  document.addEventListener('fullscreenchange',()=>{
    if (document.fullscreenElement===screen) native=true;
    else if (native) leave();
    if (restoreFocus && !viewer.open) {
      restoreFocus=false;
      if (!panel.hidden) expand.focus({preventScroll:true});
    }
  });

  // A second, bounded grid follows the viewport. The export grid never resizes.
  const preview=document.createElement('canvas');
  preview.setAttribute('aria-label','Full screen swatch');
  const previewCtx=preview.getContext('2d',{alpha:false});
  screen.prepend(preview);
  let fullGrid, layoutKey, tintKey;
  function fitScreen() {
    if (!viewer.open || !screen.clientWidth || !screen.clientHeight) return;
    const w=screen.clientWidth,h=screen.clientHeight;
    const scale=Math.min(1440/Math.max(w,h),Math.sqrt(1296000/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if (fullGrid && preview.width===width && preview.height===height) return;
    preview.width=width;
    preview.height=height;
    fullGrid=layout(width,height);
    draw();
  }
  new ResizeObserver(fitScreen).observe(screen);
  function layout(width,height) {
    const cells=[];
    const cols = Math.ceil(width / pitch / 2) + 1;
    const rows = Math.ceil(height / pitch / 1.5) + 1;
    const style = texture.value;
    for (let y = rows; y >= -rows; y--) {
      for (let x = -cols; x <= cols; x++) {
        const noise = sin(x * 37.3 + y * 83.7) * 43758.5453;
        const r = noise - floor(noise);
        const purl = style === 'rib' ? x % 2 : style === 'seed' && (x + y) % 2;
        cells.push({
          x,y,index:(y+rows)*(2*cols+1)+x+cols,delay:.36*(r-.5),
          reveal: .5 + .27*sin(.067*x+.08*y) + .1*cos(.21*y-.09*x) + .22*(r-.5),
          variant: (purl ? 6 : 0) + floor(6 * ((r * 13) % 1)),
          left: Math.round(width/2 + pitch * (x - 1 + .03 * sin(noise))),
          top: Math.round(height/2 + pitch * (.75 * y - 1 + .025 * cos(noise)))
        });
      }
    }
    return {width,height,cells,chart:new Uint8Array(cells.length),across:2*cols+1,down:2*rows+1};
  }
  let art;
  function build() {
    transition=null;
    pitch = canvas.width / Math.max(56,+control('density').value);
    const size = Math.min(320, Math.max(80, 40 * Math.ceil(pitch / 20)));
    if (size !== gauge) {
      gauge=size;
      atlas=Array.from({length:12},(_,i)=>yarn(i>=6,i%6,size));
    }
    const key=pitch+'-'+texture.value;
    if (layoutKey!==key) {
      layoutKey=key;
      art=layout(canvas.width,canvas.height);
      if (fullGrid) fullGrid=layout(preview.width,preview.height);
    }
    const colors=yarnOrder();
    const tint=pitch+'-'+colors.join();
    if (tint!==tintKey) {
      tintKey=tint;
      testedDesign=null;
      const bank=new Map();
      tiles=colors.map(color=>{
        if (!bank.has(color)) bank.set(color,atlas.map(tile=>tintTile(tile,color,Math.min(size,Math.ceil(2*pitch)))));
        return bank.get(color);
      });
      tones=[...new Set([0,2,3,1].map(i=>colors[i]))].map(c=>colors.indexOf(c));
      art.cells.forEach(s=>s.tone=undefined);
      fullGrid?.cells.forEach(s=>s.tone=undefined);
    }
    stitches=art.cells;
  }
  function draw() {
    if (fullGrid) paint(fullGrid,previewCtx,transition?.full);
    if (!fullGrid || recorder) paint(art,ctx,transition?.before);
  }
  // Chart indices are independent of the yarn colors and loop texture.
  function chartFor(grid,design,data) {
    if (!data && drawingMode) {
      grid.still=null;
      const chartAt=sampler(chart,drawMode.value,grid.width,grid.height,pitch,moving?time:0,drawingYarns.length);
      for(let i=0;i<grid.cells.length;i++){const s=grid.cells[i];grid.chart[i]=chartAt(s.x,s.y);}
      return grid.chart;
    }
    if (!data && !moving && grid.still===design) return grid.chart;
    grid.still=!data && !moving ? design : null;
    // Wrap at the last complete glyph in this viewport. Every row starts
    // with the next character, independent of animation time and density.
    const step=design===designs.currency ? 9 :
      design===designs.Alphabet || design===designs.numbers ? 7 : 0;
    const cols=step ? Math.max(1,floor(grid.width/pitch/step)) : 0;
    const rows=step ? Math.max(1,floor(grid.height/(.75*pitch*11))) : 0;
    const left=floor(cols*step/2), top=floor(rows*11/2);
    const evolve=moving && !data && needsShapeMotion(design);
    const pulse=evolve ? sin(time*Math.PI/4) : 0;
    let i=0;
    for (const s of grid.cells) {
      const t=moving ? time+s.delay : 0;
      if (data) grid.chart[i++]=quantize(data,s);
      else if (step) {
        const x=s.x+left,y=s.y+top;
        // Keep each glyph inside its counted row. A restrained rise/fall
        // moves the whole glyph by at most one stitch, never reorders it.
        const shift=evolve ? Math.round(pulse*sin(floor(x/step)*.7+floor(y/11)*.9+.6)) : 0;
        const local=((y%11)+11)%11;
        grid.chart[i++]=x<0 || x>=cols*step || y<0 || y>=rows*11 || local-shift<0 || local-shift>=11 ? 0 : design(x,y-shift,t,cols);
      } else {
        // The yarn and its relief stay fixed. Sample nearby chart stitches
        // to gently reshape the motifs, using a coherent displacement
        // across rows/columns rather than recoloring the yarn itself.
        const x=s.x+Math.round(2.2*pulse*sin(s.y*.21));
        const y=s.y+Math.round(1.7*pulse*sin(s.x*.19));
        grid.chart[i++]=design(x,y,t);
      }
    }
    return grid.chart;
  }
  // Check visible yarn changes once per design and palette. Several charts
  // animate accent slots that resolve to the same yarn in two-colour sets.
  let testedDesign, shapeMotion;
  function needsShapeMotion(design) {
    if (testedDesign===design) return shapeMotion;
    testedDesign=design;
    let changes=0;
    for (let y=-16;y<16;y+=2) {
      for (let x=-24;x<24;x+=2) {
        const u=x+((y+16)>>1)%2;
        if (tiles[design(u,y,0,8)]!==tiles[design(u,y,2,8)]) changes++;
      }
    }
    return shapeMotion=changes<48;
  }
  function paint(grid,context,before) {
    const data=(photo || video) && frame(grid);
    if (video && !data) return;
    const chart=chartFor(grid,designs[pattern.value],data);
    // Holly reverses the ground. On small palettes keep berries distinct
    // from the pale background, even when accent slots share a yarn.
    const berries=!data && !drawingMode && pattern.value==='Holly' && tones.length<4;
    const heart=!data && !drawingMode && pattern.value==='Claddagh' && tones.length===3;
    context.fillStyle='#1c1017';
    context.fillRect(0,0,grid.width,grid.height);
    const width=Math.ceil(pitch*2);
    const progress=transition ? ((pausedAt ?? performance.now())-transition.start)/1800 : 1;
    if (progress>=1 || !moving || data) transition=null;
    let i=0;
    for (const s of grid.cells) {
      const color=(berries || heart) && chart[i]===3 ? (tones.length===2 ? 0 : 2) : chart[i];
      s.shown=(transition && progress<s.reveal && before?.[i]) || tiles[color][s.variant];
      i++;
      context.drawImage(s.shown,s.left,s.top,width,width);
    }
  }
  function animate() {
    clearTimeout(timer);
    if (!moving || panel.hidden || photo) resumeClock();
    const playing=moving && pausedAt===null;
    pause.hidden=!!photo;
    pause.textContent=playing?'pause':'resume';
    if (!moving || drawingMode || photo || video || panel.hidden) auto.checked=false;
    auto.disabled=!moving || drawingMode || !!photo || !!video;
    control('cycle').hidden=drawingMode || !!photo || !!video;
    if (panel.hidden || !moving || photo || video) transition=null;
    schedule();
    if (!moving && recorder) finish();
    play.textContent = pausedAt!==null ? 'resume' : moving ? 'motion on' : 'motion off';
    play.setAttribute('aria-pressed',String(playing));
    last = performance.now();
    if (!moving && !panel.hidden && !photo && !video) draw();
    if (photo || !playing || panel.hidden || document.hidden) {
      video?.pause();
      return;
    }
    if (video && video.paused) {
      const current=video;
      current.play().catch(()=>{
        if (current===video && current.paused) {moving=false; animate();}
      });
    }
    function tick() {
      const now = performance.now();
      time += Math.min(150, now - last) / 1000;
      last = now;
      draw();
      timer = setTimeout(tick, Math.max(16, 67 - (performance.now() - now)));
    }
    timer = setTimeout(tick, 67);
  }
  launcher.onclick = () => {
    home.classList.add('knit-open');
    panel.hidden = false;
    panel.classList.add('is-open');
    launcher.setAttribute('aria-expanded', 'true');
    build();
    draw();
    animate();
    close.focus({ preventScroll: true });
  };
  close.onclick = () => {
    finish();
    panel.hidden = true;
    if (photo || video || pending) removeMedia();
    panel.classList.remove('is-open');
    home.classList.remove('knit-open');
    launcher.setAttribute('aria-expanded', 'false');
    animate();
    launcher.focus();
  };
  document.addEventListener('keydown', event => {
    if (viewer.open) {
      if (event.key==='Escape') {event.preventDefault();leave();}
      return;
    }
    if (event.key === 'Escape' && !panel.hidden && !document.querySelector('.how-overlay.is-visible')) close.click();
  },true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish();
    animate();
  });
  reduced.onchange = () => { if (reduced.matches) {moving=false; animate();} };
  play.onclick = () => {
    if (pausedAt!==null) resumeClock();
    else moving = !moving;
    try { localStorage.setItem('stitch-motion',moving?'on':'off'); } catch {}
    animate();
  };
  let update;
  panel.querySelector('.knit-controls').oninput = event => {
    if (event.target===palette) {
      if (isCustom()) {
        custom ??= [...control('colors').children].map(el=>el.dataset.hex);
        editYarns();
      }
      rotation=0;
    }
    cancelAnimationFrame(update);
    if (event.target===pattern || event.target===texture) changeDesign();
    else update=requestAnimationFrame(()=>{build();draw();});
  };
  control('random').onclick = () => {
    rotation=0;
    for (const item of [pattern,texture]) if (!item.disabled) different(item);
    if (!isCustom()) {
      const index=+palette.value-1;
      palette.value=String(1+(index+1+floor(Math.random()*(catalog.length-1)))%catalog.length);
    }
    changeDesign();
  };
  function download(blob, extension) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'stitch.'+extension;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  control('save').onclick = () => {
    // The full-screen preview has a different aspect ratio. Refresh the
    // fixed export grid at the current playback time before taking a PNG.
    if (fullGrid) paint(art,ctx,transition?.before);
    canvas.toBlob(blob => download(blob,'png'));
  };

  // Capture only the preview canvas. No audio or source file is included.
  const record=control('record');
  let recorder, countdown;
  function finish() {
    if (recorder?.state==='recording') recorder.stop();
  }
  record.onclick=()=>{
    if (recorder) return finish();
    if (pending || photo) return;
    let stream;
    const previous=moving;
    const parts=[];
    function reset() {
      clearInterval(countdown);
      stream?.getTracks().forEach(track=>track.stop());
      recorder=null;
      files.disabled=false;
      record.textContent='save video';
      play.disabled=control('photo').disabled=control('upload').disabled=control('remove').disabled=false;
      moving=previous && !video?.ended && moving;
      animate();
    }
    try {
      const mimeType=['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
      stream=canvas.captureStream(15);
      const capture=new MediaRecorder(stream,{...(mimeType ? {mimeType} : {}),videoBitsPerSecond:6000000});
      recorder=capture;
      capture.ondataavailable=e=>{ if (e.data.size) parts.push(e.data); };
      capture.onerror=()=>{status.textContent='recording failed'; reset();};
      capture.onstop=()=>{
        if (capture!==recorder) return;
        reset();
        if (!parts.length) {status.textContent='no frames recorded';return;}
        const type=parts[0].type || capture.mimeType;
        download(new Blob(parts,{type}),type.includes('mp4')?'mp4':'webm');
      };
      capture.start(1000);
      status.textContent='';
      play.disabled=control('photo').disabled=control('upload').disabled=control('remove').disabled=true;
      resumeClock();
      moving=true;
      animate();
      draw();
      let seconds=30;
      files.disabled=true;
      record.textContent='stop & save · 30';
      countdown=setInterval(()=>{
        record.textContent='stop & save · '+(--seconds);
        if (!seconds) finish();
      },1000);
    } catch {
      reset();
      status.textContent='can’t record here';
    }
  };
})();
