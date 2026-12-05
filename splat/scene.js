import * as THREE from 'three';
import { SparkRenderer, SplatMesh, dyno } from '@sparkjsdev/spark';

const $ = id => document.getElementById(id);
const stage = $('stage');
const loading = $('loading');
const sliderIds = ['pull','fade','wave','shimmer','warmth','lights','speed','response'];
const read = id => Number($(id).value) / 100;
for (const id of sliderIds) {
  const el = $(id);
  if (!el) continue;
  el.addEventListener('input', () => {
    const out = el.parentElement?.querySelector('output');
    if (out) out.value = el.value;
  });
}
const set = (id, v) => {
  $(id).value = v;
  $(id).dispatchEvent(new Event('input'));
};

const presets = {
  a: { values: [3, 0, 4, 2, 66, 68], palette: 0, cycle: true, drift: true },
  b: { values: [9, 5, 9, 3, 80, 82], palette: 1, cycle: true, drift: true },
  c: { values: [5, 8, 5, 2, 95, 56], palette: 4, cycle: true, drift: true },
  d: { values: [12, 10, 12, 4, 100, 90], palette: 5, cycle: true, drift: true }
};

let paletteMode = 0;
let phaseReset = false;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentPreset = 'a';

function syncPresetButtons() {
  for (const b of document.querySelectorAll('[data-preset]')) {
    b.setAttribute('aria-pressed', String(b.dataset.preset === currentPreset));
  }
}

function applyPreset(name) {
  const preset = presets[name];
  if (!preset) return;
  currentPreset = name;
  paletteMode = preset.palette;
  ['pull', 'fade', 'wave', 'shimmer', 'warmth', 'lights'].forEach((id, i) => set(id, preset.values[i]));
  $('cycle').checked = !!preset.cycle;
  $('drift').checked = !!preset.drift;
  phaseReset = true;
  syncPresetButtons();
}

for (const b of document.querySelectorAll('[data-preset]')) {
  b.onclick = () => applyPreset(b.dataset.preset);
}
applyPreset('a');
$('drift').checked = !paused;
if (paused) $('pauseEffects').textContent = 'resume effects';

$('pauseEffects').onclick = () => {
  paused = !paused;
  phaseReset = true;
  $('pauseEffects').textContent = paused ? 'resume effects' : 'pause effects';
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.warn(error);
  }
};
$('tvReset').onclick = () => {
  for (const [id, v] of [['tvX', 0], ['tvY', 0], ['tvSize', 100]]) $(id).value = v;
};

function projective(pts, w, h) {
  const [a, b, c, d] = pts;
  const dx1 = b.x - c.x;
  const dx2 = d.x - c.x;
  const dx3 = a.x - b.x + c.x - d.x;
  const dy1 = b.y - c.y;
  const dy2 = d.y - c.y;
  const dy3 = a.y - b.y + c.y - d.y;
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-7) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const k = (dx1 * dy3 - dx3 * dy1) / den;
  return `matrix3d(${(b.x - a.x + g * b.x) / w},${(b.y - a.y + g * b.y) / w},0,${g / w},${(d.x - a.x + k * d.x) / h},${(d.y - a.y + k * d.y) / h},0,${k / h},0,0,1,0,${a.x},${a.y},0,1)`;
}

function makeModifier(uniforms, effectStrength) {
  return dyno.dynoBlock({ gsplat: dyno.Gsplat }, { gsplat: dyno.Gsplat }, ({ gsplat }) => ({
    gsplat: new dyno.Dyno({
      inTypes: { gsplat: dyno.Gsplat, ...Object.fromEntries(Object.keys(uniforms).map(k => [k, 'float'])) },
      outTypes: { gsplat: dyno.Gsplat },
      inputs: { gsplat, ...uniforms },
      statements: ({ inputs: i, outputs: o }) => dyno.unindentLines(`
        ${o.gsplat} = ${i.gsplat};
        vec3 p = ${i.gsplat}.center;
        float t = ${i.t};
        float strength = ${effectStrength.toFixed(3)};

        vec3 tv = abs(p - vec3(-0.765, 1.322, 2.248));
        float screen = (1.0 - smoothstep(0.39, 0.43, tv.x)) * (1.0 - smoothstep(0.25, 0.29, tv.y)) * (1.0 - smoothstep(0.03, 0.09, tv.z));
        float screenGuard = screen;
        float mask = 1.0 - screenGuard;

        vec3 center = vec3(-0.64, 1.16, 0.98);
        vec3 d = p - center;
        float r = length(d);
        vec3 dir = d / max(r, 0.001);
        float interior = exp(-dot(d * vec3(0.74, 1.02, 0.64), d * vec3(0.74, 1.02, 0.64)) * 0.74);
        float exterior = smoothstep(0.95, 2.7, r);
        float roomField = clamp(interior * 1.20 + (1.0 - exterior) * 0.14, 0.0, 1.0);

        // Kitchen is on negative X; never tint the opposite wall.
        float kitchen = (1.0 - smoothstep(-3.16, -3.02, p.x));

        float bass = ${i.bass};
        float mid = ${i.mid};
        float treble = ${i.treble};
        float volume = ${i.volume};
        float pulse = ${i.pulse};

        float cycle = ${i.cycle};
        float pull = clamp((${i.pull} + bass * 0.24 + pulse * 0.07 + cycle * 0.80) * strength, 0.0, 1.0);
        float fade = clamp((${i.fade} + volume * 0.10 + cycle * 0.95) * strength, 0.0, 1.0);
        float motion = clamp((${i.wave} + mid * 0.12) * strength, 0.0, 1.0);
        float grain = clamp((${i.shimmer} + treble * 0.12) * strength, 0.0, 1.0);
        float color = ${i.warmth};
        float glow = clamp(${i.lights} * (0.86 + 0.14 * sin(t * 0.28)) + pulse * 0.16 + bass * 0.08, 0.0, 1.0);
        float dist = clamp(volume * 0.32 + mid * 0.08, 0.0, 1.0);

        vec3 swirl = vec3(
          sin(p.y * 1.9 + t * 0.55) - cos(p.z * 1.5 - t * 0.42),
          sin(p.z * 1.45 + t * 0.48) - cos(p.x * 1.85 + t * 0.20),
          sin(p.x * 1.95 - t * 0.52) - cos(p.y * 1.60 + t * 0.18)
        );
        vec3 flow = normalize(swirl + vec3(0.001));
        vec3 grainDrift = vec3(
          sin(p.x * 4.2 + t * 0.8),
          cos(p.y * 4.7 - t * 0.7),
          sin(p.z * 5.1 + t * 0.5)
        ) * 0.5;

        float localField = mix(0.30, 1.0, roomField);
        float pullAmount = pull * localField * mask;
        float motionAmount = (motion + dist * 0.28) * localField * mask;
        ${o.gsplat}.center += pullAmount * (dir * (0.10 + 0.48 * pull) + flow * (0.09 + 0.16 * motion) + grainDrift * (0.02 + 0.10 * grain));
        ${o.gsplat}.center += motionAmount * (0.012 + 0.045 * dist) * vec3(
          sin(p.y * 2.25 + p.z * 0.95 - t * 0.9),
          0.7 * sin(p.x * 1.9 + p.z * 0.85 + t * 0.7),
          cos(p.x * 1.65 - p.y * 1.4 + t * 0.8)
        );
        // Continuous opacity, no grid or random per-frame deletion.
        float alpha = (1.0 - fade * mix(0.84, 1.0, localField));
        alpha *= 1.0 - cycle * strength * 0.99;
        alpha *= 1.0 - pullAmount * 0.38;
        alpha *= 1.0 - kitchen;
        ${o.gsplat}.rgba.a *= clamp(alpha, 0.0, 1.0);
        ${o.gsplat}.scales *= 1.0 + grain * 0.07 * sin(p.x * 13.0 + p.z * 9.0 + t * 0.4);

        // Measured fixture positions, V33 PLY world coordinates.
        vec3 a = p - vec3(1.08, 1.61, 2.58);
        vec3 b = p - vec3(-2.49, 1.96, 1.72);
        vec3 h = p - vec3(-0.68, 2.43, 0.74);
        float l1 = exp(-dot(a * vec3(2.6, 1.3, 2.6), a * vec3(2.6, 1.3, 2.6)));
        float l2 = exp(-dot(b * vec3(2.1, 1.8, 2.1), b * vec3(2.1, 1.8, 2.1)));
        float l3 = exp(-dot(h * vec3(1.9, 3.0, 1.9), h * vec3(1.9, 3.0, 1.9)));
        float spill1 = exp(-dot(a,a) * 2.0);
        float spill2 = exp(-dot(b,b) * 2.0);
        float spill3 = exp(-dot(h,h) * 1.65);

        vec3 c = ${o.gsplat}.rgba.rgb;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float phase = ${i.palette};
        vec3 neutral = c;
        vec3 warm = c * vec3(1.12, 0.86, 0.71);
        vec3 red = c * vec3(1.25, 0.43, 0.46);
        vec3 indigo = c * vec3(0.57, 0.67, 1.22);
        vec3 noir = vec3(lum * 0.96);
        vec3 negative = vec3(1.0) - c;
        vec3 graded = mix(neutral, warm, smoothstep(0.0, 1.0, phase));
        graded = mix(graded, red, smoothstep(1.0, 2.0, phase));
        graded = mix(graded, indigo, smoothstep(2.0, 3.0, phase));
        graded = mix(graded, noir, smoothstep(3.0, 4.0, phase));
        graded = mix(graded, negative, smoothstep(4.0, 5.0, phase));
        graded = mix(graded, neutral, smoothstep(5.0, 6.0, phase));
        c = mix(neutral, graded, color * strength);
        // Slowly cycling colors for actual bright shade/glass splats, plus restrained spill.
        vec3 k1 = 0.62 + 0.38 * cos(vec3(0.0, 2.094, 4.188) + t * 0.28);
        vec3 k2 = 0.62 + 0.38 * cos(vec3(0.0, 2.094, 4.188) + t * 0.23 + 2.1);
        vec3 k3 = 0.62 + 0.38 * cos(vec3(0.0, 2.094, 4.188) + t * 0.19 + 4.2);
        float bright = smoothstep(0.43, 0.76, lum);
        float fixture = clamp((l1 + l2 + l3) * bright, 0.0, 1.0);
        vec3 lampColor = (l1*k1 + l2*k2 + l3*k3) / max(l1+l2+l3, 0.001);
        c = mix(c, lampColor * (0.72 + 0.38 * lum), fixture * glow * strength);
        c += (spill1*k1 + spill2*k2 + spill3*k3) * glow * strength * (0.035 + lum * 0.15);
        ${o.gsplat}.rgba.rgb = clamp(c, 0.0, 1.0);
      `)
    }).outputs.gsplat
  }));
}

async function start() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x171614);
  const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.025, 80);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  stage.appendChild(renderer.domElement);
  const spark = new SparkRenderer({ renderer });
  scene.add(spark);

  const base = new THREE.Vector3(-0.78, 1.35, -0.48);
  const homeTarget = new THREE.Vector3(-0.765, 1.32, 2.25);
  const look = new THREE.Vector3();
  const homeYaw = Math.atan2(homeTarget.x - base.x, homeTarget.z - base.z);
  const homePitch = Math.atan2(homeTarget.y - base.y, Math.hypot(homeTarget.x - base.x, homeTarget.z - base.z));
  let yaw = homeYaw;
  let pitch = homePitch;
  let wantYaw = yaw;
  let wantPitch = pitch;
  let lastInteraction = performance.now();
  let cameraOffset = new THREE.Vector3();
  let cameraOffsetTarget = new THREE.Vector3();
  const homeFov = 54;
  let tourStart = null;
  const tourDuration = 62;
  const tour = [
    { pos: base.clone(), target: homeTarget.clone(), fov: 54 },
    { pos: new THREE.Vector3(-0.75, 1.78, -0.30), target: new THREE.Vector3(-0.62, 2.42, 0.82), fov: 57 },
    { pos: new THREE.Vector3(-0.60, 1.12, -0.14), target: new THREE.Vector3(-0.24, 0.90, 1.10), fov: 56 },
    { pos: new THREE.Vector3(-0.42, 1.42, -0.08), target: new THREE.Vector3(0.68, 1.18, 1.75), fov: 58 },
    { pos: new THREE.Vector3(-0.80, 1.28, -0.42), target: new THREE.Vector3(-1.90, 1.15, 1.85), fov: 56 },
    { pos: base.clone(), target: homeTarget.clone(), fov: 54 }
  ];

  function startTour(now) {
    tourStart = now;
    lastInteraction = now;
  }
  function stopTour() {
    tourStart = null;
    cameraOffsetTarget.set(0, 0, 0);
    wantYaw = homeYaw;
    wantPitch = homePitch;
    camera.fov = homeFov;
    camera.updateProjectionMatrix();
  }
  function reset() {
    stopTour();
    yaw = wantYaw = homeYaw;
    pitch = wantPitch = homePitch;
    cameraOffset.set(0, 0, 0);
    cameraOffsetTarget.set(0, 0, 0);
    lastInteraction = performance.now();
  }
  $('homeView').onclick = reset;
  $('lookBack').onclick = () => startTour(performance.now());

  let drag = null;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
    tourStart = null;
    lastInteraction = performance.now();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    wantYaw -= (e.clientX - drag.x) * 0.0036;
    wantPitch = Math.max(-1.15, Math.min(1.15, wantPitch + (e.clientY - drag.y) * 0.0036));
    drag.x = e.clientX;
    drag.y = e.clientY;
    lastInteraction = performance.now();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, () => { drag = null; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    camera.fov = Math.max(30, Math.min(85, camera.fov + e.deltaY * 0.035));
    camera.updateProjectionMatrix();
    lastInteraction = performance.now();
  }, { passive: false });

  const resize = () => {
    renderer.setPixelRatio($('low').checked ? 0.7 : Math.min(devicePixelRatio, 1.25));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);
  $('low').onchange = resize;

  const uniforms = {};
  for (const k of ['t', 'pull', 'fade', 'wave', 'shimmer', 'warmth', 'lights', 'bass', 'mid', 'treble', 'volume', 'pulse', 'palette', 'cycle']) {
    uniforms[k] = dyno.dynoFloat(0);
  }
  const roomModifier = makeModifier(uniforms, 1.0);
  const exteriorModifier = makeModifier(uniforms, 0.14);
  const meshes = [];
  let exteriorMesh = null;

  async function load(file, modifier) {
    const mesh = new SplatMesh({
      url: new URL('assets/' + file, location.href).href,
      worldModifiers: [modifier],
      raycastable: false
    });
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    await mesh.initialized;
    meshes.push(mesh);
    return mesh;
  }

  const manifest = await fetch('assets/manifest.json').then(r => {
    if (!r.ok) throw new Error('Scene manifest missing');
    return r.json();
  });
  let count = 0;
  for (const f of manifest.files.filter(f => f.file.startsWith('room-'))) {
    loading.textContent = `Loading room ${++count} of 3…`;
    await load(f.file, roomModifier);
  }
  loading.hidden = true;

  async function toggleExterior(force) {
    const on = typeof force === 'boolean' ? force : $('exterior').checked;
    if (exteriorMesh) {
      exteriorMesh.visible = on;
      exteriorMesh.updateVersion();
      return;
    }
    if (!on) return;
    $('exterior').disabled = true;
    try {
      exteriorMesh = await load('exterior.spz', exteriorModifier);
      exteriorMesh.visible = on;
    } catch (error) {
      $('exterior').checked = false;
      console.error(error);
    } finally {
      $('exterior').disabled = false;
    }
  }
  $('exterior').onchange = () => toggleExterior();
  if ($('exterior').checked) toggleExterior(true);

  const portalUniforms = { time: {value: 0}, dissolve: {value: 0} };
  const portalMaterial = new THREE.ShaderMaterial({
    uniforms: portalUniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec2 vUv; uniform float time; uniform float dissolve;
      void main(){vec2 p=vUv-0.5; float r=length(p*vec2(1.0,0.78));
      float w=sin(21.0*r-0.9*time+2.0*sin(p.y*8.0+time*0.12));
      float f=0.5+0.5*sin(9.0*p.x+13.0*p.y+time*0.25+w);
      vec3 col=mix(vec3(0.026,0.013,0.025),vec3(0.28,0.045,0.065),f*0.64);
      col+=vec3(0.13,0.085,0.17)*pow(max(0.0,w),5.0)*0.65;
      float a=(1.0-dissolve*0.98)*smoothstep(0.0,0.035,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));
      gl_FragColor=vec4(col,a);}`
  });
  const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.12),portalMaterial);
  portalMesh.position.set(-3.12,1.37,-0.10);
  portalMesh.rotation.y=Math.PI/2;
  scene.add(portalMesh);
  const tv = $('tv');
  function placeTV(effectValues) {
    if (!window.splatTrack || !$('showTV').checked || $('tvArt').hidden) {
      tv.hidden = true;
      return;
    }
    const scale = read('tvSize');
    const ox = read('tvX') * 0.3;
    const oy = read('tvY') * 0.25;
    // Plane fitted to all 857 captured TV-screen support splats.
    // Camera looks toward +Z, so world +X is screen-left.
    const cx = -0.765 - ox;
    const cy = 1.319 + oy;
    const hw = 0.366 * scale;
    const hh = 0.231 * scale;
    const depth = 2.2389258 + 0.010965 * cx + 0.01604864 * cy - 0.018;
    if (camera.position.z >= depth - 0.03) { tv.hidden = true; return; }
    const corners = [[cx+hw,cy+hh],[cx-hw,cy+hh],[cx-hw,cy-hh],[cx+hw,cy-hh]]
      .map(([x,y]) => new THREE.Vector3(x,y,depth+0.010965*(x-cx)+0.01604864*(y-cy)));
    const points = [];
    for (const p of corners) {
      const v = p.clone().applyMatrix4(camera.matrixWorldInverse);
      if (v.z >= -0.08) {
        tv.hidden = true;
        return;
      }
      p.project(camera);
      points.push({ x: (p.x + 1) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2 });
    }
    const w = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
    const h = Math.hypot(points[3].x - points[0].x, points[3].y - points[0].y);
    if (w < 35 || h < 20 || points.every(p => p.x < 0) || points.every(p => p.x > innerWidth) || points.every(p => p.y < 0) || points.every(p => p.y > innerHeight)) {
      tv.hidden = true;
      return;
    }
    const transform = projective(points, 640, 400);
    if (!transform) {
      tv.hidden = true;
      return;
    }
    tv.style.transform = transform;
    const dissolve = Math.min(1, effectValues.fade * 0.75 + effectValues.pull * 0.12 + effectValues.cycle * 0.98);
    tv.style.opacity = String(1-dissolve);
    // Keep Spotify album artwork unmodified, no flip or color filters.
    tv.style.filter = 'none';
    tv.hidden = false;
  }

  let last = performance.now();
  let phase = 0;
  let cycleTime = 0;
  let lastUpdate = 0;
  let prev = null;
  let driftTime = 0;
  const smoothFeatures = {bass:0,mid:0,treble:0,volume:0,pulse:0,tempo:0};
  renderer.setAnimationLoop(now => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    if (phaseReset) {
      cycleTime = 0;
      phaseReset = false;
    }

    const raw = window.roomAudio?.() || {};
    for (const k of Object.keys(smoothFeatures)) {
      const target = paused ? 0 : (raw[k] || 0);
      smoothFeatures[k] += (target-smoothFeatures[k])*(1-Math.exp(-dt*(target>smoothFeatures[k]?5:2.7)));
    }
    const features = smoothFeatures;
    const speedBase = read('speed');
    if (!paused) {
      phase += dt * (0.55 + speedBase * 0.85 + features.tempo * 0.12);
      cycleTime += dt * (0.65 + speedBase * 0.8);
      driftTime += dt;
    }

    if (tourStart !== null) {
      const elapsed = (now - tourStart) / 1000;
      const u = Math.min(1, elapsed / tourDuration);
      const span = tour.length - 1;
      const scaled = u * span;
      const index = Math.min(span - 1, Math.floor(scaled));
      const local = scaled - index;
      const eased = local * local * (3 - 2 * local);
      const a = tour[index];
      const b = tour[index + 1];
      const pos = a.pos.clone().lerp(b.pos, eased);
      const target = a.target.clone().lerp(b.target, eased);
      const fov = a.fov + (b.fov - a.fov) * eased;
      cameraOffsetTarget.copy(pos.clone().sub(base));
      wantYaw = Math.atan2(target.x - pos.x, target.z - pos.z);
      wantPitch = Math.atan2(target.y - pos.y, Math.hypot(target.x - pos.x, target.z - pos.z));
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 1.4);
      camera.updateProjectionMatrix();
      if (u >= 1) {
        stopTour();
        lastInteraction = now;
      }
    } else if (!drag && $('drift').checked && !paused && now-lastInteraction>6500) {
      const q = driftTime * 0.045;
      const ease = Math.min(1,(now-lastInteraction-6500)/9000);
      cameraOffsetTarget.set(Math.sin(q)*0.32*ease, Math.sin(q*0.73)*0.16*ease, Math.sin(q*0.47)*0.29*ease);
      wantYaw = homeYaw + Math.sin(q*0.83)*0.55*ease;
      wantPitch = homePitch + Math.sin(q*0.61)*0.18*ease;
    } else {
      cameraOffsetTarget.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    }

    yaw += (wantYaw - yaw) * Math.min(1, dt * 2.0);
    pitch += (wantPitch - pitch) * Math.min(1, dt * 2.0);
    cameraOffset.lerp(cameraOffsetTarget, Math.min(1, dt * 1.8));

    const pos = base.clone().add(cameraOffset);
    camera.position.copy(pos);
    look.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(pos.clone().add(look));
    camera.updateMatrixWorld();

    // Long independent phases; full dissolution near the peak of every cycle.
    const cycle = !paused && $('cycle').checked ? Math.pow(0.5-0.5*Math.cos(cycleTime*0.083), 3.0) : 0;
    const palette = (paletteMode + phase * 0.055) % 6;
    const values = paused ? { t:phase,pull:0,fade:0,wave:0,shimmer:0,warmth:0,lights:0,bass:0,mid:0,treble:0,volume:0,pulse:0,palette:0,cycle:0 } : {
      t:phase,pull:read('pull'),fade:read('fade'),wave:read('wave'),shimmer:read('shimmer'),
      warmth:read('warmth'),lights:read('lights'),bass:features.bass,mid:features.mid,treble:features.treble,
      volume:features.volume,pulse:features.pulse,palette,cycle
    };
    portalUniforms.time.value=phase;
    portalUniforms.dissolve.value=Math.min(1, values.cycle+values.fade*0.45);
    const animated = values.cycle > 0 || values.warmth > 0 || values.wave > 0 || values.shimmer > 0 || values.lights > 0 || values.pull > 0 || values.fade > 0 || values.bass > 0 || values.mid > 0 || values.treble > 0 || values.volume > 0 || values.pulse > 0;
    const changed = !prev || Object.keys(values).some(k => (k !== 't' || animated) && Math.abs(values[k] - prev[k]) > 0.0015);
    if (changed && now - lastUpdate > 25) {
      for (const k of ['t','pull','fade','wave','shimmer','warmth','lights','bass','mid','treble','volume','pulse','palette','cycle']) {
        uniforms[k].value = values[k];
      }
      for (const m of meshes) if (m.visible !== false) m.updateVersion();
      prev = values;
      lastUpdate = now;
    }

    renderer.render(scene, camera);
    placeTV(values);
  });
}

start().catch(error => {
  console.error(error);
  loading.hidden = false;
  loading.textContent = 'Could not load the room. ' + error.message;
});
