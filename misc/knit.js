import { connect, entryPlan, rootFrame } from './stitch-score.js?v=watch21-botany1';
import { WATCH_SOUND, WATCH_DURATION, loadWatchFrames, frameAt, seedWatch, botanicalKey, botanicalInteriorClear, watchYarn, watchHorseInk, watchHorseComposite, watchFieldRole } from '/misc/stitch-watch.js?v=watch19';
import { makeTapestryDirector, projectTapestryLayout, projectTapestryTransition } from '/misc/stitch-tapestry-director.js?v=watch21-botany1';
import { captureLoopChart, loopAt, morphPitch, loopBlend, loopTile, motifLoopBlend, blendYarnColor } from '/misc/stitch-watch-transition.js?v=5';
import { createWatchSound } from '/misc/stitch-watch-sound.js?v=watch2';
import { finiteRecorderWebm } from '/misc/stitch-webm-duration.js?v=1';
import { createPatterns, categories, labelFor } from '/misc/stitch-patterns.js';
import { wadaPalettes } from '/splat/engine/wada.js';
import { SIDE, point, brushCells, brushStroke, sampler, seedPattern, editableTile, letterK } from '/misc/stitch-drawing.js?v=stitch-14';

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
  const designs=createPatterns(()=>false),nativeDesigns=createPatterns(()=>true);
  designs['letter k']=letterK;
  // The exact pre-tone-wave chart functions are reused; motion off uses the still registry.
  const pattern = control('pattern'), palette = control('palette');
  const BOTANICAL='botanical plant',botanicalOption=new Option(BOTANICAL,BOTANICAL);
  botanicalOption.disabled=true;
  let botanicalFactory=null,botanicalLoading=null,botanicalCurrent=null,lastBuiltPattern='letter k';
  const newPlant=document.createElement('button');
  newPlant.type='button';newPlant.textContent='botanical';newPlant.hidden=false;
  newPlant.setAttribute('aria-label','Open or close botanical settings');
  control('random-pattern').after(newPlant);
  pattern.replaceChildren();
  for (const [label,keys] of Object.entries(categories)) {
    const group=document.createElement('optgroup');
    group.label=label;
    for (const key of keys) group.append(new Option(labelFor(key),key));
    pattern.append(group);
  }
  const botanicalGroup=document.createElement('optgroup');botanicalGroup.label='botanical';botanicalGroup.append(botanicalOption);pattern.append(botanicalGroup);
  pattern.prepend(new Option('k','letter k'));
  pattern.value = 'letter k';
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
  palette.prepend(new Option('keegan.biz','lithuania'));
  palette.value='lithuania';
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
  control('stitch').closest('.knit-field').before(editor);
  const swap=control('rotate');
  function activeYarns() {
    if (isCustom()) return custom;
    const yarns=palette.value==='lithuania'?['006a44','fdb913','c1272d']:catalog[+palette.value-1].yarns;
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
  const yarnTileInfo=new WeakMap();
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
    yarnTileInfo.set(tile,{color,variant:Math.max(0,atlas?.indexOf(source)??0)});
    return tile;
  }
  const actions=control('tools'), files=control('files'), create=control('create');
  files.onclick=()=>{
    actions.hidden=!actions.hidden;
    files.setAttribute('aria-expanded',String(!actions.hidden));
  };
  create.insertAdjacentHTML('beforeend', `
    <button id="knit-photo">open image</button>
    <input type="file" hidden accept="image/*" id="knit-image">
    <button id="knit-upload">open video</button>
    <input type="file" hidden accept="video/*" id="knit-file">
    <span role="status" id="knit-status"></span>`);
  create.insertAdjacentHTML('afterend', `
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
  // Local media only. Bound the pending decode lifecycle and the size of
  // source frames before sampling. Keep the last successful media on failure.
  const MEDIA_TIMEOUT=20000, IMAGE_MAX=32*1024*1024, VIDEO_MAX=256*1024*1024;
  const deadlines=new WeakMap(), mediaURLs=new WeakMap();
  function attachLocal(media,source) {
    const url=URL.createObjectURL(source);mediaURLs.set(media,url);media.src=url;
  }
  function clearDeadline(media) {
    const id=deadlines.get(media);
    if(id!==undefined) clearTimeout(id);
    deadlines.delete(media);
  }
  function failPending(media,message) {
    if(pending!==media) return;
    pending=null;
    dispose(media);
    status.textContent=message;
    animate();
  }
  function beginPending(source,limit,message) {
    dispose(pending);
    pending=null;
    if(!Number.isFinite(source.size)||source.size<=0||source.size>limit) {
      status.textContent=message;animate();return false;
    }
    return true;
  }
  function startDeadline(media) {
    deadlines.set(media,setTimeout(()=>failPending(media,'media took too long to open'),MEDIA_TIMEOUT));
  }
  function validFrame(w,h,maxSide,maxPixels) {
    return Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&
      w<=maxSide&&h<=maxSide&&w*h<=maxPixels;
  }
  const imageFile=control('image');
  function showMedia(still) {
    closeDrawing();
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
    if(!beginPending(source,IMAGE_MAX,'choose an image up to 32 MB'))return;
    const img=pending=new Image();
    status.textContent='loading…';
    img.onerror=()=>{
      failPending(img,'can’t open image');
    };
    img.onload=()=>{
      if (pending!==img) return;
      if(!validFrame(img.naturalWidth,img.naturalHeight,8192,33554432))
        return failPending(img,'image dimensions are too large (8,192 pixels per side, 32 MP max)');
      // Snapshot one frame, including for animated image files.
      const still=document.createElement('canvas');
      const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
      still.width=Math.max(1,Math.round(img.naturalWidth*scale));
      still.height=Math.max(1,Math.round(img.naturalHeight*scale));
      try{still.getContext('2d').drawImage(img,0,0,still.width,still.height)}
      catch(error){return failPending(img,'can’t sample image')}
      dispose(img);
      pending=null;
      dispose(video);
      video=null;
      photo=still;
      showMedia(true);
      draw();
      animate();
    };
    startDeadline(img);
    try{attachLocal(img,source)}catch(error){failPending(img,'can’t open image')}
  };
  function dispose(v) {
    if (!v) return;
    clearDeadline(v);
    const url=mediaURLs.get(v);if(url)URL.revokeObjectURL(url);
    mediaURLs.delete(v);
    if (v instanceof HTMLImageElement) {
      v.onload=v.onerror=null;
      v.removeAttribute('src');
      return;
    }
    v.onloadedmetadata=v.onloadeddata=v.onerror=v.onseeked=v.onended=null;
    v.pause();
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
    if(!beginPending(source,VIDEO_MAX,'choose a video up to 256 MB'))return;
    const v=pending=document.createElement('video');
    v.muted=true;
    v.playsInline=true;
    v.preload="auto";
    v.defaultMuted=true;
    v.onerror=()=>{
      if (v===video) {removeMedia();status.textContent='can’t open video'}
      else failPending(v,'can’t open video');
    };
    function validVideo() {
      return validFrame(v.videoWidth,v.videoHeight,4096,16777216)&&Number.isFinite(v.duration)&&v.duration>0;
    }
    v.onloadedmetadata=()=>{
      if(v!==pending)return;
      if(!validVideo()) failPending(v,'unsupported video dimensions or duration (4,096 pixels per side max)');
    };
    v.onloadeddata=()=>{
      if(v!==pending)return;
      if(!validVideo()) return failPending(v,'unsupported video dimensions or duration (4,096 pixels per side max)');
      clearDeadline(v);
      v.onloadedmetadata=v.onloadeddata=null;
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
    startDeadline(v);
    try{attachLocal(v,source)}catch(error){failPending(v,'can’t open video')}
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
  let moving = preference!=='off' && !reduced.matches;

  const texture=control('stitch');
  let pausedAt=null, transition=null;
  // Same fixed-cell 1.8s reveal wave as the original Stitch transition.
  // Keep only the pixels' existing yarn tiles, never opacity or movement.
  function snapshotGrid(grid){
    if(!grid)return null;
    return {width:grid.width,height:grid.height,pitch,shown:grid.cells.map(s=>s.shown)};
  }
  function beforeRandomize(){
    if(!moving||pausedAt!==null||reduced.matches||photo||video||pending||drawingOpen||panel.hidden||document.hidden)return null;
    // Fullscreen normally draws only its independent viewport grid. Refresh
    // the export grid under the old settings before taking both snapshots.
    if(fullGrid)paint(art,ctx);
    return {before:snapshotGrid(art),full:snapshotGrid(fullGrid)};
  }
  function matchingSnapshot(grid,snapshot){
    return snapshot&&snapshot.width===grid.width&&snapshot.height===grid.height&&snapshot.pitch===pitch&&snapshot.shown.length===grid.cells.length?snapshot.shown:null;
  }
  // Botanical is an independent settings mode with an atomic async chart commit.
  let botanicalUI=null,botanicalJob=0,botanicalInFlight=false,botanicalRandomizer=null;
  function loadBotanical(){
    if(botanicalLoading||botanicalFactory)return;
    botanicalLoading=import('/misc/stitch-botany-study.js?v=watch21-botany1').then(module=>{
      if(typeof module.createBotanicalStudy!=='function')throw Error('botanical generator unavailable');
      botanicalFactory=module.createBotanicalStudy;botanicalRandomizer=module.randomBotanicalSettings;
      botanicalUI=module.makeBotanicalControls(settings=>requestBotanical(settings),settings=>{
        const next=botanicalRandomizer(settings,randomPlantSeed());
        const alternatives=Array.from(texture.options).map(x=>x.value).filter(v=>v!==texture.value);
        requestBotanical(next,{palette:randomPaletteValue(),texture:alternatives[floor(Math.random()*alternatives.length)]});
      });
      control('stitch').closest('.knit-field').before(botanicalUI.box);
      botanicalOption.disabled=false;newPlant.title='';syncBotanicalButton();
    }).catch(()=>{newPlant.title='Botanical plant unavailable; reload to try again';});
  }
  function randomPlantSeed(){
    const n=(globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967295))>>>0||1;
    return n===botanicalCurrent?.seed?(n+1)>>>0||1:n;
  }
  function botanicalBlocked(){return panel.hidden||!!photo||!!video||!!pending||!!watch||drawingOpen||!!recorder;}
  function syncBotanicalButton(){
    if(botanicalBlocked()&&botanicalInFlight)cancelBotanical();
    newPlant.hidden=false;
    newPlant.disabled=!botanicalFactory||botanicalBlocked();
    newPlant.setAttribute('aria-pressed',String(pattern.value===BOTANICAL));
    newPlant.textContent=pattern.value===BOTANICAL?'back to patterns':'botanical';
    if(botanicalUI)botanicalUI.box.hidden=botanicalBlocked()||(!botanicalInFlight&&pattern.value!==BOTANICAL);
    syncScopedRandom();
  }
  function cancelBotanical(){botanicalJob++;botanicalInFlight=false;if(botanicalUI)botanicalUI.status.textContent='';}
  async function requestBotanical(settings,appearance=null){
    if(!botanicalFactory||botanicalBlocked())return;
    const job=++botanicalJob, prior=lastBuiltPattern;botanicalInFlight=true;
    // Keep the last actual swatch visible until the offscreen chart succeeds.
    if(pattern.value===BOTANICAL&&prior!==BOTANICAL)pattern.value=prior;
    botanicalUI.box.hidden=false;botanicalUI.status.textContent='weaving…';syncScopedRandom();
    try{
      const next=await botanicalFactory(settings);
      if(job!==botanicalJob||botanicalBlocked())return;
      if(typeof next?.sample!=='function'||!next.counts||next.counts[1]+next.counts[2]+next.counts[3]<18)throw Error('empty botanical chart');
      const before=beforeRandomize();
      botanicalCurrent=next;
      designs[BOTANICAL]=(x,y)=>next.sample(x,y,0);
      nativeDesigns[BOTANICAL]=(x,y,t)=>next.sample(x,y,t);
      if(appearance){palette.value=appearance.palette;rotation=0;texture.value=appearance.texture;}
      pattern.value=BOTANICAL;botanicalUI.set(next.settings);botanicalUI.status.textContent='';
      changeDesign(before);syncBotanicalButton();
    }catch{
      if(job!==botanicalJob)return;
      botanicalUI.status.textContent='This plant could not be woven at this scale; try another seed or shape.';
      if(!botanicalCurrent){pattern.value=prior===BOTANICAL?'letter k':prior;}
    }finally{if(job===botanicalJob){botanicalInFlight=false;syncScopedRandom();}}
  }
  newPlant.onclick=()=>{
    if(newPlant.disabled||botanicalBlocked())return;
    if(pattern.value===BOTANICAL){cancelBotanical();pattern.value='letter k';changeDesign();return;}
    requestBotanical({...botanicalUI.state,seed:randomPlantSeed()});
  };
  function different(select) {
    const options=Array.from(select.options).filter(o=>!o.disabled&&o.value!==select.value && o.value!=='your-pattern'&&o.value!==BOTANICAL);
    if(options.length)select.value=options[floor(Math.random()*options.length)].value;
  }
  function changeDesign(before=null) {
    build();
    if(before&&matchingSnapshot(art,before.before))transition={...before,start:performance.now()};
    draw();
  }

  // A private, session-local counted chart. The editor never writes files or storage.
  let drawingOpen=false,draftDirty=false, activeChart=null, activeLayout='repeat', activeWidth=SIDE,activeHeight=SIDE,drawingYarns=[], brush=1, drawingPointer=null, strokeSize=1, cursor=null;
  let chart=new Uint8Array(SIDE*SIDE),chartWidth=SIDE,chartHeight=SIDE,draftStart,draftLayout,zoomChart=0,panChart=false;
  const history=[];
  const drawPanel=control('drawing'),drawButton=control('draw'),drawMode=control('draw-layout');
  const drawCanvas=control('draw-grid'),drawCtx=drawCanvas.getContext('2d');
  const drawUndo=control('draw-undo'),drawErase=control('draw-erase'),penSize=control('draw-pen-size');
  penSize.onchange=()=>drawEditor();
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
    const w=drawCanvas.width/chartWidth,h=drawCanvas.height/chartHeight;
    for(let y=0;y<chartHeight;y++)for(let x=0;x<chartWidth;x++){
      const index=Math.min(chart[y*chartWidth+x],drawingYarns.length-1);
      drawCtx.fillStyle='#'+(drawingYarns[index]||'ece7d7');
      drawCtx.fillRect(x*w,y*h,w,h);
    }
    drawCtx.strokeStyle='#11110f55';drawCtx.lineWidth=1;
    drawCtx.beginPath();
    for(let i=0;i<=chartWidth;i++){drawCtx.moveTo(i*w,0);drawCtx.lineTo(i*w,drawCanvas.height);}
    for(let i=0;i<=chartHeight;i++){drawCtx.moveTo(0,i*h);drawCtx.lineTo(drawCanvas.width,i*h);}
    drawCtx.stroke();
    if(cursor && document.activeElement===drawCanvas){
      const cells=[],mask=new Set();
      brushCells(cursor[0],cursor[1],penSize.value,(x,y)=>{cells.push([x,y]);mask.add(x+','+y);},chartWidth,chartHeight);
      const edge=(x,y,u,v)=>{drawCtx.moveTo(x*w,y*h);drawCtx.lineTo(u*w,v*h);};
      drawCtx.beginPath();
      for(const [x,y] of cells){
        if(!mask.has((x-1)+','+y))edge(x,y,x,y+1);
        if(!mask.has((x+1)+','+y))edge(x+1,y,x+1,y+1);
        if(!mask.has(x+','+(y-1)))edge(x,y,x+1,y);
        if(!mask.has(x+','+(y+1)))edge(x,y+1,x+1,y+1);
      }
      drawCtx.strokeStyle='#ece7d7';drawCtx.lineWidth=4;drawCtx.stroke();
      drawCtx.strokeStyle='#11110f';drawCtx.lineWidth=2;drawCtx.stroke();
    }
  }
  function rememberChart(){
    history.push(chart.slice());if(history.length>32)history.shift();drawUndo.disabled=false;
  }
  function updateDrawing(){
    transition=null;
    drawEditor();
    if(drawingOpen){draftDirty=drawMode.value!==draftLayout||chart.some((v,i)=>v!==draftStart[i]);draw();}
  }
  function drawStroke(from,to,size=penSize.value){
    brushStroke(from,to,size,(x,y)=>{chart[y*chartWidth+x]=erasing?0:brush;},chartWidth,chartHeight);updateDrawing();
  }
  drawCanvas.onpointerdown=e=>{
    if(!drawingOpen || panChart || drawingPointer!==null || (e.pointerType==='mouse'&&e.button!==0))return;
    const cell=point(e.clientX,e.clientY,drawCanvas.getBoundingClientRect(),chartWidth,chartHeight);if(!cell)return;
    drawingPointer=e.pointerId;strokeSize=penSize.value;drawCanvas.setPointerCapture(e.pointerId);
    rememberChart();cursor=cell;drawStroke(cell,cell,strokeSize);e.preventDefault();
  };
  drawCanvas.onpointermove=e=>{
    if(e.pointerId!==drawingPointer)return;
    const cell=point(e.clientX,e.clientY,drawCanvas.getBoundingClientRect(),chartWidth,chartHeight);if(!cell)return;
    const from=cursor;cursor=cell;drawStroke(from,cell,strokeSize);
  };
  const endStroke=e=>{if(e.pointerId===drawingPointer)drawingPointer=null;};
  drawCanvas.onpointerup=e=>{
    if(e.pointerId!==drawingPointer)return;
    const cell=point(e.clientX,e.clientY,drawCanvas.getBoundingClientRect(),chartWidth,chartHeight);
    if(cell&&cursor&&(cell[0]!==cursor[0]||cell[1]!==cursor[1])){const from=cursor;cursor=cell;drawStroke(from,cell,strokeSize);}
    endStroke(e);
  };
  drawCanvas.onpointercancel=drawCanvas.onlostpointercapture=endStroke;
  drawCanvas.onfocus=()=>{cursor??=[chartWidth>>1,chartHeight>>1];drawEditor();};drawCanvas.onblur=drawEditor;
  drawCanvas.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      cursor??=[chartWidth>>1,chartHeight>>1];const [x,y]=cursor;
      cursor=[Math.max(0,Math.min(chartWidth-1,x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0))),Math.max(0,Math.min(chartHeight-1,y+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)))];
      drawEditor();e.preventDefault();
    }else if(e.key===' '||e.key==='Enter'){cursor??=[chartWidth>>1,chartHeight>>1];rememberChart();drawStroke(cursor,cursor);e.preventDefault();}
  };
  drawErase.onclick=()=>{erasing=!erasing;updateBrush();};
  drawUndo.onclick=()=>{if(!history.length)return;chart.set(history.pop());drawUndo.disabled=!history.length;updateDrawing();};
  control('draw-clear').onclick=()=>{if(!chart.some(Boolean))return;rememberChart();chart.fill(0);updateDrawing();};
  drawMode.onchange=updateDrawing;
  function fitChart(){
    const scroll=control('draw-scroll');
    const fit=Math.min(530,chartWidth*16,420*chartWidth/(.75*chartHeight));
    const zoom=zoomChart>0;
    drawCanvas.style.width=(zoom?Math.max(fit,chartWidth*8)*Math.pow(1.5,zoomChart):fit)+'px';
    drawCanvas.style.maxWidth=zoom?'none':'100%';
    control('draw-zoom').disabled=zoomChart>=4;
    control('draw-zoom-out').disabled=zoomChart===0;
    control('draw-pan').hidden=!zoom;
    if(!zoom){panChart=false;scroll.scrollLeft=scroll.scrollTop=0;}
    control('draw-pan').setAttribute('aria-pressed',String(panChart));
    drawCanvas.classList.toggle('is-panning',panChart);
  }
  control('draw-zoom').onclick=()=>{zoomChart=Math.min(4,zoomChart+1);fitChart();};
  control('draw-zoom-out').onclick=()=>{zoomChart=Math.max(0,zoomChart-1);fitChart();};
  control('draw-pan').onclick=()=>{panChart=!panChart;fitChart();};
  function closeDrawing(){
    drawingOpen=false;draftDirty=false;drawPanel.hidden=true;
    drawingPointer=null;cursor=null;drawButton.setAttribute('aria-expanded','false');
    drawButton.textContent='draw pattern';
    pattern.disabled=!!photo||!!video;
    syncBotanicalButton();
  }
  drawButton.onclick=()=>{
    if(photo||video||pending)return;
    transition=null;
    if(drawingOpen){closeDrawing();draw();return;}
    const customActive=pattern.value==='your-pattern' && activeChart;
    if(customActive){chart=activeChart.slice();chartWidth=activeWidth;chartHeight=activeHeight;drawMode.value=activeLayout;}
    else {
      // Sample the actual centered stage cells with the same rendered yarn
      // index mapping as paint(), not an invented or blank motif.
      chartFor(art,designs[pattern.value],null,true);
      const indexMap=drawingYarns.length===2?[0,1,0,1]:drawingYarns.length===3?[0,2,1,2]:[0,3,1,2];
      const sampled=new Map(art.cells.map((s,i)=>[s.x+','+s.y,indexMap[renderColor(art.chart[i],null)]]));
      const full=seedPattern((x,y)=>sampled.get(x+','+y)??0,art.across,art.down);
      const tile=editableTile(full,art.across,art.down);
      chart=tile.data;chartWidth=tile.width;chartHeight=tile.height;
      drawMode.value='repeat';
    }
    draftStart=chart.slice();draftLayout=drawMode.value;
    drawCanvas.width=chartWidth*12;drawCanvas.height=chartHeight*9;
    control('draw-size').textContent=chartWidth+' × '+chartHeight+' stitches';
    zoomChart=0;fitChart();
    history.length=0;drawUndo.disabled=true;erasing=false;brush=Math.min(1,drawingYarns.length-1);penSize.value='1';
    drawingOpen=true;draftDirty=false;drawPanel.hidden=false;drawButton.setAttribute('aria-expanded','true');
    drawButton.textContent='cancel drawing';pattern.disabled=true;syncBotanicalButton();updateBrush();drawEditor();
    drawCanvas.focus({preventScroll:true});
  };
  control('draw-cancel').onclick=()=>{closeDrawing();draw();drawButton.focus();};
  control('draw-apply').onclick=()=>{
    if(!drawingOpen)return;
    if(!draftDirty){closeDrawing();draw();drawButton.focus();return;}
    activeChart=chart.slice();activeLayout=drawMode.value;activeWidth=chartWidth;activeHeight=chartHeight;
    if(!Array.from(pattern.options).some(o=>o.value==='your-pattern'))pattern.prepend(new Option('your pattern','your-pattern'));
    pattern.value='your-pattern';closeDrawing();build();draw();animate();drawButton.focus();
  };
  // A modal fills the viewport even when native fullscreen is unavailable.
  const expand=control('expand');
  const viewer=document.createElement('dialog');
  viewer.id='stitch-view';
  viewer.setAttribute('aria-label','Stitch');
  viewer.innerHTML=`<div><div class="knit-screen-controls" role="group" aria-label="Full screen controls">
    <div class="knit-screen-group" role="group" aria-label="Randomize">
      <button type="button">randomize all</button>
      <button type="button" aria-label="Randomize colors only">colors</button>
      <button type="button" aria-label="Randomize pattern only">pattern</button>
    </div>
    <div class="knit-screen-other">
      <div class="knit-screen-group" role="group" aria-label="Playback">
        <button type="button" hidden>watch</button>
        <button type="button">pause</button>
      </div>
      <div class="knit-screen-group" role="group" aria-label="Output">
        <button type="button">export png</button>
        <button type="button" aria-label="Exit full screen">exit</button>
      </div>
    </div>
  </div></div>`;
  document.body.append(viewer);
  const screen=viewer.firstChild;
  const [shuffle,fullColors,fullPattern,watchButton,pause,png,exit]=screen.querySelectorAll('button');
  shuffle.onclick=()=>control('random').click();
  fullColors.onclick=()=>control('random-colors').click();
  fullPattern.onclick=()=>control('random-pattern').click();
  png.onclick=()=>control('save').click();
  function resumeClock() {
    if(pausedAt!==null&&transition)transition.start+=performance.now()-pausedAt;
    pausedAt=null;
  }
  pause.onclick=()=>{
    if(watch){watch.paused=!watch.paused;animate();return;}
    if (!moving) return play.click();
    if (pausedAt===null) pausedAt=performance.now();
    else resumeClock();
    animate();
  };

  let native=false, restoreFocus=false;
  function leave() {
    if (!viewer.open) return;
    if(watch)releaseWatch();
    clearWatchOutro();transition=null;
    native=false;
    if (document.fullscreenElement===screen) {
      restoreFocus=true;
      document.exitFullscreen().catch(()=>{restoreFocus=false;});
    }
    fullGrid=null;
    preview.width=preview.height=1;
    draw();
    viewer.close();
    animate();
    expand.focus({preventScroll:true});
  }
  expand.onclick=()=>{
    viewer.showModal();
    fitScreen();
    syncWatchButton();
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
  let watch=null,watchOutro=null,outroTimer;
  function watchEligible(){
    return viewer.open&&!panel.hidden&&!!fullGrid&&!pending&&!drawingOpen&&!recorder&&!reduced.matches;
  }
  function syncWatchButton(){
    watchButton.hidden=!viewer.open;
    watchButton.disabled=!watch&&!watchEligible();
    watchButton.textContent=watch?'stop watch':'watch';
    watchButton.title=watch?.soundMessage|| (watch?.media?'':'The 404 horse woven into a moving tapestry');
    watchButton.setAttribute('aria-pressed',String(!!watch));
    watchButton.setAttribute('aria-label',watch?(watch.media?'Stop Watch':'Cancel loading Watch'):'Watch the 404 tapestry');
  }
  function copyWatchCanvas(source){
    const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;
    copy.getContext('2d').drawImage(source,0,0);return copy;
  }
  function discardCanvas(copy){if(copy){copy.width=copy.height=1;}}
  function clearWatchOutro(){
    clearTimeout(outroTimer);
    if(watchOutro){discardCanvas(watchOutro.canvas);discardCanvas(watchOutro.restore);}
    watchOutro=null;
  }
  const WATCH_RETURN=3200;
  function renderLoopMorph(state,key,context,from,to,progress){
    if(!from||!to)return false;
    const p=morphPitch(from.pitch,to.pitch,progress),width=to.width,height=to.height;
    let grid=state[key];
    if(!grid||grid.pitch!==p||grid.width!==width||grid.height!==height){
      grid=state[key]=layout(width,height,p,'jersey');grid.pitch=p;
    }
    const size=Math.ceil(p*2);
    const ground=chart=>{const n=new Map();for(const t of chart.tiles){const c=yarnTileInfo.get(t)?.color;if(c)n.set(c,(n.get(c)||0)+1);}return [...n].sort((a,b)=>b[1]-a[1])[0]?.[0];};
    const colorKey=key+'Colors';let bounds=state[colorKey];
    if(!bounds||bounds.source!==from)bounds=state[colorKey]={source:from,a:ground(from),b:ground(to)};
    const support=(chart,u,v,bg)=>[[chart.pitch/chart.width,0],[-chart.pitch/chart.width,0],[0,chart.pitch*.75/chart.height],[0,-chart.pitch*.75/chart.height]].reduce((n,[dx,dy])=>{const c=yarnTileInfo.get(loopAt(chart,u+dx,v+dy))?.color;return n+Number(!!c&&c!==bg);},0);
    const tint=(color,variant)=>{state.morphTint??=new Map();const key=size+'|'+variant+'|'+color;let tile=state.morphTint.get(key);
      if(!tile){if(state.morphTint.size>=144)state.morphTint.delete(state.morphTint.keys().next().value);tile=tintTile(atlas[variant],color,Math.min(gauge,size));state.morphTint.set(key,tile);}return tile;};
    context.fillStyle='#1c1017';context.fillRect(0,0,width,height);
    for(const cell of grid.cells){
      const u=cell.x*p/width,v=cell.y*p*.75/height,a=loopAt(from,u,v),b=loopAt(to,u,v);
      const ai=yarnTileInfo.get(a),bi=yarnTileInfo.get(b);
      let weight=loopBlend(u,v,progress);
      if(progress>0&&progress<1&&ai&&bi&&bounds.a&&bounds.b){
        const oldFg=ai.color!==bounds.a,newFg=bi.color!==bounds.b;
        if(oldFg===newFg&&ai.color!==bi.color){
          // One opaque physical yarn tile. Recolor shared motifs without
          // layering silhouettes or repeatedly fading the entire swatch.
          const chosen=weight<.5?ai:bi;cell.shown=tint(blendYarnColor(ai.color,bi.color,progress),chosen.variant);
        }else{
          if(oldFg!==newFg)weight=motifLoopBlend(progress,oldFg,newFg,support(from,u,v,bounds.a),support(to,u,v,bounds.b));
          cell.shown=loopTile(a,b,weight);
        }
      }else cell.shown=loopTile(a,b,weight);
      if(cell.shown)context.drawImage(cell.shown,cell.left,cell.top,size,size);
    }
    return true;
  }
  function fallbackWatchBlend(context,copy,progress,width,height){
    // Only a missing/partly unavailable media chart reaches this fallback.
    if(!copy||progress>=1)return;
    context.drawImage(copy,0,0,width,height);
  }
  function beginWatchOutro(){
    clearWatchOutro();
    if(!viewer.open||!fullGrid||!watch||reduced.matches||(!watch.media&&!watch.returnOriginal))return;
    const visible=watch.grid;
    watchOutro={canvas:copyWatchCanvas(preview),from:captureLoopChart(visible,visible?.pitch)||watch.priorChart,start:performance.now(),first:true,displayGrid:null,deferFit:false};
    if((pausedAt!==null||!moving)&&!photo&&!video){
      // Reentry can use the partial exit image for the next entrance, but
      // the paused ordinary swatch still owns the eventual return endpoint.
      if(watch.returnOriginal){
        watchOutro.restore=watch.returnOriginal;
        watch.returnOriginal=null;
      }else{
        watchOutro.restore=watch.prior;
        watch.prior=null;
      }
    }
    // A paused normal generator still needs its short return transition.
    if(!moving||pausedAt!==null||photo){
      const tick=()=>{if(!watchOutro||watch||!viewer.open||document.hidden)return;draw();if(watchOutro)outroTimer=setTimeout(tick,67);};
      outroTimer=setTimeout(tick,67);
    }
  }
  function releaseWatch(){
    const state=watch;if(!state)return null;
    watch=null;clearTimeout(timer);state.controller.abort();
    try{state.sound?.dispose();}catch{}
    discardCanvas(state.prior);discardCanvas(state.priorExport);discardCanvas(state.returnOriginal);
    state.returnOriginal=null;
    state.bank.clear();state.media=null;state.grid=null;state.exportGrid=null;
    state.priorChart=state.priorExportChart=state.previewMorph=state.exportMorph=null;
    state.botanicalCharts?.clear();state.botanicalJobs?.clear();
    syncWatchButton();return state;
  }
  function stopWatch(){
    if(!watch)return;
    beginWatchOutro();
    releaseWatch();transition=null;
    if(!document.hidden){fitScreen();draw();}animate();
  }
  function watchPitchFor(grid){
    return watch?.priorChart?.pitch ?? pitch;
  }
  function watchGridFor(grid){
    const fine=watchPitchFor(grid);
    const result=layout(grid.width,grid.height,fine,'jersey');
    result.pitch=fine;return result;
  }
  watchButton.onclick=()=>{
    if(watch){stopWatch();return;}
    if(!watchEligible()||document.hidden)return;
    cancelBotanical();
    const previousMorph=watchOutro?.displayGrid;
    const priorChart=previousMorph?captureLoopChart(previousMorph,previousMorph.pitch):watchOutro?.from||captureLoopChart(fullGrid,pitch);
    // Transfer the return endpoint before disposing the interrupted outro.
    // The entrance chart and copy still describe what is actually visible.
    const returnOriginal=watchOutro?.restore||null;
    if(watchOutro)watchOutro.restore=null;
    clearWatchOutro();
    // Copy the ACTUAL visible pixels, including a partly revealed random
    // pattern, current texture, density, or local media frame. Nothing
    // changes onscreen before the original 404 image finishes decoding.
    const prior=copyWatchCanvas(preview);
    paint(art,ctx);
    const priorExport=copyWatchCanvas(canvas),colors=activeYarns().slice();
    const priorExportChart=captureLoopChart(art,pitch);
    const state={prior,priorExport,returnOriginal,priorChart,priorExportChart,previewMorph:null,exportMorph:null,elapsed:0,last:performance.now(),paused:false,bank:new Map(),controller:new AbortController(),media:null,deferFit:false,grid:null,exportGrid:null,sourceType:texture.value,botanicalCharts:new Map(),botanicalJobs:new Map(),botanicalFailed:new Set()};
    try{state.director=makeTapestryDirector({seed:seedWatch(pattern.value,colors,globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296)),initialYarns:colors,initialPattern:pattern.value,palettes:[...wadaPalettes,['006a44','fdb913','c1272d']],designs,categories,viewport:{width:fullGrid.width,height:fullGrid.height,pitch:priorChart?.pitch??pitch}});}
    catch(error){discardCanvas(prior);discardCanvas(priorExport);
      if(returnOriginal?.width===preview.width&&returnOriginal.height===preview.height)previewCtx.drawImage(returnOriginal,0,0);
      discardCanvas(returnOriginal);watchButton.textContent='try watch again';watchButton.title='Watch could not prepare this swatch';console.warn('Watch preparation failed',error?.message);return;}
    watch=state;transition=null;clearTimeout(timer);video?.pause();
    // Use the same first-party sound. Start both zero/active gain streams
    // inside this explicit click and let real metadata drive the crossfade.
    try{state.sound=createWatchSound(WATCH_SOUND,message=>{if(watch===state){state.soundMessage=message;syncWatchButton();}});state.sound.start();}
    catch{state.soundMessage='Sound unavailable; visual playback continues';}
    syncWatchButton();animate();
    const firstPlant=prepareWatchBotany(state,state.director.cues[0]?.botany);
    Promise.all([loadWatchFrames(state.controller.signal),firstPlant]).then(([media])=>{
      if(watch!==state)return;
      if(!watchEligible()){stopWatch();return;}
      state.media=media;state.last=performance.now();prefetchWatchBotany(state,0);draw();animate();
    }).catch(()=>{if(watch===state){stopWatch();watchButton.title='404 animation could not be loaded';}});
  };
  function prepareWatchBotany(state,descriptor){
    const key=botanicalKey(descriptor);
    if(!key||state.botanicalFailed.has(key))return Promise.resolve(null);
    if(state.botanicalCharts.has(key))return Promise.resolve(state.botanicalCharts.get(key));
    if(state.botanicalJobs.has(key))return state.botanicalJobs.get(key);
    // Actual site Botanical converter. Render the planned plant once, off
    // screen; subsequent Watch frames only sample counted yarn roles.
    const job=(state.botanicalSerial||Promise.resolve()).then(async()=>{
      const module=await import('/misc/stitch-botany-study.js?v=watch21-botany1'),factory=botanicalFactory||module.createBotanicalStudy;
      if(watch!==state||state.controller.signal.aborted)return null;
      const size={width:104,height:146,fieldWidth:98,fieldHeight:140};let chart=null;
      if(descriptor.routeStyle==='weave'){
        try{const a=await factory({...descriptor,weaveStem:0},size);if(watch!==state||state.controller.signal.aborted)return null;
          const b=await factory({...descriptor,weaveStem:1},size);chart=module.mergeTrainedWeave(a,b);}
        catch{}
      }
      if(!chart&&watch===state&&!state.controller.signal.aborted)chart=await factory({...descriptor,routeStyle:descriptor.routeStyle==='weave'?'perimeter':descriptor.routeStyle},size);
      if(chart&&descriptor.interior&&watch===state&&!state.controller.signal.aborted){
        // Atomic store: a late/failed interior raster cannot alter a frozen
        // cue halfway through display. One bounded extra, independent render.
        try{
          const interior=await factory(descriptor.interior,{width:48,height:64,fieldWidth:42,fieldHeight:58});
          if(interior?.data?.length===interior.width*interior.height&&interior.data.some(v=>v>0))chart={...chart,interior};
        }catch{} // retain the known counted motif fallback
      }
      if(watch===state&&!state.controller.signal.aborted)state.botanicalCharts.set(key,chart);
      return chart;
    }).catch(()=>{if(watch===state)state.botanicalFailed.add(key);return null;}).finally(()=>state.botanicalJobs.delete(key));
    state.botanicalJobs.set(key,job);state.botanicalSerial=job;return job;
  }
  function prefetchWatchBotany(state,index){
    if(state.plantIndex===index)return;state.plantIndex=index;
    const cues=state.director.cues,planned=new Map();
    for(let offset=0;offset<8&&planned.size<3;offset++){
      const descriptor=cues[(index+offset)%cues.length]?.botany;
      if(descriptor)planned.set(botanicalKey(descriptor),descriptor);
    }
    for(const key of state.botanicalCharts.keys())if(!planned.has(key))state.botanicalCharts.delete(key);
    // One job at a time, in look-ahead order, no render competition.
    (async()=>{for(const descriptor of planned.values()){
      if(watch!==state||state.controller.signal.aborted||state.plantIndex!==index)return;
      await prepareWatchBotany(state,descriptor);
    }})();
  }
  function tileForWatch(state,color,variant,cellPitch){
    const width=Math.min(gauge,Math.ceil(2*cellPitch)),key=width+'|'+color;
    let group=state.bank.get(key);
    if(!group){if(state.bank.size>=22)state.bank.delete(state.bank.keys().next().value);group=[];state.bank.set(key,group);}
    return group[variant]??(group[variant]=tintTile(atlas[variant],color,width));
  }
  function endpoint(shot,cue,ready,grid,media,frame,skipHorseInk=false) {
    const viewport={width:grid.width,height:grid.height,pitch:grid.pitch};
    // Reserve the plant if the supplemental centre cannot clear its branches.
    // Never cut the vine back to fit a numeral or a horse.
    if(ready&&cue.botany&&!botanicalInteriorClear(shot.botanicalCharts.get(botanicalKey(cue.botany)),cue,grid,grid.pitch))
      cue={...cue,symbol:null,horseVisible:false,innerFrame:false};
    const pose=cue.horseVisible?projectTapestryLayout(cue,viewport):{horses:[],ornaments:[],layout:cue.horseLayout};
    if(!pose)return null;
    const still={cue,next:cue,layoutCue:cue,age:0,p:0,roles:cue.roles,skipHorseInk,
      horses:pose.horses,ornaments:pose.ornaments,horseLayout:pose.layout,
      horsePresence:cue.horseVisible?1:0,phase:cue.phase,overlay:0,
      botanical:{from:cue.botany,to:null,p:0},botanicalCharts:shot.botanicalCharts,
      botanicalReadyFrom:ready,botanicalReadyTo:ready};
    const names=Object.keys(cue.roles),part=new Uint8Array(grid.cells.length),field=new Uint8Array(part.length),wood=new Uint8Array(part.length);
    const role=grid.cells.map((cell,i)=>{
      const color=watchYarn(still,media,frame,grid,cell,grid.pitch,designs);
      const key=names.find(k=>cue.roles[k]===color);
      if(key!=='ground')part[i]=still.part;
      field[i]=Number(still.part===1);
      if(part[i]===4&&still.stem)wood[i]=1;
      return key;
    });
    const chart={part,role,field,cue};
    if(ready&&cue.botany){rootFrame(grid,chart,wood,cue.botany);chart.wood=wood;}
    return chart;
  }
  function structuralWatchChart(shot,grid,media,frame,a,b,progress=shot.p,entrySource=null){
    const viewport={width:grid.width,height:grid.height,pitch:grid.pitch};
    const pose=projectTapestryTransition(a,b,progress,viewport);
    const active=progress<.5?a:b;
    const moving={...shot,cue:a,next:b,p:progress,layoutCue:active,
      horses:pose.horses,ornaments:pose.ornaments,horseLayout:pose.horseLayout,horsePresence:pose.presence,
      flowTime:shot.clock,structural:true,skipHorseInk:true,entrySource};
    // Render the geometric rail and live ornament from the current pose.
    // Endpoint charts cannot follow a moving horse, which was the old
    // source of disconnected medallions and frozen decorative frames.
    const byColor=new Map(Object.entries(shot.roles).reverse().map(([k,v])=>[v,k]));
    return grid.cells.map(cell=>{
      const role=byColor.get(watchYarn(moving,media,frame,grid,cell,grid.pitch,designs))||'ground';
      return watchHorseComposite(moving,media,frame,grid,cell,grid.pitch,designs,role)||role;
    });
  }
  // Counted terminal foliage may breathe while the rooted plant rests.
  // Never recolour/fade a sprite or interrupt the plant's authentic wood:
  // protect every wood cell and its full path to a root. Only last leaf
  // tips of unprotected subtrees move through their existing source cells.
  function botanicalTipPrune(chart,age,hold,grid){
    if(!chart?.growth||!chart.parent||!chart.wood||!(hold>0))return null;
    if(!chart.tipMotion){
      const n=chart.part.length,protectedCells=new Uint8Array(n),depth=new Int16Array(n),branch=new Int32Array(n).fill(-1),groups=new Map();
      for(const root of chart.roots||[])protectedCells[root]=1;
      for(let i=0;i<n;i++)if(chart.part[i]===4&&chart.wood[i]){
        let k=i,count=0;while(k>=0&&!protectedCells[k]&&count++<=n){protectedCells[k]=1;k=chart.parent[k];}
      }
      for(let i=0;i<n;i++)if(chart.part[i]===4&&!protectedCells[i]){
        const path=[];let k=i,count=0;
        while(k>=0&&chart.part[k]===4&&!protectedCells[k]&&branch[k]<0&&count++<=n){path.push(k);k=chart.parent[k];}
        if(!path.length)continue;
        const root=k>=0&&branch[k]>=0?branch[k]:path.at(-1);
        let d=k>=0&&branch[k]>=0?depth[k]:0;
        let group=groups.get(root);if(!group){group={root,max:0,ids:[]};groups.set(root,group);}
        for(let j=path.length-1;j>=0;j--){let q=path[j];branch[q]=root;depth[q]=++d;group.ids.push(q);group.max=Math.max(group.max,d);}
      }
      chart.tipMotion={protectedCells,depth,groups:[...groups.values()].filter(g=>g.max>=3)};
    }
    const {depth,groups}=chart.tipMotion;
    const mask=new Uint8Array(chart.part.length),env=Math.max(0,Math.min(1,age/1500,(hold-age)/1500));
    if(!env)return mask;
    for(const g of groups){
      const c=grid.cells[g.root],phase=c.x*.19+c.y*.13,period=5800+900*Math.abs(Math.sin(phase));
      const wave=.5-.5*Math.cos(age*2*Math.PI/period+phase);
      const cut=g.max*(1-.42*env*wave);
      for(const i of g.ids)if(depth[i]>cut)mask[i]=1;
    }
    return mask;
  }
  function watchChart(shot,grid,media,frame){
    if(!shot.botanicalReadyFrom&&(!shot.p||!shot.botanicalReadyTo)){
      grid.bridge=null;grid.rest=null;
      return structuralWatchChart(shot,grid,media,frame,shot.cue,shot.p?shot.next:shot.cue);
    }
    if(!shot.p){
      grid.bridge=null;
      if(grid.rest?.cue!==shot.cue){
        const chart=endpoint(shot,shot.cue,shot.botanicalReadyFrom,grid,media,frame,true);
        if(!chart)return null;
        grid.rest={cue:shot.cue,chart};
      }
      const a=grid.rest.chart,pose=projectTapestryTransition(a.cue,a.cue,0,{width:grid.width,height:grid.height,pitch:grid.pitch});
      const tipPrune=a.cue.botany&&shot.botanicalReadyFrom?botanicalTipPrune(a,shot.age,a.cue.hold,grid):null;
      const moving={...shot,cue:a.cue,next:a.cue,horses:pose.horses,horsePresence:pose.presence};
      return a.role.map((role,i)=>{
        const cell=grid.cells[i];
        if(tipPrune?.[i])role='ground';
        if(a.field[i]&&a.cue.fieldTreatment!=='diagonal')role=watchFieldRole(a.cue,designs,cell.x,cell.y,shot.age,shot.roles,shot.botanicalReadyFrom);
        return watchHorseComposite(moving,media,frame,grid,cell,grid.pitch,designs,role)||role;
      });
    }
    if(grid.bridge?.cue!==shot.cue){
      const a=endpoint(shot,shot.cue,shot.botanicalReadyFrom,grid,media,frame,true);
      const b=endpoint(shot,shot.next,shot.botanicalReadyTo,grid,media,frame,true);
      if(!a||!b)return null;
      grid.bridge={cue:shot.cue,a,b,...connect(grid,a,b)};
    }
    const {a,b,when,clear}=grid.bridge;
    const pose=projectTapestryTransition(a.cue,b.cue,shot.p,{width:grid.width,height:grid.height,pitch:grid.pitch});
    const moving={...shot,cue:a.cue,next:b.cue,horses:pose.horses,horsePresence:pose.presence};
    return when.map((t,i)=>{
      const next=shot.p>=t,cleared=!next&&clear?.[i]&&shot.p>=clear[i],cell=grid.cells[i],source=next?b:a;
      let role=next?b.role[i]:cleared?'ground':a.role[i];
      if(!cleared&&!next&&source.field[i]&&source.cue.fieldTreatment!=='diagonal')role=watchFieldRole(source.cue,designs,cell.x,cell.y,shot.age,shot.roles,shot.botanicalReadyFrom);
      return watchHorseComposite(moving,media,frame,grid,cell,grid.pitch,designs,role)||role;
    });
  }
  function paintWatch(normal,context){
    const state=watch;if(!state?.media)return;
    const exporting=normal===art,key=exporting?'exportGrid':'grid';
    let grid=state[key];
    if(!grid||grid.width!==normal.width||grid.height!==normal.height)grid=state[key]=watchGridFor(normal);
    const elapsed=state.elapsed,shot=state.director.at(elapsed);
    shot.botanicalCharts=state.botanicalCharts;prefetchWatchBotany(state,shot.index);
    // A missing/late botanical raster never produces a blank swatch; freeze
    // availability once a cue begins to reveal and retain the real field.
    if(state.lastBotanicalIndex>shot.index)state.botanicalDecisions?.clear();
    state.lastBotanicalIndex=shot.index;state.botanicalDecisions??=new Map();
    const ready=(cue,freeze)=>{if(!cue.botany)return false;const key=botanicalKey(cue.botany),chart=state.botanicalCharts.get(key),valid=!!chart?.data&&chart.data.length===chart.width*chart.height&&chart.data.some(v=>v>0)&&Math.min(grid.width,grid.height)>28*grid.pitch;
      if(freeze&&!state.botanicalDecisions.has(cue.start))state.botanicalDecisions.set(cue.start,valid);
      return valid&&(state.botanicalDecisions.get(cue.start)??true);};
    shot.botanicalReadyFrom=ready(shot.cue,true);shot.botanicalReadyTo=ready(shot.next,shot.p>0);
    const prior=exporting?state.priorExport:state.prior;
    const source=exporting?state.priorExportChart:state.priorChart;
    const opening=source && elapsed<state.director.cues[0].length;
    if(opening&&!shot.p){
      context.drawImage(prior,0,0,grid.width,grid.height);
      return;
    }
    const frame=frameAt(state.media,shot.clock);
    let chart;
    if(opening){
      if(!grid.entry){
        const target=endpoint(shot,shot.next,shot.botanicalReadyTo,grid,state.media,frame,true);
        if(target){
          const tiles=grid.cells.map(c=>loopAt(source,c.x*grid.pitch/grid.width,c.y*.75*grid.pitch/grid.height));
          grid.entry={...entryPlan(grid,tiles,t=>yarnTileInfo.get(t)?.color,target),target};
          // Carry the actual existing yarn roles into the incoming tapestry.
          // Recolor the surviving loops gradually before their motifs move.
          const rgb=c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
          const d=(a,b)=>rgb(a).reduce((n,v,i)=>n+(v-rgb(b)[i])**2,0);
          const colors=[...new Set(grid.entry.colors)].filter(c=>/^[0-9a-f]{6}$/i.test(c));
          const foreground=colors.filter(c=>c!==grid.entry.ground).sort((a,b)=>d(b,grid.entry.ground)-d(a,grid.entry.ground));
          grid.entry.carriedRoles=new Map([[grid.entry.ground,'ground']]);
          if(foreground.length)grid.entry.carriedRoles.set(foreground.shift(),target.cue.horseVisible?'field':'ink');
          foreground.forEach(c=>grid.entry.carriedRoles.set(c,(target.cue.horseVisible?['field','border']:['field','border','ink']).sort((a,b)=>d(c,target.cue.roles[a])-d(c,target.cue.roles[b]))[0]));
          grid.entry.sourceRoles=grid.entry.tiles.map(tile=>grid.entry.carriedRoles.get(yarnTileInfo.get(tile)?.color)||'ground');
          const byCell=new Map(grid.cells.map((cell,i)=>[cell.x+65536*cell.y,grid.entry.sourceRoles[i]]));
          grid.entry.sourceSampler=(x,y)=>byCell.get(x+65536*y)||'ground';
        }
      }
      chart=grid.entry?.target.role;
      if(chart&&!shot.botanicalReadyTo){
        // Plan the first live frame on the same lattice as the original
        // swatch, retaining source motifs as the rail and horse emerge.
        chart=structuralWatchChart(shot,grid,state.media,frame,{...shot.cue,horseVisible:false},grid.entry.target.cue,shot.p,grid.entry.sourceSampler);
        grid.entry.live=true;
      }
      if(chart){
        const pose=projectTapestryTransition({...shot.cue,horseVisible:false},grid.entry.target.cue,shot.p,{width:grid.width,height:grid.height,pitch:grid.pitch});
        const moving={...shot,next:grid.entry.target.cue,horses:pose.horses,horsePresence:pose.presence};
        grid.entry.motion=moving;
      }
    }else{
      grid.entry=null;
      chart=watchChart(shot,grid,state.media,frame);
    }
    if(!chart){
      // Preserve the admitted group, never crop a procession or shrink it
      // below the legibility floor in the fixed-size PNG export.
      if(exporting){
        const scale=Math.min(grid.width/preview.width,grid.height/preview.height),w=preview.width*scale,h=preview.height*scale;
        context.fillStyle='#'+shot.roles.ground;context.fillRect(0,0,grid.width,grid.height);
        context.drawImage(preview,(grid.width-w)/2,(grid.height-h)/2,w,h);
      }
      return;
    }
    context.fillStyle='#1c1017';context.fillRect(0,0,grid.width,grid.height);
    const width=Math.ceil(grid.pitch*2);
    for(const [i,cell] of grid.cells.entries()){
      const original=opening&&(grid.entry.live?shot.p<.30&&chart[i]===grid.entry.sourceRoles[i]:shot.p<grid.entry.when[i]);
      const info=original?yarnTileInfo.get(grid.entry.tiles[i]):null;
      const carriedRole=info&&grid.entry.carriedRoles.get(info.color);
      const carryColor=carriedRole?blendYarnColor(info.color,shot.roles[carriedRole],Math.max(0,Math.min(1,grid.entry.live?shot.p/.30:(shot.p-.05)/.64))):info?.color;
      const horse=opening&&original?watchHorseComposite(grid.entry.motion,state.media,frame,grid,cell,grid.pitch,designs,chart[i],carryColor):null;
      cell.shown=horse?tileForWatch(state,shot.roles[horse],cell.variant,grid.pitch)
        : original ? (carryColor&&carryColor!==info.color?tileForWatch(state,carryColor,info.variant,grid.pitch):grid.entry.tiles[i])
        : tileForWatch(state,shot.roles[chart[i]],cell.variant,grid.pitch);
      context.drawImage(cell.shown,cell.left,cell.top,width,width);
    }
  }
  function animateWatch(){
    const state=watch;if(!state)return;
    const playing=!state.paused&&!document.hidden;
    pause.hidden=false;pause.textContent=state.paused?'resume':'pause';
    if(!playing){state.sound?.pause();return;}
    state.sound?.start();
    if(!state.media)return;
    state.last=performance.now();
    function tick(){
      if(watch!==state||state.paused||document.hidden)return;
      if(!watchEligible()){releaseWatch();draw();animate();return;}
      const now=performance.now();state.elapsed+=Math.min(180,now-state.last);state.last=now;
      if(state.elapsed>=WATCH_DURATION&&state.deferFit){state.deferFit=false;fitScreen();}
      draw();timer=setTimeout(tick,Math.max(20,83-(performance.now()-now)));
    }
    timer=setTimeout(tick,83);
  }
  function fitScreen() {
    if (!viewer.open || !screen.clientWidth || !screen.clientHeight) return;
    // Keep the exact displayed canvas during load and entry. If the device
    // rotates, let CSS fit that canvas until the ingress wave is complete.
    if(watch&&(!watch.media||watch.elapsed<WATCH_DURATION)&&fullGrid){watch.deferFit=true;return;}
    if(watchOutro&&fullGrid){watchOutro.deferFit=true;return;}
    const w=screen.clientWidth,h=screen.clientHeight;
    const scale=Math.min(1440/Math.max(w,h),Math.sqrt(1296000/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if (fullGrid && preview.width===width && preview.height===height) return;
    if(watch){
      const viewport={width,height,pitch:watchPitchFor({width,height})};
      if(watch.director.cues.some(c=>c.horseVisible&&!projectTapestryLayout(c,viewport)))return; // keep admitted canvas, CSS fits it
    }
    preview.width=width;
    preview.height=height;
    fullGrid=layout(width,height);
    draw();
  }
  new ResizeObserver(fitScreen).observe(screen);
  function layout(width,height,cellPitch=pitch,style=texture.value) {
    const cells=[];
    const cols = Math.ceil(width / cellPitch / 2) + 1;
    const rows = Math.ceil(height / cellPitch / 1.5) + 1;
    for (let y = rows; y >= -rows; y--) {
      for (let x = -cols; x <= cols; x++) {
        const noise = sin(x * 37.3 + y * 83.7) * 43758.5453;
        const r = noise - floor(noise);
        const purl = style === 'rib' ? x % 2 : style === 'seed' && (x + y) % 2;
        cells.push({
          x,y,index:(y+rows)*(2*cols+1)+x+cols,delay:.36*(r-.5),
          reveal: .5 + .27*sin(.067*x+.08*y) + .1*cos(.21*y-.09*x) + .22*(r-.5),
          variant: (purl ? 6 : 0) + floor(6 * ((r * 13) % 1)),
          left: Math.round(width/2 + cellPitch * (x - 1 + .03 * sin(noise))),
          top: Math.round(height/2 + cellPitch * (.75 * y - 1 + .025 * cos(noise)))
        });
      }
    }
    return {width,height,cells,chart:new Uint8Array(cells.length),across:2*cols+1,down:2*rows+1};
  }
  let art;
  function build() {
    const wasWatching=!!watch;
    if(watch)releaseWatch();
    transition=null;
    pitch = canvas.width / Math.max(56,200-+control('density').value);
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
    lastBuiltPattern=pattern.value;syncBotanicalButton();
    if(wasWatching)queueMicrotask(animate);
  }
  function draw() {
    if(watch&&fullGrid){paintWatch(fullGrid,previewCtx);return;}
    if (fullGrid) {
      paint(fullGrid,previewCtx);
      if(watchOutro){const p=(performance.now()-watchOutro.start)/WATCH_RETURN;
        if(p>=1){
          const {deferFit,restore}=watchOutro;
          if(restore&&restore.width===preview.width&&restore.height===preview.height)
            previewCtx.drawImage(restore,0,0);
          clearWatchOutro();
          if(deferFit)queueMicrotask(fitScreen);
        }
        else if(watchOutro.first){watchOutro.first=false;previewCtx.drawImage(watchOutro.canvas,0,0,preview.width,preview.height);}
        else if(!renderLoopMorph(watchOutro,'displayGrid',previewCtx,watchOutro.from,captureLoopChart(fullGrid,pitch),p))
          fallbackWatchBlend(previewCtx,watchOutro.canvas,p,preview.width,preview.height);
      }
    }
    if (!fullGrid || recorder) paint(art,ctx);
  }
  // Chart indices are independent of the yarn colors and loop texture.
  // Native abstract patterns and the strong historical studies are unchanged.
  // These charts had no visible movement in at least one 2/3/4-yarn palette.
  // Whole-cell coordinate motion changes the motif, never tile opacity or light.
  const repairMotion=new Set(["Alphabet","antlered stags","clubs","currency","diamonds","dots","hearts","numbers","Claddagh","spades","stars","garden pair","kells bird","perched birds","braid rows","celtic cross","eternity knot","trefoil knot","triangle knot","argyle","buffalo check","duke checks","flannel plaid","gingham","glen check","offset plaid","shepherd's check","split checks","tartan","windowpane","barleycorn","basketweave","birdseye","herringbone","houndstooth","cricket stripe","pinstripe","striped blocks","sumatran brocade","collar roses","cutout blooms","diagonal blooms","flower trios","garden windows","octagon florets","petal discs","sanquhar rose","suzani sprays","tulip cups","berry boughs","curling fronds","Holly","ink vine","Ivy","leaf joints","leaf links","leaf wreaths","linen cones","linen sprigs","oak & acorns","plume stems","pomegranates","rosette vine","trellis print","anatolian border","bud arcade","crossed beads","eyelet windows","fair isle grove","fair isle yoke","lace fans","lace scallops","palmette row","scallop fringe","spiral border","urn border","wheel chain","cross lock","cross stitch rows","midge & flea","shetland peerie","sunburst tiles","asanoha","gansey ladders","honeycomb","lantern diamonds","loop net","openwork diamonds","phulkari lattice","portcullis","stepped lozenges","carpathian hooks","folded rails","mesh peaks","pennant peaks","sash arrows","step frets","corner fans","fret corners","notched frames"]);
  const patternFamily=new Map(Object.entries(categories).flatMap(([family,names])=>names.map(name=>[name,family])));
  const motionProfiles=new Map();
  function repairProfile(name,design){
    if(motionProfiles.has(name))return motionProfiles.get(name);
    const sample=seedPattern((x,y)=>design(x,y,0),65,65);
    const tile=editableTile(sample,65,65);
    const maps=[[0,1,0,1],[0,2,1,2],[0,3,1,2]];
    const score=axis=>Math.min(...maps.map(map=>{
      let n=0;
      for(let y=1;y<64;y++)for(let x=1;x<64;x++){
        const a=sample[y*65+x],b=sample[(y+(axis==='y'))*65+x+(axis==='x')];
        if(map[a]!==map[b])n++;
      }
      return n;
    }));
    const sx=score('x'),sy=score('y');
    const family=patternFamily.get(name)||'letters & symbols';
    const weave=family==='woven textures'||family==='checks & plaids';
    const band=family==='stripes & bars'||family==='steps & zigzags'||family==='borders & bands';
    const mode=weave?'weave':band?'wave':/flowers|leaves|stars|diamonds|tiles/.test(family)?'breathe':'sway';
    const hash=[...name].reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,0);
    const profile={axis:sx>=sy?'x':'y',mode,width:tile.width,height:tile.height,period:12+(hash%7),direction:(hash%2)?1:-1};
    motionProfiles.set(name,profile);return profile;
  }
  function repairOffset(profile,x,y,time){
    const phase=2*Math.PI*time/profile.period,pulse=Math.sin(phase)*profile.direction;
    const axis=profile.axis,along=axis==='x'?x:y,across=axis==='x'?y:x;
    let delta=0,other=0;
    if(profile.mode==='sway')delta=Math.round(1.5*Math.sin(phase+.65*Math.sin(across*.07))*profile.direction);
    else if(profile.mode==='wave')delta=Math.round(1.5*pulse*Math.cos(across*.17));
    else if(profile.mode==='weave')delta=Math.round(.95*pulse*Math.cos(across*.11));
    else {
      // A periodic inward/outward displacement bends each counted motif's
      // contours size-wise, bounded to one or two cells, never shading loops.
      const w=axis==='x'?profile.width:profile.height,h=axis==='x'?profile.height:profile.width;
      const stagger=.55*Math.sin(Math.floor(along/Math.max(8,w))*1.7+Math.floor(across/Math.max(8,h))*1.1);
      const breathe=Math.sin(phase+stagger)*profile.direction;
      delta=Math.round(1.45*breathe*Math.sin(2*Math.PI*along/Math.max(8,w)));
      other=Math.round(1.05*breathe*Math.sin(2*Math.PI*across/Math.max(8,h)));
    }
    return axis==='x'?[delta,other]:[other,delta];
  }
  // Existing abstract and proven expanding motifs keep their original formulas.
  // Quiet, translating or oscillating charts grow a real one-cell contour
  // into adjacent ground yarn. No coordinate jitter, color mixing or shading.
  const expandMotion=new Set(["Alphabet","antlered stags","clubs","currency","diamonds","dots","hearts","numbers","Claddagh","spades","stars","garden pair","kells bird","perched birds","braid rows","celtic cross","eternity knot","plait","plaited chevron","trefoil knot","triangle knot","andean checks","argyle","buffalo check","duke checks","flannel plaid","gingham","glen check","offset plaid","shepherd's check","split checks","tartan","window checks","windowpane","barleycorn","basket twill","basketweave","birdseye","darning grid","herringbone","houndstooth","reed mat","cricket stripe","pinstripe","running lines","strip cloth","striped blocks","sumatran brocade","warp bars","barley","block vines","fir","anatolian border","bud arcade","chain band","crossed beads","eyelet windows","fair isle grove","fair isle yoke","lace fans","lace scallops","palmette row","scallop fringe","spiral border","stair border","urn border","wheel chain","carpathian hooks","folded rails","kilim teeth","mesh peaks","pennant peaks","sash arrows","step frets","terraces","log cabin","nine patch","letter k"]);
  function contourPlan(grid,name,at,key,profile,roles,verticalOnly=false){
    const signature=roles.join(',')+'|'+profile.width+'|'+profile.height+'|'+verticalOnly;
    if(grid.expansion?.key===key&&grid.expansion.name===name&&grid.expansion.signature===signature)return grid.expansion;
    const n=grid.cells.length,base=new Uint8Array(n),grown=new Uint8Array(n),threshold=new Float32Array(n),lag=new Float32Array(n);
    const counts=[0,0,0,0],choices=new Array(n);
    const w=Math.max(8,profile.width),h=Math.max(8,profile.height);
    for(let i=0;i<n;i++){
      const {x,y}=grid.cells[i],v=at(x,y);base[i]=grown[i]=v;counts[roles[v]]++;
    }
    const ground=counts.indexOf(Math.max(...counts));
    let eligible=0;
    for(let i=0;i<n;i++){
      threshold[i]=2;
      if(roles[base[i]]!==ground)continue;
      const {x,y}=grid.cells[i];
      const adjacent=verticalOnly?[at(x,y-1),at(x,y+1)]:[at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)];
      let best=-1,number=0,tie=false;
      for(let role=0;role<4;role++){
        if(role===ground)continue;
        const found=adjacent.filter(v=>roles[v]===role).length;
        if(found>number){best=role;number=found;tie=false;}
        else if(found&&found===number)tie=true;
      }
      if(best<0||tie)continue;
      choices[i]=number;
      grown[i]=adjacent.find(v=>roles[v]===best);
      eligible++;
    }
    const dense=eligible/n>.24;
    for(let i=0;i<n;i++){
      if(!choices[i])continue;
      const {x,y}=grid.cells[i],u=2*Math.PI*x/w,v=2*Math.PI*y/h;
      const edge=.11*(1+Math.cos(u+v))*.5;
      // Dense weaves grow only bounded, repeating local patches to retain
      // the original ground and keep the pattern legible at peak growth.
      const patch=dense?.66*(1-Math.max(0,Math.cos(u)*Math.cos(v))):0;
      threshold[i]=(choices[i]>=2?.39:.66)+edge+patch;
      lag[i]=.42*Math.sin(.14*x+.095*y);
    }
    const plan={key,name,signature,base,grown,threshold,lag,period:profile.period};
    grid.expansion=plan;return plan;
  }
  function expandedChart(grid,at,name,key,profile,roles,time,verticalOnly=false){
    const plan=contourPlan(grid,name,at,key,profile,roles,verticalOnly),angle=2*Math.PI*time/plan.period;
    for(let i=0;i<grid.cells.length;i++){
      const growth=.5-.5*Math.cos(angle+plan.lag[i]);
      grid.chart[i]=growth>=plan.threshold[i]?plan.grown[i]:plan.base[i];
    }
    return grid.chart;
  }
  // Shared chart timing is the exact dcf69a0 historical sampler: one native
  // integer yarn index per fixed stitch, with its original staggered time.
  function chartFor(grid,design,data,forceStill=false) {
    if(!data&&pattern.value===BOTANICAL&&!design){
      // Neither the normal controls nor global Randomize select a disabled
      // option; this also fails closed if called programmatically.
      pattern.value=lastBuiltPattern!==BOTANICAL?lastBuiltPattern:'letter k';
      design=designs[pattern.value]||letterK;
    }
    const playing=moving&&!forceStill;
    const preview=drawingOpen&&draftDirty&&!forceStill;
    const customActive=pattern.value==='your-pattern'&&activeChart;
    if(!data&&(preview||customActive)){
      grid.still=null;
      const source=preview?chart:activeChart,layout=preview?drawMode.value:activeLayout;
      const w=preview?chartWidth:activeWidth,h=preview?chartHeight:activeHeight;
      const at=sampler(source,layout,grid.width,grid.height,pitch,0,drawingYarns.length,w,h);
      if(playing&&!preview){
        const roles=tiles.map((tile,i)=>tiles.indexOf(tiles[renderColor(i,null)]));
        return expandedChart(grid,at,'your-pattern',source,{width:w,height:h,period:16},roles,time);
      }
      for(let i=0;i<grid.cells.length;i++){
        const s=grid.cells[i];grid.chart[i]=at(s.x,s.y);
      }
      return grid.chart;
    }
    if(!data&&!playing&&grid.still===design)return grid.chart;
    grid.still=!data&&!playing?design:null;
    const name=pattern.value,motif=playing?nativeDesigns[name]||design:design;
    const step=design===designs.currency?9:
      design===designs.Alphabet||design===designs.numbers?7:0;
    const cols=step?Math.max(1,floor(grid.width/pitch/step)):0;
    const rows=step?Math.max(1,floor(grid.height/(.75*pitch*11))):0;
    const left=floor(cols*step/2),top=floor(rows*11/2);
    const grow=playing&&!data&&expandMotion.has(name);
    if(grow){
      const at=(x,y)=>step?(x+left<0||x+left>=cols*step||y+top<0||y+top>=rows*11?0:design(x+left,y+top,0,cols)):design(x,y,0);
      const profile=step?{width:step,height:11,period:14}:repairProfile(name,design);
      const roles=tiles.map((tile,i)=>tiles.indexOf(tiles[renderColor(i,null)]));
      return expandedChart(grid,at,name,design,profile,roles,time,!!step);
    }
    const repair=playing&&!data&&!step&&repairMotion.has(name)?repairProfile(name,design):null;
    let i=0;
    for(const s of grid.cells){
      const t=playing?time+s.delay:0;
      if(data)grid.chart[i++]=quantize(data,s);
      else if(step){
        const x=s.x+left,y=s.y+top;
        grid.chart[i++]=x<0||x>=cols*step||y<0||y>=rows*11?0:design(x,y,0,cols);
      }else if(name==='letter k'){
        grid.chart[i++]=design(s.x,s.y);
      }else if(repair){const [dx,dy]=repairOffset(repair,s.x,s.y,time);grid.chart[i++]=design(s.x+dx,s.y+dy,0);}
      else grid.chart[i++]=motif(s.x,s.y,t);
    }
    return grid.chart;
  }
  function renderColor(index,data){
    if(drawingOpen&&draftDirty)return index;
    // Role 2 is fruit: with only two yarns use the visible foreground,
    // rather than punch a ground-colored hole through the embroidery.
    if(!data&&pattern.value===BOTANICAL){
      if(tones.length===2&&index!==0)return 1;
      if(tones.length===3)return [0,1,1,2][index]??0;
      return index;
    }
    const berries=!data && pattern.value==='Holly' && tones.length<4;
    const heart=!data && pattern.value==='Claddagh' && tones.length===3;
    return (berries||heart)&&index===3?(tones.length===2?0:2):index;
  }
  function paint(grid,context) {
    const data=(photo || video) && frame(grid);
    if (video && !data) return;
    const chart=chartFor(grid,designs[pattern.value],data);
    context.fillStyle='#1c1017';
    context.fillRect(0,0,grid.width,grid.height);
    const width=Math.ceil(pitch*2);
    const progress=transition?((pausedAt??performance.now())-transition.start)/1800:1;
    if(progress>=1||!moving||reduced.matches||photo||video||pending||drawingOpen)transition=null;
    const before=transition&&matchingSnapshot(grid,grid===art?transition.before:transition.full);
    let i=0;
    for(const s of grid.cells){
      const color=renderColor(chart[i],data);
      s.shown=(before&&progress<s.reveal&&before[i])||tiles[color][s.variant];
      i++;
      context.drawImage(s.shown,s.left,s.top,width,width);
    }
  }
  function animate() {
    clearTimeout(timer);
    if(reduced.matches||!viewer.open)clearWatchOutro();
    syncBotanicalButton();
    if(watch){if(!watchEligible())releaseWatch();else{syncWatchButton();animateWatch();return;}}
    syncWatchButton();
    if (!moving || panel.hidden || photo) resumeClock();
    const playing=moving && pausedAt===null;
    if(panel.hidden||!moving||reduced.matches||photo||video||pending||drawingOpen)transition=null;
    pause.hidden=!!photo;
    pause.textContent=playing?'pause':'resume';
    drawButton.disabled=!!photo||!!video||!!pending;
    if (!moving && recorder) finish();
    play.textContent = pausedAt!==null ? 'resume motion' : moving ? 'pause motion' : 'play motion';
    play.setAttribute('aria-pressed',String(playing));
    last = performance.now();
    if (!moving && !panel.hidden && !photo && !video) {time=0;draw();}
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
    loadBotanical();
    build();
    draw();
    animate();
    close.focus({ preventScroll: true });
  };
  close.onclick = () => {
    finish();
    panel.hidden = true;cancelBotanical();
    if(drawingOpen)closeDrawing();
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
    if (event.key === 'Escape' && drawingOpen) {event.preventDefault();closeDrawing();draw();drawButton.focus();return;}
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
  const density=control('density');
  for(const [name,delta] of [['zoom-out',-4],['zoom-in',4]])control(name).onclick=()=>{density.value=String(Math.max(+density.min,Math.min(+density.max,+density.value+delta)));build();draw();};
  let update;
  panel.querySelector('.knit-config').oninput = event => {
    // Nested Botanical/custom inputs have their own handlers. The main
    // pattern/palette/gauge delegate must not rebuild over their edits.
    if (![palette,pattern,texture,density].includes(event.target)) return;
    if (event.target===palette) {
      if (isCustom()) {
        custom ??= [...control('colors').children].map(el=>el.dataset.hex);
        editYarns();
      }
      rotation=0;
    }
    cancelAnimationFrame(update);
    if(event.target===pattern){
      if(pattern.value===BOTANICAL){requestBotanical({...botanicalUI.state,seed:randomPlantSeed()});return;}
      cancelBotanical();changeDesign();
    }else if(event.target===texture)changeDesign();
    else update=requestAnimationFrame(()=>{build();draw();});
  };
  function randomPaletteValue(){
    const values=catalog.map((_,i)=>String(i+1)).filter(v=>v!==palette.value);
    return values[floor(Math.random()*values.length)];
  }
  function scopedRandomBlocked(){return panel.hidden||drawingOpen||!!pending||!!recorder||!!watch||botanicalInFlight;}
  function syncScopedRandom(){
    const blocked=scopedRandomBlocked(),patternBlocked=blocked||!!photo||!!video;
    control('random-colors').disabled=fullColors.disabled=blocked;
    control('random-pattern').disabled=fullPattern.disabled=patternBlocked;
    fullColors.hidden=fullPattern.hidden=!!watch;
  }
  control('random-colors').onclick=()=>{
    if(scopedRandomBlocked())return;
    const before=beforeRandomize();
    palette.value=randomPaletteValue();rotation=0;changeDesign(before);
  };
  control('random-pattern').onclick=()=>{
    if(scopedRandomBlocked()||photo||video)return;
    if(pattern.value===BOTANICAL&&botanicalRandomizer){
      requestBotanical(botanicalRandomizer(botanicalUI.state,randomPlantSeed()));return;
    }
    const before=beforeRandomize();different(pattern);changeDesign(before);
  };
  control('random').onclick = () => {
    const wasWatching=!!watch;
    if(watch){beginWatchOutro();releaseWatch();}
    const before=beforeRandomize();
    rotation=0;
    if(drawingOpen)closeDrawing();
    for (const item of [pattern,texture]) if (!item.disabled) different(item);
    cancelBotanical();
    if (!isCustom()) {
      palette.value=randomPaletteValue();
    }
    changeDesign(before);
    if(wasWatching)animate();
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
    if(watch){if(watch.media)paintWatch(art,ctx);}
    else if(fullGrid)paint(art,ctx);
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
      capture.onstop=async()=>{
        if (capture!==recorder) return;
        reset();
        if (!parts.length) {status.textContent='no frames recorded';return;}
        const type=parts[0].type || capture.mimeType;
        const original=new Blob(parts,{type});
        if(type.includes('mp4')){download(original,'mp4');return;}
        let output=original;
        try{output=await finiteRecorderWebm(original)}
        catch(error){
          if(!status.textContent)status.textContent='video saved; duration metadata unavailable for re-import';
        }
        download(output,'webm');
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
