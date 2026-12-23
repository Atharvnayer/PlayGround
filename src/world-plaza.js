import * as THREE from 'three';
import { makePosterTexture, makeTerminalScreenTexture, makeSignTexture, canvasTexture } from './utils.js';
import { neonMat, basicMat, stdMat } from './world-kit.js';

function makeMenuTexture(title, lines, accent = '#ffb347') {
  return canvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#0d0d18'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,160,70,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,180,100,0.55)'; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = accent; c.font = '900 34px Orbitron, sans-serif'; c.textAlign = 'center'; c.shadowColor = accent; c.shadowBlur = 14; c.fillText(title, w / 2, 54); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(40, 72, w - 80, 2);
    c.font = '600 28px Rajdhani, sans-serif'; c.textAlign = 'left';
    lines.forEach(([name, price], i) => {
      const y = 112 + i * 40;
      c.fillStyle = '#f3ead9'; c.fillText(name, 44, y);
      c.textAlign = 'right'; c.fillStyle = accent; c.fillText(price, w - 44, y); c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(44, y + 9, w - 88, 1.5);
    });
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.4);
  }, { anisotropy: 4 });
}

/* ═══════════════════════════════════════════════════════════
   NIGHT MARKET PLAZA — heart of Sector 09
   ═══════════════════════════════════════════════════════════ */
export function buildPlaza(ctx) {
  const { mats, kitTex: K, scene } = ctx;
  const box = ctx.box, cyl = ctx.cyl, sign = ctx.sign, plane = ctx.plane;
  const facade = (seed, d, h, o = {}) => ctx.facadeMat(seed, Math.max(1, Math.round(d / 5.2 * 2) / 2), Math.max(0.9, Math.round(h / 10.5 * 10) / 10), o);
  const conc = (rx, ry, seed, o = {}) => ctx.concreteMat(seed, rx, ry, { tex: K.concrete, ...o });
  const panel = (rx, ry, o = {}) => ctx.panelMat(rx, ry, o);
  const stripeMat = (which, rx = 2, ry = 2) => {
    const src = which === 'orange' ? K.stripeOrange : which === 'teal' ? K.stripeTeal : K.stripePink;
    const tex = src.clone(); tex.needsUpdate = true; tex.image = src.image; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry);
    return stdMat(0xffffff, { map: tex, roughness: 0.82, metalness: 0.02 });
  };
  ctx.spots = ctx.spots || {};

  /* ════════ perimeter buildings ════════ */
  const wA = facade(101, 11.2, 17.5, { emissive: 0.78, tint: 0xb2c0de });
  const wB = facade(102, 12.9, 12.8, { emissive: 0.62, tint: 0xa8b7d8 });
  const wC = facade(103, 6.5, 15.2, { emissive: 0.7, tint: 0xb8c3e0 });
  box(wA, -23.2, 0, -18.55, 7.6, 17.5, 11.2, { cast: false });
  box(wB, -23.2, 0, -6.5, 7.6, 12.8, 12.9, { cast: false });
  box(wC, -23.2, 0, 3.0, 7.6, 15.2, 6.5, { cast: false });
  const eA = facade(104, 11.0, 15.5, { emissive: 0.75, tint: 0xabbbd9 });
  const eB = facade(105, 13.2, 18.5, { emissive: 0.7, tint: 0xbcc6e2 });
  const eC = facade(106, 6.2, 13.0, { emissive: 0.62, tint: 0xa7b6d2 });
  box(eA, 23.2, 0, -18.7, 7.6, 15.5, 11.0, { cast: false });
  box(eB, 23.2, 0, -6.6, 7.6, 18.5, 13.2, { cast: false });
  box(eC, 23.2, 0, 3.1, 7.6, 13.0, 6.2, { cast: false });
  const sW = facade(107, 14.2, 14.0, { emissive: 0.68, tint: 0xaebbd9 });
  const sE = facade(108, 14.2, 16.0, { emissive: 0.75, tint: 0xb9c4e2 });
  box(sW, -12.35, 0, 10.5, 14.2, 14.0, 8.6, { cast: false });
  box(sE, 12.35, 0, 10.5, 14.2, 16.0, 8.6, { cast: false });

  // concrete ground-floor bands for the perimeter
  const baseMat = conc(2.8, 0.5, 71, { tint: 0x9eabc8 });
  box(baseMat, -19.36, 0, -9.0, 0.16, 2.2, 30.4, { cast: false });
  box(baseMat, 19.36, 0, -9.0, 0.16, 2.2, 30.4, { cast: false });
  box(baseMat, -12.3, 0, 6.18, 13.6, 2.2, 0.16, { cast: false });
  box(baseMat, 12.3, 0, 6.18, 13.6, 2.2, 0.16, { cast: false });

  // pilasters, ledges and pipes on perimeter
  const mDark = mats.metalDark;
  for (const [x, z, h] of [[-19.28, -24.1, 15.5], [-19.28, -12.95, 14.5], [-19.28, -0.25, 15], [-19.28, 6.15, 13.5]]) {
    box(mDark, x, 0, z, 0.3, h, 0.36, { cast: false });
  }
  for (const [x, z, h] of [[19.28, -24.1, 15], [19.28, -13.25, 15.5], [19.28, 0.0, 15], [19.28, 6.15, 12.5]]) {
    box(mDark, x, 0, z, 0.3, h, 0.36, { cast: false });
  }
  for (const [x, y, z, len, rotY] of [[-19.3, 5.3, -15.7, 11.0, 1], [19.3, 6.4, -15.6, 11.0, 1], [-19.3, 8.2, -6.5, 12.7, 1], [19.3, 8.9, -6.6, 13.0, 1], [12.3, 6.7, 6.13, 14.0, 0], [-12.3, 5.9, 6.13, 14.0, 0]]) {
    if (rotY) box(mDark, x, y, z, 0.26, 0.16, len, { cast: false }); else box(mDark, x, y, z, len, 0.16, 0.26, { cast: false });
  }
  // rooftop water tanks & AC silhouettes on foreground roofs
  for (const [x, y, z, w, h] of [[-22.6, 17.5, -18, 2.2, 2.0], [22.8, 15.5, -19, 2.4, 1.9], [-21.8, 12.8, -5.5, 2.6, 1.6], [22.2, 18.5, -5.2, 2.0, 2.2], [-13.5, 14.0, 10.2, 2.2, 1.5], [13.8, 16.0, 10.4, 2.6, 1.8]]) {
    cyl(mats.metalDark, w * 0.5, w * 0.5, h, x, y + h / 2, z, { seg: 12, cast: false });
    box(mats.metalDark, x, y + h, z, w * 0.8, 0.25, w * 0.8, { cast: false });
  }
  // drain pipes on walls
  cyl(mats.rust, 0.1, 0.1, 9.5, -19.25, 6.2, -12.6, { seg: 8, cast: false });
  cyl(mats.rust, 0.09, 0.09, 8.0, 19.25, 5.2, -13.0, { seg: 8, cast: false });
  cyl(mats.rust, 0.08, 0.08, 7.0, 19.25, 4.6, 0.25, { seg: 8, cast: false });

  /* ════════ signs & billboards ════════ */
  // west wall (faces +X)
  sign('HOTEL', { x: -19.12, y: 7.3, z: -16.2, w: 1.3, h: 3.4, rotY: Math.PI / 2, vertical: true, color: '#6af3ff', color2: '#ffb347', bg: 'rgba(5,10,24,0.93)', frame: true, sub: 'VACANCY', fontSize: 102, flicker: true });
  sign('KARAOKE', { x: -19.12, y: 2.95, z: -2.9, w: 0.78, h: 2.3, rotY: Math.PI / 2, vertical: true, color: '#ff5ea6', color2: '#ffb347', bg: 'rgba(19,6,18,0.93)', frame: true, sub: 'LIVE', fontSize: 74 });
  sign('BAR', { x: -19.12, y: 7.6, z: -21.4, w: 1.1, h: 2.1, rotY: Math.PI / 2, vertical: true, color: '#b8ff5a', bg: 'rgba(6,12,10,0.92)', frame: true, fontSize: 116 });
  sign('DREAM ELECTRIC', { x: -19.1, y: 10.3, z: -7.0, w: 4.8, h: 1.4, rotY: Math.PI / 2, color: '#ffcf7a', color2: '#ff6b9e', bg: 'rgba(16,8,28,0.95)', frame: true, sub: 'FEEL SOMETHING NEW', fontSize: 58, flicker: true });
  sign('ARCADE', { x: -19.13, y: 5.15, z: -4.6, w: 2.1, h: 0.6, rotY: Math.PI / 2, color: '#ff8a3c', bg: 'rgba(12,8,20,0.9)', border: true });
  sign('猫', { x: -19.13, y: 4.3, z: 2.2, w: 0.95, h: 1.05, rotY: Math.PI / 2, color: '#ffb347', bg: 'rgba(12,8,20,0.9)', frame: true, font: '"Noto Sans CJK JP","WenQuanYi Zen Hei",sans-serif', sub: 'LUCKY CAT', fontSize: 138 });
  // east wall (faces -X)
  sign('MIDTOWN', { x: 19.1, y: 9.9, z: -8.6, w: 7.2, h: 1.7, rotY: -Math.PI / 2, color: '#ff5ea6', color2: '#6af3ff', bg: 'rgba(11,7,26,0.95)', frame: true, sub: 'SOUND  ·  LIGHT  ·  NIGHT', fontSize: 92, flicker: true });
  sign('MOTEL', { x: 19.12, y: 7.5, z: -17.7, w: 1.25, h: 3.1, rotY: -Math.PI / 2, vertical: true, color: '#6af3ff', color2: '#ff9a3c', bg: 'rgba(5,11,24,0.93)', frame: true, sub: 'ROOMS', fontSize: 96 });
  sign('RAMEN 24H', { x: 19.13, y: 5.45, z: -2.8, w: 3.0, h: 0.72, rotY: -Math.PI / 2, color: '#ffb347', bg: 'rgba(20,8,10,0.92)', frame: true });
  sign('ARCADE', { x: 19.13, y: 7.7, z: 2.8, w: 1.22, h: 3.3, rotY: -Math.PI / 2, vertical: true, color: '#ffcf7a', color2: '#ff4f9d', bg: 'rgba(15,6,22,0.93)', frame: true, sub: 'TOKENS', fontSize: 90 });
  sign('霓虹', { x: 19.13, y: 4.1, z: -21.6, w: 1.0, h: 1.05, rotY: -Math.PI / 2, color: '#ff4f9d', color2: '#6af3ff', bg: 'rgba(10,6,22,0.93)', font: '"Noto Sans CJK JP","WenQuanYi Zen Hei",sans-serif', frame: true, sub: 'NEON', fontSize: 138 });
  // south blocks (face the plaza, -Z)
  sign('STAY INSIDE', { x: -12.1, y: 11.2, z: 6.12, w: 5.4, h: 1.2, rotY: Math.PI, color: '#ff5ea6', color2: '#ffb347', bg: 'rgba(12,6,22,0.95)', frame: true, sub: 'MIDTOWN MUNICIPAL BROADCAST', fontSize: 72, flicker: true });
  sign('NOODLE BAR', { x: -16.1, y: 3.9, z: 6.12, w: 3.3, h: 0.86, rotY: Math.PI, color: '#ffb347', bg: 'rgba(18,8,12,0.93)', frame: true });
  sign('NIGHT MARKET', { x: 12.2, y: 11.7, z: 6.12, w: 7.8, h: 1.6, rotY: Math.PI, color: '#6af3ff', color2: '#ffb347', bg: 'rgba(6,10,24,0.95)', frame: true, sub: 'OPEN UNTIL THE SUN COMES UP', fontSize: 88 });
  sign('BATTERY', { x: 16.9, y: 6.2, z: 6.12, w: 1.25, h: 3.2, rotY: Math.PI, vertical: true, color: '#b8ff5a', color2: '#6af3ff', bg: 'rgba(6,12,12,0.94)', frame: true, sub: 'CHARGED', fontSize: 92, flicker: true });
  // poster walls on south blocks
  const pMat1 = new THREE.MeshStandardMaterial({ map: makePosterTexture(1), roughness: 0.8, metalness: 0.05, emissive: 0x1e0b1c, emissiveIntensity: 0.55 });
  const pMat2 = new THREE.MeshStandardMaterial({ map: makePosterTexture(2), roughness: 0.8, metalness: 0.05, emissive: 0x061623, emissiveIntensity: 0.55 });
  const pMat3 = new THREE.MeshStandardMaterial({ map: makePosterTexture(3), roughness: 0.8, metalness: 0.05, emissive: 0x121a0b, emissiveIntensity: 0.55 });
  plane(pMat1, -15.0, 6.5, 6.16, 2.7, 3.6, Math.PI, 0, {});
  plane(pMat2, -11.0, 6.5, 6.16, 2.4, 3.2, Math.PI, 0, {});
  plane(pMat3, -8.2, 4.85, 6.16, 2.2, 2.95, Math.PI, 0, {});
  plane(pMat3, 9.4, 6.8, 6.16, 2.3, 3.1, Math.PI, 0, {});
  plane(pMat1, 15.7, 6.8, 6.16, 2.3, 3.1, Math.PI, 0, {});
  plane(pMat2, 5.9, 5.1, 6.16, 2.1, 2.85, Math.PI, 0, {});
  // shop shutters on SW base
  plane(panel(2.1, 1.2, { tint: 0xaebbd8 }), -8.6, 1.1, 6.1, 2.6, 1.9, Math.PI, 0, {});
  plane(panel(2.1, 1.2, { tint: 0xa6b4d0 }), -15.7, 1.1, 6.1, 3.5, 1.9, Math.PI, 0, {});
  box(neonMat(0x6af3ff, 1.3), -15.7, 2.1, 6.04, 3.4, 0.05, 0.05, { cast: false });
  box(neonMat(0xff9a3c, 1.3), -12.2, 2.1, 6.04, 2.6, 0.05, 0.05, { cast: false });

  /* ════════ puddles, decals, vents ════════ */
  ctx.puddle(5.8, -3.4, 3.6, 2.6, 0.35);
  ctx.puddle(-6.2, -9.0, 2.8, 4.1, -0.2);
  ctx.puddle(8.6, -15.0, 3.2, 2.4, 0.5);
  ctx.puddle(-6.6, 4.3, 2.4, 1.8, -0.5);
  ctx.puddle(2.9, -19.2, 2.8, 2.0, 0.15);
  ctx.puddle(-11.2, -17.2, 2.4, 3.1, 0.2);
  ctx.puddle(7.0, 2.3, 1.8, 1.4, -0.3);
  // wet floor drain + steam near east side
  ctx.cyl(mats.metalDark, 0.38, 0.38, 0.035, 5.0, 0.02, -1.6, { seg: 16, cast: false });
  for (let i = 0; i < 4; i++) box(neonMat(0x0a0f18, 1), 4.78 + i * 0.15, 0.042, -1.6, 0.05, 0.015, 0.54, { cast: false });
  ctx.steam(5.0, 0.08, -1.6, { count: 22, size: 1.3, opacity: 0.26, rise: 0.9, spread: 0.8, life: 4.6, color: 0xb6d0f5 });
  ctx.steam(-3.8, 0.08, -15.6, { count: 16, size: 1.1, opacity: 0.22, rise: 0.75, spread: 0.7, life: 4.0, color: 0xd8c4ff });
  // little ground arrows toward the station
  for (let i = 0; i < 3; i++) {
    const chev = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 3, 1, Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a3c).multiplyScalar(1.5), transparent: true, opacity: 0.35, side: THREE.DoubleSide, toneMapped: false }));
    chev.rotation.x = -Math.PI / 2; chev.position.set(0.0, 0.03, -17.2 - i * 1.5); chev.rotation.z = 0; scene.add(chev);
  }

  /* ════════ MEMORY WELL — central climbable spire ════════ */
  {
    const cx = 0, cz = 1.3;
    const wellBase = conc(1.2, 0.5, 61, { tint: 0x9eabc9 });
    const wellPanel = panel(1.3, 0.8, { tint: 0xc0cbea });
    box(wellBase, cx, 0, cz, 4.8, 0.52, 4.8, { collide: true });
    box(wellPanel, cx, 0.52, cz, 3.1, 0.6, 3.1, { collide: true });
    box(stdMat(0x2b3c59, { metalness: 0.6, roughness: 0.4 }), cx, 1.12, cz, 1.8, 0.73, 1.8, { collide: true });
    box(mats.metalDark, cx, 1.85, cz, 1.0, 0.57, 1.0, { collide: true });
    // trims + glowing inlays
    const cyan = neonMat(0x6af3ff, 1.55), amber = neonMat(0xff9a3c, 1.55);
    for (const [y, len, half] of [[0.5, 4.86, 2.4], [1.1, 3.16, 1.55], [1.83, 1.86, 0.9], [2.4, 1.06, 0.5]]) {
      for (const s of [-1, 1]) {
        // glowing inlay strips along the front/back and left/right rims of each tier
        box(cyan, cx, y, cz + s * half, len, 0.045, 0.05, { cast: false });
        box(cyan, cx + s * half, y, cz, 0.05, 0.045, len, { cast: false });
      }
    }
    // amber accents on corners
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(mats.metal, cx + sx * 2.15, 0.1, cz + sz * 2.15, 0.5, 0.52, 0.5, { cast: false });
      box(amber, cx + sx * 2.22, 0.52, cz + sz * 2.22, 0.36, 0.05, 0.36, { cast: false });
    }
    // front plaque
    ctx.sign('MEMORY WELL  ·  09', { x: 0, y: 0.3, z: cz + 2.41, w: 2.6, h: 0.28, rotY: 0, color: '#a8efff', bg: 'rgba(5,10,20,0.92)', border: true, weight: 700, padding: 8, fontSize: 30 });
    // cables & supports
    ctx.rope([-2.4, 0.1, 3.3], [-1.35, 1.15, 2.25], 0.15, 0.035, mats.black, { seg: 8 });
    ctx.rope([2.4, 0.1, -0.8], [1.35, 1.15, 0.4], 0.15, 0.035, mats.black, { seg: 8 });
    ctx.rope([-2.4, 0.1, -0.6], [-0.95, 1.85, 0.75], 0.2, 0.025, mats.black, { seg: 8 });
    // holographic rings
    const holo = new THREE.Group(); holo.position.set(0, 2.78, cz); scene.add(holo);
    const h1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.018, 6, 48), neonMat(0x6af3ff, 2.2)); h1.rotation.x = Math.PI / 2; holo.add(h1);
    const h2 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.014, 6, 40, Math.PI * 1.3), neonMat(0xff9a3c, 2.2)); h2.rotation.x = 1.0; h2.rotation.y = 0.5; holo.add(h2);
    const h3 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.01, 5, 52, Math.PI * 0.72), neonMat(0xff4f9d, 1.9)); h3.rotation.x = -0.5; h3.rotation.y = 0.9; holo.add(h3);
    const halo = ctx.glow(0, 2.82, cz, 0x6af3ff, 5.2, 0.22); halo.material.depthTest = true;
    ctx.modules.update.push((t, dt) => {
      h1.rotation.z += dt * 0.35; h2.rotation.z -= dt * 0.5; h3.rotation.x = -0.5 + Math.sin(t * 0.7) * 0.25; h3.rotation.y += dt * 0.3;
      halo.material.opacity = 0.2 + Math.sin(t * 2.1) * 0.05;
    });
    ctx.light(0x6adfff, 15, 12, 0, 3.0, cz);
  }

  /* ════════ MUG-9's noodle stall (west) ════════ */
  {
    const cz = 1.4;
    // counter + back shelf
    box(panel(1.2, 0.9, { tint: 0xcf9070, alt: false }), -11.4, 0, cz, 0.95, 1.05, 4.8, { collide: true, cast: false });
    box(mats.wood, -11.4, 1.05, cz, 1.1, 0.085, 4.95, { cast: true });
    box(mats.woodDark, -16.25, 0, cz, 0.7, 2.62, 4.9, { collide: true, cast: false });
    box(mats.wood, -16.25, 2.62, cz, 0.86, 0.08, 5.05, { cast: false });
    // front warm kick panels
    box(stdMat(0x7a3f24, { roughness: 0.7 }), -10.9, 0.08, cz, 0.08, 0.34, 4.7, { cast: false });
    box(neonMat(0xff9a3c, 1.4), -10.86, 0.46, cz, 0.045, 0.05, 4.5, { cast: false });
    for (let i = 0; i < 5; i++) box(mats.woodDark, -10.89, 0.12, cz - 1.9 + i * 0.95, 0.04, 0.3, 0.06, { cast: false });
    // posts
    for (const [px, pz] of [[-11.25, cz - 2.45], [-11.25, cz + 2.45], [-16.35, cz - 2.45], [-16.35, cz + 2.45]]) box(mats.woodDark, px, 0, pz, 0.15, 2.95, 0.15, { cast: true });
    // striped roof + valance
    const awn = stripeMat('orange', 2, 2);
    box(awn, -13.6, 2.92, cz, 5.4, 0.16, 5.4, { collide: true, cast: false });
    box(awn, -10.86, 2.63, cz, 0.07, 0.36, 5.4, { cast: false });
    box(awn, -13.6, 2.63, cz + 2.68, 5.4, 0.36, 0.07, { cast: false });
    box(awn, -13.6, 2.63, cz - 2.68, 5.4, 0.36, 0.07, { cast: false });
    // signs
    sign('MUG-9  NOODLES', { x: -10.81, y: 2.81, z: cz, w: 3.1, h: 0.44, rotY: Math.PI / 2, color: '#fff1d4', color2: '#ffb347', bg: 'rgba(30,10,8,0.92)', border: true, fontSize: 62, padding: 12 });
    sign('NOODLES', { x: -10.8, y: 3.78, z: cz - 2.3, w: 0.62, h: 2.0, rotY: Math.PI / 2, vertical: true, color: '#ffb347', color2: '#ff6b3c', bg: 'rgba(20,7,10,0.93)', frame: true, fontSize: 62, flicker: true, sub: null });
    // menu boards on shelf
    const menu1 = new THREE.MeshBasicMaterial({ map: makeMenuTexture('SYNTH RAMEN', [['MIDNIGHT MISO', '12'], ['NEON TONKOTSU', '14'], ['BLACK GARLIC', '15'], ['EXTRA CHASHU', '04']]), toneMapped: false });
    const menu2 = new THREE.MeshBasicMaterial({ map: makeMenuTexture('WARM DRINKS', [['HOT TEA', '04'], ['GINGER SOY', '05'], ['SLEEPY CAT', '06'], ['OIL COFFEE', '07']], '#6af3ff'), toneMapped: false });
    plane(menu1, -15.86, 2.08, cz - 1.15, 1.85, 0.85, Math.PI / 2, 0, {});
    plane(menu2, -15.86, 2.08, cz + 1.05, 1.85, 0.85, Math.PI / 2, 0, {});
    // stock pot & steam
    cyl(mats.metal, 0.3, 0.28, 0.36, -11.25, 1.31, cz - 0.35, { seg: 16 });
    cyl(mats.metalLight, 0.32, 0.32, 0.04, -11.25, 1.51, cz - 0.35, { seg: 16 });
    cyl(mats.metalDark, 0.05, 0.05, 0.08, -11.25, 1.57, cz - 0.35, { seg: 8 });
    ctx.steam(-11.25, 1.6, cz - 0.35, { count: 24, size: 0.9, opacity: 0.34, rise: 0.72, spread: 0.3, drift: 0.25, life: 3.6, color: 0xffe2bf });
    // bowl stacks & bottles
    for (let i = 0; i < 4; i++) cyl(i < 3 ? mats.cream : stdMat(0x36465c, { metalness: 0.5, roughness: 0.4 }), 0.145, 0.1, 0.065, -11.2, 1.165 + i * 0.062, cz + 2.1, { seg: 14, cast: false });
    for (let i = 0; i < 3; i++) ctx.sphere(ctx.mats.cream, 0.12, -11.2, 1.2 + i * 0.055, cz + 1.7, { scale: [1, 0.45, 1], seg: 12, cast: false });
    for (let i = 0; i < 4; i++) cyl(neonMat(i % 2 ? 0xb8ff5a : 0xff7a3c, 0.8), 0.042, 0.042, 0.28, -11.25, 1.27, cz + 0.3 + i * 0.13, { seg: 8, cast: false });
    // condiment bottles + little lucky cat on counter
    ctx.cyl(stdMat(0xd9d2c2, { roughness: 0.5 }), 0.03, 0.055, 0.16, -11.3, 1.22, cz + 0.85, { seg: 8 });
    ctx.sphere(neonMat(0xffd27a, 0.9), 0.1, -11.25, 1.27, cz + 1.08, { scale: [0.85, 1.05, 0.8], seg: 12 });
    ctx.sphere(neonMat(0xffd27a, 0.9), 0.075, -11.25, 1.41, cz + 1.08, { scale: [1.1, 0.9, 0.95], seg: 10 });
    // hanging lanterns inside stall
    for (const [lz, col] of [[cz - 1.5, 0xff9a3c], [cz, 0xff6b5a], [cz + 1.5, 0xffb347]]) {
      const g = new THREE.Group(); g.position.set(-11.75, 2.72, lz);
      ctx.rope([0, 0.2, 0], [0, 0, 0], 0.01, 0.012, mats.black, { seg: 3, parent: g });
      ctx.sphere(neonMat(col, 1.5), 0.15, 0, -0.16, 0, { parent: g, scale: [1, 1.18, 1], cast: false, seg: 12, seg2: 10 });
      ctx.cyl(mats.metalDark, 0.06, 0.06, 0.045, 0, -0.02, 0, { parent: g, seg: 8, cast: false });
      ctx.cyl(mats.metalDark, 0.06, 0.06, 0.045, 0, -0.32, 0, { parent: g, seg: 8, cast: false });
      ctx.glow(0, -0.16, 0, col, 1.5, 0.32, g);
      scene.add(g); ctx.swayers.push({ obj: g, base: 0, phase: lz * 2.1, amp: 0.055, speed: 0.9 });
    }
    // crates beside stall
    ctx.crate(-10.0, 0, 4.95, 0.9, 0.86, 0.9, { tone: 'orange', label: 'NOODLES', seed: 9 });
    ctx.crate(-9.92, 0, 3.98, 0.64, 0.6, 0.64, { tone: 'teal', base: '#2d6f78', label: 'MISO', seed: 10 });
    // light
    ctx.light(0xff9f5a, 26, 12, -12.2, 2.35, 1.4);
    ctx.glow(-11.0, 2.0, 1.4, 0xffa54e, 5.0, 0.16);
    // memory spot
    ctx.spots.memoryMug = { x: -10.66, y: 1.6, z: 3.35 };
  }

  /* ════════ NOVA's stage (east) ════════ */
  {
    const sx = 15.5, sz = -8.1;
    const grateMat = stdMat(0xffffff, { map: K.grate.clone(), roughness: 0.42, metalness: 0.65 });
    grateMat.map.needsUpdate = true; grateMat.map.wrapS = grateMat.map.wrapT = THREE.RepeatWrapping; grateMat.map.repeat.set(2.4, 2);
    box(grateMat, sx, 0, sz, 4.9, 0.5, 4.1, { collide: true });
    box(mats.metalDark, 13.04, 0.36, sz, 0.06, 0.07, 3.95, { cast: false });
    box(neonMat(0xff4f9d, 1.9), 13.0, 0.4, sz, 0.04, 0.055, 3.9, { cast: false });
    // backdrop & backstage
    box(mats.metalDark, 17.75, 0, sz, 0.26, 3.9, 4.5, { collide: true, cast: false });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.7), new THREE.MeshStandardMaterial({ color: 0x0a1530, metalness: 0.6, roughness: 0.25, emissive: 0x1a0b35, emissiveIntensity: 0.55 }));
    glass.position.set(17.6, 2.05, sz); glass.rotation.y = -Math.PI / 2; scene.add(glass);
    // equalizer bars
    const barCols = [0x6af3ff, 0xff4f9d, 0xffb347];
    ctx.eqBars = [];
    for (let i = 0; i < 11; i++) {
      const col = barCols[i % 3], mat = neonMat(col, 1.75);
      const baseH = 1.0; const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, baseH, 0.2), mat);
      bar.position.set(17.48, 0.82 + baseH / 2, sz - 1.65 + i * 0.33); scene.add(bar);
      ctx.eqBars.push({ mesh: bar, baseY: 0.82, phase: i * 0.8, idx: i });
    }
    // truss arch
    for (const tz of [sz - 2.08, sz + 2.08]) {
      box(mats.metalDark, 13.12, 0, tz, 0.14, 4.45, 0.14, { cast: true });
      box(mats.metalDark, 15.5, 4.34, tz, 4.9, 0.14, 0.14, { cast: false });
      box(neonMat(0xff4f9d, 1.8), 13.04, 0.12, tz, 0.045, 4.2, 0.05, { cast: false });
    }
    box(mats.metalDark, 13.12, 4.34, sz, 0.14, 0.14, 4.3, { cast: false });
    box(neonMat(0x6af3ff, 1.8), 13.04, 4.42, sz, 0.045, 0.045, 4.1, { cast: false });
    ctx.sign('NOVA', { x: 13.0, y: 3.78, z: sz, w: 2.5, h: 0.64, rotY: -Math.PI / 2, color: '#ff6fb0', color2: '#6af3ff', bg: 'rgba(12,6,24,0.94)', frame: true, sub: 'LIVE TONIGHT', fontSize: 80, flicker: true });
    // speakers
    for (const dz of [-1.75, 1.75]) {
      box(mats.black, 16.8, 0.5, sz + dz, 0.62, 1.55, 0.6, { collide: true });
      ctx.cyl(mats.metalDark, 0.2, 0.2, 0.05, 16.47, 1.2, sz + dz, { seg: 16, rot: [0, 0, Math.PI / 2], cast: false });
      ctx.cyl(neonMat(0xff4f9d, 1.6), 0.1, 0.1, 0.07, 16.45, 1.2, sz + dz, { seg: 12, rot: [0, 0, Math.PI / 2], cast: false });
      ctx.cyl(mats.metalDark, 0.13, 0.13, 0.05, 16.47, 0.84, sz + dz, { seg: 14, rot: [0, 0, Math.PI / 2], cast: false });
    }
    ctx.light(0xff4f9d, 24, 13, 13.8, 3.4, sz);
    ctx.light(0x6adfff, 10, 10, 16.6, 2.9, sz);
    ctx.glow(13.1, 2.3, sz, 0xff4f9d, 5.5, 0.16);
    ctx.spots.nova = { x: 14.9, y: 0.5, z: sz, rotY: Math.PI / 2 };
    ctx.modules.update.push((t) => {
      for (const b of ctx.eqBars) {
        const h = b.idx % 2 === 0 ? 1.0 + (Math.sin(t * 3.6 + b.phase) * 0.5 + 0.5) * 1.3 : 0.75 + (Math.sin(t * 4.4 + b.phase * 1.7) * 0.5 + 0.5) * 1.4;
        b.mesh.scale.y = h; b.mesh.position.y = b.baseY + h / 2;
      }
    });
  }

  /* ════════ TECH SALVAGE stall (south-east, Core 1) ════════ */
  {
    const cx = 11.2, cz = 2.4;
    box(panel(1.2, 0.9, { tint: 0x9db5c8, alt: true }), cx, 0, cz, 4.5, 1.05, 0.85, { collide: true, cast: false });
    box(mats.metalLight, cx, 1.05, cz, 4.62, 0.07, 0.95, { cast: false });
    box(panel(1.2, 0.8, { tint: 0x9db5c8, alt: true }), cx, 0, 5.1, 4.6, 2.6, 0.55, { collide: true, cast: false });
    for (const px of [8.86, 13.54]) box(mats.metalDark, px, 0, 2.0, 0.13, 2.28, 0.13, { cast: true });
    for (const px of [8.86, 13.54]) box(mats.metalDark, px, 0, 5.42, 0.13, 2.6, 0.13, { cast: true });
    // roof — important collider (top at y = 2.46)
    const roofAwning = stripeMat('teal', 2, 2);
    box(roofAwning, cx, 2.26, 3.75, 4.95, 0.2, 3.6, { collide: true, cast: false });
    box(roofAwning, cx, 2.02, 1.93, 4.95, 0.34, 0.06, { cast: false });
    box(roofAwning, 8.7, 2.02, 3.75, 0.06, 0.34, 3.6, { cast: false });
    sign('TECH SALVAGE', { x: cx, y: 2.75, z: 1.9, w: 4.2, h: 0.64, rotY: Math.PI, color: '#6af3ff', color2: '#ffb347', bg: 'rgba(6,11,22,0.95)', frame: true, sub: 'WE BUY · WE FIX · WE FLY', fontSize: 66 });
    // under-roof clutter and glow
    box(neonMat(0xffd27a, 1.2), 10.1, 2.18, 2.8, 0.9, 0.05, 0.05, { cast: false });
    const bulbMat = neonMat(0xffe0a3, 2.2);
    for (const bx of [9.6, 11.2, 12.8]) {
      ctx.cyl(mats.black, 0.012, 0.012, 0.25, bx, 2.12, 3.2, { seg: 5, cast: false });
      ctx.sphere(bulbMat, 0.085, bx, 1.97, 3.2, { seg: 10, seg2: 8, cast: false });
      ctx.glow(bx, 1.97, 3.2, 0xffd58f, 1.2, 0.3);
    }
    // merchandise on counter and shelf
    const junkCols = [0x6af3ff, 0xff5ea6, 0xffb347, 0xb8ff5a];
    for (let i = 0; i < 4; i++) {
      const bx = 9.4 + i * 1.05;
      box(mats.metalDark, bx, 1.12, cz, 0.65, 0.3, 0.5, { cast: false });
      box(neonMat(junkCols[i], 1.3), bx, 1.2, cz - 0.255, 0.42, 0.13, 0.02, { cast: false });
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
      const bx = 9.35 + i * 0.92, by = 1.35 + r * 0.72;
      if (i === 3 && r === 0) { // little robot head display
        ctx.sphere(mats.metal, 0.21, bx, by + 0.12, 5.1, { scale: [1.05, 0.9, 0.8], seg: 12 });
        ctx.sphere(neonMat(0x6af3ff, 1.8), 0.045, bx - 0.08, by + 0.16, 4.82, { seg: 8, cast: false });
        ctx.sphere(neonMat(0x6af3ff, 1.8), 0.045, bx + 0.08, by + 0.16, 4.82, { seg: 8, cast: false });
      } else {
        box(stdMat([0x3a4c68, 0x5c3b44, 0x4d5e3c, 0x49456e][(i + r) % 4], { metalness: 0.4, roughness: 0.5 }), bx, by, 4.78, 0.62, 0.52, 0.42, { cast: false });
        box(neonMat(junkCols[(i + r) % 4], 1.0), bx, by + 0.2, 4.56, 0.32, 0.07, 0.025, { cast: false });
      }
    }
    // hanging sign near counter
    sign('PARTS', { x: 13.4, y: 1.62, z: 2.02, w: 0.85, h: 0.35, rotY: Math.PI, color: '#ffb347', bg: 'rgba(8,10,20,0.9)', border: true, fontSize: 44 });
    // light
    ctx.light(0xffd08a, 12, 9, 11.0, 2.0, 3.1);
    // Core 1 hover spot on top of the awning
    ctx.spots.core1 = { x: 11.35, y: 3.13, z: 3.55 };
    // climb route up the east side of the stall: low crate -> tall crate -> awning roof
    ctx.crate(14.42, 0, 2.85, 0.9, 0.85, 0.9, { tone: 'teal', base: '#2f6c7e', label: 'SPARE PARTS', seed: 21 });
    ctx.crate(14.42, 0, 4.18, 0.86, 1.65, 0.86, { tone: 'orange', label: 'HEAVY', seed: 22 });
    // a little arrow plate on the tall crate pointing to the roof
    ctx.glow(14.42, 1.8, 4.18, 0x6af3ff, 1.6, 0.2);
  }

  /* ════════ WEST BALCONY + transit kiosk (Core 2 + memory) ════════ */
  {
    // platform
    box(panel(2.2, 0.9, { tint: 0xb8c5df, alt: true }), -14.6, 2.66, -11.2, 6.2, 0.32, 4.9, { collide: true, cast: true });
    box(mats.metalDark, -14.6, 2.59, -11.2, 6.3, 0.09, 5.0, { cast: false });
    box(neonMat(0x6af3ff, 1.4), -11.47, 2.6, -11.2, 0.05, 0.05, 4.6, { cast: false });
    // support posts and braces (visual only)
    for (const [px, pz] of [[-11.6, -13.55], [-11.6, -8.85]]) {
      ctx.cyl(mats.metalDark, 0.075, 0.085, 2.66, px, 1.33, pz, { seg: 10 });
      ctx.rope([-11.6, 2.2, pz], [-14.4, 2.68, pz], 0.06, 0.045, mats.metalDark, { seg: 8 });
    }
    // railings
    const railMat = mats.metalLight;
    for (const z of [-13.62, -8.78]) {
      box(railMat, -14.6, 3.52, z, 6.2, 0.06, 0.06, { cast: false });
      box(railMat, -14.6, 3.24, z, 6.2, 0.035, 0.035, { cast: false });
      for (let i = 0; i <= 6; i++) box(railMat, -17.55 + i * 0.99, 2.98, z, 0.045, 0.56, 0.045, { cast: false });
    }
    box(railMat, -17.62, 3.52, -11.2, 0.06, 0.06, 4.8, { cast: false });
    for (const z of [-13.1, -11.2, -9.3]) box(railMat, -17.62, 2.98, z, 0.045, 0.56, 0.045, { cast: false });
    box(neonMat(0xff9a3c, 1.4), -17.66, 3.42, -11.2, 0.03, 0.035, 4.7, { cast: false });
    // binocular viewer
    box(mats.metalDark, -16.9, 2.98, -10.1, 0.65, 0.95, 0.65, { collide: false });
    ctx.cyl(mats.metal, 0.16, 0.22, 0.7, -16.9, 4.2, -10.1, { seg: 12, rot: [0.9, 0.6, 0] });
    box(neonMat(0x6af3ff, 1.5), -16.9, 3.85, -10.44, 0.38, 0.12, 0.02, { cast: false });
    // sign on wall above balcony
    sign('OVERLOOK', { x: -19.13, y: 5.1, z: -11.2, w: 3.0, h: 0.62, rotY: Math.PI / 2, color: '#ffb347', color2: '#6af3ff', bg: 'rgba(10,8,20,0.92)', frame: true, sub: 'SECTOR 09 · ABOVE THE RAIN', fontSize: 60 });
    // kiosk / transit shelter (stepping stone)
    box(mats.metalDark, -10.15, 0, -10.42, 1.85, 1.88, 0.12, { collide: false, cast: true });
    plane(new THREE.MeshBasicMaterial({ map: makeTerminalScreenTexture('idle', 1), toneMapped: false }), -10.15, 1.24, -10.35, 1.56, 1.18, 0, 0, {});
    box(mats.metalDark, -11.08, 0, -9.7, 0.12, 1.88, 1.5, { collide: false, cast: true });
    box(stripeMat('teal', 1, 2), -10.15, 1.88, -9.7, 1.95, 0.34, 1.54, { collide: true, cast: true });
    box(neonMat(0x6af3ff, 1.4), -10.15, 1.86, -8.91, 1.8, 0.04, 0.04, { cast: false });
    ctx.sign('TRANSIT', { x: -10.15, y: 2.05, z: -8.9, w: 1.35, h: 0.28, rotY: 0, color: '#d8f8ff', bg: 'rgba(5,12,22,0.9)', border: true, fontSize: 36, padding: 8 });
    ctx.light(0x6adfff, 9, 8, -14.6, 3.9, -11.2);
    ctx.glow(-15.0, 3.8, -11.2, 0x6adfff, 4.2, 0.14);
    ctx.spots.core2 = { x: -14.8, y: 3.74, z: -11.45 };
    ctx.spots.memoryBalcony = { x: -16.55, y: 3.55, z: -12.35 };
    // dumpster + crates for the climb
    box(stdMat(0x254047, { metalness: 0.5, roughness: 0.5 }), -9.55, 0.08, -7.95, 1.8, 1.36, 1.25, { collide: true });
    box(stdMat(0x193138, { metalness: 0.55, roughness: 0.5 }), -9.55, 1.44, -7.95, 1.88, 0.12, 1.32, { cast: true, rotX: 0.035 });
    ctx.addCollider(-9.55, 1.44, -7.95, 1.88, 0.12, 1.32, false);
    box(neonMat(0x62e6ff, 1.3), -9.55, 0.98, -7.3, 1.4, 0.04, 0.03, { cast: false });
    for (const s of [-1, 1]) ctx.cyl(mats.rubber, 0.12, 0.12, 0.12, -9.55 + s * 0.68, 0.12, -7.22, { seg: 10, rot: [Math.PI / 2, 0, 0], cast: false });
    ctx.crate(-8.0, 0, -6.05, 1.0, 0.9, 1.0, { tone: 'teal', base: '#2f6379', label: 'MIDTOWN', seed: 12 });
  }

  /* ════════ RIVET's corner ════════ */
  {
    ctx.crate(-7.4, 0, -3.3, 0.8, 0.75, 0.8, { tone: 'orange', label: 'RECYCLE', seed: 15 });
    ctx.cyl(stdMat(0x35597a, { metalness: 0.35, roughness: 0.6 }), 0.34, 0.38, 0.9, -6.6, 0.45, -2.4, { seg: 12 });
    ctx.cyl(mats.metalDark, 0.37, 0.37, 0.08, -6.6, 0.94, -2.4, { seg: 12 });
    ctx.addCollider(-6.6, 0, -2.4, 0.72, 0.98, 0.72, false);
    ctx.spots.rivet = { x: -5.0, y: 0, z: -4.7, rotY: Math.atan2(5.0, 4.7) + Math.PI * 0.1 };
  }

  /* ════════ overhead lantern cables ════════ */
  const bulbCable = (a, b, sag, count, palette) => {
    const curve = ctx.rope(a, b, sag, 0.03, mats.black, { seg: 28 });
    for (let i = 1; i <= count; i++) {
      const u = i / (count + 1), p = curve.getPoint(u);
      const g = new THREE.Group(); g.position.copy(p);
      const c = palette[i % palette.length];
      ctx.rope([0, 0, 0], [0, -0.38, 0], 0.01, 0.014, mats.black, { seg: 3, parent: g });
      ctx.sphere(neonMat(c, 1.7), 0.15, 0, -0.55, 0, { parent: g, scale: [1, 1.15, 1], cast: false, seg: 12, seg2: 10 });
      ctx.cyl(mats.metalDark, 0.06, 0.06, 0.05, 0, -0.4, 0, { parent: g, seg: 8, cast: false });
      ctx.cyl(mats.metalDark, 0.06, 0.06, 0.05, 0, -0.7, 0, { parent: g, seg: 8, cast: false });
      ctx.glow(0, -0.55, 0, c, 1.8, 0.3, g);
      scene.add(g); ctx.swayers.push({ obj: g, base: 0, phase: u * 14 + a[2], amp: 0.08 + u * 0.04, speed: 0.85 + (a[2] % 3) * 0.08 });
    }
  };
  bulbCable([-19.3, 9.5, -3.6], [19.3, 8.9, -5.4], 2.0, 9, [0xffb347, 0xff6b7c, 0xffd28a, 0x6af3ff]);
  bulbCable([-19.3, 11.2, -17.9], [19.3, 11.8, -16.4], 2.3, 8, [0x6af3ff, 0xff7ac2, 0xffc477, 0xb8ff5a]);
  bulbCable([-18.7, 8.4, 2.0], [-9.4, 8.5, -10.0], 1.2, 5, [0xffc477, 0xff9a3c]);
  ctx.rope([-19.3, 10.8, -8.5], [-6.0, 9.0, -24.7], 1.0, 0.02, mats.black, { seg: 22 });
  ctx.rope([19.3, 11.0, -9.0], [6.0, 9.4, -24.7], 1.2, 0.02, mats.black, { seg: 22 });

  /* ════════ plaza fill lighting ════════ */
  ctx.light(0x8eb4ff, 18, 25, 2.0, 9.5, -6.0);
  ctx.light(0xffc477, 10, 10, -10.5, 3.0, -11.0);
  ctx.spots.bibi = { x: 6.3, y: 0, z: -20.9, rotY: 2.4 };

  // paper lanterns & string decorations along south walls
  for (const [x, z, c] of [[-8.2, 5.9, 0xff7a3c], [8.4, 5.9, 0x6af3ff], [-17.8, 5.8, 0xff5ea6], [17.6, 5.8, 0xffb347]]) {
    const g = new THREE.Group(); g.position.set(x, 4.35, z);
    ctx.rope([0, 0.65, 0], [0, 0, 0], 0.02, 0.014, mats.black, { seg: 3, parent: g });
    ctx.sphere(neonMat(c, 1.6), 0.2, 0, -0.2, 0, { parent: g, scale: [1, 1.22, 1], cast: false, seg: 12, seg2: 10 });
    ctx.cyl(mats.metalDark, 0.08, 0.08, 0.055, 0, -0.02, 0, { parent: g, seg: 8, cast: false });
    ctx.cyl(mats.metalDark, 0.08, 0.08, 0.055, 0, -0.42, 0, { parent: g, seg: 8, cast: false });
    ctx.glow(0, -0.2, 0, c, 2.1, 0.3, g);
    scene.add(g); ctx.swayers.push({ obj: g, base: 0, phase: x, amp: 0.07, speed: 0.8 + (z % 3) * 0.1 });
  }
}
