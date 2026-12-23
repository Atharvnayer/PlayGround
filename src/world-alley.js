import * as THREE from 'three';
import { makeTerminalScreenTexture, makePosterTexture, makeGraffitiTexture, canvasTexture } from './utils.js';
import { neonMat, basicMat, stdMat, CJK_FONT, shade } from './world-kit.js';

/* ═══════════════════════════════════════════════════════════
   ALLEY — “Milk Run”, the quiet rain-soaked lane where you wake
   ═══════════════════════════════════════════════════════════ */
export function buildAlley(ctx) {
  const { mats, kitTex: K, scene } = ctx;
  const box = ctx.box, cyl = ctx.cyl, sign = ctx.sign, plane = ctx.plane;

  const conc = (rx, ry, seed, o = {}) => ctx.concreteMat(seed, rx, ry, { tex: K.concrete, ...o });
  const conc2 = (rx, ry, seed, o = {}) => ctx.concreteMat(seed, rx, ry, { tex: K.concrete2, ...o });
  const panel = (rx, ry, o = {}) => ctx.panelMat(rx, ry, o);

  /* ── visible buildings ── */
  box(conc(2.4, 2.8, 31), -8.6, 0, 27.75, 6.7, 13.2, 12.6, { cast: false });            // L1 (z 21.45–34.05)
  box(conc2(2.5, 3.1, 32), -8.65, 0, 14.0, 6.8, 15.2, 14.2, { cast: false });           // L2 (z 6.9–21.1)
  box(conc(2.4, 3.0, 33), 8.6, 0, 27.35, 6.7, 14.4, 13.0, { cast: false });             // R1 (z 20.85–33.85)
  box(conc2(2.4, 2.6, 34), 8.55, 0, 13.6, 6.6, 12.6, 14.2, { cast: false });            // R2 (z 6.5–20.7)
  // back wall behind start
  const backMat = conc(2.2, 2.4, 35, { tint: 0xc3cde6 });
  box(backMat, 0, 0, 35.15, 11.4, 12.5, 1.0, { cast: false });

  // corrugated / panelled base strips
  box(panel(3, 1.2, { tint: 0xc5d0ea }), -5.22, 0.5, 27.7, 0.09, 3.0, 10.8, { cast: false });
  box(panel(3.5, 1.4, { tint: 0xb9c6e5 }), 5.22, 0.45, 27.4, 0.09, 3.2, 11.0, { cast: false });
  box(panel(1.2, 1.4, { tint: 0xb6c4e2 }), 5.22, 0.55, 13.6, 0.09, 2.9, 9.6, { cast: false });

  // building ledges (facing alley)
  for (const [x, y, z, len] of [[-5.2, 4.25, 27.75, 12.6], [-5.2, 6.8, 14.0, 14.2], [5.2, 4.7, 27.35, 13.0], [5.2, 5.25, 13.6, 14.2], [-5.2, 8.6, 27.75, 12.6], [5.2, 8.9, 27.35, 13.0]]) {
    box(mats.metalDark, x, y, z, 0.24, 0.16, len, { cast: false });
    if ((y * 10 | 0) % 2 === 0) box(mats.metalDark, x + (x < 0 ? 0.04 : -0.04), y + 0.22, z, 0.05, 0.08, len * 0.86, { cast: false });
  }
  // panel seams / trim pilasters on facades
  for (const z of [21.3, 27.6, 33.8]) {
    box(mats.metalDark, -5.19, 0, z, 0.12, 12.8, 0.28, { cast: false });
    box(mats.metalDark, 5.19, 0, z, 0.12, 13.4, 0.28, { cast: false });
  }

  /* ── ground decals, vents, puddles ── */
  ctx.puddle(0.5, 22.3, 3.4, 4.6, 0.25);
  ctx.puddle(-1.9, 15.4, 2.2, 3.2, -0.3);
  ctx.puddle(1.6, 9.2, 1.9, 2.8, 0.15);
  ctx.puddle(-0.4, 29.0, 2.6, 3.2, 0.4);
  ctx.puddle(3.0, 16.3, 1.5, 2.0, -0.5);
  // drain grate + steam
  const grate = ctx.plane(ctx.mats.metalDark, 1.6, 0.028, 17.0, 1.4, 1.0, 0, -Math.PI / 2);
  for (let i = 0; i < 6; i++) box(neonMat(0x0a0f18, 1), 1.0 + i * 0.24, 0.05, 17.0, 0.08, 0.02, 0.86, { cast: false });
  ctx.steam(1.6, 0.1, 17.0, { count: 20, size: 1.2, opacity: 0.3, rise: 1.05, spread: 0.95, life: 4.2, color: 0xb8d2f4 });
  // floor wet paint: arrow towards plaza
  const arrowTex = canvasTexture(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,164,80,0.55)'; c.lineWidth = 20; c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = '#ff9a3c'; c.shadowBlur = 18;
    for (let i = 0; i < 2; i++) { const y = 130 + i * 170; c.beginPath(); c.moveTo(60, y); c.lineTo(128, y - 64); c.lineTo(196, y); c.stroke(); }
    c.strokeStyle = 'rgba(106,243,255,0.35)'; c.lineWidth = 8; for (let i = 0; i < 2; i++) { const y = 130 + i * 170; c.beginPath(); c.moveTo(78, y); c.lineTo(128, y - 48); c.lineTo(178, y); c.stroke(); }
  });
  const arrow = ctx.plane(new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), -0.2, 0.03, 22.6, 1.5, 3.2, 0, -Math.PI / 2);
  arrow.renderOrder = 3;

  /* ── pipes, AC units, vents ── */
  const rustPipe = stdMat(0x51545f, { metalness: 0.72, roughness: 0.48 });
  // left wall pipes
  cyl(rustPipe, 0.085, 0.085, 6.6, -5.05, 3.3, 19.0, { seg: 10 });
  cyl(rustPipe, 0.06, 0.06, 8.2, -5.03, 4.1, 23.1, { seg: 9 });
  box(rustPipe, -5.08, 4.42, 27.2, 0.1, 0.1, 8.6, { cast: false });
  box(rustPipe, -5.08, 5.4, 14.2, 0.1, 0.1, 13.5, { cast: false });
  for (const z of [19.0, 23.1, 26.8]) { ctx.cyl(mats.metalDark, 0.07, 0.07, 0.14, -5.05, 5.0, z, { seg: 8, rot: [Math.PI / 2, 0, 0], cast: false }); }
  // right wall pipes and conduit boxes
  cyl(rustPipe, 0.09, 0.09, 9.4, 5.05, 4.7, 21.4, { seg: 10 });
  cyl(mats.copper, 0.045, 0.045, 7.5, 5.02, 3.75, 30.4, { seg: 8 });
  box(mats.metalDark, 5.08, 2.95, 11.4, 0.14, 0.16, 9.8, { cast: false });
  for (let i = 0; i < 4; i++) box(mats.metal, 5.02, 1.9 + i * 0.02, 8.7 + i * 0.2, 0.2, 0.42, 0.28, { cast: false });

  // AC units
  const acUnit = (x, y, z, s = 1) => {
    box(mats.metalLight, x, y, z, 0.46 * s, 0.62 * s, 0.92 * s, { cast: false });
    ctx.cyl(mats.metalDark, 0.2 * s, 0.2 * s, 0.05, x + (x < 0 ? 0.24 : -0.24), y + 0.31 * s, z, { seg: 16, rot: [0, 0, Math.PI / 2], cast: false });
    for (let i = 0; i < 4; i++) box(mats.metalDark, x + (x < 0 ? 0.27 : -0.27), y + 0.31 * s, z, 0.025, 0.42 * s, 0.03, { cast: false, rotX: 0.6 + i * 0.5 });
    box(mats.metalDark, x, y + 0.62 * s, z, 0.5 * s, 0.07 * s, 1.0 * s, { cast: false });
  };
  acUnit(4.98, 4.7, 22.8, 0.95);
  acUnit(4.98, 6.95, 12.4, 1.05);
  acUnit(-4.99, 6.2, 29.6, 1.0);
  acUnit(-4.99, 5.25, 9.8, 0.85);

  // steam pipe vent on left wall
  ctx.cyl(mats.rust, 0.18, 0.18, 0.7, -5.02, 5.35, 17.4, { seg: 12, rot: [0, 0, Math.PI / 2], cast: false });
  ctx.steam(-4.65, 5.38, 17.4, { count: 16, size: 1.15, opacity: 0.25, rise: 0.55, spread: 0.25, drift: 1.3, life: 4.6, color: 0xc6dcff });

  /* ── shutters, doors, posters ── */
  const shutter = (x, y, z, w, h, rotY, tint = 0xaab7d2) => {
    ctx.plane(panel(w / 1.1, h / 1.2, { tint }), x, y, z, w, h, rotY, 0, { segX: 1, segY: 1 });
    const side = rotY > 0 ? 1 : -1;
    // frame
    box(mats.metalDark, x, y + h / 2 - 0.05, z + 0.02 * side, 0.12, 0.14, w + 0.2, { cast: false, rotY: 0 });
  };
  ctx.plane(panel(2.6, 1.9, { tint: 0xb9c6e1 }), -5.19, 1.4, 28.15, 2.5, 2.75, Math.PI / 2);
  box(mats.metalDark, -5.12, 2.78, 28.15, 0.16, 0.12, 2.8, { cast: false });
  box(mats.metalDark, -5.12, 0.02, 28.15, 0.18, 0.1, 2.8, { cast: false });
  box(neonMat(0xff8a3c, 1.4), -5.08, 2.95, 28.15, 0.05, 0.055, 2.3, { cast: false });
  // door on right wall near plaza
  ctx.plane(panel(1.3, 1.8, { tint: 0x9fb0d2 }), 5.19, 1.35, 16.9, 1.6, 2.6, -Math.PI / 2);
  box(mats.metalDark, 5.13, 0.02, 16.9, 0.16, 0.1, 1.9, { cast: false });
  box(mats.metalDark, 5.13, 2.7, 16.9, 0.16, 0.14, 1.9, { cast: false });
  box(neonMat(0x6af3ff, 1.5), 5.1, 2.86, 16.9, 0.05, 0.05, 1.5, { cast: false });

  // posters & graffiti
  const posterMat1 = new THREE.MeshStandardMaterial({ map: makePosterTexture(1), roughness: 0.8, metalness: 0.05, emissive: 0x1a0a16, emissiveIntensity: 0.4 });
  const posterMat2 = new THREE.MeshStandardMaterial({ map: makePosterTexture(2), roughness: 0.8, metalness: 0.05, emissive: 0x06121c, emissiveIntensity: 0.4 });
  const posterMat3 = new THREE.MeshStandardMaterial({ map: makePosterTexture(3), roughness: 0.8, metalness: 0.05, emissive: 0x12160a, emissiveIntensity: 0.4 });
  plane(posterMat1, 5.17, 2.1, 29.9, 1.15, 1.55, -Math.PI / 2, 0, {});
  plane(posterMat2, -5.17, 2.0, 23.9, 1.1, 1.5, Math.PI / 2, 0, {});
  plane(posterMat3, 5.17, 1.9, 20.2, 1.05, 1.4, -Math.PI / 2, 0, {});
  plane(posterMat2, -5.17, 1.55, 8.7, 1.15, 1.55, Math.PI / 2, 0, {});
  // NO SKY graffiti
  const grafMat = new THREE.MeshBasicMaterial({ map: makeGraffitiTexture(), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 });
  plane(grafMat, 4.98, 3.7, 26.9, 2.9, 1.45, -Math.PI / 2, 0, {});
  // back wall poster + sign
  plane(posterMat1, -1.6, 2.1, 34.64, 1.25, 1.7, Math.PI, 0, {});
  ctx.sign('NO WAY OUT', { x: 1.4, y: 3.7, z: 34.62, w: 3.4, h: 0.9, rotY: Math.PI, color: '#ff8f4d', bg: 'rgba(9,7,18,0.9)', frame: true, flicker: true });
  ctx.sign('KEEP MOVING', { x: 1.4, y: 2.85, z: 34.62, w: 2.7, h: 0.45, rotY: Math.PI, color: '#6af3ff', bg: 'rgba(4,10,22,0.85)', border: true });

  /* ── signs on alley walls ── */
  // left wall (faces +X)
  sign('RAMEN', { x: -5.12, y: 5.35, z: 18.0, w: 1.15, h: 3.1, rotY: Math.PI / 2, vertical: true, color: '#ffb347', color2: '#ff6b3c', bg: 'rgba(22,7,12,0.92)', frame: true, sub: 'NOODLES', fontSize: 92 });
  sign('OPEN LATE', { x: -5.14, y: 4.1, z: 24.2, w: 2.9, h: 0.62, rotY: Math.PI / 2, color: '#ff5ea6', bg: 'rgba(8,5,18,0.88)', border: true, add: false, glow: 30 });
  sign('猫', { x: -5.14, y: 4.35, z: 12.2, w: 0.92, h: 1.05, rotY: Math.PI / 2, color: '#6af3ff', bg: 'rgba(4,10,22,0.9)', frame: true, font: CJK_FONT, sub: 'NEKO', fontSize: 140 });
  sign('REPAIR', { x: -5.16, y: 3.15, z: 8.6, w: 1.9, h: 0.56, rotY: Math.PI / 2, color: '#b8ff5a', bg: 'rgba(6,12,10,0.86)', border: true });
  sign('LIVE', { x: -5.1, y: 7.25, z: 9.3, w: 1.2, h: 0.6, rotY: Math.PI / 2, color: '#ff4f9d', bg: 'none', add: true, border: false, flicker: true, frame: false });
  // right wall (faces -X)
  sign('MOTEL', { x: 5.12, y: 5.6, z: 26.2, w: 1.2, h: 3.0, rotY: -Math.PI / 2, vertical: true, color: '#ff5d7c', color2: '#ffb347', bg: 'rgba(20,6,16,0.92)', frame: true, sub: 'VACANCY', fontSize: 96, flicker: true });
  sign('夜市', { x: 5.14, y: 4.55, z: 15.2, w: 1.15, h: 1.2, rotY: -Math.PI / 2, color: '#ffb347', color2: '#ff5ea6', bg: 'rgba(15,7,20,0.9)', frame: true, font: CJK_FONT, sub: 'NIGHT MARKET', fontSize: 148 });
  sign('SYNTH', { x: 5.14, y: 3.36, z: 18.9, w: 2.5, h: 0.58, rotY: -Math.PI / 2, color: '#6af3ff', bg: 'rgba(4,9,22,0.88)', border: true });
  sign('SOUL SODA', { x: 5.08, y: 3.3, z: 24.6, w: 1.8, h: 0.5, rotY: -Math.PI / 2, color: '#ff9a3c', bg: 'rgba(14,7,14,0.88)', border: true, flicker: true });

  /* ── entry arch to the Night Market ── */
  for (const s of [-1, 1]) {
    box(mats.metalDark, s * 4.86, 0, 7.15, 0.46, 6.6, 0.5, { collide: true });
    box(neonMat(s < 0 ? 0x6af3ff : 0xff9a3c, 1.7), s * 4.6, 0.1, 6.88, 0.06, 6.1, 0.06, { cast: false });
    box(mats.metal, s * 4.86, 0.15, 7.15, 0.56, 0.5, 0.6, { cast: false });
  }
  box(mats.metalDark, 0, 6.05, 7.15, 10.4, 0.62, 0.55, { cast: false });
  box(neonMat(0x6af3ff, 1.5), 0, 6.02, 7.44, 9.4, 0.045, 0.045, { cast: false });
  ctx.sign('NIGHT MARKET', { x: 0, y: 6.38, z: 7.46, w: 8.2, h: 1.02, rotY: 0, color: '#ffb347', color2: '#6af3ff', bg: 'rgba(7,9,20,0.95)', frame: true, sub: 'MIDTOWN · SECTOR 09 · 夜市', fontSize: 96 });
  // small lanterns under arch
  for (const x of [-3.4, -2.2, 2.2, 3.4]) {
    const g = new THREE.Group(); g.position.set(x, 5.55, 7.15);
    ctx.rope([x, 5.98, 7.15], [x, 5.55, 7.15], 0.02, 0.012, mats.black, { seg: 4 });
    ctx.bulb(0xff9a3c, 0, 0.0, 0, 0.13, { parent: g, glowScale: 8, intensity: 2.2 });
    scene.add(g); ctx.swayers.push({ obj: g, base: 0, phase: x, amp: 0.07, speed: 1.2 });
  }

  /* ── overhead cables & paper lanterns ── */
  const cableMat = mats.black;
  const highCable = (a, b, sag, lanterns = []) => {
    const curve = ctx.rope(a, b, sag, 0.024, cableMat);
    for (const u of lanterns) {
      const p = curve.getPoint(u);
      const g = new THREE.Group(); g.position.copy(p);
      const c = u < 0.5 ? 0xffb04a : 0xff6b7c;
      ctx.rope([0, 0, 0], [0, -0.42, 0], 0.01, 0.012, cableMat, { seg: 3, parent: g });
      const sh = ctx.sphere(neonMat(c, 1.6), 0.19, 0, -0.62, 0, { parent: g, scale: [1, 1.18, 1], cast: false, seg: 12, seg2: 10 });
      ctx.cyl(mats.metalDark, 0.08, 0.08, 0.06, 0, -0.42, 0, { parent: g, seg: 8, cast: false });
      ctx.cyl(mats.metalDark, 0.08, 0.08, 0.06, 0, -0.83, 0, { parent: g, seg: 8, cast: false });
      ctx.glow(0, -0.62, 0, c, 2.0, 0.33, g);
      scene.add(g); ctx.swayers.push({ obj: g, base: 0, phase: u * 12, amp: 0.1, speed: 1.0 + u * 0.4 });
    }
  };
  highCable([-5.2, 6.55, 30.0], [5.2, 6.25, 29.2], 0.85, [0.18, 0.4, 0.62, 0.84]);
  highCable([-5.2, 6.9, 23.3], [5.2, 6.5, 22.4], 0.9, [0.3, 0.58, 0.8]);
  highCable([-5.2, 7.2, 15.6], [5.2, 7.0, 15.0], 0.8, [0.2, 0.44, 0.7]);
  // long thin wire crossing down the alley
  ctx.rope([-4.2, 8.2, 33.5], [-3.6, 7.0, 7.8], 0.7, 0.02, cableMat);
  ctx.rope([3.8, 8.6, 33.0], [3.2, 7.4, 8.0], 0.9, 0.02, cableMat);

  /* ── props with collision ── */
  // crates near start (memories hide behind them)
  ctx.crate(-4.35, 0, 30.6, 0.86, 0.84, 0.86, { tone: 'orange', label: 'MILK RUN' });
  ctx.crate(-4.25, 0, 29.65, 0.76, 0.72, 0.76, { tone: 'teal', base: '#2c7b83', label: 'FRAGILE', seed: 4, rotY: 0.2 });
  // bins
  const bin = (x, z, color, h = 1.05, w = 0.82, d = 0.86) => {
    box(stdMat(color, { metalness: 0.45, roughness: 0.55 }), x, 0.08, z, w, h - 0.12, d, { collide: true });
    box(mats.metalDark, x, h - 0.04, z, w + 0.12, 0.1, d + 0.12, { cast: true });
    box(mats.metalDark, x, 0.02, z, w + 0.06, 0.1, d + 0.06, { cast: false });
    for (const s of [-1, 1]) box(mats.metalLight, x + s * (w / 2 + 0.02), 0.45, z, 0.05, 0.12, 0.16, { cast: false });
  };
  bin(-4.5, 25.5, 0x2b4b46, 1.08, 0.86, 0.94);
  bin(4.55, 18.9, 0x3d3a58, 1.02, 0.8, 0.86);
  bin(-4.55, 17.4, 0x4a5c3c, 1.0, 0.82, 0.86);
  // dumpster on right
  box(stdMat(0x214748, { metalness: 0.5, roughness: 0.5 }), 4.25, 0.12, 13.3, 1.7, 1.1, 1.15, { collide: true });
  box(stdMat(0x183638, { metalness: 0.55, roughness: 0.5 }), 4.25, 1.22, 13.3, 1.78, 0.12, 1.2, { cast: true, rotZ: 0.04 });
  for (const s of [-1, 1]) ctx.cyl(mats.rubber, 0.11, 0.11, 0.1, 4.25 + s * 0.62, 0.11, 13.9, { seg: 10, rot: [Math.PI / 2, 0, 0], cast: false });
  ctx.sign('MIDTOWN SANITATION', { x: 4.25, y: 0.72, z: 12.71, w: 1.3, h: 0.24, rotY: 0, color: '#ffcf6b', bg: 'rgba(8,14,14,0.6)', border: false, weight: 700 });

  /* ── vending machine ── */
  {
    const mx = 4.72, mz = 24.6, mw = 0.82, mh = 1.98, md = 1.15;
    box(mats.metalDark, mx, 0, mz, mw, mh, md, { collide: true });
    box(neonMat(0x27344f, 1), mx - 0.02, mh, mz, mw + 0.1, 0.1, md + 0.1, { cast: false });
    const vendTex = canvasTexture(256, 460, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#10233f'); g.addColorStop(0.5, '#0b1730'); g.addColorStop(1, '#070c18'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ff9a3c'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffb24a'; c.font = '900 31px Orbitron, sans-serif'; c.textAlign = 'center'; c.shadowColor = '#ff9a3c'; c.shadowBlur = 14; c.fillText('SOUL SODA', w / 2, 48); c.shadowBlur = 0;
      c.fillStyle = '#6af3ff'; c.font = '700 17px Rajdhani, sans-serif'; c.fillText('MEMORY TONIC · ICE COLD', w / 2, 75);
      // window with cans
      c.fillStyle = 'rgba(6,14,28,0.9)'; c.fillRect(22, 96, w - 44, 244); c.strokeStyle = 'rgba(140,220,255,0.5)'; c.lineWidth = 3; c.strokeRect(22, 96, w - 44, 244);
      const cols = ['#ff7a3c', '#6af3ff', '#ff5ea6', '#b8ff5a', '#ffd27a'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
        const x = 42 + i * 36, y = 112 + r * 56; const col = cols[(i + r * 2) % cols.length];
        c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 10; c.fillRect(x, y + 8, 19, 34); c.shadowBlur = 0;
        c.fillStyle = 'rgba(255,255,255,0.65)'; c.fillRect(x + 3, y + 12, 4, 26);
        c.fillStyle = '#0a1020'; c.fillRect(x - 1, y + 2, 21, 8); c.fillRect(x + 2, y + 40, 15, 5);
        c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x - 6, y + 46, 31, 4);
      }
      // keypad & slot
      c.fillStyle = '#1a2a44'; c.fillRect(30, 358, 86, 56); c.fillStyle = '#6af3ff'; for (let i = 0; i < 6; i++) c.fillRect(40 + (i % 3) * 24, 368 + Math.floor(i / 3) * 20, 15, 10);
      c.fillStyle = '#050b14'; c.fillRect(138, 368, 86, 42); c.strokeStyle = '#ff9a3c'; c.lineWidth = 2; c.strokeRect(138, 368, 86, 42);
      c.fillStyle = '#ffb24a'; c.font = '700 17px Rajdhani, sans-serif'; c.fillText('INSERT CREDIT', 181, 394);
      c.fillStyle = 'rgba(255,255,255,0.16)'; for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 1.2);
      // glass shine
      const sh = c.createLinearGradient(30, 100, 190, 330); sh.addColorStop(0, 'rgba(255,255,255,0.16)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(22, 96, w - 44, 244);
    });
    plane(new THREE.MeshBasicMaterial({ map: vendTex, toneMapped: false }), mx - mw / 2 - 0.008, 1.08, mz, 1.02, 1.74, -Math.PI / 2, 0, {});
    ctx.glow(4.05, 1.3, 24.6, 0xff9a3c, 3.2, 0.25);
    ctx.light(0xff8a3c, 9, 8, 3.85, 1.6, 24.6);
    // bottle crate next to it
    ctx.crate(4.45, 0, 26.0, 0.62, 0.56, 0.72, { tone: 'teal', base: '#2a6b8a', label: 'SODA', seed: 6 });
  }

  /* ── the old access terminal (LUMEN dock) ── */
  {
    const tx = 4.72, tz = 11.0;
    box(mats.metalDark, tx, 0, tz, 0.76, 1.02, 0.92, { collide: true });
    box(mats.metal, tx + 0.1, 0.18, tz, 0.52, 0.66, 0.64, { cast: false });
    for (let i = 0; i < 4; i++) box(neonMat(0xff9a3c, 1.35), tx - 0.39, 0.24 + i * 0.14, tz, 0.025, 0.035, 0.55, { cast: false });
    box(mats.metal, tx + 0.22, 1.02, tz, 0.36, 1.16, 1.1, { collide: true });
    box(mats.metalDark, tx + 0.05, 2.18, tz, 0.56, 0.12, 1.2, { cast: false });
    ctx.terminalMat = new THREE.MeshBasicMaterial({ map: makeTerminalScreenTexture('docked', 0), toneMapped: false });
    const scr = plane(ctx.terminalMat, tx - 0.02, 1.6, tz, 1.02, 0.78, -Math.PI / 2, 0, {});
    ctx.terminalScreen = scr;
    box(mats.metalDark, tx - 0.01, 1.16, tz, 0.06, 0.06, 1.1, { cast: false });
    // cables running up the wall
    ctx.rope([tx + 0.3, 2.2, tz - 0.3], [5.12, 4.4, tz - 0.7], 0.2, 0.03, mats.black, { seg: 8 });
    ctx.rope([tx + 0.3, 2.2, tz + 0.3], [5.12, 3.0, tz + 1.5], 0.3, 0.025, mats.black, { seg: 8 });
    ctx.glow(tx - 0.12, 1.6, tz, 0x6af3ff, 2.7, 0.3);
    ctx.light(0x63eaff, 12, 8, 3.75, 1.7, tz);
    ctx.terminal = {
      x: 4.32, z: tz, screen: scr,
      setState(state, cores = 0) {
        const old = ctx.terminalMat.map; ctx.terminalMat.map = makeTerminalScreenTexture(state, cores); ctx.terminalMat.needsUpdate = true; if (old) old.dispose();
      },
    };
  }

  /* ── dumpster bags, bottles, loose cables ── */
  for (const [x, z, s] of [[3.0, 13.8, 0.36], [3.45, 14.05, 0.28], [-4.45, 19.0, 0.32], [4.55, 17.95, 0.3]]) {
    const bagMat = stdMat(0x101a24, { roughness: 0.45, metalness: 0.1 });
    ctx.sphere(bagMat, s, x, s * 0.72, z, { scale: [1.15, 0.85, 1.0], seg: 10, seg2: 8 });
    ctx.sphere(bagMat, s * 0.45, x + s * 0.4, s * 0.95, z + 0.1, { seg: 8, seg2: 6 });
  }
  // cable drum near start
  ctx.cyl(mats.woodDark, 0.42, 0.42, 0.5, 3.8, 0.42, 31.0, { seg: 14, rot: [0, 0, Math.PI / 2] });
  ctx.cyl(mats.metalDark, 0.17, 0.17, 0.54, 3.8, 0.42, 31.0, { seg: 12, rot: [0, 0, Math.PI / 2] });
  ctx.addCollider(3.8, 0, 31.0, 0.55, 0.85, 0.86, false);

  /* ── alley lighting ── */
  ctx.light(0x6adfff, 20, 15, -1.8, 4.9, 21.0);
  ctx.light(0xffa45c, 16, 13, 2.2, 5.3, 28.8);
  ctx.light(0xff7090, 11, 11, 2.55, 4.8, 14.8);
  ctx.light(0x67d9ff, 10, 10, -2.2, 4.4, 8.7);
  // reflectors under signs
  for (const [x, y, z, c] of [[-4.9, 4.9, 18.0, 0xffa64f], [4.95, 5.0, 26.2, 0xff567d], [-4.95, 4.2, 12.2, 0x62e9ff]]) {
    ctx.glow(x, y, z, c, 3.4, 0.16);
  }

  // lantern point warm near start
  ctx.light(0xffc477, 14, 12, 0, 5.0, 29.6);
}
