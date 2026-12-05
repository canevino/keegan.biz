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
  a: { values: [8, 6, 10, 3, 24, 22], palette: 0, cycle: true, drift: false },
  b: { values: [12, 10, 16, 5, 48, 36], palette: 1, cycle: true, drift: false },
  c: { values: [7, 18, 8, 2, 8, 16], palette: 2, cycle: true, drift: false },
  d: { values: [14, 14, 22, 6, 74, 44], palette: 3, cycle: true, drift: false }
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
$('drift').checked = false;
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
        float screen = (1.0 - smoothstep(0.33, 0.42, tv.x)) * (1.0 - smoothstep(0.20, 0.28, tv.y)) * (1.0 - smoothstep(0.03, 0.09, tv.z));
        float screenGuard = screen * 0.48;
        float mask = 1.0 - screenGuard;

        vec3 center = vec3(-0.64, 1.16, 0.98);
        vec3 d = p - center;
        float r = length(d);
        vec3 dir = d / max(r, 0.001);
        float interior = exp(-dot(d * vec3(0.74, 1.02, 0.64), d * vec3(0.74, 1.02, 0.64)) * 0.74);
        float exterior = smoothstep(0.95, 2.7, r);
        float roomField = clamp(interior * 1.20 + (1.0 - exterior) * 0.14, 0.0, 1.0);

        vec3 doorVec = (p - vec3(1.08, 1.18, 0.52)) * vec3(1.28, 0.82, 1.70);
        float portal = exp(-dot(doorVec, doorVec) * 0.95);
        float portalCore = smoothstep(0.12, 0.86, portal);

        float bass = ${i.bass};
        float mid = ${i.mid};
        float treble = ${i.treble};
        float volume = ${i.volume};
        float pulse = ${i.pulse};

        float pull = clamp((${i.pull} + bass * 0.90 + pulse * 0.18) * strength, 0.0, 1.0);
        float fade = clamp((${i.fade} + volume * 0.28 + pulse * 0.08) * strength, 0.0, 1.0);
        float motion = clamp((${i.wave} + mid * 0.65 + pulse * 0.45) * strength, 0.0, 1.0);
        float grain = clamp((${i.shimmer} + treble * 0.72 + volume * 0.10) * strength, 0.0, 1.0);
        float color = clamp(${i.warmth} + treble * 0.16 + pulse * 0.10, 0.0, 1.0);
        float glow = clamp(${i.lights} * (0.76 + 0.24 * sin(t * 0.28)) + pulse * 0.85 + bass * 0.32, 0.0, 1.0);
        float dist = clamp(volume * 0.95 + mid * 0.25, 0.0, 1.0);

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

        float pulseWave = 0.5 + 0.5 * sin(t * (0.6 + pulse * 0.9) + r * 2.8);
        float dissolveField = clamp(roomField * (0.70 + 0.24 * pulseWave), 0.0, 1.0);
        float pullAmount = pull * dissolveField * mask;
        float motionAmount = motion * mask;
        float portalSpin = portalCore * (0.05 + 0.15 * motion + 0.16 * fade);

        ${o.gsplat}.center += pullAmount * (dir * (0.03 + 0.36 * pull + 0.22 * bass) + flow * (0.04 + 0.18 * motion) + grainDrift * (0.02 + 0.08 * grain));
        ${o.gsplat}.center += motionAmount * (0.015 + 0.05 * dist) * vec3(
          sin(p.y * 2.25 + p.z * 0.95 - t * (0.9 + pulse * 0.5)),
          0.7 * sin(p.x * 1.9 + p.z * 0.85 + t * (0.7 + pulse * 0.4)),
          cos(p.x * 1.65 - p.y * 1.4 + t * (0.8 + pulse * 0.45))
        );
        ${o.gsplat}.center += portalSpin * vec3(-doorVec.z, 0.12 * sin(t * 0.7 + doorVec.y * 1.4), doorVec.x);

        float baseAlpha = 1.0;
        baseAlpha *= 1.0 - fade * (0.14 + 0.18 * roomField);
        baseAlpha *= 1.0 - pullAmount * 0.12;
        baseAlpha *= 1.0 - portalCore * (0.12 + 0.18 * fade);
        baseAlpha = mix(baseAlpha, 0.90, screenGuard);
        float floorAlpha = mix(0.78, 0.42, roomField);
        float exteriorFloor = 0.72;
        float alphaFloor = mix(floorAlpha, exteriorFloor, exterior);
        ${o.gsplat}.rgba.a *= clamp(max(baseAlpha, alphaFloor), 0.0, 1.0);

        ${o.gsplat}.scales *= clamp(1.0 - pullAmount * 0.02 + dist * 0.05 * sin(t * 0.45 + r * 3.2), 0.96, 1.10);

        float l1 = exp(-dot(p - vec3(1.08, 1.56, 2.58), p - vec3(1.08, 1.56, 2.58)) * 1.8);
        float l2 = exp(-dot(p - vec3(-2.49, 1.87, 1.72), p - vec3(-2.49, 1.87, 1.72)) * 1.8);
        float l3 = exp(-dot(p - vec3(-0.70, 2.42, 0.72), p - vec3(-0.70, 2.42, 0.72)) * 2.0);
        float l4 = exp(-dot(p - vec3(-2.28, 0.95, 1.56), p - vec3(-2.28, 0.95, 1.56)) * 2.2);

        vec3 c = ${o.gsplat}.rgba.rgb;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 dream = mix(c, vec3(lum), 0.12 * fade);
        dream *= mix(vec3(0.86, 0.86, 0.92), vec3(1.05, 0.98, 0.90), smoothstep(0.12, 0.95, lum));
        vec3 vivid = dream * mix(vec3(0.78, 0.70, 1.15), vec3(1.12, 0.95, 0.72), 0.5 + 0.5 * sin(t * 0.25 + pulse));
        vec3 noir = mix(vec3(lum), vec3(lum) * vec3(0.95, 0.95, 1.03), 0.45);
        vec3 inverted = 1.0 - dream;
        float p1 = step(0.5, ${i.palette});
        float p2 = step(1.5, ${i.palette});
        float p3 = step(2.5, ${i.palette});
        float isA = 1.0 - p1;
        float isB = p1 * (1.0 - p2);
        float isC = p2 * (1.0 - p3);
        float isD = p3;
        c = dream * isA + vivid * isB + noir * isC + inverted * isD;

        vec3 magenta = mix(vec3(0.78, 0.20, 0.96), vec3(0.26, 0.70, 1.0), 0.5 + 0.5 * sin(t * 0.35));
        vec3 cyan = mix(vec3(0.12, 0.60, 1.0), vec3(0.12, 0.98, 0.78), 0.5 + 0.5 * sin(t * 0.31 + 1.5));
        vec3 amber = vec3(1.0, 0.76, 0.32);
        vec3 rose = vec3(1.0, 0.48, 0.70);
        vec3 haze = mix(vec3(0.14, 0.14, 0.16), mix(magenta, cyan, 0.5 + 0.5 * sin(t * 0.22)), 0.45 + 0.30 * color);
        vec3 portalColor = mix(vec3(0.01, 0.01, 0.03), mix(magenta, cyan, 0.5 + 0.5 * sin(t * 0.40)), 0.82);

        c += glow * (l1 * amber + l2 * magenta + l3 * rose + l4 * cyan) * (0.05 + 0.42 * lum + pulse * 0.20);
        c = mix(c, haze, fade * (0.10 + 0.18 * roomField));
        c = mix(c, portalColor, portalCore * (0.46 + 0.20 * fade + 0.10 * pulse));
        c = mix(c, 1.0 - c, isD * (0.18 + 0.35 * fade));
        c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), isC * (0.22 + 0.45 * fade));
        c = mix(c, c * vec3(1.18, 0.96, 1.12), color * 0.34);
        c *= 1.0 + pulse * 0.06 + glow * 0.05;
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
    { pos: new THREE.Vector3(-0.42, 1.42, -0.08), target: new THREE.Vector3(0.78, 1.18, 0.62), fov: 58 },
    { pos: new THREE.Vector3(-0.80, 1.28, -0.42), target: new THREE.Vector3(-1.90, 1.15, 0.88), fov: 56 },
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
  for (const k of ['t', 'pull', 'fade', 'wave', 'shimmer', 'warmth', 'lights', 'bass', 'mid', 'treble', 'volume', 'pulse', 'palette']) {
    uniforms[k] = dyno.dynoFloat(0);
  }
  const roomModifier = makeModifier(uniforms, 1.0);
  const exteriorModifier = makeModifier(uniforms, 0.34);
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

  const tv = $('tv');
  function placeTV(effectValues) {
    if (!window.splatTrack || !$('showTV').checked || $('tvArt').hidden) {
      tv.hidden = true;
      return;
    }
    const scale = read('tvSize');
    const ox = read('tvX') * 0.3;
    const oy = read('tvY') * 0.25;
    const cx = -0.77 + ox;
    const cy = 1.315 + oy;
    const hw = 0.265 * scale;
    const hh = 0.165 * scale;
    const depth = 2.238;
    if (camera.position.z >= depth - 0.03) {
      tv.hidden = true;
      return;
    }
    const corners = [
      [cx - hw, cy + hh],
      [cx + hw, cy + hh],
      [cx + hw, cy - hh],
      [cx - hw, cy - hh]
    ].map(([x, y]) => new THREE.Vector3(x, y, depth + (x - cx) * -0.025));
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
    const dissolve = Math.min(0.88, effectValues.fade * 0.30 + effectValues.pull * 0.18 + effectValues.volume * 0.24 + effectValues.cycle * 0.10);
    const grayscale = paletteMode === 2 ? Math.min(1, 0.72 + effectValues.fade * 0.18) : 0;
    const invert = paletteMode === 3 ? 0.92 : 0;
    const hue = paletteMode === 1
      ? ` hue-rotate(${Math.round(effectValues.t * 16 + effectValues.pulse * 120) % 360}deg) saturate(${1.25 + effectValues.warmth * 0.8})`
      : ` saturate(${1.04 + effectValues.warmth * 0.34})`;
    tv.style.opacity = String(1 - dissolve);
    tv.style.filter = `grayscale(${grayscale}) invert(${invert}) contrast(${1.04 + effectValues.lights * 0.32}) brightness(${0.98 + effectValues.lights * 0.12}) blur(${effectValues.fade * 0.7}px)${hue}`;
    tv.hidden = false;
  }

  let last = performance.now();
  let phase = 0;
  let cycleTime = 0;
  let lastUpdate = 0;
  let prev = null;
  renderer.setAnimationLoop(now => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    if (phaseReset) {
      cycleTime = 0;
      phaseReset = false;
    }

    const features = paused
      ? { bass: 0, mid: 0, treble: 0, volume: 0, pulse: 0 }
      : (window.roomAudio?.() || { bass: 0, mid: 0, treble: 0, volume: 0, pulse: 0 });

    const speedBase = read('speed');
    const reactiveSpeed = speedBase * (0.55 + features.pulse * 0.85 + features.mid * 0.25);
    if (!paused) {
      phase += dt * (0.11 + reactiveSpeed * 0.85 + features.pulse * 0.35);
      cycleTime += dt * (0.18 + reactiveSpeed * 0.7);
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
    } else if (!drag && $('drift').checked && !paused) {
      const sway = 0.02 + features.volume * 0.025;
      cameraOffsetTarget.set(Math.sin(now * 0.00008) * sway, Math.sin(now * 0.00006) * sway * 0.5, Math.cos(now * 0.00007) * sway * 0.8);
      wantYaw = homeYaw + Math.sin(now * 0.00005) * (0.015 + features.pulse * 0.02);
      wantPitch = homePitch + Math.sin(now * 0.00004) * (0.008 + features.pulse * 0.01);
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

    const cycle = !paused && $('cycle').checked ? (0.5 + 0.5 * Math.sin(cycleTime * (0.35 + features.pulse * 0.3))) * 0.42 : 0;
    const values = paused ? {
      t: phase, pull: 0, fade: 0, wave: 0, shimmer: 0, warmth: 0, lights: 0,
      bass: 0, mid: 0, treble: 0, volume: 0, pulse: 0, palette: paletteMode, cycle: 0
    } : {
      t: phase,
      pull: Math.min(1, read('pull') + cycle * 0.26 + features.bass * 0.16),
      fade: Math.min(1, read('fade') + cycle * 0.16 + features.volume * 0.06),
      wave: Math.min(1, read('wave') + features.mid * 0.08),
      shimmer: Math.min(1, read('shimmer') + features.treble * 0.10),
      warmth: Math.min(1, read('warmth') + features.pulse * 0.08),
      lights: Math.min(1, read('lights') + features.volume * 0.10),
      bass: features.bass,
      mid: features.mid,
      treble: features.treble,
      volume: features.volume,
      pulse: features.pulse,
      palette: paletteMode,
      cycle
    };

    const animated = values.wave > 0 || values.shimmer > 0 || values.lights > 0 || values.pull > 0 || values.fade > 0 || values.bass > 0 || values.mid > 0 || values.treble > 0 || values.volume > 0 || values.pulse > 0;
    const changed = !prev || Object.keys(values).some(k => (k !== 't' || animated) && Math.abs(values[k] - prev[k]) > 0.0015);
    if (changed && now - lastUpdate > 33) {
      for (const k of ['t','pull','fade','wave','shimmer','warmth','lights','bass','mid','treble','volume','pulse','palette']) {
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
