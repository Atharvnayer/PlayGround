import * as THREE from 'three';
import {
  makeConcreteTexture, makePanelTexture, makeAsphaltTexture, makeGrateTexture, makeStripeTexture,
  makeBuildingTexture, makeSignTexture, makeBillboardTexture, makeSteamTexture,
  makePuddleAlpha, makeGlowTexture, makeTerminalScreenTexture, canvasTexture,
  mulberry32, clamp, lerp, damp, TAU
} from './utils.js';

export const CJK_FONT = '"Noto Sans CJK JP","Noto Sans CJK SC","Yu Gothic","Microsoft YaHei","WenQuanYi Zen Hei",sans-serif';

/* Shared material factory */
export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.35, ...opts });
}
export function neonMat(hex, intensity = 1.8, opts = {}) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...opts });
}
export function basicMat(hex, opts = {}) {
  return new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, ...opts });
}

export function makeCrateTexture(seed = 1, tone = '#b06a2f', label = 'NODE 09') {
  const rnd = mulberry32(seed);
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, shade(tone, 1.24)); g.addColorStop(0.5, tone); g.addColorStop(1, shade(tone, 0.72));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // planks
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
    for (let x = 42; x < w; x += 43) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(x + 3, 0); ctx.lineTo(x + 3, h); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.28)'; }
    // frame
    ctx.strokeStyle = shade(tone, 0.55); ctx.lineWidth = 20; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = shade(tone, 1.35); ctx.lineWidth = 3; ctx.strokeRect(21, 21, w - 42, h - 42);
    // diagonal brace
    ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = shade(tone, 0.62); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(28, h - 28); ctx.lineTo(w - 28, 28); ctx.stroke(); ctx.restore();
    // corner bolts
    ctx.fillStyle = '#1a1d26'; for (const [x, y] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); }
    // label
    ctx.save(); ctx.translate(w / 2, h / 2 - 8); ctx.rotate(-0.07);
    ctx.fillStyle = 'rgba(8,11,20,0.82)'; ctx.fillRect(-64, -24, 128, 46);
    ctx.strokeStyle = 'rgba(255,166,80,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(-64, -24, 128, 46);
    ctx.fillStyle = '#ffc272'; ctx.font = '900 21px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 0, 114);
    ctx.restore();
    // grime
    for (let i = 0; i < 400; i++) { ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.15)'; ctx.fillRect(rnd() * w, rnd() * h, rnd() * 4 + 1, rnd() * 6 + 1); }
  }, { anisotropy: 4 });
}

export function shade(hex, mul) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(mul);
  return '#' + c.getHexString();
}

export function createContext(scene, renderer) {
  const ctx = {
    scene, renderer,
    colliders: [], occluders: [], updatables: [], steamEmitters: [], flickerMats: [],
    swayers: [], airCars: [], pointLights: [], signs: [], rain: null, kitTex: {},
    rnd: mulberry32(2087),
  };

  /* ───────── textures & materials ───────── */
  const K = ctx.kitTex;
  K.concrete = makeConcreteTexture(11, '#1a2238', '#40507a', '#080c16');
  K.concrete2 = makeConcreteTexture(23, '#232435', '#4c4a6c', '#0b0b15');
  K.panel = makePanelTexture(3);
  K.panel2 = makePanelTexture(8, '#182338', '#2d4568', '#6af3ff');
  K.asphalt = makeAsphaltTexture(7);
  K.grate = makeGrateTexture();
  K.stripeOrange = makeStripeTexture('#ff7c32', '#ffe0b3', 30);
  K.stripeTeal = makeStripeTexture('#1fa7b7', '#e6fbff', 30);
  K.stripePink = makeStripeTexture('#e8418c', '#ffe4ef', 30);
  K.puddleAlpha = makePuddleAlpha();
  K.glow = makeGlowTexture();
  K.steam = makeSteamTexture();
  K.grateTex = K.grate;

  ctx.mats = {
    metalDark: stdMat(0x151c2c, { metalness: 0.75, roughness: 0.42 }),
    metal: stdMat(0x2b3a55, { metalness: 0.8, roughness: 0.36 }),
    metalLight: stdMat(0x4b5d7c, { metalness: 0.7, roughness: 0.42 }),
    rust: stdMat(0x5c3a2a, { metalness: 0.45, roughness: 0.78 }),
    pipe: stdMat(0x2a3346, { metalness: 0.72, roughness: 0.46 }),
    copper: stdMat(0x7a5036, { metalness: 0.7, roughness: 0.44 }),
    black: stdMat(0x080b13, { metalness: 0.25, roughness: 0.82 }),
    rubber: stdMat(0x11151f, { metalness: 0.05, roughness: 0.92 }),
    wood: stdMat(0x7b4e2c, { metalness: 0.05, roughness: 0.85 }),
    woodDark: stdMat(0x3d2a1c, { metalness: 0.05, roughness: 0.88 }),
    cream: stdMat(0xe6d2b0, { metalness: 0.05, roughness: 0.72 }),
    red: stdMat(0x7a2530, { metalness: 0.3, roughness: 0.6 }),
    green: stdMat(0x24453a, { metalness: 0.35, roughness: 0.68 }),
    blueTarp: stdMat(0x1f4d6e, { metalness: 0.1, roughness: 0.75 }),
  };
  ctx.mats.puddle = new THREE.MeshPhysicalMaterial({
    color: 0x12365c, roughness: 0.035, metalness: 0.92, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 2.9, transparent: true, opacity: 0.82, alphaMap: K.puddleAlpha, depthWrite: false,
  });
  ctx.mats.steamSprite = (color = 0xcfe4ff) => new THREE.PointsMaterial({
    size: 0.8, map: K.steam, transparent: true, opacity: 0.25, depthWrite: false, color,
    blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false,
  });
  ctx.mats.neon = (hex, intensity = 1.8) => neonMat(hex, intensity);

  /* ───────── helpers ───────── */
  ctx.addCollider = (x, y, z, w, h, d, occluder = false) => {
    const c = { minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, occluder };
    ctx.colliders.push(c); return c;
  };

  // box with bottom at y
  ctx.box = (mat, x, y, z, w, h, d, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    if (o.rotY) mesh.rotation.y = o.rotY;
    mesh.castShadow = o.cast ?? (h < 5.5 && w < 8);
    mesh.receiveShadow = o.receive ?? true;
    if (o.rotX) mesh.rotation.x = o.rotX; if (o.rotZ) mesh.rotation.z = o.rotZ;
    if (o.name) mesh.name = o.name;
    (o.parent || scene).add(mesh);
    if (o.collide) ctx.addCollider(x, y, z, Math.abs(w), h, Math.abs(d), o.occluder ?? (h > 2.5 && d > 1.2 && w > 1.2));
    return mesh;
  };
  // box with given center y
  ctx.boxC = (mat, x, yc, z, w, h, d, o = {}) => ctx.box(mat, x, yc - h / 2, z, w, h, d, o);

  ctx.cyl = (mat, rt, rb, h, x, y, z, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 12, 1, o.open ?? false), mat);
    mesh.position.set(x, y, z);
    if (o.rot) mesh.rotation.set(...o.rot);
    mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
    if (o.scale) mesh.scale.set(...o.scale);
    (o.parent || scene).add(mesh); return mesh;
  };
  ctx.sphere = (mat, r, x, y, z, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg ?? 14, o.seg2 ?? 10), mat);
    mesh.position.set(x, y, z);
    if (o.rot) mesh.rotation.set(...o.rot);
    if (o.scale) mesh.scale.set(...o.scale);
    mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
    (o.parent || scene).add(mesh); return mesh;
  };
  ctx.plane = (mat, x, y, z, w, h, rotY = 0, rotX = 0, o = {}) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, o.segX ?? 1, o.segY ?? 1), mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rotX, rotY, o.rotZ ?? 0, o.order ?? 'YXZ');
    mesh.castShadow = o.cast ?? false; mesh.receiveShadow = o.receive ?? false;
    (o.parent || scene).add(mesh); return mesh;
  };
  ctx.glow = (x, y, z, color = 0x6af3ff, scale = 2, opacity = 0.5, parent = scene) => {
    const mat = new THREE.SpriteMaterial({ map: K.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.setScalar(scale); parent.add(s); return s;
  };
  ctx.light = (color, intensity, dist, x, y, z, parent = scene) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.8); l.position.set(x, y, z); parent.add(l); ctx.pointLights.push(l); return l;
  };
  ctx.puddle = (x, z, sx, sz, rot = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ctx.mats.puddle);
    m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.018, z); m.scale.set(sx, sz, 1);
    m.renderOrder = 1; scene.add(m); return m;
  };

  // neon / label sign on a plane
  ctx.sign = (text, opts = {}) => {
    const {
      x, y, z, w = 2, h = 0.7, rotY = 0, rotX = 0, color = '#6af3ff', color2 = null, vertical = false,
      bg = 'rgba(4, 8, 18, 0.86)', border = true, frame = false, add = false, font = 'Orbitron', weight = 900,
      sub = null, fontSize = null, glow = 26, opacity = 1, flicker = false, padding = 16, rounded = true, raw = null, parent = scene,
      doubleSided = false,
    } = opts;
    const tw = clamp(Math.round(w * 150), 96, 1024), th = clamp(Math.round(h * 150), 56, 1024);
    const tex = makeSignTexture(text, { width: tw, height: th, color, color2, vertical, bg, border, fontSize, weight, font, sub, padding, rounded, glow, raw });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity, side: doubleSided ? THREE.DoubleSide : THREE.FrontSide });
    mat.color.setScalar(1.22);
    if (add) mat.blending = THREE.AdditiveBlending;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rotX, rotY, 0, 'YXZ');
    parent.add(mesh);
    if (frame) {
      const n = new THREE.Vector3(Math.sin(rotY) * Math.cos(rotX), Math.sin(rotX), Math.cos(rotY) * Math.cos(rotX));
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.14), ctx.mats.metalDark);
      back.position.set(x - n.x * 0.085, y - n.y * 0.085, z - n.z * 0.085); back.rotation.set(rotX, rotY, 0, 'YXZ'); back.castShadow = true; parent.add(back);
      // thin bright accent edges, correctly rotated with the panel
      const barMat = neonMat(color, 1.15);
      for (const s of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.035, 0.035), barMat);
        bar.position.set(x, y + s * (h / 2 + 0.06) + n.y * 0.08, z);
        bar.rotation.set(rotX, rotY, 0, 'YXZ');
        bar.translateY(0); parent.add(bar);
      }
    }
    if (flicker) ctx.flickerMats.push({ mat, base: opacity, phase: tex.image.width * 0.37 });
    ctx.signs.push(mesh);
    return mesh;
  };

  // crate helper: x,z of center, bottom y, horizontal size size, height
  ctx.crate = (x, y, z, w, h, d, o = {}) => {
    const key = o.tone || 'orange';
    if (!ctx.kitTex['crate_' + key]) ctx.kitTex['crate_' + key] = makeCrateTexture(o.seed || (key.length + 5), o.base || '#a8622d', o.label || 'MIDTOWN');
    if (!key.startsWith('mat_')) {
      // cache materials by tone key
      ctx.mats['crate_' + key] = ctx.mats['crate_' + key] || stdMat(0xffffff, { map: ctx.kitTex['crate_' + key], roughness: 0.82, metalness: 0.08 });
    }
    const mesh = ctx.box(ctx.mats['crate_' + key], x, y, z, w, h, d, { collide: o.collide ?? true, occluder: false, cast: true, rotY: o.rotY || 0 });
    return mesh;
  };

  // hanging cable / rope along points with sag
  ctx.rope = (a, b, sag, radius, mat, o = {}) => {
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), mid, new THREE.Vector3(...b));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, o.seg || 24, radius, 5, false), mat);
    mesh.castShadow = false; (o.parent || scene).add(mesh);
    return curve;
  };

  ctx.bulb = (color, x, y, z, r = 0.14, o = {}) => {
    const mat = o.mat || neonMat(color, o.intensity ?? 2.0);
    const par = o.parent || scene;
    const b = ctx.sphere(mat, r, x, y, z, { cast: false, seg: 12, seg2: 10, parent: par });
    if (o.scale) b.scale.set(...o.scale);
    if (o.glow !== false) ctx.glow(x, y, z, color, r * (o.glowScale || 9), o.glowOpacity ?? 0.36, par);
    if (o.cap !== false) { ctx.cyl(ctx.mats.metalDark, r * 0.45, r * 0.55, r * 0.5, x, y + r * 1.1, z, { cast: false, seg: 8, parent: par }); }
    return b;
  };

  // steam / smoke particle column
  ctx.steam = (x, y, z, opts = {}) => {
    const count = opts.count ?? 20;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const data = [];
    for (let i = 0; i < count; i++) {
      const age = (i / count) * (opts.life ?? 3.4);
      data.push({ age, life: (opts.life ?? 3.4) * (0.8 + ctx.rnd() * 0.4), ox: (ctx.rnd() - 0.5) * (opts.spread ?? 0.25), oz: (ctx.rnd() - 0.5) * (opts.spread ?? 0.25), ph: ctx.rnd() * 10 });
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = ctx.mats.steamSprite(opts.color ?? 0xcfe4ff); mat.size = opts.size ?? 0.75; mat.opacity = opts.opacity ?? 0.26;
    const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 4; scene.add(points);
    const em = { points, geo, data, x, y, z, rise: opts.rise ?? 1.35, spread: opts.spread ?? 0.25, drift: opts.drift ?? 0.15, baseSize: opts.size ?? 0.75, count };
    ctx.steamEmitters.push(em); return em;
  };

  ctx.facadeMat = (seed, rx, ry, o = {}) => {
    const tex = makeBuildingTexture(seed, o.palette);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry);
    tex.offset.x = (seed * 0.173) % 1; tex.offset.y = (seed * 0.071) % 1;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: o.emissive ?? 0.7, roughness: 0.72, metalness: 0.18, color: new THREE.Color(o.tint ?? 0xb8c2da) });
  };
  ctx.concreteMat = (seed, rx, ry, o = {}) => {
    const src = o.tex || makeConcreteTexture(seed, o.base || '#182033', o.light || '#3b4a6c', o.dark || '#070b14');
    const base = src.clone(); base.needsUpdate = true; base.image = src.image; base.wrapS = base.wrapT = THREE.RepeatWrapping; base.repeat.set(rx, ry);
    if (o.offset) { base.offset.set(o.offset[0], o.offset[1]); }
    return new THREE.MeshStandardMaterial({ map: base, roughness: o.roughness ?? 0.86, metalness: o.metalness ?? 0.12, color: o.tint ?? 0xdfe6f5 });
  };
  ctx.panelMat = (rx, ry, o = {}) => {
    const src = o.alt ? ctx.kitTex.panel2 : ctx.kitTex.panel;
    const tex = src.clone(); tex.needsUpdate = true; tex.image = src.image;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.55, color: o.tint ?? 0xd7e0f4 });
  };

  /* builders filled in by other modules */
  ctx.modules = { alley: [], plaza: [], station: [], update: [] };
  return ctx;
}

/* ═══════════════════════════════════════════════════════════
   Shared environment: sky, lights, ground, distant city, rain
   ═══════════════════════════════════════════════════════════ */
export function buildEnvironment(ctx) {
  const { scene, renderer } = ctx;
  scene.fog = new THREE.FogExp2(0x070a18, 0.0125);

  // equirect neon environment for wet reflections
  const envTex = canvasTexture(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#03050e'); g.addColorStop(0.36, '#0c1230'); g.addColorStop(0.48, '#401f58'); g.addColorStop(0.52, '#151128'); g.addColorStop(0.62, '#070b18'); g.addColorStop(1, '#020308');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const cols = ['#6af3ff', '#ff9a3c', '#ff4f9d', '#ffd27a', '#7a8cff', '#b8ff5a', '#ff6b4a'];
    const rnd = ctx.rnd;
    for (let i = 0; i < 52; i++) {
      const x = rnd() * w, y = 92 + rnd() * 42, r = 8 + rnd() * 30, col = cols[Math.floor(rnd() * cols.length)];
      const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.32 + rnd() * 0.36; c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // reflected vertical streaks in the lower hemisphere
    c.globalAlpha = 1;
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, top = 132 + rnd() * 22, len = 16 + rnd() * 80, col = cols[Math.floor(rnd() * cols.length)];
      const lg = c.createLinearGradient(0, top, 0, top + len); lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.16 + rnd() * 0.26; c.fillStyle = lg; c.fillRect(x, top, 2 + rnd() * 9, len);
    }
  });
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = envTex;
  scene.environmentIntensity = 1.12;

  // sky dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color(0x02030a) }, uHorizon: { value: new THREE.Color(0x341846) }, uGlow: { value: new THREE.Color(0xa23570) } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
        float band = exp(-abs(h + 0.02) * 8.0);
        col += uGlow * band * (0.22 + 0.12 * sin(atan(d.z, d.x) * 3.0 + 1.3));
        float clouds = sin(d.x * 6.0 + d.z * 4.0) * 0.5 + 0.5;
        col += vec3(0.07, 0.035, 0.12) * smoothstep(0.55, 1.0, clouds) * smoothstep(0.02, 0.35, h);
        // sparse stars high up
        vec2 sp = floor(d.xz * 140.0); float star = step(0.9975, hash(sp + d.y * 40.0));
        col += vec3(0.8, 0.86, 1.0) * star * smoothstep(0.25, 0.6, h) * (0.5 + 0.5 * sin(star * 90.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), skyMat); sky.renderOrder = -10; scene.add(sky);

  // lights
  const hemi = new THREE.HemisphereLight(0x6d8ad4, 0x23132e, 1.15); scene.add(hemi);
  ctx.hemi = hemi;
  const moon = new THREE.DirectionalLight(0xa8c8ff, 2.15);
  moon.position.set(14, 26, 16); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -15; moon.shadow.camera.right = 15; moon.shadow.camera.top = 15; moon.shadow.camera.bottom = -15;
  moon.shadow.camera.near = 1; moon.shadow.camera.far = 65; moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.045;
  scene.add(moon); scene.add(moon.target);
  ctx.moon = moon;

  // wet asphalt ground
  ctx.kitTex.asphalt.wrapS = ctx.kitTex.asphalt.wrapT = THREE.RepeatWrapping;
  ctx.kitTex.asphalt.repeat.set(9, 9);
  const groundMat = new THREE.MeshPhysicalMaterial({
    map: ctx.kitTex.asphalt, color: 0xdfe8ff, roughness: 0.27, metalness: 0.62, clearcoat: 0.75, clearcoatRoughness: 0.2,
    envMapIntensity: 1.35,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -6); ground.receiveShadow = true; scene.add(ground);
  ctx.ground = ground;

  // decorative circular plaza decal
  const decalTex = canvasTexture(1024, 1024, () => {}, { anisotropy: 8 });
  // (rendered by utility directly to keep the canvas code local and tidy)
  drawPlazaDecal(decalTex.image.getContext('2d'), 1024, 1024);
  decalTex.needsUpdate = true;
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  decal.rotation.x = -Math.PI / 2; decal.position.set(0, 0.026, -7.5); decal.renderOrder = 2; scene.add(decal);

  // distant skyline (non-colliding silhouettes to give the city depth)
  const farMats = [
    ctx.facadeMat(41, 2.2, 2.4, { emissive: 0.55, tint: 0x9aa8cc }),
    ctx.facadeMat(52, 1.8, 2.0, { emissive: 0.5, tint: 0x8896bc }),
    ctx.facadeMat(63, 2.4, 2.8, { emissive: 0.6, tint: 0x8b9ac2 }),
    ctx.facadeMat(74, 1.6, 1.9, { emissive: 0.45, tint: 0x7f8eb4 }),
  ];
  const farSpecs = [
    [-46, 24, -58, 17, 54, 16, 0], [-28, 26, -64, 16, 62, 16, 1], [-10, 22, -72, 18, 50, 18, 2], [10, 29, -68, 18, 66, 16, 3],
    [29, 26, -62, 16, 58, 16, 0], [47, 22, -54, 18, 48, 16, 1], [-58, 19, -30, 16, 44, 20, 2], [-56, 17, -6, 18, 38, 18, 3],
    [-50, 16, 22, 16, 34, 16, 0], [56, 18, -32, 18, 42, 20, 1], [55, 16, -8, 16, 36, 18, 2], [52, 15, 20, 18, 32, 16, 3],
    [-24, 14, 24, 14, 32, 16, 1], [26, 15, 26, 16, 36, 16, 2], [0, 20, -88, 26, 64, 16, 0],
  ];
  farSpecs.forEach(([x, base, z, w, h, d, m], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), farMats[m]);
    b.position.set(x, h / 2 + 16, z); scene.add(b);
    // rooftop mast + red beacon
    if (i % 2 === 0) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 9, 6), ctx.mats.metalDark); mast.position.set(x + w * 0.18, h + 16 + 4.5, z); scene.add(mast);
      const red = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), neonMat(0xff4050, 2.5)); red.position.set(x + w * 0.18, h + 16 + 9.2, z); scene.add(red);
      ctx.flickerMats.push({ mat: red.material, base: 1, phase: i, beacon: true });
    }
  });

  // flying traffic in the distance
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.28), ctx.mats.metalDark); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), neonMat(i % 2 ? 0xffb066 : 0x8af4ff, 3)); head.position.set(-0.55, 0, 0); g.add(head);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), neonMat(0xff3b5c, 3)); tail.position.set(0.55, 0, 0); g.add(tail);
    const y = 22 + i * 3.2, z = -34 - (i % 3) * 7, dir = i % 2 ? 1 : -1, speed = 3.5 + i * 0.9;
    g.position.set(-50 + i * 11, y, z); g.userData = { dir, speed, y, z, baseX: -50 + i * 11, range: 50, phase: i * 2.1 };
    scene.add(g); ctx.airCars.push(g);
  }
}

function drawPlazaDecal(ctx, w, h) {
  const cx = w / 2, cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  const ring = (r, lw, color, dash = null, alpha = 1) => {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.shadowColor = color; ctx.shadowBlur = 18;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.restore();
  };
  ring(468, 5, '#5cd8ff', [42, 24], 0.6);
  ring(402, 2.5, '#6fdcff', null, 0.42);
  ring(346, 12, '#ff9a3c', [250, 150], 0.55);
  ring(292, 2, '#9ab9ff', [8, 16], 0.5);
  ring(176, 4, '#ff9a3c', null, 0.5);
  ring(140, 1.5, '#6fdcff', [6, 10], 0.45);
  // tick marks
  ctx.save(); ctx.strokeStyle = '#84e8ff'; ctx.globalAlpha = 0.5; ctx.lineWidth = 3;
  for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; const r0 = i % 4 === 0 ? 422 : 438, r1 = 460; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
  ctx.restore();
  // direction chevrons toward station
  ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 8; ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 14;
  for (let i = 0; i < 3; i++) { const y = -420 - i * 42; ctx.beginPath(); ctx.moveTo(-38, y + 24); ctx.lineTo(0, y - 10); ctx.lineTo(38, y + 24); ctx.stroke(); }
  ctx.restore();
  // radial spokes
  ctx.save(); ctx.strokeStyle = 'rgba(125,170,255,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 180, Math.sin(a) * 180); ctx.lineTo(Math.cos(a) * 338, Math.sin(a) * 338); ctx.stroke(); }
  ctx.restore();
  // labels
  ctx.save(); ctx.fillStyle = 'rgba(160,220,255,0.62)'; ctx.font = '700 30px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = '#5cd8ff'; ctx.shadowBlur = 12;
  ctx.fillText('SECTOR 09', 0, -352); ctx.fillStyle = 'rgba(255,170,90,0.72)'; ctx.font = '700 24px Orbitron, sans-serif'; ctx.fillText('NIGHT MARKET', 0, 372);
  ctx.restore();
}

/* ═══════════════════════════════════════════════════════════
   WORLD UPDATE
   ═══════════════════════════════════════════════════════════ */
export function createWorldUpdater(ctx) {
  const { scene, renderer } = ctx;

  // rain: slanted streaks in a box that follows the camera/player
  const N = 760;
  const rainPos = new Float32Array(N * 2 * 3);
  const drops = [];
  for (let i = 0; i < N; i++) {
    drops.push({ x: (ctx.rnd() - 0.5) * 50, y: ctx.rnd() * 24, z: (ctx.rnd() - 0.5) * 44, speed: 23 + ctx.rnd() * 14, len: 0.35 + ctx.rnd() * 0.45 });
  }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; rain.renderOrder = 5; scene.add(rain);
  ctx.rain = rain;

  ctx.update = (t, dt, focus) => {
    // lights follow the player
    if (focus) {
      ctx.moon.position.set(focus.x + 14, 26, focus.z + 16);
      ctx.moon.target.position.set(focus.x, 0, focus.z);
      ctx.moon.target.updateMatrixWorld();
    }
    // rain update in local coords relative to focus
    if (focus) { rain.position.set(focus.x, 0, focus.z); }
    for (let i = 0; i < N; i++) {
      const d = drops[i];
      d.y -= d.speed * dt; d.x += 2.6 * dt; d.z += 0.8 * dt;
      if (d.y < -0.5) { d.y = 20 + ctx.rnd() * 6; d.x = (ctx.rnd() - 0.5) * 50; d.z = (ctx.rnd() - 0.5) * 44; }
      if (d.x > 25) d.x -= 50; if (d.x < -25) d.x += 50;
      const k = i * 6;
      rainPos[k] = d.x; rainPos[k + 1] = d.y; rainPos[k + 2] = d.z;
      rainPos[k + 3] = d.x + 0.045 * d.len * 2; rainPos[k + 4] = d.y - d.len; rainPos[k + 5] = d.z + 0.015 * d.len;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // steam / smoke
    for (const em of ctx.steamEmitters) {
      const pos = em.geo.attributes.position.array;
      for (let i = 0; i < em.count; i++) {
        const p = em.data[i]; p.age += dt;
        if (p.age > p.life) { p.age -= p.life; p.ox = (Math.random() - 0.5) * em.spread; p.oz = (Math.random() - 0.5) * em.spread; }
        const u = p.age / p.life;
        pos[i * 3] = em.x + p.ox + Math.sin(p.age * 1.4 + p.ph) * 0.18 * u + em.drift * u * u;
        pos[i * 3 + 1] = em.y + p.age * em.rise * (1.1 - u * 0.35);
        pos[i * 3 + 2] = em.z + p.oz + Math.cos(p.age * 1.1 + p.ph) * 0.12 * u;
      }
      em.geo.attributes.position.needsUpdate = true;
      em.points.material.opacity = (em.points.material.userData.baseOpacity ?? (em.points.material.userData.baseOpacity = em.points.material.opacity)) * (0.9 + 0.1 * Math.sin(t * 1.1 + em.x));
    }

    // neon flicker / blinking beacons
    for (const f of ctx.flickerMats) {
      if (f.beacon) { f.mat.opacity = 1; f.mat.color.setScalar(Math.sin(t * 2.3 + f.phase * 1.7) > 0.25 ? 3.2 : 0.25); continue; }
      const flick = Math.sin(t * 2.7 + f.phase) * 0.5 + 0.5;
      const glitch = Math.sin(t * 17.0 + f.phase * 3.1) > 0.955;
      f.mat.opacity = f.base * (0.86 + 0.14 * flick) * (glitch ? 0.35 : 1);
    }

    // air traffic
    for (const car of ctx.airCars) {
      const u = car.userData; const x = u.baseX + Math.sin(t * 0.11 * u.dir + u.phase) * u.range;
      car.position.set(x * u.dir, u.y + Math.sin(t * 0.5 + u.phase) * 0.4, u.z + Math.cos(t * 0.08 + u.phase) * 4);
      car.rotation.y = u.dir > 0 ? 0 : Math.PI;
    }

    // swayers (optional)
    for (const s of ctx.swayers) {
      s.obj.rotation.z = s.base + Math.sin(t * s.speed + s.phase) * s.amp;
    }

    for (const fn of ctx.modules.update) fn(t, dt, focus);
  };
  return ctx.update;
}
