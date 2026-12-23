import * as THREE from 'three';
import {
  makeFaceTexture, makeNameplateTexture,
  canvasTexture, clamp, lerp, damp, TAU
} from './utils.js';

/* Shared glow sprite texture */
let _glowTex = null;
function glowTex() {
  if (!_glowTex) {
    _glowTex = canvasTexture(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
  }
  return _glowTex;
}

export function makeGlowSprite(color = 0x6af3ff, scale = 1, opacity = 0.7) {
  const mat = new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(scale);
  return s;
}

/* ═══════════════════════════════════════════════════════════
   THE CAT
   A fully procedural orange tabby. Faces local -Z.
   Returns a rig with update(state, dt).
   ═══════════════════════════════════════════════════════════ */
export function createCat() {
  const root = new THREE.Group();
  const cat = new THREE.Group();
  root.add(cat);

  const M = {
    orange: new THREE.MeshStandardMaterial({ color: 0xe88736, roughness: 0.82, metalness: 0.0, emissive: 0x2b1204, emissiveIntensity: 0.35 }),
    orangeLight: new THREE.MeshStandardMaterial({ color: 0xf29c4c, roughness: 0.8, emissive: 0x2b1204, emissiveIntensity: 0.3 }),
    stripe: new THREE.MeshStandardMaterial({ color: 0x8f3d12, roughness: 0.88, emissive: 0x150500, emissiveIntensity: 0.3 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf2dec3, roughness: 0.86, emissive: 0x21170d, emissiveIntensity: 0.35 }),
    pink: new THREE.MeshStandardMaterial({ color: 0xd17064, roughness: 0.6 }),
    eye: new THREE.MeshStandardMaterial({ color: 0xb9ff5c, emissive: 0x9dff38, emissiveIntensity: 2.1, roughness: 0.2, toneMapped: false }),
    pupil: new THREE.MeshBasicMaterial({ color: 0x071009 }),
    collar: new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.5, metalness: 0.5 }),
    tag: new THREE.MeshStandardMaterial({ color: 0x9df6ff, emissive: 0x55e9ff, emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.3, toneMapped: false }),
    whisker: new THREE.MeshBasicMaterial({ color: 0xfff7e4, transparent: true, opacity: 0.55 }),
  };

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.55, 0.06);
  cat.add(bodyPivot);

  const add = (parent, geo, mat, pos, scale = null, rot = null) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true; m.receiveShadow = false;
    parent.add(m);
    return m;
  };

  // torso
  add(bodyPivot, new THREE.SphereGeometry(0.3, 24, 18), M.orange, [0, 0.03, 0.02], [0.96, 0.88, 1.62]);
  add(bodyPivot, new THREE.SphereGeometry(0.28, 20, 14), M.orange, [0, 0.05, 0.25], [1.0, 0.94, 1.05]);
  add(bodyPivot, new THREE.SphereGeometry(0.255, 20, 16), M.orange, [0, 0.07, -0.3], [0.92, 0.98, 0.92]);
  // cream belly + bib
  add(bodyPivot, new THREE.SphereGeometry(0.25, 18, 12), M.cream, [0, -0.07, -0.08], [0.82, 0.6, 1.42]);
  add(bodyPivot, new THREE.SphereGeometry(0.185, 16, 12), M.cream, [0, 0.08, -0.4], [0.74, 0.82, 0.5]);
  // back stripes — curved bands across the top of the torso
  const stripeSpecs = [
    [-0.2, 0.225, 0.2, 0.21], [-0.02, 0.238, 0.2, 0.21], [0.17, 0.242, 0.19, 0.2], [0.34, 0.225, 0.17, 0.18],
  ];
  stripeSpecs.forEach(([z, y, sx, sy], i) => {
    const m = add(bodyPivot, new THREE.TorusGeometry(0.25, 0.024, 6, 18, Math.PI * 0.78), M.stripe, [0, 0.055, z], [sx / 0.25, 0.92, 1], [0, 0, Math.PI * 0.12 + (i % 2) * 0.02]);
    m.scale.set(sx / 0.25, 0.93, 1.2);
    m.castShadow = false;
  });
  // side stripe marks
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      add(bodyPivot, new THREE.SphereGeometry(0.04, 8, 6), M.stripe, [s * 0.26, 0.06 - i * 0.01, -0.16 + i * 0.18], [0.25, 0.5, 1.9]);
    }
  }

  // collar & glowing tag
  add(bodyPivot, new THREE.TorusGeometry(0.172, 0.026, 8, 28), M.collar, [0, 0.14, -0.33], [0.96, 1, 1], [0.38, 0, 0]);
  const tag = add(bodyPivot, new THREE.SphereGeometry(0.034, 12, 10), M.tag, [0, -0.005, -0.49], [1, 1, 0.55]);
  const tagGlow = makeGlowSprite(0x6af3ff, 0.45, 0.5); tagGlow.position.set(0, -0.005, -0.51); bodyPivot.add(tagGlow);

  // head
  const head = new THREE.Group();
  head.position.set(0, 0.37, -0.45);
  bodyPivot.add(head);
  add(head, new THREE.SphereGeometry(0.21, 24, 18), M.orange, [0, 0, 0], [1.08, 0.96, 0.98]);
  add(head, new THREE.SphereGeometry(0.115, 16, 12), M.orangeLight, [-0.1, -0.05, -0.085], [0.95, 0.82, 0.85]);
  add(head, new THREE.SphereGeometry(0.115, 16, 12), M.orangeLight, [0.1, -0.05, -0.085], [0.95, 0.82, 0.85]);
  add(head, new THREE.SphereGeometry(0.098, 16, 12), M.cream, [0, -0.055, -0.183], [1.22, 0.72, 0.68]);
  add(head, new THREE.SphereGeometry(0.06, 12, 8), M.cream, [0, -0.108, -0.168], [0.95, 0.58, 0.8]);
  add(head, new THREE.SphereGeometry(0.031, 10, 8), M.pink, [0, -0.02, -0.252], [1.18, 0.72, 0.72]);
  // ears
  for (const s of [-1, 1]) {
    const ear = add(head, new THREE.ConeGeometry(0.112, 0.235, 4), M.orange, [s * 0.128, 0.225, 0.018], [1, 1, 0.46], [0.08, Math.PI / 4, -s * 0.17]);
    add(head, new THREE.ConeGeometry(0.066, 0.155, 4), M.pink, [s * 0.126, 0.223, -0.016], [1, 1, 0.28], [0.08, Math.PI / 4, -s * 0.17]);
    ear.castShadow = true;
  }
  // forehead stripes
  for (const [x, y, z, ry] of [[0, 0.198, -0.062, 0.2], [-0.052, 0.192, -0.068, 0.28], [0.052, 0.192, -0.068, -0.28]]) {
    add(head, new THREE.SphereGeometry(0.05, 8, 6), M.stripe, [x, y, z], [0.26, 0.2, 1.05], [0.38, ry, 0]);
  }
  // eyes
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = add(head, new THREE.SphereGeometry(0.048, 16, 12), M.eye, [s * 0.09, 0.035, -0.19], [0.82, 1.02, 0.38]);
    add(head, new THREE.SphereGeometry(0.02, 10, 8), M.pupil, [s * 0.09, 0.035, -0.212], [0.32, 1.2, 0.26]);
    add(head, new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), [s * 0.078, 0.06, -0.22], [1, 1, 0.4]);
    eyes.push(eye);
  }
  // whiskers
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      add(head, new THREE.CylinderGeometry(0.0032, 0.0022, 0.21, 4), M.whisker, [s * 0.196, -0.048 + (i - 1) * 0.026, -0.195], [1, 1, 1], [0.05, s * 0.22, s * (Math.PI / 2 - 0.16 + (i - 1) * 0.12)]).castShadow = false;
    }
  }

  // legs
  const legDefs = [
    { key: 'FL', x: -0.17, y: -0.045, z: -0.33, off: Math.PI },
    { key: 'FR', x: 0.17, y: -0.045, z: -0.33, off: 0 },
    { key: 'BL', x: -0.185, y: -0.02, z: 0.26, off: 0 },
    { key: 'BR', x: 0.185, y: -0.02, z: 0.26, off: Math.PI },
  ];
  const legs = {};
  for (const d of legDefs) {
    const lr = new THREE.Group(); lr.position.set(d.x, d.y, d.z); bodyPivot.add(lr);
    add(lr, new THREE.CylinderGeometry(0.064, 0.052, 0.24, 10), M.orange, [0, -0.12, 0]);
    const knee = new THREE.Group(); knee.position.set(0, -0.235, 0); lr.add(knee);
    add(knee, new THREE.CylinderGeometry(0.05, 0.043, 0.205, 10), d.key[0] === 'F' ? M.orangeLight : M.orange, [0, -0.102, 0]);
    add(knee, new THREE.SphereGeometry(0.07, 12, 8), M.cream, [0, -0.21, -0.038], [1.02, 0.62, 1.45]);
    // sock stripe
    add(knee, new THREE.TorusGeometry(0.048, 0.012, 5, 12), M.stripe, [0, -0.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0]).castShadow = false;
    legs[d.key] = { root: lr, knee, off: d.off, baseZ: d.z, baseY: d.y };
  }

  // tail — 8 overlapping beads animated along a curve
  const tail = new THREE.Group();
  tail.position.set(0, 0.68, 0.5);
  cat.add(tail);
  const tailSegs = [];
  const nSeg = 8;
  for (let i = 0; i < nSeg; i++) {
    const r = 0.062 - i * 0.0034;
    const mat = i === nSeg - 1 ? M.cream : (i % 2 === 1 ? M.stripe : M.orange);
    const m = add(tail, new THREE.SphereGeometry(r, 12, 9), mat, [0, 0, 0], [0.92, 1.06, 1.38]);
    tailSegs.push(m);
  }

  // soft contact shadow blob
  const blobTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.72)'); g.addColorStop(0.55, 'rgba(0,0,0,0.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.35), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.75 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; blob.renderOrder = 1;
  root.add(blob);

  let phase = 0, gaitBlend = 0, airBlend = 0, sitBlend = 0, landSquash = 0, idleTime = 0, blink = 0, blinkTimer = 2 + Math.random() * 3;
  let bodyPitchSmooth = 0;

  function update(state, dt) {
    const speed = state.speed || 0;
    const sprint = state.sprint ? 1 : 0;
    const moving = speed > 0.35;
    const sitTarget = state.sit ? 1 : 0;
    sitBlend = damp(sitBlend, sitTarget, 4.5, dt);
    airBlend = damp(airBlend, state.grounded ? 0 : 1, 10, dt);
    gaitBlend = damp(gaitBlend, moving && state.grounded ? 1 : 0, 11, dt);
    landSquash = damp(landSquash, 0, 9, dt);
    if (state.landSquash !== undefined && state.landSquash > landSquash) landSquash = state.landSquash;

    // gait phase
    const gaitFreq = 6.4 + speed * 1.25 + sprint * 2.2;
    if (moving && state.grounded) phase += dt * gaitFreq;
    const amp = (0.42 + Math.min(speed, 7) * 0.045 + sprint * 0.12) * gaitBlend;
    const t = state.time;

    // body
    const bob = Math.abs(Math.sin(phase)) * 0.036 * gaitBlend + Math.sin(t * 1.7) * 0.006 * (1 - gaitBlend);
    const sitDrop = sitBlend * 0.105;
    bodyPivot.position.y = 0.55 + bob - sitDrop - landSquash * 0.085;
    const lean = clamp(-(state.vy || 0) * 0.022, -0.16, 0.2) * airBlend;
    const runPitch = Math.sin(phase * 2) * 0.018 * gaitBlend + sprint * 0.035;
    bodyPitchSmooth = damp(bodyPitchSmooth, sitBlend * 0.46 + runPitch, 10, dt);
    const targetPitch = bodyPitchSmooth + lean;
    bodyPivot.rotation.x = targetPitch;
    bodyPivot.rotation.z = Math.sin(phase) * 0.022 * gaitBlend;
    bodyPivot.scale.set(1 + landSquash * 0.08, 1 - landSquash * 0.13, 1 + landSquash * 0.06);
    cat.position.y = Math.abs(Math.sin(phase)) * 0.02 * gaitBlend;

    // legs
    const sitPitch = bodyPivot.rotation.x * 0.92;
    for (const k of ['FL', 'FR', 'BL', 'BR']) {
      const l = legs[k];
      const s = Math.sin(phase + l.off);
      const front = k[0] === 'F';
      let swing = s * amp;
      let kneeBend = Math.max(0, Math.cos(phase + l.off + 0.35)) * 0.85 * gaitBlend;
      // air pose
      const airSwing = front ? 0.72 : -0.6;
      swing = lerp(swing, airSwing + Math.sin(t * 6 + l.off) * 0.04, airBlend);
      kneeBend = lerp(kneeBend, front ? 0.55 : 0.25, airBlend);
      // sit pose
      if (front) {
        swing = lerp(swing, -sitPitch, sitBlend);
        kneeBend = lerp(kneeBend, 0.0, sitBlend);
        l.root.position.z = lerp(l.baseZ, l.baseZ - 0.03, sitBlend);
      } else {
        swing = lerp(swing, 1.28, sitBlend);
        kneeBend = lerp(kneeBend, 1.15, sitBlend);
        l.root.position.y = l.baseY + sitBlend * 0.075;
        l.root.position.x = (k === 'BL' ? -1 : 1) * lerp(0.185, 0.235, sitBlend);
        l.root.position.z = lerp(l.baseZ, l.baseZ - 0.03, sitBlend);
      }
      l.root.rotation.x = swing;
      l.knee.rotation.x = -kneeBend;
      l.root.scale.y = 1 - (front ? 0 : sitBlend * 0.28);
    }

    // head look & idle
    head.rotation.x = damp(head.rotation.x, -targetPitch * 0.55 + Math.sin(t * 1.25) * 0.025 + (state.lookUp || 0), 8, dt);
    head.rotation.y = damp(head.rotation.y, (state.headYaw || 0) + Math.sin(t * 0.6) * 0.13 * (moving ? 0.25 : 1), 5, dt);
    head.rotation.z = Math.sin(t * 0.9) * 0.025 * (1 - gaitBlend) + Math.sin(phase) * 0.03 * gaitBlend;
    head.position.y = 0.37 + Math.sin(t * 1.6) * 0.006 - sitBlend * 0.0;
    // ear twitch
    // blink
    blinkTimer -= dt;
    if (blinkTimer <= 0) { blink = 0.16; blinkTimer = 2.4 + Math.random() * 4; }
    blink = Math.max(0, blink - dt);
    const eyeSy = blink > 0 ? 0.12 : 1;
    for (const e of eyes) e.scale.y = damp(e.scale.y, eyeSy, 28, dt);

    // tail
    const run = clamp(speed / 6.5, 0, 1);
    for (let i = 0; i < nSeg; i++) {
      const u = (i + 1) / nSeg;
      let x, y, z;
      const wave = Math.sin(t * (1.9 + run * 4) - u * 3.4);
      if (run > 0.55 && !airBlend) {
        // streaming behind while running
        x = Math.sin(t * 8 - u * 5) * 0.06 * u;
        y = 0.02 + Math.sin(u * Math.PI) * 0.12 - u * 0.02 + Math.sin(t * 7 - u * 4) * 0.025 * u;
        z = 0.02 + u * 0.62;
      } else if (airBlend > 0.5) {
        x = Math.sin(t * 6 - u * 4) * 0.03 * u;
        y = 0.02 + u * 0.34 + Math.sin(u * Math.PI) * 0.06;
        z = 0.04 + u * 0.42;
      } else {
        // proud raised tail with S-curve, gently swaying
        x = Math.sin(t * 2.1 - u * 3.2) * (0.035 + u * 0.085) + Math.sin(u * 2.4) * 0.02;
        y = 0.045 + Math.pow(u, 0.85) * 0.45;
        z = Math.sin(u * Math.PI * 0.95) * 0.17 + u * 0.06;
      }
      // sitting: curl tail around the paws
      if (sitBlend > 0.01) {
        const sx = -Math.sin(u * Math.PI * 0.82) * 0.34 - 0.03;
        const sy = -u * 0.33 + Math.sin(u * Math.PI) * 0.07;
        const sz = 0.02 + u * 0.28;
        x = lerp(x, sx + Math.sin(t * 1.8 - u * 3.8) * 0.018 * u, sitBlend);
        y = lerp(y, sy, sitBlend);
        z = lerp(z, sz, sitBlend);
      }
      const seg = tailSegs[i];
      seg.position.set(x, y, z);
      seg.rotation.x = 0.2 * Math.cos(u * 2.4) * (1 - sitBlend);
    }

    // shadow blob under the cat on the support surface
    blob.position.y = (state.supportY ?? 0) - (state.rootY ?? 0) + 0.026;
    const height = Math.max(0, (state.rootY ?? 0) - (state.supportY ?? 0));
    blob.material.opacity = clamp(0.72 - height * 0.24, 0.18, 0.72);
    const bs = clamp(1 - height * 0.08, 0.72, 1.08) * (1 - sitBlend * 0.05);
    blob.scale.set(bs, bs, 1);
  }

  return { root, cat, bodyPivot, head, tail, legDefs: legs, blob, update };
}

/* ═══════════════════════════════════════════════════════════
   LUMEN — floating companion drone
   ═══════════════════════════════════════════════════════════ */
export function createLumen() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = new THREE.MeshStandardMaterial({ color: 0x27344c, metalness: 0.75, roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0d1422, metalness: 0.6, roughness: 0.45 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x9ff8ff, emissive: 0x5eefff, emissiveIntensity: 2.6, roughness: 0.2, toneMapped: false });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xffc76b, emissive: 0xff9d3c, emissiveIntensity: 2.2, roughness: 0.3, toneMapped: false });

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), shell); core.scale.set(1, 1.02, 1.16); body.add(core);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.07, 14), shell); capTop.position.y = 0.18; body.add(capTop);
  const capBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.07, 14), dark); capBottom.position.y = -0.18; body.add(capBottom);
  const lensHouse = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.09, 18), dark); lensHouse.rotation.x = Math.PI / 2; lensHouse.position.set(0, 0.0, -0.2); body.add(lensHouse);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x06121c, emissive: 0x6af3ff, emissiveIntensity: 0.25, roughness: 0.15, toneMapped: false });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), eyeMat); eye.scale.z = 0.42; eye.position.set(0, 0, -0.244); body.add(eye);
  const iris = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.013, 8, 24), shell); iris.position.set(0, 0, -0.24); body.add(iris);
  // fins
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.15, 0.22), shell); fin.position.set(s * 0.22, -0.015, 0.03); fin.rotation.z = s * 0.35; body.add(fin);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.15), amberMat); strip.position.set(s * 0.235, 0.03, 0.03); strip.rotation.z = s * 0.35; body.add(strip);
  }
  // antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.16, 6), shell); ant.position.y = 0.3; body.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), amberMat); antTip.position.y = 0.385; body.add(antTip);

  const ring = new THREE.Group(); body.add(ring);
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.023, 8, 40), shell); ringMesh.rotation.x = Math.PI / 2; ring.add(ringMesh);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.11), i % 2 ? amberMat : glowMat);
    node.position.set(Math.cos(a) * 0.31, 0, Math.sin(a) * 0.31); node.rotation.y = -a; ring.add(node);
  }
  ring.rotation.x = 0.32; ring.rotation.z = 0.12;
  const gyro = new THREE.Group(); body.add(gyro);
  const gyroMesh = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.01, 6, 36), glowMat); gyro.add(gyroMesh);
  gyro.rotation.x = 1.25; gyro.rotation.y = 0.6;

  const glow = makeGlowSprite(0x6af3ff, 1.15, 0.55); glow.position.set(0, 0, -0.12); body.add(glow);
  const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x6af3ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  thruster.rotation.x = Math.PI; thruster.position.y = -0.38; body.add(thruster);
  const light = new THREE.PointLight(0x66eaff, 2.2, 6, 1.8); body.add(light);

  let awake = false, awakeBlend = 0, ringSpeed = 0.5;
  function setAwake(v) { awake = v; }
  function update(t, dt, extra = {}) {
    awakeBlend = damp(awakeBlend, awake ? 1 : 0, 3, dt);
    eyeMat.emissiveIntensity = 0.25 + awakeBlend * 2.8 + Math.sin(t * 3.2) * 0.15 * awakeBlend;
    light.intensity = 1.0 + awakeBlend * 5.5;
    glow.material.opacity = 0.25 + awakeBlend * 0.5;
    antTip.visible = Math.sin(t * 5) * awakeBlend > -0.5;
    ring.rotation.y += dt * (0.5 + awakeBlend * 1.2);
    ring.rotation.x = 0.32 + Math.sin(t * 0.8) * 0.08;
    gyro.rotation.y -= dt * (0.9 + awakeBlend * 1.6);
    gyro.rotation.x = 1.2 + Math.sin(t * 0.6) * 0.2;
    thruster.material.opacity = (0.08 + 0.3 * awakeBlend) * (0.8 + Math.sin(t * 18) * 0.2);
    thruster.scale.y = 0.8 + awakeBlend * 0.5;
    body.position.y = Math.sin(t * 2.1) * 0.04;
    body.rotation.z = Math.sin(t * 1.3) * 0.04;
  }
  return { root, body, eye, glow, light, ring, gyro, setAwake, update };
}

/* ═══════════════════════════════════════════════════════════
   ROBOTS — Midtown's remaining residents
   ═══════════════════════════════════════════════════════════ */
export function createRobot(cfg) {
  const {
    name, accent = '#6af3ff', accentHex = 0x6af3ff, bodyColor = 0x3b4a60, baseColor = 0x1a2335,
    face = 'happy', label = '', type = 'standard', nameColor = '#ffb347', accent2Hex = 0xff4f9d,
  } = cfg;
  const root = new THREE.Group();
  const rig = new THREE.Group(); root.add(rig);
  const matBody = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.48 });
  const matBase = new THREE.MeshStandardMaterial({ color: baseColor, metalness: 0.65, roughness: 0.4 });
  const matTrim = new THREE.MeshStandardMaterial({ color: 0x222e44, metalness: 0.7, roughness: 0.35 });
  const matAccent = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.8, roughness: 0.3, toneMapped: false });
  const matAccent2 = new THREE.MeshStandardMaterial({ color: accent2Hex, emissive: accent2Hex, emissiveIntensity: 1.8, roughness: 0.3, toneMapped: false });
  const matCloth = new THREE.MeshStandardMaterial({ color: 0xd8c5a5, roughness: 0.9 });
  const mk = (geo, mat, pos, scale = null, rot = null) => {
    const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (scale) m.scale.set(...scale); if (rot) m.rotation.set(...rot);
    m.castShadow = true; return m;
  };

  const isMusician = type === 'musician';
  const isChef = type === 'chef';
  const isSweeper = type === 'sweeper';
  const tiny = type === 'tiny';

  // lower body
  if (isMusician) {
    // hover column with soft thruster
    const hover = mk(new THREE.CylinderGeometry(0.24, 0.42, 0.42, 16, 1, true), matBase, [0, 0.65, 0]); rig.add(hover);
    const glowRing = mk(new THREE.TorusGeometry(0.4, 0.035, 8, 32), matAccent, [0, 0.44, 0], null, [Math.PI / 2, 0, 0]); rig.add(glowRing);
    const glowRing2 = mk(new THREE.TorusGeometry(0.28, 0.02, 8, 28), matAccent, [0, 0.28, 0], null, [Math.PI / 2, 0, 0]); rig.add(glowRing2);
  } else {
    // chunky legs / boots
    for (const s of [-1, 1]) {
      const leg = mk(new THREE.CylinderGeometry(0.115, 0.135, 0.42, 10), matBase, [s * 0.22, 0.38, 0]); rig.add(leg);
      const boot = mk(new THREE.SphereGeometry(0.17, 12, 8), matTrim, [s * 0.22, 0.12, -0.04], [1, 0.62, 1.45]); rig.add(boot);
      const knee = mk(new THREE.TorusGeometry(0.12, 0.028, 6, 16), matAccent, [s * 0.22, 0.46, 0], null, [Math.PI / 2, 0, 0]); rig.add(knee);
    }
    const pelvis = mk(new THREE.SphereGeometry(0.35, 16, 10), matBase, [0, 0.68, 0], [1.02, 0.55, 0.78]); rig.add(pelvis);
  }

  const torsoY = isMusician ? 1.32 : 1.22;
  const torso = mk(new THREE.CapsuleGeometry(0.36, 0.36, 6, 14), matBody, [0, torsoY, 0], [1, 1, 0.72]); rig.add(torso);
  // chest plate + emblem
  const plate = mk(new THREE.BoxGeometry(0.42, 0.3, 0.08), matTrim, [0, torsoY + 0.05, -0.265]); rig.add(plate);
  const emblem = mk(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 8), matAccent, [0, torsoY + 0.06, -0.315], null, [Math.PI / 2, 0, 0]); rig.add(emblem);
  const emblemCore = mk(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), matBase, [0, torsoY + 0.06, -0.325], null, [Math.PI / 2, 0, 0]); rig.add(emblemCore);
  // name plate on chest
  const npTex = canvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.font = '700 38px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = accent; ctx.shadowBlur = 8; ctx.fillText(name, w / 2, h / 2 + 2);
  });
  const np = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshBasicMaterial({ map: npTex, transparent: true, depthWrite: false, toneMapped: false }));
  np.position.set(0, torsoY - 0.17, -0.31); rig.add(np);

  // chef apron
  if (isChef) {
    const apron = mk(new THREE.BoxGeometry(0.5, 0.52, 0.035), matCloth, [0, torsoY - 0.26, -0.265]); apron.rotation.x = 0.05; rig.add(apron);
    const strap = mk(new THREE.TorusGeometry(0.3, 0.02, 6, 20), matCloth, [0, torsoY + 0.02, -0.04], [1, 1, 0.72], [Math.PI / 2 - 0.1, 0, 0]); rig.add(strap);
    // tiny towel + pocket
    const pocket = mk(new THREE.BoxGeometry(0.24, 0.14, 0.02), matAccent, [0, torsoY - 0.3, -0.29]); rig.add(pocket);
  }

  // arms
  const arms = {};
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(s * 0.44, torsoY + 0.24, 0); rig.add(shoulder);
    const joint = mk(new THREE.SphereGeometry(0.13, 12, 10), matTrim, [0, 0, 0]); shoulder.add(joint);
    const upper = mk(new THREE.CylinderGeometry(0.085, 0.075, 0.38, 10), matBody, [s * 0.045, -0.2, 0], null, [0, 0, s * 0.22]); shoulder.add(upper);
    const elbow = new THREE.Group(); elbow.position.set(s * 0.09, -0.39, 0); shoulder.add(elbow);
    const eJoint = mk(new THREE.SphereGeometry(0.09, 10, 8), matTrim, [0, 0, 0]); elbow.add(eJoint);
    const fore = mk(new THREE.CylinderGeometry(0.07, 0.075, 0.34, 10), matBase, [0, -0.17, 0]); elbow.add(fore);
    const cuff = mk(new THREE.TorusGeometry(0.075, 0.02, 6, 14), matAccent, [0, -0.31, 0], null, [Math.PI / 2, 0, 0]); elbow.add(cuff);
    const hand = mk(new THREE.SphereGeometry(0.095, 10, 8), matTrim, [0, -0.39, 0], [0.9, 0.85, 1.15]); elbow.add(hand);
    arms[s < 0 ? 'L' : 'R'] = { shoulder, elbow };
  }

  // neck & head
  const headY = torsoY + 0.6;
  rig.add(mk(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 10), matBase, [0, torsoY + 0.43, 0]));
  const head = new THREE.Group(); head.position.set(0, headY, -0.01); rig.add(head);
  const headW = tiny ? 0.62 : 0.56, headH = 0.4, headD = 0.4;
  const skull = mk(new THREE.BoxGeometry(headW, headH, headD), matBody, [0, 0, 0]); skull.geometry.translate(0, 0, 0);
  // slight rounding by adding side spheres, visually cut corners
  head.add(skull);
  for (const s of [-1, 1]) {
    const ear = mk(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), matTrim, [s * (headW / 2 - 0.01), 0.02, 0], null, [0, 0, Math.PI / 2]); head.add(ear);
    const earCap = mk(new THREE.CylinderGeometry(0.045, 0.045, 0.095, 10), matAccent, [s * (headW / 2 + 0.005), 0.02, 0], null, [0, 0, Math.PI / 2]); head.add(earCap);
  }
  const frame = mk(new THREE.BoxGeometry(headW + 0.04, headH + 0.04, 0.05), matTrim, [0, 0, -headD / 2 + 0.02]); head.add(frame);
  const faceTex = makeFaceTexture(face, accent, label);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false });
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(headW - 0.05, headH - 0.04), faceMat); faceMesh.position.set(0, 0, -headD / 2 - 0.008); head.add(faceMesh);
  // head top details
  if (isChef) {
    const brim = mk(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 18), matCloth, [0, headH / 2 + 0.04, 0]); head.add(brim);
    const puff = mk(new THREE.SphereGeometry(0.25, 16, 10), matCloth, [0, headH / 2 + 0.22, 0], [1.05, 0.85, 1.0]); head.add(puff);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; const b = mk(new THREE.SphereGeometry(0.13, 10, 8), matCloth, [Math.cos(a) * 0.17, headH / 2 + 0.2, Math.sin(a) * 0.15]); head.add(b); }
  } else if (isSweeper) {
    const cap = mk(new THREE.CylinderGeometry(0.26, 0.31, 0.1, 14), matAccent, [0, headH / 2 + 0.06, 0]); cap.scale.z = 0.82; head.add(cap);
    const brim = mk(new THREE.BoxGeometry(0.42, 0.035, 0.22), matAccent, [0, headH / 2 + 0.01, -0.3]); head.add(brim);
  } else if (isMusician) {
    // visor crest
    const crest = mk(new THREE.TorusGeometry(0.2, 0.03, 8, 20, Math.PI), matAccent, [0, 0.08, 0.06], [1, 1.15, 1], [0, 0, 0]); head.add(crest);
    const spike = mk(new THREE.ConeGeometry(0.05, 0.28, 8), matTrim, [0, headH / 2 + 0.15, 0.1], null, [0.35, 0, 0]); head.add(spike);
  } else {
    // antenna
    const rod = mk(new THREE.CylinderGeometry(0.014, 0.018, 0.24, 6), matTrim, [0.12, headH / 2 + 0.14, 0]); head.add(rod);
    const tip = mk(new THREE.SphereGeometry(0.052, 10, 8), matAccent, [0.12, headH / 2 + 0.28, 0]); head.add(tip);
  }

  // extras: broom, keytar, ladle
  if (isSweeper) {
    const broom = new THREE.Group(); broom.position.set(0.62, 0.95, -0.16); broom.rotation.z = -0.22; broom.rotation.x = 0.16;
    const pole = mk(new THREE.CylinderGeometry(0.028, 0.032, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 }), [0, 0, 0]); broom.add(pole);
    const brush = mk(new THREE.BoxGeometry(0.46, 0.24, 0.16), new THREE.MeshStandardMaterial({ color: 0xd8a648, roughness: 0.95 }), [0, -0.9, 0]); broom.add(brush);
    for (let i = 0; i < 7; i++) { const bristle = mk(new THREE.BoxGeometry(0.045, 0.18, 0.19), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc08c32 : 0xe6be63, roughness: 0.95 }), [-0.2 + i * 0.066, -1.06, 0]); broom.add(bristle); }
    rig.add(broom);
    // place right hand roughly on pole
    arms.R.shoulder.rotation.x = -0.55; arms.R.shoulder.rotation.z = -0.28; arms.R.elbow.rotation.x = -0.8;
  }
  if (isChef) {
    // ladle in right hand
    const ladle = new THREE.Group(); ladle.position.set(0, -0.42, -0.06);
    const handle = mk(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 8), matTrim, [0, 0.05, 0], null, [0.35, 0, 0]); ladle.add(handle);
    const bowl = mk(new THREE.SphereGeometry(0.09, 10, 8, 0, TAU, 0, Math.PI / 2), matTrim, [0, 0.28, -0.1], [1, 0.75, 1], [Math.PI + 0.3, 0, 0]); ladle.add(bowl);
    arms.R.elbow.add(ladle);
    arms.R.shoulder.rotation.x = -0.95; arms.R.elbow.rotation.x = -0.7;
  }
  if (isMusician) {
    // keytar strapped across body
    const keytar = new THREE.Group(); keytar.position.set(0.02, torsoY - 0.07, -0.36); keytar.rotation.z = 0.42; keytar.rotation.x = 0.12;
    const bodyK = mk(new THREE.BoxGeometry(0.94, 0.24, 0.09), matTrim, [0, 0, 0]); keytar.add(bodyK);
    for (let i = 0; i < 11; i++) { const key = mk(new THREE.BoxGeometry(0.055, 0.16, 0.025), new THREE.MeshStandardMaterial({ color: i % 3 === 2 ? 0x101621 : 0xf4edf7, emissive: i % 3 === 2 ? 0x000000 : 0x332244, roughness: 0.4 }), [-0.38 + i * 0.072, 0, -0.055]); keytar.add(key); }
    const neckK = mk(new THREE.BoxGeometry(0.55, 0.07, 0.055), matAccent, [0.68, 0.0, 0]); keytar.add(neckK);
    const tipK = mk(new THREE.SphereGeometry(0.07, 10, 8), matAccent2 || matAccent, [0.98, 0, 0]); keytar.add(tipK);
    rig.add(keytar);
    arms.L.shoulder.rotation.x = -0.9; arms.L.shoulder.rotation.z = 0.38; arms.L.elbow.rotation.x = -0.75;
    arms.R.shoulder.rotation.x = -0.55; arms.R.shoulder.rotation.z = -0.3; arms.R.elbow.rotation.x = -1.15;
  }

  const scale = tiny ? 0.56 : (isSweeper ? 0.92 : 1);
  rig.scale.setScalar(scale);

  // name sprite
  const plateTex = makeNameplateTexture(name, nameColor);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.92 }));
  sprite.scale.set(1.25, 0.235, 1); sprite.position.set(0, headY * scale + 0.72 * (tiny ? 0.6 : 1), 0);
  root.add(sprite);

  const seed = Math.random() * 10;
  let wave = 0;
  function update(t, dt, opts = {}) {
    const near = opts.near ? 1 : 0;
    const hover = isMusician ? 0.12 + Math.sin(t * 1.8 + seed) * 0.05 : Math.sin(t * 1.5 + seed) * 0.012;
    rig.position.y = hover;
    if (isMusician) { rig.rotation.z = Math.sin(t * 1.2 + seed) * 0.03; rig.rotation.y = Math.sin(t * 0.7 + seed) * 0.1; }
    head.rotation.y = Math.sin(t * 0.55 + seed) * 0.28 + (opts.faceYaw || 0) * 0.4;
    head.rotation.x = Math.sin(t * 0.8 + seed * 2) * 0.045 + (near ? 0.08 : 0);
    // idle arm motion
    if (!isSweeper && !isMusician) {
      arms.L.shoulder.rotation.x = Math.sin(t * 1.1 + seed) * 0.08 - (near ? 0.15 : 0);
      if (!isChef) arms.R.shoulder.rotation.x = -Math.sin(t * 1.1 + seed) * 0.08 - (near ? 0.2 : 0);
    }
    if (isMusician) {
      arms.L.elbow.rotation.x = -0.75 + Math.sin(t * 4.2) * 0.15 * (near ? 1 : 0.35);
      arms.R.elbow.rotation.x = -1.15 + Math.sin(t * 4.2 + 1) * 0.15 * (near ? 1 : 0.35);
    }
    if (isChef) {
      arms.L.shoulder.rotation.x = -0.25 + Math.sin(t * 1.4) * 0.12;
      arms.L.shoulder.rotation.z = 0.32 + Math.sin(t * 1.4) * 0.1;
      arms.L.elbow.rotation.x = -0.6;
    }
    if (near) {
      // friendly little wave with the left arm
      wave = Math.min(1, wave + dt * 3);
      arms.L.shoulder.rotation.z = 0.5 + Math.sin(t * 8) * 0.3 * wave;
      arms.L.shoulder.rotation.x = isChef ? arms.L.shoulder.rotation.x : -0.4;
      arms.L.elbow.rotation.x = isChef ? arms.L.elbow.rotation.x : -1.25;
    } else {
      wave = Math.max(0, wave - dt * 3);
    }
    sprite.material.opacity = 0.88 + Math.sin(t * 2 + seed) * 0.06;
    sprite.position.y = headY * scale + 0.72 * (tiny ? 0.6 : 1) + Math.sin(t * 1.6 + seed) * 0.025;
  }

  return { root, rig, head, arms, sprite, update, cfg: { name, accent, accentHex, face } };
}

/* ═══════════════════════════════════════════════════════════
   COLLECTIBLES — signal cores & memory fragments
   ═══════════════════════════════════════════════════════════ */
export function createCore(index = 0) {
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0x0b4356, emissive: 0x62efff, emissiveIntensity: 2.6, roughness: 0.18, metalness: 0.35, flatShading: true, toneMapped: false });
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 0), gemMat); inner.add(gem);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xf4ffff, toneMapped: false })); inner.add(core);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x8df5ff, emissive: 0x49e6ff, emissiveIntensity: 1.9, metalness: 0.5, roughness: 0.25, toneMapped: false });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x24364f, metalness: 0.8, roughness: 0.3 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 40), ringMat); r1.rotation.x = Math.PI / 2; inner.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 44, Math.PI * 1.25), darkMat); r2.rotation.x = 1.2; r2.rotation.y = 0.4; inner.add(r2);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.014, 6, 36, Math.PI * 0.7), ringMat); r3.rotation.x = 0.4; r3.rotation.y = 1.2; inner.add(r3);
  for (let i = 0; i < 3; i++) {
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), ringMat);
    const a = i * TAU / 3; node.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); inner.add(node);
  }
  const glow = makeGlowSprite(0x6af3ff, 2.1, 0.55); root.add(glow);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x5eeaff, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.32, 8, 14, 1, true), beamMat); beam.position.y = 3.3; root.add(beam);
  const light = new THREE.PointLight(0x5fe9ff, 4.5, 7, 1.8); root.add(light);

  let collected = false, pop = 0;
  function update(t, dt) {
    if (collected) { pop += dt; const k = Math.min(1, pop / 0.45); inner.scale.setScalar(1 + k * 1.6); inner.position.y = k * 1.2; inner.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = Math.max(0, 1 - k); } }); glow.material.opacity = Math.max(0, 0.55 * (1 - k)); beam.visible = false; light.intensity = 0; if (k >= 1) root.visible = false; return; }
    inner.position.y = Math.sin(t * 1.9 + index) * 0.11;
    inner.rotation.y += dt * 0.8;
    gem.rotation.x += dt * 0.5; gem.rotation.z += dt * 0.35;
    core.rotation.y -= dt * 1.6; core.rotation.x += dt * 0.8;
    r1.rotation.z += dt * 0.9;
    r2.rotation.z -= dt * 0.5; r2.rotation.x = 1.2 + Math.sin(t * 0.7 + index) * 0.2;
    r3.rotation.x += dt * 0.7; r3.rotation.y = 1.2 + Math.sin(t * 0.5) * 0.25;
    const s = 1 + Math.sin(t * 2.6 + index) * 0.06; inner.scale.setScalar(s);
    glow.scale.setScalar(2.0 + Math.sin(t * 2.2 + index) * 0.25);
    glow.material.opacity = 0.48 + Math.sin(t * 2.7) * 0.08;
    beamMat.opacity = 0.065 + Math.sin(t * 1.7) * 0.022;
    beam.rotation.y += dt * 0.25;
    light.intensity = 4.2 + Math.sin(t * 2.8) * 0.8;
  }
  function collect() { if (collected) return; collected = true; pop = 0; }
  return { root, inner, gem, beam, light, update, collect, get collected() { return collected; } };
}

export function createMemory(index = 0) {
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(inner);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6b234d, emissive: 0xff5aa5, emissiveIntensity: 2.4, metalness: 0.4, roughness: 0.2, flatShading: true, toneMapped: false });
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat); shard.scale.set(0.8, 1.35, 0.8); inner.add(shard);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.012, 6, 28), new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa54c, emissiveIntensity: 1.8, toneMapped: false }));
  halo.rotation.x = Math.PI / 2.3; inner.add(halo);
  const glow = makeGlowSprite(0xff6cb4, 1.15, 0.45); root.add(glow);
  const light = new THREE.PointLight(0xff6cb4, 1.8, 4, 2); root.add(light);
  let collected = false, pop = 0;
  function update(t, dt) {
    if (collected) { pop += dt; const k = Math.min(1, pop / 0.4); inner.scale.setScalar(Math.max(0.001, 1 - k)); glow.material.opacity = Math.max(0, 0.45 * (1 - k)); light.intensity = 0; if (k >= 1) root.visible = false; return; }
    inner.position.y = Math.sin(t * 2.2 + index * 1.3) * 0.07;
    shard.rotation.y += dt * 1.2; shard.rotation.z = Math.sin(t * 1.1 + index) * 0.18;
    halo.rotation.z += dt * 1.0;
    glow.material.opacity = 0.36 + Math.sin(t * 3 + index) * 0.1;
  }
  function collect() { if (collected) return; collected = true; pop = 0; }
  return { root, inner, update, collect, get collected() { return collected; } };
}
