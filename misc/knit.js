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

  // Pre-light a small set of loops. Each cross section has twisted
  // plies and fine longitudinal fibres. Neighbouring rows overlap at the crown.
  function loop(hex, purl, variant, size) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const g = tile.getContext('2d');
    g.scale(size / 200, size / 200);
    const rgb = hex.match(/../g).map(c => parseInt(c, 16));
    const phase = variant * 2.4;
    const path = new Path2D(purl
      ? 'M48 78 C80 61 120 61 152 78 M52 107 C77 146 123 146 148 107'
      : 'M80 151 C83 131 66 107 63 74 C60 24 140 24 137 74 C134 107 117 131 120 151');
    const stroke = (color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke(path);
    };
    g.lineCap = 'round';
    stroke('#09030b60', 55);
    stroke('#09030b99', 48);
    // Offset strokes from the shadow edge towards the lit edge.
    for (let i = 0; i < 36; i++) {
      const z = i / 35;
      g.setTransform(size / 200, 0, 0, size / 200, size * (.018 - .046*z), size * (.02 - .058*z));
      const light = (.36 + .84 * Math.sqrt(z)) * (purl ? .73 : 1) * (1 - variant * .028);
      const color = rgb.map(c => Math.min(255, floor(c * light + 19 * z)));
      stroke('rgb(' + color.join(',') + ')', 43 - 36 * z);
    }
    g.setTransform(size / 200, 0, 0, size / 200, 0, 0);
    for (let i = 0; i < 40; i++) {
      g.save();
      g.translate(20 * sin(i * 4.1 + phase), 13 * cos(i * 3.7));
      g.setLineDash([6 + i % 9, 4 + i % 5]);
      g.lineDashOffset = phase + i;
      stroke(i % 2 ? '#fff5cd35' : '#180b203d', .6 + i % 3 * .4);
      g.restore();
    }
    return tile;
  }

  let stitches, tiles, pitch, time = 0, last = 0, timer;
  let moving = !reduced.matches;
  function build() {
    pitch = canvas.width * control('zoom').value / control('density').value;
    const size = Math.min(400, Math.ceil(2 * pitch));
    const palette = palettes[control('palette').value];
    tiles = palette.map(color => Array.from({ length: 6 }, (_, i) => loop(color, i >= 3, i % 3, size)));
    stitches = [];
    const cols = Math.ceil(canvas.width / pitch / 2) + 1;
    const rows = Math.ceil(canvas.height / pitch / 1.5) + 1;
    const style = control('stitch').value;
    for (let y = rows; y >= -rows; y--) {
      for (let x = -cols; x <= cols; x++) {
        const noise = sin(x * 37.3 + y * 83.7) * 43758.5453;
        const r = noise - floor(noise);
        const purl = style === 'rib' ? x % 2 : style === 'seed' && (x + y) % 2;
        stitches.push({
          x, y, delay: .36 * (r - .5),
          variant: (purl ? 3 : 0) + floor(3 * ((r * 13) % 1)),
          left: Math.round(720 + pitch * (x - 1 + .03 * sin(noise))),
          top: Math.round(450 + pitch * (.75 * y - 1 + .025 * cos(noise)))
        });
      }
    }
  }
  function draw() {
    const design = designs[control('pattern').value];
    ctx.fillStyle = '#1c1017';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const width = Math.ceil(pitch * 2);
    for (const s of stitches) {
      const color = design(s.x, s.y, time + s.delay);
      ctx.drawImage(tiles[color][s.variant], s.left, s.top, width, width);
    }
  }
  function animate() {
    clearTimeout(timer);
    play.textContent = moving ? 'pause' : 'play';
    last = performance.now();
    if (!moving || panel.hidden || document.hidden) return;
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
  panel.oninput = () => { build(); draw(); };
  control('random').onclick = () => {
    for (const select of panel.querySelectorAll('select')) {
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
