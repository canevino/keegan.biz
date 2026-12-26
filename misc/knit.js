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
  const palettes = {
    madder: ['a52d30', 'ffe6b9', '402537', 'f49752'],
    lichen: ['154b41', 'eee6bf', '87a77b', 'e6b647'],
    indigo: ['202e58', 'f2eedc', '708ec1', 'dc5435'],
    plum: ['482549', 'fbbeb8', '9a5073', 'c4d999']
  };
  const { sin, cos, abs, floor } = Math;
  const fold = (x, n) => abs(x - n * Math.round(x / n));

  // Coordinates are in stitches, with the repeat centered under the zoom lens.
  const designs = {
    // Original chart repeats, named for their visual influences.
    'fair isle'(x,y,t) {
      const band = Math.round(y/20), v = fold(y,20);
      const u = fold(x + band*9,18);
      const a = Math.max(u,v), b = Math.min(u,v);
      if (v >= 8) return v === 9 ? 1 : fold(x+floor(2*t),4) < 1 ? 3 : 2;
      if (a === 0 || (a === 2 && b === 0)) return 3;
      if (a + Math.min(b, a-b)*2 <= 6 + 1.7*sin(t + .12*y)) return 1;
      return u+v === 8 || (u===9 && v<2) ? 2 : 0;
    },
    'welsh cross'(x,y,t) {
      const u = fold(x,24), v = fold(y,24);
      const d = Math.max(Math.min(u,v),Math.max(u,v)-5);
      if (d <= 1) return 3;
      if (d < 4 + sin(t + y*.13)) return 1;
      if (Math.min(u,v) >= 8) return (u+v)%2 ? 1 : 2;
      return d === 6 ? 2 : 0;
    },
    'hutsul bands'(x,y,t) {
      const v = fold(y,26), u = fold(x + Math.round(y/26)*8,16);
      if (v>9) return v===10 || v===13 ? 1 : fold(x+floor(t*2),6)===v-11 ? 3 : 2;
      const d = fold(u+v,8);
      return d===0 ? 1 : d===1 ? 2 : d===2 ? 0 : (u+v<8+sin(t)) ? 3 : 1;
    },
    'baltic star'(x,y,t) {
      const u=fold(x+10*Math.round(y/20),20), v=fold(y,20);
      const a=Math.max(u,v), b=Math.min(u,v);
      if (a+b<=2) return 2;
      if (a-b<=2 && b>0 && a+b<=12+1.8*sin(t)) return 1;
      if (a<=7 && b<=fold(a,4)) return 3;
      return a+b===10 || (a===9 && b===9) ? 1 : 0;
    },
    'carpathian hooks'(x,y,t) {
      const u=fold(x,20), v=fold(y,20);
      const d=abs(u+v-10);
      if (d<2) return 1;
      const a=Math.min(u,10-v), b=Math.min(v,10-u);
      if (a===3 && b<=4 || b===4 && a<=3 || b===2 && a<=1) return 3;
      return d===3+Math.round(sin(t)) ? 2 : 0;
    },
    'shetland peerie'(x,y,t) {
      const v=fold(y,12), u=fold(x + 4*Math.round(y/12),8);
      if (v>=4) return v===5 ? 1 : fold(x+floor(t*2),4)===0 ? 2 : 0;
      return u+v===3 ? 1 : u+v<2 ? 3 : 0;
    },
    'soundings'(x,y,t) {
      const d=Math.hypot(x+16*cos(t),y+10*sin(t*.8)) + 3*sin(y*.2+t);
      return fold(d-t*4,10)<1 ? 1 : fold(d-t*4,20)<4 ? 3 : fold(d,30)<5 ? 2 : 0;
    },
    rosette(x, y, t) {
      const v = fold(y, 24);
      const u = fold(x + 12 * Math.round(y / 24), 24);
      const pulse = 1.6 * sin(t + .18 * y);
      const a = Math.max(u, v), b = Math.min(u, v);
      if (v >= 10) return v === 11 ? 2 : fold(x + floor(t * 2), 4) === 0 ? 3 : 1;
      if (u + v < 2.6 + pulse) return 3;
      if (a + abs(b - 3) < 8 + pulse) return a + b < 5 + pulse ? 2 : 1;
      if (abs(u + v - 10 - pulse) < .8) return 2;
      return u >= 10 && v <= 12 - u ? 3 : 0;
    },
    tide(x, y, t) {
      const d = fold(y + 4 * sin(x * .19 + t) + 2 * sin(.31 * x - t + y * .13), 17);
      return d < 1 ? 3 : d < 3 ? 1 : d < 5 ? 2 : 0;
    },
    contour(x, y, t) {
      const d = fold(6 * sin(.11 * x + t) + 5 * cos(.14 * y - t * .7)
        + 3 * sin(.17 * (x + y)) + y * .35, 9);
      return d < .65 ? 1 : d < 1.4 ? 2 : d > 4 ? 3 : 0;
    },
    fir(x, y, t) {
      const u = fold(x, 16);
      const d = fold(y - u - t * 3, 18);
      return d < 1 ? 3 : d < 4 ? 1 : d < 6 ? 2 : u === 0 ? 1 : 0;
    }
  };

  const pattern = control('pattern'), palette = control('palette');
  for (const name of Object.keys(designs)) {
    if (![...pattern.options].some(o=>o.value===name)) pattern.add(new Option(name,name));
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
  launcher.addEventListener('click', async () => {
    try {
      const {wadaPalettes} = await import('/splat/engine/wada.js');
      const group = document.createElement('optgroup');
      group.label = 'sanzo wada';
      wadaPalettes.forEach((swatches,i) => {
        const sorted = swatches.map(s=>s.slice(1)).sort((a,b)=>brightness(a)-brightness(b));
        const n=sorted.length, key='wada-'+(i+1);
        palettes[key]=[sorted[0],sorted[n-1],sorted[n===2 ? 0 : 1],sorted[n===4 ? 2 : n-1]];
        group.append(new Option(colorName(sorted[0])+' & '+colorName(sorted[n-1])+' · '+(i+1),key));
      });
      palette.append(group);
    } catch { /* The original four yarn sets work offline. */ }
  }, {once:true});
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
  function tint(source, color, width) {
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
  const actions = panel.querySelector('.letterpress-actions');
  actions.insertAdjacentHTML('beforeend', `
    <button id="knit-upload">open video</button>
    <input type="file" hidden accept="video/*" id="knit-file">
    <span role="status" id="knit-status"></span>`);
  actions.insertAdjacentHTML('afterend', `
    <div id="knit-film" hidden>
      <input type="range" aria-label="Seek video" id="knit-seek" min="0" step=".01">
      <select id="knit-fit" aria-label="Video framing"><option>fit</option><option>crop</option></select>
      <select id="knit-speed" aria-label="Video speed"><option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
      <label><input id="knit-loop" type="checkbox" checked>loop</label>
      <button id="knit-remove">remove</button>
    </div>`);
  const film=control('film'), file=control('file'), seek=control('seek'), status=control('status');
  const sample=document.createElement('canvas');
  const pixels=sample.getContext('2d',{willReadFrequently:true});
  let video, pending, resumeMotion, tones;
  function dispose(v) {
    if (!v) return;
    v.onloadeddata=v.onerror=v.onseeked=v.onended=null;
    v.pause();
    URL.revokeObjectURL(v.src);
    v.removeAttribute('src');
    v.load();
  }
  function removeVideo() {
    dispose(pending);
    pending=null;
    if (video) moving=resumeMotion;
    dispose(video);
    video=null;
    film.hidden=true;
    pattern.disabled=false;
    status.textContent='';
    draw();
    animate();
  }
  control('remove').onclick=removeVideo;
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
      if (v===video) removeVideo();
      else if (v===pending) { dispose(v); pending=null; }
      status.textContent='can’t read video';
    };
    v.onloadeddata=()=>{
      if (!v.videoWidth || !Number.isFinite(v.duration) || !v.duration) return v.onerror();
      if (!video) resumeMotion=moving;
      dispose(video);
      video=v;
      pending=null;
      status.textContent='';
      film.hidden=false;
      pattern.disabled=true;
      seek.max=v.duration;
      v.loop=control('loop').checked;
      v.playbackRate=+control('speed').value;
      v.onseeked=()=>{ draw(); };
      v.onended=()=>{ moving=false; draw(); animate(); };
      moving=!reduced.matches;
      stitches.forEach(s=>s.tone=undefined);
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
  function frame() {
    if (video.readyState<2) return;
    const w=sample.width,h=sample.height;
    const sx=1440/video.videoWidth, sy=900/video.videoHeight;
    const scale=(control('fit').value==='fit'?Math.min:Math.max)(sx,sy);
    const dw=video.videoWidth*scale/pitch, dh=video.videoHeight*scale/(.75*pitch);
    pixels.fillStyle='#000';
    pixels.fillRect(0,0,w,h);
    pixels.drawImage(video,(w-dw)/2,(h-dh)/2,dw,dh);
    seek.value=video.currentTime;
    return pixels.getImageData(0,0,w,h).data;
  }
  function quantize(data,s) {
    const i=s.index*4;
    const value=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;
    const next=Math.round(value*(tones.length-1));
    if (s.tone===undefined || abs(value*(tones.length-1)-s.tone)>.56) s.tone=next;
    return tones[s.tone];
  }
  let stitches, tiles, pitch, time = 0, last = 0, timer;
  let moving = !reduced.matches;
  function build() {
    pitch = canvas.width * control('zoom').value / control('density').value;
    const size = Math.min(320, Math.max(80, 40 * Math.ceil(pitch / 20)));
    if (size !== gauge) {
      gauge=size;
      atlas=Array.from({length:12},(_,i)=>yarn(i>=6,i%6,size));
    }
    const palette = palettes[control('palette').value];
    tiles = palette.map(color => atlas.map(tile=>tint(tile,color,Math.min(size,Math.ceil(2*pitch)))));
    tones = [...new Set(palette)].sort((a,b)=>brightness(a)-brightness(b)).map(c=>palette.indexOf(c));
    stitches = [];
    const cols = Math.ceil(canvas.width / pitch / 2) + 1;
    const rows = Math.ceil(canvas.height / pitch / 1.5) + 1;
    sample.width=cols*2+1;
    sample.height=rows*2+1;
    const style = control('stitch').value;
    for (let y = rows; y >= -rows; y--) {
      for (let x = -cols; x <= cols; x++) {
        const noise = sin(x * 37.3 + y * 83.7) * 43758.5453;
        const r = noise - floor(noise);
        const purl = style === 'rib' ? x % 2 : style === 'seed' && (x + y) % 2;
        stitches.push({
          x, y, index:(y+rows)*sample.width+x+cols, delay: .36 * (r - .5),
          variant: (purl ? 6 : 0) + floor(6 * ((r * 13) % 1)),
          left: Math.round(720 + pitch * (x - 1 + .03 * sin(noise))),
          top: Math.round(450 + pitch * (.75 * y - 1 + .025 * cos(noise)))
        });
      }
    }
  }
  function draw() {
    const data=video && frame();
    if (video && !data) return;
    const design = designs[control('pattern').value];
    ctx.fillStyle = '#1c1017';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const width = Math.ceil(pitch * 2);
    for (const s of stitches) {
      const color = data ? quantize(data,s) : design(s.x, s.y, time + s.delay);
      ctx.drawImage(tiles[color][s.variant], s.left, s.top, width, width);
    }
  }
  function animate() {
    clearTimeout(timer);
    play.textContent = moving ? 'pause' : 'play';
    last = performance.now();
    if (!moving || panel.hidden || document.hidden) {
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
    panel.hidden = true;
    if (video || pending) removeVideo();
    panel.classList.remove('is-open');
    home.classList.remove('knit-open');
    launcher.setAttribute('aria-expanded', 'false');
    animate();
    launcher.focus();
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) close.click();
  });
  document.addEventListener('visibilitychange', animate);
  reduced.onchange = () => { moving = !reduced.matches; animate(); };
  play.onclick = () => { moving = !moving; animate(); };
  let update;
  panel.querySelector('.knit-controls').oninput = () => {
    cancelAnimationFrame(update);
    update=requestAnimationFrame(()=>{build();draw();});
  };
  control('random').onclick = () => {
    for (const select of panel.querySelectorAll('.knit-controls select:enabled')) {
      select.selectedIndex = (select.selectedIndex + 1 + floor(Math.random() * (select.length - 1))) % select.length;
    }
    build();
    draw();
  };
  control('save').onclick = () => canvas.toBlob(blob => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'knit.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
})();
